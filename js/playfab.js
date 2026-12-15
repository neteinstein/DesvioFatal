/* Desvio Fatal — PlayFab rooms + WebRTC transport for online play.
 *
 * PlayFab (Microsoft) gives each device an anonymous player account and a
 * lobby per room. Game traffic goes over WebRTC data channels (host ↔ each
 * player). When a direct connection can't be made (strict networks), the
 * lobby itself carries the messages ("relay"): slower, but it always works.
 *
 * Lobby layout (every value is split into chunks: key = count, key0, key1… )
 *   SearchData  string_key1 = room code (so others can find the room)
 *   MemberData  o…          = a player's WebRTC offer (compressed)
 *               a<id>…      = the host's answer for player <id>
 *               r…          = a player's relayed messages to the host { i, m: [[seq, msg]…] }
 *               k           = last host relay message the player has read
 *   LobbyData   r…          = host's relayed messages { m: [[seq, to, msg]…] }
 *               ak          = { playerId: last relay message the host has read }
 *
 * PlayFab limits: 30 keys and 4096 bytes of values for LobbyData and per
 * member, and each value at most 1000 characters (checked live: longer
 * values are refused). So offers are compressed and everything is split.
 */
(function (root) {
  'use strict';

  var N = root.DFNet || (typeof require === 'function' ? require('./net.js') : null);
  var STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  var CHUNK = 950;
  var RELAY_BYTES = { host: 3000, player: 1800 }; // relayed messages kept in one data blob
  var P2P_TIMEOUT = 30000;    // give up on WebRTC for a player after this (slow polling needs ~2 reads)
  var MIN_WRITE_GAP = 600;    // between UpdateLobby calls from one device
  // With PubSub, notifications carry the changes, so reads are only a safety net.
  // Without it, PlayFab throttles a player who reads more than about every few
  // seconds (seen live), so polling stays slow.
  var READ_GAP = { pubsub: 30000, pubsubRelay: 10000, polling: 8000, notified: 1500 };

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function storage() {
    try { return root.sessionStorage; } catch (e) { return null; }
  }

  // ------------------------------------------------------------- REST API
  function PlayFab(titleId) {
    this.titleId = titleId;
    this.base = 'https://' + titleId.toLowerCase() + '.playfabapi.com';
    this.token = null;
    this.entity = null;
  }

  PlayFab.prototype.call = async function (path, body, opts) {
    var headers = { 'Content-Type': 'application/json' };
    if (this.token) headers['X-EntityToken'] = this.token;
    for (var attempt = 0; ; attempt++) {
      var res = await fetch(this.base + path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}), keepalive: !!(opts && opts.keepalive) });
      var json = null;
      try { json = await res.json(); } catch (e) { /* not JSON */ }
      if (json && json.code === 200) return json.data || {};
      var err = new Error((json && (json.errorMessage || json.error)) || ('HTTP ' + res.status));
      err.code = json && json.errorCode;
      err.status = res.status;
      err.throttled = res.status === 429 || err.code === 13001;
      err.retryAfter = (json && json.retryAfterSeconds) || 1;
      // Throttled: wait as told and try again a few times (unless the caller handles it).
      if (err.throttled && attempt < 4 && !(opts && opts.noRetry)) {
        if (root.console) console.warn('PlayFab throttled ' + path + ', retrying');
        await sleep(((json && json.retryAfterSeconds) || 1) * 1000);
        continue;
      }
      throw err;
    }
  };

  /** Anonymous login: one PlayFab player per browser tab (kept across reloads). */
  PlayFab.prototype.login = async function () {
    var st = storage();
    var id = st && st.getItem('df-pf-id');
    if (!id) {
      id = 'df-' + N.newId() + N.newId();
      if (st) st.setItem('df-pf-id', id);
    }
    var data = await this.call('/Client/LoginWithCustomID', { TitleId: this.titleId, CustomId: id, CreateAccount: true });
    this.token = data.EntityToken.EntityToken;
    this.entity = data.EntityToken.Entity; // { Id, Type: 'title_player_account' }
    return this.entity;
  };

  PlayFab.prototype.createLobby = function (code) {
    return this.call('/Lobby/CreateLobby', {
      MaxPlayers: 10, // 7 heroes and a few watching
      Owner: this.entity,
      Members: [{ MemberEntity: this.entity, MemberData: {} }],
      AccessPolicy: 'Public',
      OwnerMigrationPolicy: 'Manual',
      UseConnections: true,
      SearchData: { string_key1: code },
      LobbyData: {}
    });
  };

  PlayFab.prototype.findLobby = async function (code) {
    var data = await this.call('/Lobby/FindLobbies', {
      Filter: "string_key1 eq '" + code + "'",
      Pagination: { PageSizeRequested: 5 }
    });
    return (data.Lobbies || [])[0] || null;
  };

  PlayFab.prototype.joinLobby = function (connectionString) {
    return this.call('/Lobby/JoinLobby', { ConnectionString: connectionString, MemberEntity: this.entity, MemberData: {} });
  };

  PlayFab.prototype.getLobby = async function (lobbyId) {
    var data = await this.call('/Lobby/GetLobby', { LobbyId: lobbyId }, { noRetry: true });
    return data.Lobby;
  };

  PlayFab.prototype.updateLobby = function (body) {
    return this.call('/Lobby/UpdateLobby', body, { noRetry: true });
  };

  PlayFab.prototype.leaveLobby = function (lobbyId) {
    return this.call('/Lobby/LeaveLobby', { LobbyId: lobbyId, MemberEntity: this.entity }, { keepalive: true });
  };

  // ------------------------------------------------------------- PubSub
  /** Real-time "the lobby changed" notifications over SignalR. */
  PlayFab.prototype.connectPubSub = async function (onChange, onClosed) {
    await loadSignalR();
    this.closePubSub();
    var signalR = root.signalR;
    var self = this;
    // PlayFab's negotiate step is done here with a plain request: its CORS
    // rules reject the extra headers the SignalR client always sends. It
    // answers with the real hub (an Azure SignalR service) and a token, and
    // SignalR connects to that directly.
    // The token only works on the hub it was issued for, so the same one is
    // used for the whole connection (it lasts an hour; if it runs out, the
    // connection drops and the game goes back to polling).
    var hub = await this.negotiatePubSub();
    var conn = new signalR.HubConnectionBuilder()
      .withUrl(hub.url, {
        accessTokenFactory: function () { return hub.accessToken; },
        withCredentials: false
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.None)
      .build();
    conn.keepAliveIntervalInMilliseconds = 5000; // the service drops silent connections after 10 s
    // ?debug=pubsub prints what the notifications carry.
    var debug = /[?&]debug=pubsub\b/.test((root.location && root.location.search) || '');
    conn.on('ReceiveMessage', function (m) {
      if (debug && root.console) {
        var shown = m;
        try { shown = { topic: m.topic, payload: JSON.parse(decodeURIComponent(escape(atob(m.payload)))) }; } catch (e) { /* not base64 JSON */ }
        console.warn('[pubsub] ' + JSON.stringify(shown).slice(0, 4000));
      }
      onChange(m);
    });
    conn.on('ReceiveSubscriptionChangeMessage', function () { onChange(); });
    // Gave up reconnecting (e.g. the phone slept for a long time): tell the transport.
    conn.onclose(function () { if (self.pubsub === conn && onClosed) onClosed(); });
    await conn.start();
    var handle = await startSession(conn, null);
    conn.onreconnected(async function () {
      try {
        handle = await startSession(conn, handle);
        if (self._subscribed) await self.subscribeLobby(self._subscribed, handle);
        onChange();
      } catch (e) { /* polling still runs */ }
    });
    this.pubsub = conn;
    this.handle = handle;
    return handle;
  };

  PlayFab.prototype.negotiatePubSub = async function () {
    var res = await fetch(this.base + '/pubsub/negotiate?negotiateVersion=1', { method: 'POST', headers: { 'X-EntityToken': this.token } });
    if (!res.ok) throw new Error('PubSub negotiate: HTTP ' + res.status);
    var data = await res.json();
    if (!data.url || !data.accessToken) throw new Error('PubSub negotiate: no hub');
    return data;
  };

  async function startSession(conn, old) {
    var hex = function (n) { var s = ''; for (var i = 0; i < n; i++) s += Math.floor(Math.random() * 16).toString(16); return s; };
    var req = { traceParent: '00-' + hex(32) + '-' + hex(16) + '-01' };
    if (old) req.oldConnectionHandle = old;
    var r = await conn.invoke('StartOrRecoverSession', req);
    return r && (r.newConnectionHandle || r.NewConnectionHandle || r.connectionHandle);
  }

  PlayFab.prototype.subscribeLobby = function (lobbyId, handle) {
    this._subscribed = lobbyId;
    return this.call('/Lobby/SubscribeToLobbyResource', {
      EntityKey: this.entity,
      PubSubConnectionHandle: handle || this.handle,
      ResourceId: lobbyId,
      SubscriptionVersion: 1,
      Type: 'LobbyChange'
    });
  };

  PlayFab.prototype.closePubSub = function () {
    if (this.pubsub) { try { this.pubsub.stop(); } catch (e) { /* ignore */ } }
    this.pubsub = null;
  };

  var signalRLoading = null;
  function loadSignalR() {
    if (root.signalR) return Promise.resolve();
    if (!signalRLoading) {
      signalRLoading = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = 'js/vendor/signalr.min.js';
        s.onload = function () { resolve(); };
        s.onerror = function () { signalRLoading = null; reject(new Error('signalr')); };
        document.head.appendChild(s);
      });
    }
    return signalRLoading;
  }

  // ------------------------------------------------- compact WebRTC offers
  async function pack(obj) {
    var json = JSON.stringify(obj);
    if (root.CompressionStream) {
      var cs = new Blob([json]).stream().pipeThrough(new root.CompressionStream('deflate-raw'));
      var buf = new Uint8Array(await new Response(cs).arrayBuffer());
      var bin = '';
      for (var i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      return 'z' + btoa(bin);
    }
    return 'j' + btoa(unescape(encodeURIComponent(json)));
  }

  async function unpack(s) {
    if (s[0] === 'j') return JSON.parse(decodeURIComponent(escape(atob(s.slice(1)))));
    var bin = atob(s.slice(1));
    var buf = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    var ds = new Blob([buf]).stream().pipeThrough(new root.DecompressionStream('deflate-raw'));
    return JSON.parse(await new Response(ds).text());
  }

  /** Split a packed string over keys prefix, prefix0, prefix1…: prefix holds the count. */
  function chunks(prefix, s, out) {
    var n = Math.ceil(s.length / CHUNK);
    out[prefix] = String(n);
    for (var i = 0; i < n; i++) out[prefix + i] = s.slice(i * CHUNK, (i + 1) * CHUNK);
    return out;
  }
  function chunkKeys(prefix, data) {
    var n = +((data || {})[prefix] || 0);
    var keys = [prefix];
    for (var i = 0; i < n; i++) keys.push(prefix + i);
    return keys;
  }
  function readChunks(prefix, data) {
    if (!data || !data[prefix]) return null;
    var n = +data[prefix], s = '';
    for (var i = 0; i < n; i++) {
      if (data[prefix + i] == null) return null;
      s += data[prefix + i];
    }
    return s;
  }

  /** Wait for ICE gathering (no trickle: the whole offer goes in one write). */
  function gathered(pc, ms) {
    return new Promise(function (resolve) {
      if (pc.iceGatheringState === 'complete') return resolve();
      var done = function () { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', check); resolve(); };
      var check = function () { if (pc.iceGatheringState === 'complete') done(); };
      var timer = setTimeout(done, ms);
      pc.addEventListener('icegatheringstatechange', check);
    });
  }

  /** Keep only what's needed and at most a few candidates, so it fits the lobby. */
  function slimSdp(sdp) {
    var cands = 0;
    return sdp.split('\r\n').filter(function (l) {
      if (l.indexOf('a=candidate:') === 0) {
        if (/ tcp /i.test(l) || / relay /.test(l)) return false;
        return ++cands <= 6;
      }
      return l && l.indexOf('a=extmap') !== 0;
    }).join('\r\n') + '\r\n';
  }

  // ------------------------------------------------------ lobby changes
  /**
   * Applies a PubSub LobbyChange notification to a copy of the lobby (as
   * GetLobby returns it), so most changes need no new read. Shapes seen live:
   *   { lobbyId, lobbyChanges: [{ changeNumber,
   *       memberToMerge: { memberEntity, memberData?, memberDataToDelete?, pubSubConnectionHandle? | noPubSubConnectionHandle },
   *       memberToDelete: { memberEntity }, lobbyData?, lobbyDataToDelete?, owner?, … }] }
   * Returns the updated lobby, or null when it can't be trusted (a missed
   * change, something unknown): then the caller reads the lobby again.
   */
  var KNOWN_CHANGE = { changeNumber: 1, pubSubConnectionHandle: 1, noPubSubConnectionHandle: 1, memberToMerge: 1, memberToDelete: 1, lobbyData: 1, lobbyDataToDelete: 1, owner: 1, noOwner: 1,
    membershipLock: 1, maxPlayers: 1, accessPolicy: 1, ownerMigrationPolicy: 1, searchData: 1, searchDataToDelete: 1 };
  function applyLobbyChanges(lobby, payload) {
    if (!lobby || !payload || !Array.isArray(payload.lobbyChanges)) return null;
    if (payload.lobbyId && lobby.LobbyId && payload.lobbyId !== lobby.LobbyId) return lobby; // another room
    var l = JSON.parse(JSON.stringify(lobby));
    l.Members = l.Members || [];
    l.LobbyData = l.LobbyData || {};
    var changes = payload.lobbyChanges.slice().sort(function (a, b) { return a.changeNumber - b.changeNumber; });
    for (var i = 0; i < changes.length; i++) {
      var c = changes[i];
      var have = l.ChangeNumber == null ? null : +l.ChangeNumber;
      if (have != null && c.changeNumber <= have) continue; // already in our copy
      if (have != null && c.changeNumber !== have + 1) return null; // missed one
      for (var k in c) if (!KNOWN_CHANGE[k]) return null;
      if (c.memberToMerge) {
        var mm = c.memberToMerge, id = mm.memberEntity && mm.memberEntity.Id;
        if (!id) return null;
        var m = l.Members.filter(function (x) { return x.MemberEntity.Id === id; })[0];
        if (!m) { m = { MemberEntity: { Id: id, Type: mm.memberEntity.Type }, MemberData: {}, PubSubConnectionHandle: '' }; l.Members.push(m); }
        m.MemberData = m.MemberData || {};
        if (mm.memberData) for (var dk in mm.memberData) m.MemberData[dk] = mm.memberData[dk];
        (mm.memberDataToDelete || []).forEach(function (key) { delete m.MemberData[key]; });
        if (mm.pubSubConnectionHandle) m.PubSubConnectionHandle = mm.pubSubConnectionHandle;
        if (mm.noPubSubConnectionHandle) m.PubSubConnectionHandle = '';
      }
      if (c.memberToDelete) {
        var gone = c.memberToDelete.memberEntity && c.memberToDelete.memberEntity.Id;
        l.Members = l.Members.filter(function (x) { return x.MemberEntity.Id !== gone; });
      }
      if (c.lobbyData) for (var lk in c.lobbyData) l.LobbyData[lk] = c.lobbyData[lk];
      (c.lobbyDataToDelete || []).forEach(function (key) { delete l.LobbyData[key]; });
      if (c.owner) l.Owner = c.owner.Id ? { Id: c.owner.Id, Type: c.owner.Type } : null;
      if (c.noOwner) l.Owner = null; // the owner left (seen live when the host leaves)
      l.ChangeNumber = c.changeNumber;
    }
    return l;
  }

  function decodePayload(m) {
    if (!m || typeof m.payload !== 'string') return null;
    try { return JSON.parse(decodeURIComponent(escape(atob(m.payload)))); } catch (e) { return null; }
  }

  // ------------------------------------------------------ hybrid transport
  /**
   * @param pf      a logged-in PlayFab
   * @param lobbyId the room's lobby
   * @param isHost  this device made the room
   * @param opts    { relayOnly: true } skips WebRTC (testing the fallback)
   */
  function HybridTransport(pf, lobbyId, isHost, opts) {
    N.Emitter.call(this);
    this.pf = pf;
    this.lobbyId = lobbyId;
    this.isHost = isHost;
    this.me = pf.entity.Id;
    this.hostId = isHost ? this.me : null;
    this.opts = opts || {};
    this.peers = {};          // id → { pc, dc, link, nonce, timer }
    this.members = {};        // id → true (in the lobby)
    this.closed = false;
    // Relay
    this.outSeq = 0;          // our relayed messages (number of the next one)
    this.out = [];            // host: [[seq, to, msg]] · client: [[seq, msg]]
    this.readFrom = {};       // host: id → last seq read from that player · client: { host: n }
    this.inst = N.newId().slice(0, 6); // this page load: a reloaded player starts counting again
    this.instOf = {};         // host: id → that player's current page load
    this.ackFrom = {};        // host: id → last of our seqs that player has read
    this.lobby = null;
    // Pending writes. Lobby data (host only) and member data are written
    // separately and in turn, so one that fails can't hold up the other.
    this.dirty = { lobby: false, member: {}, memberDelete: [] };
    this.chunkCount = { lobby: 0, member: 0 }; // relay chunks written last time
    this.blockedUntil = { lobby: 0, member: 0 };
    this.lastKind = null;
    this.lastWrite = 0;
    this.writing = false;
    this.readBackoff = 0;
  }
  HybridTransport.prototype = Object.create(N.Emitter.prototype);

  HybridTransport.create = async function (pf, code, opts) {
    var r = await pf.createLobby(code);
    var t = new HybridTransport(pf, r.LobbyId, true, opts);
    t.connectionString = r.ConnectionString;
    await t._start();
    return t;
  };

  /** Join with a connection string. Already being a member (after a reload) counts as joined. */
  async function joinWith(pf, cs, lobbyId) {
    try {
      var r = await pf.joinLobby(cs);
      return r.LobbyId || lobbyId;
    } catch (err) {
      if (/member/i.test(err.message || '') && lobbyId) return lobbyId;
      throw err;
    }
  }

  /**
   * Join the room with this code. `saved` ({ lobbyId, cs }) is this tab's
   * earlier stay in it: going back in with it needs no search (searching
   * right after leaving can miss the room).
   */
  HybridTransport.join = async function (pf, code, opts, saved) {
    var lobbyId = null, cs = null;
    if (saved && saved.cs) {
      try { lobbyId = await joinWith(pf, saved.cs, saved.lobbyId); cs = saved.cs; } catch (e) { lobbyId = null; }
    }
    if (!lobbyId) {
      var found = await pf.findLobby(code);
      // A room can take a moment to be listed; the search is rate-limited, so only once more.
      if (!found) { await sleep(2500); found = await pf.findLobby(code); }
      if (!found) { var e = new Error('notFound'); e.code = 'notFound'; throw e; }
      lobbyId = await joinWith(pf, found.ConnectionString, found.LobbyId);
      cs = found.ConnectionString;
    }
    var t = new HybridTransport(pf, lobbyId, false, opts);
    t.connectionString = cs;
    await t._start();
    return t;
  };

  HybridTransport.prototype._start = async function () {
    var self = this;
    this.pubsubOk = false;
    await this._connectPubSub();
    await this.refresh();
    this._poll = setInterval(function () { self.refresh(); }, 1000);
    this._flushTimer = setInterval(function () { self._flush(); }, 250);
    // Phones suspend pages in the background (sharing the code in a chat
    // app is enough), which drops the PubSub connection. PlayFab only lists a
    // room while a member is connected, so reconnect as soon as we're back.
    this._onVisible = function () {
      if (document.visibilityState !== 'visible' || self.closed) return;
      if (!self._pubsubLive()) self._connectPubSub();
      self.refresh(true);
    };
    if (root.document) document.addEventListener('visibilitychange', this._onVisible);
    if (!this.isHost) this._connectToHost();
  };

  HybridTransport.prototype._pubsubLive = function () {
    return !!(this.pubsubOk && this.pf.pubsub && this.pf.pubsub.state === 'Connected');
  };

  /** Connect to PubSub and follow the lobby; on failure, try again every 15 s. */
  HybridTransport.prototype._connectPubSub = async function () {
    if (this._pubsubConnecting || this.closed) return;
    this._pubsubConnecting = true;
    clearTimeout(this._pubsubRetry);
    var self = this;
    var ok = false;
    try {
      var handle = await this.pf.connectPubSub(function (m) { self._soon(m); }, function () { self._pubsubDown(); });
      await this.pf.subscribeLobby(this.lobbyId, handle);
      ok = true;
    } catch (e) {
      if (root.console) console.warn('PlayFab PubSub unavailable, polling instead', e);
    }
    this._pubsubConnecting = false;
    if (this.closed) return;
    if (ok !== this.pubsubOk) { this.pubsubOk = ok; this.emit('pubsub', ok); }
    if (!ok) this._pubsubRetry = setTimeout(function () { self._connectPubSub(); }, 15000);
  };

  HybridTransport.prototype._pubsubDown = function () {
    if (this.closed) return;
    if (this.pubsubOk) { this.pubsubOk = false; this.emit('pubsub', false); }
    var self = this;
    clearTimeout(this._pubsubRetry);
    this._pubsubRetry = setTimeout(function () { self._connectPubSub(); }, 3000);
  };

  /** PubSub says the lobby changed: read it soon, but at most every READ_GAP.notified. */
  HybridTransport.prototype._soon = function (m) {
    var self = this;
    // Most notifications carry the change itself: apply it, no read needed.
    var payload = decodePayload(m);
    var base = this._latest || this.lobby;
    if (payload && base && !this._refreshing && !this._soonTimer) {
      var next = applyLobbyChanges(base, payload);
      if (next) {
        if (next !== base) this._apply(next);
        return;
      }
    }
    if (this._soonTimer) return;
    var wait = Math.max(120, (this._lastRead || 0) + Math.max(READ_GAP.notified, this.readBackoff) - Date.now());
    this._soonTimer = setTimeout(function () { self._soonTimer = null; self.refresh(true); }, wait);
  };

  /** Read the lobby. Polls quickly while relaying, slowly when PubSub tells us about changes. */
  HybridTransport.prototype.refresh = async function (force) {
    if (this.closed || this._refreshing) return;
    var now = Date.now();
    var relaying = Object.keys(this.peers).some(function (id) { return this.peers[id].link !== 'p2p'; }, this) || (!this.isHost && !this.peers[this.hostId]);
    // With PubSub, notifications trigger reads and polling is only a safety
    // net; without it, poll steadily but not so fast that PlayFab throttles us.
    var live = this._pubsubLive();
    var gap = live ? (relaying ? READ_GAP.pubsubRelay : READ_GAP.pubsub) : READ_GAP.polling;
    if (force) gap = READ_GAP.notified;
    gap = Math.max(gap, this.readBackoff);
    if (now - (this._lastRead || 0) < gap) { if (force) this._soon(); return; }
    this._refreshing = true;
    this._lastRead = now;
    try {
      var lobby = await (this._reading = this.pf.getLobby(this.lobbyId));
      this.readBackoff = 0;
      if (!this.closed) await this._apply(lobby);
    } catch (e) {
      if (e && e.throttled) {
        // Too many reads: slow down (up to 20 s between reads) until they work again.
        this.readBackoff = Math.min(60000, Math.max(e.retryAfter * 1000, (this.readBackoff || 4000) * 2));
        if (root.console) console.warn('PlayFab throttled GetLobby; next read in ' + this.readBackoff + ' ms');
      } else if (e && (e.code === 13002 || /not found/i.test(e.message || ''))) {
        this._closed('roomGone'); // LobbyDoesNotExist
      }
    } finally {
      this._refreshing = false;
    }
  };

  /** Process lobby states one at a time, in the order they came. */
  HybridTransport.prototype._apply = function (lobby) {
    var self = this;
    // A read that comes back older than what notifications already told us is stale.
    var latest = this._latest;
    if (latest && lobby.ChangeNumber != null && latest.ChangeNumber != null && lobby.ChangeNumber < latest.ChangeNumber) return this._chain;
    this._latest = lobby;
    this._chain = (this._chain || Promise.resolve()).then(function () { if (!self.closed) return self._process(lobby); }).catch(function (e) {
      if (root.console) console.warn('lobby update failed', e);
    });
    return this._chain;
  };

  HybridTransport.prototype._process = async function (lobby) {
    this.lobby = lobby;
    var self = this;
    var owner = lobby.Owner && lobby.Owner.Id;
    var members = {};
    (lobby.Members || []).forEach(function (m) { members[m.MemberEntity.Id] = m; });

    if (!this.isHost) {
      if (!this.hostId) this.hostId = owner;
      if (!owner || owner !== this.hostId || !members[this.hostId]) return this._closed('hostLeft');
      var host = members[this.hostId];
      var hd = host.MemberData || {};
      var peer = this.peers[this.hostId];
      if (!peer) {
        peer = this.peers[this.hostId] = { link: 'relay' };
        this.emit('peer', this.hostId, { online: true, link: 'relay' });
      }
      // The host's answer to our offer.
      if (peer.pc && !peer.answered) {
        var packed = readChunks('a' + this.me, hd);
        if (packed) {
          try {
            var ans = await unpack(packed);
            if (ans.n === peer.nonce && !peer.answered) {
              peer.answered = true;
              await peer.pc.setRemoteDescription({ type: 'answer', sdp: ans.sdp });
            }
          } catch (e) { this._relayOnly(this.hostId); }
        }
      }
      // Relayed messages from the host.
      this._readRelay(this.hostId, readChunks('r', lobby.LobbyData || {}), true);
      var ak = safeJson(lobby.LobbyData && lobby.LobbyData.ak) || {};
      this._trimOut(+ak[this.me] || -1);
      return;
    }

    // Host: who's here, their offers, their relayed messages.
    Object.keys(members).forEach(function (id) {
      if (id === self.me) return;
      var md = members[id].MemberData || {};
      if (!self.members[id]) {
        self.members[id] = true;
        self.peers[id] = self.peers[id] || { link: 'relay' };
        self.emit('peer', id, { online: true, link: 'relay' });
      }
      var offer = readChunks('o', md);
      if (offer && offer !== self.peers[id].offerSeen && !self.opts.relayOnly) {
        self.peers[id].offerSeen = offer;
        self._answer(id, offer);
      }
      self._readRelay(id, readChunks('r', md), false);
      var k = +md.k;
      if (!isNaN(k)) self.ackFrom[id] = Math.max(self.ackFrom[id] == null ? -1 : self.ackFrom[id], k);
    });
    Object.keys(this.members).forEach(function (id) {
      if (members[id]) return;
      delete self.members[id];
      var p = self.peers[id];
      if (p && p.pc) { try { p.pc.close(); } catch (e) { /* ignore */ } }
      delete self.peers[id];
      self.emit('peer', id, { online: false, link: '' });
    });
    this._trimOut();
  };

  function safeJson(s) {
    if (!s) return null;
    try { return JSON.parse(s); } catch (e) { return null; }
  }

  // ---- relay
  HybridTransport.prototype._readRelay = function (from, raw, fromHost) {
    var data = safeJson(raw);
    if (!data || !data.m) return;
    if (!fromHost && data.i !== this.instOf[from]) {
      // The player reloaded the page: their numbering starts again.
      this.instOf[from] = data.i;
      delete this.readFrom[from];
      delete this.ackFrom[from];
    }
    var last = this.readFrom[from] == null ? -1 : this.readFrom[from];
    var self = this;
    data.m.forEach(function (entry) {
      var seq = entry[0];
      if (seq <= last) return;
      last = seq;
      if (fromHost) {
        if (entry[1] === '*' || entry[1] === self.me) self.emit('message', from, entry[2]);
      } else {
        self.emit('message', from, entry[1]);
      }
    });
    if (last !== this.readFrom[from]) {
      this.readFrom[from] = last;
      // Tell the sender what we've read, so it can drop it.
      if (fromHost) this.dirty.member.k = String(last);
      else this.dirty.lobby = true;
    }
  };

  HybridTransport.prototype._trimOut = function (clientAck) {
    var self = this;
    var floor;
    if (this.isHost) {
      var ids = Object.keys(this.peers).filter(function (id) { return self.peers[id].link !== 'p2p'; });
      floor = ids.length ? Math.min.apply(null, ids.map(function (id) { return self.ackFrom[id] == null ? -1 : self.ackFrom[id]; })) : Infinity;
    } else {
      floor = clientAck;
    }
    var before = this.out.length;
    this.out = this.out.filter(function (e) { return e[0] > floor; });
    if (this.out.length !== before) this._markOut();
  };

  HybridTransport.prototype._markOut = function () {
    if (this.isHost) this.dirty.lobby = true;
    else this.dirty.member.r = true;
  };

  HybridTransport.prototype._relay = function (to, msg) {
    var e = this.isHost ? [this.outSeq++, to, msg] : [this.outSeq++, msg];
    this.out.push(e);
    // Keep within PlayFab's size limit: the oldest messages go first (the
    // session asks again for any game action it misses).
    var budget = this.isHost ? RELAY_BYTES.host : RELAY_BYTES.player;
    while (this.out.length > 1 && JSON.stringify(this.out).length > budget) this.out.shift();
    this._markOut();
    this._kick();
  };

  /**
   * Write relayed messages as soon as allowed instead of on the next 250 ms
   * tick: every write saved is time a relayed player doesn't wait.
   */
  HybridTransport.prototype._kick = function () {
    if (this.closed || this._kickTimer) return;
    var self = this;
    var wait = Math.max(0, this.lastWrite + MIN_WRITE_GAP - Date.now());
    this._kickTimer = setTimeout(function () { self._kickTimer = null; self._flush(); }, wait);
  };

  /** Put a relay blob into `set` as chunks, deleting chunks left over from a longer one. */
  HybridTransport.prototype._relayChunks = function (kind, blob, set, del) {
    var before = this.chunkCount[kind];
    chunks('r', blob, set);
    var n = +set.r;
    for (var k = n; k < before; k++) del.push('r' + k);
    return n; // the new count, kept once the write succeeds
  };

  /** Which kind of write goes next: whichever is pending and not throttled, taking turns. */
  HybridTransport.prototype._nextWrite = function () {
    var now = Date.now();
    var lobby = this.isHost && this.dirty.lobby && now >= this.blockedUntil.lobby;
    var member = (Object.keys(this.dirty.member).length || this.dirty.memberDelete.length) && now >= this.blockedUntil.member;
    if (lobby && member) return this.lastKind === 'lobby' ? 'member' : 'lobby';
    return lobby ? 'lobby' : member ? 'member' : null;
  };

  HybridTransport.prototype._flush = async function () {
    if (this.closed || this.writing || Date.now() - this.lastWrite < MIN_WRITE_GAP) return;
    var kind = this._nextWrite();
    if (!kind) return;
    var self = this;
    var body, sentMember = null, sentDelete = null, chunksAfter = null;
    if (kind === 'lobby') {
      this.dirty.lobby = false;
      var lset = {}, ldel = [];
      chunksAfter = this._relayChunks('lobby', JSON.stringify({ m: this.out }), lset, ldel);
      lset.ak = JSON.stringify(this.readFrom);
      body = { LobbyId: this.lobbyId, LobbyData: lset };
      if (ldel.length) body.LobbyDataToDelete = ldel;
    } else {
      var set = {}, del = [];
      Object.keys(this.dirty.member).forEach(function (k) {
        if (k === 'r') chunksAfter = self._relayChunks('member', JSON.stringify({ i: self.inst, m: self.out }), set, del);
        else set[k] = self.dirty.member[k];
      });
      this.dirty.memberDelete.forEach(function (k) { if (!(k in set) && del.indexOf(k) < 0) del.push(k); });
      sentMember = this.dirty.member;
      sentDelete = this.dirty.memberDelete;
      this.dirty.member = {};
      this.dirty.memberDelete = [];
      body = { LobbyId: this.lobbyId, MemberEntity: this.pf.entity, MemberData: set };
      if (del.length) body.MemberDataToDelete = del;
    }
    this.writing = true;
    this.lastWrite = Date.now();
    this.lastKind = kind;
    try {
      await (this._writingP = this.pf.updateLobby(body));
      if (chunksAfter != null) this.chunkCount[kind] = chunksAfter;
    } catch (e) {
      if (e && e.throttled) {
        // Throttled: put it back and leave this kind of write alone for a while.
        this.blockedUntil[kind] = Date.now() + e.retryAfter * 1000;
        if (kind === 'lobby') this.dirty.lobby = true;
        else {
          Object.keys(sentMember).forEach(function (k) { if (!(k in self.dirty.member)) self.dirty.member[k] = sentMember[k]; });
          sentDelete.forEach(function (k) { if (self.dirty.memberDelete.indexOf(k) < 0) self.dirty.memberDelete.push(k); });
        }
      } else {
        // Refused (too big, not allowed…): sending the same again won't help.
        // Relayed messages are rewritten in full with the next change anyway.
        if (root.console) console.warn('PlayFab UpdateLobby refused, dropped', e && e.message);
      }
    } finally {
      this.writing = false;
      // More came in while this write was on its way: send it as soon as allowed.
      if (!this.closed && this._nextWrite()) this._kick();
    }
  };

  // ---- WebRTC
  HybridTransport.prototype._newPc = function (id) {
    var self = this;
    var pc = new root.RTCPeerConnection({ iceServers: STUN });
    pc.addEventListener('connectionstatechange', function () {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') self._relayOnly(id);
    });
    return pc;
  };

  HybridTransport.prototype._useChannel = function (id, dc) {
    var self = this;
    var peer = this.peers[id];
    peer.dc = dc;
    dc.onopen = function () {
      clearTimeout(peer.timer);
      // Whatever was sent through the lobby and not yet read there goes again
      // over the new channel, before the lobby copy is dropped below.
      var unread = self.isHost
        ? self.out.filter(function (e) { return e[0] > (self.ackFrom[id] == null ? -1 : self.ackFrom[id]) && (e[1] === '*' || e[1] === id); }).map(function (e) { return e[2]; })
        : self.out.map(function (e) { return e[1]; });
      unread.forEach(function (m) { try { dc.send(JSON.stringify(m)); } catch (e) { /* closed again */ } });
      peer.link = 'p2p';
      self.emit('peer', id, { online: true, link: 'p2p' });
      self._cleanSignals(id);
      self._trimOut(self.isHost ? undefined : -1);
    };
    dc.onclose = function () { if (!self.closed) self._relayOnly(id); };
    dc.onmessage = function (e) {
      var msg = safeJson(e.data);
      if (msg) self.emit('message', id, msg);
    };
  };

  /** Player: offer a direct connection to the host. */
  HybridTransport.prototype._connectToHost = async function () {
    if (this.opts.relayOnly || !root.RTCPeerConnection || !this.hostId) return;
    var id = this.hostId;
    var peer = this.peers[id] = this.peers[id] || { link: 'relay' };
    var self = this;
    try {
      var pc = peer.pc = this._newPc(id);
      this._useChannel(id, pc.createDataChannel('mq', { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc, 3000);
      peer.nonce = N.newId().slice(0, 8);
      var packed = await pack({ n: peer.nonce, sdp: slimSdp(pc.localDescription.sdp) });
      chunks('o', packed, this.dirty.member);
      peer.timer = setTimeout(function () { if (peer.link !== 'p2p') self._relayOnly(id); }, P2P_TIMEOUT);
    } catch (e) {
      this._relayOnly(id);
    }
  };

  /** Host: answer a player's offer. */
  HybridTransport.prototype._answer = async function (id, packed) {
    var peer = this.peers[id];
    var self = this;
    try {
      var offer = await unpack(packed);
      // A new offer means the player reloaded: until the new channel opens,
      // messages to them go through the lobby, not into the old dead one.
      if (peer.pc) { try { peer.pc.close(); } catch (e) { /* ignore */ } }
      peer.dc = null;
      if (peer.link === 'p2p') { peer.link = 'relay'; this.emit('peer', id, { online: true, link: 'relay' }); }
      var pc = peer.pc = this._newPc(id);
      pc.ondatachannel = function (e) { self._useChannel(id, e.channel); };
      await pc.setRemoteDescription({ type: 'offer', sdp: offer.sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gathered(pc, 3000);
      var out = await pack({ n: offer.n, sdp: slimSdp(pc.localDescription.sdp) });
      chunks('a' + id, out, this.dirty.member);
      clearTimeout(peer.timer);
      peer.timer = setTimeout(function () { if (peer.link !== 'p2p') self._relayOnly(id); }, P2P_TIMEOUT);
    } catch (e) {
      this._relayOnly(id);
    }
  };

  /** Remove signalling data once it has done its job (the lobby has little room). */
  HybridTransport.prototype._cleanSignals = function (id) {
    var md = {};
    var mine = (this.lobby && (this.lobby.Members || []).filter(function (m) { return m.MemberEntity.Id === this.me; }, this)[0]) || {};
    md = mine.MemberData || {};
    var keys = this.isHost ? chunkKeys('a' + id, md) : chunkKeys('o', md);
    var self = this;
    keys.forEach(function (k) {
      delete self.dirty.member[k];
      if (self.dirty.memberDelete.indexOf(k) < 0) self.dirty.memberDelete.push(k);
    });
  };

  HybridTransport.prototype._relayOnly = function (id) {
    var peer = this.peers[id];
    if (!peer || peer.link === 'relay-only') return;
    clearTimeout(peer.timer);
    if (peer.pc) { try { peer.pc.close(); } catch (e) { /* ignore */ } }
    peer.pc = null;
    peer.dc = null;
    peer.link = 'relay-only';
    this._cleanSignals(id);
    this.emit('peer', id, { online: true, link: 'relay' });
  };

  /** A direct (WebRTC) channel to `id` is open. */
  HybridTransport.prototype.isFast = function (id) {
    var p = this.peers[id];
    return !!(p && p.dc && p.dc.readyState === 'open');
  };

  HybridTransport.prototype.send = function (to, msg) {
    if (this.closed) return;
    var self = this;
    if (!this.isHost) to = this.hostId;
    var targets = to === '*' ? Object.keys(this.peers) : [to];
    var relayTo = [];
    targets.forEach(function (id) {
      var p = self.peers[id];
      if (p && p.dc && p.dc.readyState === 'open') {
        try { p.dc.send(JSON.stringify(msg)); return; } catch (e) { /* fall through to relay */ }
      }
      relayTo.push(id);
    });
    if (!relayTo.length) return;
    if (!this.isHost) this._relay(null, msg);
    else this._relay(to === '*' && relayTo.length > 1 ? '*' : relayTo.length === 1 ? relayTo[0] : '*', msg);
  };

  HybridTransport.prototype._closed = function (reason) {
    if (this.closed) return;
    this.close(true);
    this.emit('closed', reason);
  };

  HybridTransport.prototype.close = function (silent) {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this._poll);
    clearInterval(this._flushTimer);
    clearTimeout(this._soonTimer);
    clearTimeout(this._kickTimer);
    clearTimeout(this._pubsubRetry);
    if (this._onVisible && root.document) document.removeEventListener('visibilitychange', this._onVisible);
    var self = this;
    Object.keys(this.peers).forEach(function (id) {
      var p = self.peers[id];
      clearTimeout(p.timer);
      if (p.pc) { try { p.pc.close(); } catch (e) { /* ignore */ } }
    });
    this.pf.closePubSub();
    if (!silent || this.isHost) {
      // Leave once any read or write still on its way is done: PlayFab refuses
      // calls about a lobby you have already left.
      var pf = this.pf, lobbyId = this.lobbyId;
      var busy = [this._reading, this._writingP].map(function (p) { return Promise.resolve(p).catch(function () {}); });
      Promise.all(busy).then(function () { return pf.leaveLobby(lobbyId); }).catch(function () { /* gone already */ });
    }
  };

  root.DFPlayFab = {
    PlayFab: PlayFab,
    HybridTransport: HybridTransport,
    _pack: pack,
    _unpack: unpack,
    _slimSdp: slimSdp,
    applyLobbyChanges: applyLobbyChanges,
    decodePayload: decodePayload
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DFPlayFab;
})(typeof globalThis !== 'undefined' ? globalThis : this);
