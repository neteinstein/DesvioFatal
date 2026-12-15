/* Desvio Fatal — online play: session protocol and transports.
 *
 * Lockstep: every device runs the same game from the same seed. Players'
 * choices ("actions") go to the host, which numbers them and sends them to
 * every device; each device applies them in order. The host is the only
 * authority on that order, so all devices see the same game.
 *
 * Messages (JSON):
 *   client → host  hello{profile, have}  profile{profile}  req{rid, a}  need{from}  hash{n, h}
 *   host → client  roster{list, started}  act{seq, a, r?}  acts{list}  desync{n}  kicked{}
 *   both ways      ping{ts}  pong{ts}   (round-trip time, only over direct links)
 *
 * A transport moves messages between devices:
 *   .me .isHost .send(to, msg) .on(event, fn) .close()   optional .isFast(id): a direct link
 *   events: message(from, msg) · peer(id, { online, link }) · closed(reason)
 * - LoopbackTransport: BroadcastChannel, for tests and several tabs on one computer.
 * - HybridTransport (js/playfab.js + WebRTC): PlayFab lobby for the room,
 *   WebRTC data channels for the traffic, lobby data as the fallback relay.
 */
(function (root) {
  'use strict';

  // ------------------------------------------------------------- helpers
  function Emitter() { this._h = {}; }
  Emitter.prototype.on = function (ev, fn) { (this._h[ev] = this._h[ev] || []).push(fn); return this; };
  Emitter.prototype.emit = function (ev) {
    var args = Array.prototype.slice.call(arguments, 1);
    (this._h[ev] || []).slice().forEach(function (fn) { fn.apply(null, args); });
  };

  var CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  function newCode(rand) {
    rand = rand || Math.random;
    var s = '';
    for (var i = 0; i < 5; i++) s += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
    return s;
  }
  function cleanCode(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
  }
  function newId() {
    var s = '';
    for (var i = 0; i < 16; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s;
  }

  // How many actions go in one "acts" message (keeps relayed messages small).
  var BATCH = 12;
  // Players in one game (one hero per vertex of the board); anyone else in the room watches.
  var MAX_PLAYERS = 7;
  // Round-trip probes: how often, and when a quiet direct link counts as stalled.
  var PING_EVERY = 2000;
  var STALL_AFTER = 6000;

  // ------------------------------------------------------------- session
  /**
   * @param o.transport  a transport (see above)
   * @param o.profile    this device's player { name, avatar, color, level }
   * @param o.game       { status(a) → 'ready'|'wait'|'stale', apply(a), start(players, seed), hash() }
   * @param o.newSeed    () → number
   * @param o.prepare    optional (players) → players: makes heroes and colours unique before a start
   * @param o.timers     optional { setInterval, clearInterval, now } (tests)
   */
  function Session(o) {
    Emitter.call(this);
    var self = this;
    this.transport = o.transport;
    this.me = o.transport.me;
    this.isHost = !!o.transport.isHost;
    this.profile = o.profile;
    this.game = o.game;
    this.newSeed = o.newSeed;
    this.prepare = o.prepare || function (players) { return players; };
    this.timers = o.timers || { setInterval: setInterval.bind(root), clearInterval: clearInterval.bind(root), now: Date.now };
    this.started = false;
    this.players = null;      // players of the current game (with owner ids)
    this.queue = [];          // actions waiting to be applied, in order
    this.replaying = false;
    this.closed = false;
    // Host
    this.log = [];            // [{ seq, a }] since the current game started
    this.base = 0;            // seq of the current game's start action
    this.seq = 0;             // next seq to hand out
    this.members = {};        // id → { id, profile, online, link, rids:{} }
    this.order = [];          // member ids in joining order
    this.hashes = {};         // turn → host hash
    this.theirHashes = {};    // turn → { playerId: hash } that came before the host's
    this.hashStats = { checked: 0, mismatched: 0 };
    // Client
    this.next = 0;            // next seq this device expects
    this.buffer = {};         // seq → a (arrived early)
    this.rid = 0;
    // Request ids are unique per page load, so a player who reloads isn't
    // mistaken for a repeat of their earlier requests.
    this.ridPrefix = newId().slice(0, 6) + ':';
    this.gapSince = 0;
    // Connection quality (see latency()).
    this.sentRids = {};       // client: rid → when it was sent (until its act comes back)
    this.rtt = null;          // client: smoothed round trip to the host, ms
    this.lastHeard = this.timers.now();
    this.lastPing = 0;

    if (this.isHost) this._addMember(this.me, this.profile, true, 'host');

    this.transport.on('message', function (from, msg) { if (!self.closed) self._onMessage(from, msg); });
    this.transport.on('peer', function (id, info) { if (!self.closed) self._onPeer(id, info); });
    this.transport.on('closed', function (reason) { if (!self.closed) { self.close(); self.emit('closed', reason); } });

    this._pumpId = this.timers.setInterval(function () { self.pump(); self._checkGap(); self._ping(); }, 60);
    if (!this.isHost) this._hello();
  }
  Session.prototype = Object.create(Emitter.prototype);

  Session.prototype._hello = function () {
    this.transport.send('host', { t: 'hello', profile: this.profile, have: this.next });
  };

  /** Send a player action (from this device) to the host. */
  Session.prototype.request = function (a) {
    if (this.closed) return;
    var rid = this.ridPrefix + (++this.rid);
    if (this.isHost) this._hostReq(this.me, rid, a);
    else {
      this.sentRids[rid] = this.timers.now();
      this.transport.send('host', { t: 'req', rid: rid, a: a });
    }
  };

  /** Is the link to `id` direct (WebRTC, or tabs on one computer)? Pings only go over those. */
  Session.prototype._fast = function (id) {
    return !this.transport.isFast || !!this.transport.isFast(id);
  };

  Session.prototype._ping = function () {
    var now = this.timers.now();
    if (this.closed || now - this.lastPing < PING_EVERY) return;
    this.lastPing = now;
    var self = this;
    // Requests whose action never came back (refused as stale): stop timing them.
    for (var rid in this.sentRids) if (now - this.sentRids[rid] > 60000) delete this.sentRids[rid];
    if (this.isHost) {
      this.order.forEach(function (id) {
        if (id !== self.me && self.members[id].online && self._fast(id)) self.transport.send(id, { t: 'ping', ts: now });
      });
    } else if (this._fast(this.transport.hostId || 'host')) {
      this.transport.send('host', { t: 'ping', ts: now });
    }
    this.emit('latency', this.latency());
  };

  /** Fold a new round-trip sample into a smoothed value (quick to rise, slower to fall). */
  function smooth(old, ms) {
    if (old == null) return ms;
    return Math.round(ms > old ? old * 0.5 + ms * 0.5 : old * 0.75 + ms * 0.25);
  }

  Session.prototype._sample = function (from, ms) {
    if (!(ms >= 0) || ms > 60000) return;
    if (this.isHost) {
      var m = this.members[from];
      if (m) m.rtt = smooth(m.rtt, ms);
    } else {
      this.rtt = smooth(this.rtt, ms);
    }
    this.emit('latency', this.latency());
  };

  /**
   * How this device's connection is doing:
   *   { rtt, link: 'host'|'p2p'|'relay', stalled }
   * Player: round trip to the host. Host: the slowest of the players' links.
   */
  Session.prototype.latency = function () {
    var now = this.timers.now();
    var self = this;
    if (this.isHost) {
      var worst = null, relay = false, stalled = false, any = false;
      this.order.forEach(function (id) {
        var m = self.members[id];
        if (id === self.me || !m.online) return;
        any = true;
        if (!self._fast(id)) { relay = true; return; }
        if (m.rtt != null && (worst == null || m.rtt > worst)) worst = m.rtt;
        if (now - (m.heard || now) > STALL_AFTER) stalled = true;
      });
      return { rtt: worst, link: !any ? 'host' : relay ? 'relay' : 'p2p', stalled: stalled };
    }
    var fast = this._fast(this.transport.hostId || 'host');
    return { rtt: this.rtt, link: fast ? 'p2p' : 'relay', stalled: fast && now - this.lastHeard > STALL_AFTER };
  };

  /** Pause or resume the game for everyone in the room. */
  Session.prototype.pause = function (on) {
    if (this.isHost) this._pauseAll(!!on, this.me);
    else this.transport.send('host', { t: 'pause', on: !!on });
  };

  Session.prototype._pauseAll = function (on, by) {
    this.transport.send('*', { t: 'pause', on: on, by: by });
    if (by !== this.me) this.emit('pause', on, by);
  };

  Session.prototype.setProfile = function (profile) {
    this.profile = profile;
    if (this.isHost) { this.members[this.me].profile = profile; this._sendRoster(); }
    else this.transport.send('host', { t: 'profile', profile: profile });
  };

  /** Host: start a game with everyone in the room (also used for rematches). */
  Session.prototype.startGame = function (players) {
    if (!this.isHost) return;
    var self = this;
    if (!players) {
      players = this.order.filter(function (id) { return self.members[id].online && !self.members[id].kicked; }).slice(0, MAX_PLAYERS).map(function (id) {
        var p = self.members[id].profile || {}, q = {};
        for (var k in p) q[k] = p[k];
        q.owner = id;
        return q;
      });
    }
    this._hostSequence({ type: 'start', seed: this.newSeed(), players: this.prepare(players) }, this.me, 0);
  };

  Session.prototype.onlineCount = function () {
    var self = this;
    return this.order.filter(function (id) { return self.members[id].online; }).length;
  };

  Session.prototype.roster = function () {
    var self = this;
    return this.order.map(function (id) {
      var m = self.members[id];
      var r = { id: id, profile: m.profile, online: m.online, link: m.link };
      if (m.kicked) r.kicked = true;
      return r;
    });
  };

  Session.prototype.sendHash = function (n, h) {
    if (this.isHost) {
      this.hashes[n] = h;
      var early = this.theirHashes[n] || {};
      delete this.theirHashes[n];
      for (var id in early) this._compareHash(id, n, early[id]);
    } else if (!this.replaying) {
      this.transport.send('host', { t: 'hash', n: n, h: h });
    }
  };

  /** Host: take a device out of the game. Its choices are ignored from now on and it is sent away. */
  Session.prototype.kick = function (id) {
    var m = this.members[id];
    if (!this.isHost || !m || id === this.me || m.kicked) return;
    m.kicked = true;
    this.transport.send(id, { t: 'kicked' });
    this._sendRoster();
  };

  Session.prototype.close = function () {
    if (this.closed) return;
    this.closed = true;
    this.timers.clearInterval(this._pumpId);
    try { this.transport.close(); } catch (e) { /* ignore */ }
  };

  // ---- host side
  Session.prototype._addMember = function (id, profile, online, link) {
    var m = this.members[id];
    if (!m) {
      m = this.members[id] = { id: id, profile: profile || null, online: online, link: link || '', rids: {} };
      this.order.push(id);
    } else {
      if (profile) m.profile = profile;
      m.online = online;
      if (link) m.link = link;
    }
    return m;
  };

  Session.prototype._sendRoster = function () {
    var msg = { t: 'roster', list: this.roster(), started: this.started };
    this.transport.send('*', msg);
    this.emit('roster', msg.list, this.started);
  };

  Session.prototype._onPeer = function (id, info) {
    if (this.isHost) {
      if (id === this.me) return;
      var m = this._addMember(id, null, info.online !== false, info.link);
      if (info.online === false) m.online = false;
      this._sendRoster();
    } else {
      this.emit('link', id, info);
    }
  };

  Session.prototype._hostReq = function (from, rid, a) {
    var m = this.members[from];
    if (!m || !a || typeof a.type !== 'string') return;
    if (m.kicked && from !== this.me) return;
    if (rid) {
      if (m.rids[rid]) return; // already handled (it came twice)
      m.rids[rid] = true;
    }
    if (a.type === 'start') return; // only the host starts games
    if (!this.started || !this.players) return;
    var pl = this.players[a.p];
    // A player's choices can only come from that player's device. The host
    // may also act for a player whose device stopped answering.
    if (a.p != null && (!pl || (pl.owner !== from && from !== this.me))) return;
    this._hostSequence(a, from, rid);
  };

  Session.prototype._hostSequence = function (a, from, rid) {
    var seq = this.seq++;
    if (a.type === 'start') {
      this.log = [];
      this.base = seq;
      this.hashes = {};
      this.theirHashes = {};
    }
    this.log.push({ seq: seq, a: a });
    // The request id goes back with the action, so its sender can time the round trip.
    var msg = { t: 'act', seq: seq, a: a };
    if (rid && from !== this.me) msg.r = rid;
    this.transport.send('*', msg);
    this._deliver(seq, a);
  };

  /** Host: does a player's fingerprint for turn n match the host's? */
  Session.prototype._compareHash = function (from, n, h) {
    var key = from + '#' + n;
    if (this.hashes[key]) return; // each turn is checked once per player
    this.hashes[key] = true;
    this.hashStats.checked++;
    if (this.hashes[n] === h) return;
    this.hashStats.mismatched++;
    this.emit('desync', from, n);
    this.transport.send(from, { t: 'desync', n: n });
  };

  Session.prototype._sendLog = function (to, from) {
    var start = Math.max(from || 0, this.base);
    var items = this.log.filter(function (e) { return e.seq >= start; });
    for (var i = 0; i < items.length; i += BATCH) {
      this.transport.send(to, { t: 'acts', upto: this.seq, list: items.slice(i, i + BATCH).map(function (e) { return [e.seq, e.a]; }) });
    }
  };

  // ---- both sides
  Session.prototype._onMessage = function (from, msg) {
    if (!msg || typeof msg.t !== 'string') return;
    if (msg.t === 'ping') { this.transport.send(this.isHost ? from : 'host', { t: 'pong', ts: msg.ts }); }
    if (this.isHost) {
      var m = this.members[from];
      if (m) m.heard = this.timers.now();
      // A device that was sent away only gets told so again (it may not have heard).
      if (m && m.kicked && msg.t !== 'leave') { if (msg.t !== 'pong') this.transport.send(from, { t: 'kicked' }); return; }
      switch (msg.t) {
        case 'pong':
          this._sample(from, this.timers.now() - msg.ts);
          break;
        case 'hello':
          m = this._addMember(from, msg.profile, true, (m && m.link) || '');
          this._sendRoster();
          if (this.started) this._sendLog(from, msg.have);
          break;
        case 'profile':
          if (m) { m.profile = msg.profile; this._sendRoster(); }
          break;
        case 'req':
          this._hostReq(from, msg.rid, msg.a);
          break;
        case 'need':
          this._sendLog(from, msg.from);
          break;
        case 'pause':
          this._pauseAll(!!msg.on, from);
          break;
        case 'hash':
          if (this.hashes[msg.n] != null) this._compareHash(from, msg.n, msg.h);
          else (this.theirHashes[msg.n] = this.theirHashes[msg.n] || {})[from] = msg.h;
          break;
        case 'leave':
          if (m) { m.online = false; this._sendRoster(); }
          break;
      }
      return;
    }
    // Client
    this.lastHeard = this.timers.now();
    switch (msg.t) {
      case 'pong':
        this._sample(from, this.timers.now() - msg.ts);
        break;
      case 'roster':
        this.emit('roster', msg.list, msg.started);
        // The game has started but its start never reached us: ask for the moves.
        if (msg.started && !this.started && this.timers.now() - (this._askedAt || 0) > 3000) {
          this._askedAt = this.timers.now();
          this.transport.send('host', { t: 'need', from: this.next });
        }
        break;
      case 'act':
        if (msg.r && this.sentRids[msg.r] != null) {
          // Our own action came back: over the relay, that round trip is the lag players feel.
          var took = this.timers.now() - this.sentRids[msg.r];
          delete this.sentRids[msg.r];
          if (!this._fast(this.transport.hostId || 'host')) this._sample(from, took);
        }
        this._receive(msg.seq, msg.a);
        break;
      case 'acts':
        // Far behind (joined mid-game or came back): fast-forward to the present.
        if (msg.upto - Math.max(this.next, msg.list.length ? msg.list[0][0] : 0) > 2) {
          this.replayUpto = Math.max(this.replayUpto || 0, msg.upto);
          this._setReplaying(true);
        }
        for (var i = 0; i < msg.list.length; i++) this._receive(msg.list[i][0], msg.list[i][1]);
        break;
      case 'desync':
        this.emit('desync', this.me, msg.n);
        break;
      case 'kicked':
        this.close();
        this.emit('closed', 'kicked');
        break;
      case 'pause':
        if (msg.by !== this.me) this.emit('pause', !!msg.on, msg.by);
        break;
    }
  };

  Session.prototype._receive = function (seq, a) {
    if (typeof seq !== 'number' || seq < this.next) return; // seen it already
    if (a && a.type === 'start' && seq > this.next) {
      // Joined (or came back) mid-way: everything before this game's start is history.
      this.next = seq;
      this.buffer = {};
    }
    this.buffer[seq] = a;
    while (Object.prototype.hasOwnProperty.call(this.buffer, this.next)) {
      var n = this.next++;
      var x = this.buffer[n];
      delete this.buffer[n];
      this._deliver(n, x);
    }
    this.gapSince = Object.keys(this.buffer).length ? (this.gapSince || this.timers.now()) : 0;
  };

  Session.prototype._checkGap = function () {
    if (this.isHost || !this.gapSince) return;
    if (this.timers.now() - this.gapSince > 1500) {
      this.gapSince = this.timers.now();
      this.transport.send('host', { t: 'need', from: this.next });
    }
  };

  Session.prototype._deliver = function (seq, a) {
    if (a.type === 'start') {
      this.started = true;
      this.players = a.players;
      this.queue = [];
    }
    this.queue.push(a);
    this.pump();
  };

  Session.prototype._setReplaying = function (on) {
    if (this.replaying === on) return;
    this.replaying = on;
    this.emit('replaying', on);
  };

  /** Apply queued actions as far as the game is ready for them. */
  Session.prototype.pump = function () {
    if (this._pumping) return;
    this._pumping = true;
    try {
      while (this.queue.length) {
        var a = this.queue[0];
        if (a.type === 'start') {
          this.queue.shift();
          this.game.start(a.players, a.seed);
          continue;
        }
        var st = this.game.status(a);
        if (st === 'wait') break;
        this.queue.shift();
        if (st === 'ready') this.game.apply(a);
      }
      if (this.replaying && !this.queue.length && this.next >= (this.replayUpto || 0)) this._setReplaying(false);
    } finally {
      this._pumping = false;
    }
  };

  // ------------------------------------------------------ loopback transport
  /** Rooms on one computer, through BroadcastChannel (tests and multi-tab play). */
  function LoopbackTransport(code, isHost, me) {
    Emitter.call(this);
    var self = this;
    this.me = me || newId();
    this.isHost = isHost;
    this.code = code;
    this.hostId = isHost ? this.me : null;
    this.known = {};
    this.ch = new root.BroadcastChannel('df-room-' + code);
    this.ch.onmessage = function (e) { self._in(e.data); };
    if (isHost) {
      // Answer "is anyone hosting CODE?" so joiners know the room exists.
      this._post({ to: '*', ping: true });
    }
  }
  LoopbackTransport.prototype = Object.create(Emitter.prototype);
  LoopbackTransport.prototype._post = function (env) {
    env.from = this.me;
    env.host = this.isHost;
    try { this.ch.postMessage(env); } catch (e) { /* closed */ }
  };
  LoopbackTransport.prototype._in = function (env) {
    if (!env || env.from === this.me) return;
    if (this.isHost) {
      if (env.host) return; // another host with the same code
      if (env.to !== this.me && env.to !== 'host' && env.to !== '*') return;
      if (env.bye) { delete this.known[env.from]; this.emit('peer', env.from, { online: false, link: 'local' }); return; }
      if (!this.known[env.from]) { this.known[env.from] = true; this.emit('peer', env.from, { online: true, link: 'local' }); }
      if (env.msg) this.emit('message', env.from, env.msg);
    } else {
      if (!env.host) return;
      if (env.bye) { if (env.from === this.hostId) this.emit('closed', 'hostLeft'); return; }
      if (env.to !== this.me && env.to !== '*') return;
      if (!this.hostId) { this.hostId = env.from; this.emit('peer', env.from, { online: true, link: 'local' }); }
      if (env.from !== this.hostId) return;
      if (env.msg) this.emit('message', env.from, env.msg);
    }
  };
  LoopbackTransport.prototype.send = function (to, msg) {
    this._post({ to: to === 'host' ? (this.hostId || 'host') : to, msg: msg });
  };
  LoopbackTransport.prototype.close = function () {
    this._post({ to: '*', bye: true });
    try { this.ch.close(); } catch (e) { /* ignore */ }
  };

  root.DFNet = {
    Session: Session,
    LoopbackTransport: LoopbackTransport,
    Emitter: Emitter,
    newCode: newCode,
    cleanCode: cleanCode,
    newId: newId,
    BATCH: BATCH,
    MAX_PLAYERS: MAX_PLAYERS,
    PING_EVERY: PING_EVERY,
    STALL_AFTER: STALL_AFTER
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DFNet;
})(typeof globalThis !== 'undefined' ? globalThis : this);
