// Desvio Fatal — jogo online: criar ou entrar numa sala, a sala de espera e a
// ligação entre a sessão de rede (js/net.js) e o jogo (js/main.js).
// O mesmo sistema do Pensatempo: salas no Microsoft PlayFab, WebRTC entre o
// anfitrião e cada jogador (com o lobby como recurso, "via servidor"), e o jogo
// em lockstep — todos os dispositivos correm o mesmo jogo a partir da mesma
// semente e só viajam as escolhas dos jogadores.
import './net.js';
import './playfab.js';
import './net-config.js';
import './wake.js';
import { CHARACTERS, PALETTE, COLOR_NAMES, ICONS } from './characters.js';

const N = globalThis.DFNet;
const PF = globalThis.DFPlayFab;
const Wake = globalThis.DFWake;
const $ = (s) => document.querySelector(s);

const params = new URLSearchParams(location.search);
// ?net=loopback joga entre separadores do mesmo browser (sem PlayFab); ?net=relay não usa WebRTC
const mode = params.get('net');
const titleId = (globalThis.DF_PLAYFAB_TITLE_ID || '').trim();
// Partilhamos o title do PlayFab com o Pensatempo: o código guarda-se com este prefixo
const lobbyKey = (code) => code;

export function initOnline(ui) {
  const available = () => mode === 'loopback' || !!titleId;
  let session = null;
  let code = null;
  let roster = [];
  let started = false;
  let busy = false;
  let view = null; // 'menu' | 'lobby' | null
  let myLink = '';
  const offlineSince = {};

  // ---------------------------------------------------------------- perfil
  const profile = (() => {
    try {
      const p = JSON.parse(localStorage.getItem('desviofatal-online'));
      if (p && ui.charById(p.charId)) return { name: p.name || '', age: p.age || 12, charId: p.charId, color: p.color || ui.charById(p.charId).color };
    } catch { /* sem perfil */ }
    const c = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    return { name: '', age: 12, charId: c.id, color: c.color };
  })();
  const saveProfile = () => { try { localStorage.setItem('desviofatal-online', JSON.stringify(profile)); } catch { /* sem armazenamento */ } };
  // O nome que vai para a sala: sem nome, o da personagem
  const sentProfile = () => ({ ...profile, name: profile.name.trim() || ui.charById(profile.charId).name });

  const store = (key, value) => {
    try { value == null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* ignora */ }
  };
  const load = (key) => { try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; } };

  // ---------------------------------------------------------------- ecrãs
  function open() {
    if (session) return lobby();
    menu();
  }

  function menu(msg = '', kind = '') {
    view = 'menu';
    Wake.want('room', false);
    ui.show(`
      <div class="panel">
        <div class="progress">JOGAR ONLINE</div>
        <h2>🌐 Cada um no seu dispositivo</h2>
        <div class="meander"></div>
        <p class="muted">Cria uma sala e partilha o código. Cada jogador escolhe o seu herói no seu telemóvel ou computador; na sua vez joga, nas outras vê tudo em direto.</p>
        <button class="btn" id="create" ${available() ? '' : 'disabled'}>Criar sala</button>
        <p class="online-or">ou entra numa sala com o código</p>
        <div class="code-row">
          <input id="joinCode" class="code-input" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" aria-label="Código da sala"/>
          <button class="btn" id="join" ${available() ? '' : 'disabled'}>Entrar</button>
        </div>
        <p id="netStatus" class="online-status ${kind}">${ui.esc(available() ? msg : 'O jogo online está desligado nesta versão.')}</p>
        <button class="btn ghost" id="back">Voltar</button>
      </div>`);
    const input = $('#joinCode');
    input.oninput = () => { input.value = N.cleanCode(input.value); };
    input.onkeydown = (e) => { if (e.key === 'Enter') $('#join').click(); };
    $('#create').onclick = () => connect(true);
    $('#join').onclick = () => {
      const c = N.cleanCode(input.value);
      if (c.length !== 5) { status('O código tem 5 letras.', 'bad'); input.focus(); return; }
      connect(false, c);
    };
    $('#back').onclick = () => {
      if (cancelWait) { cancelWait(); leave(); }
      view = null;
      ui.titleScreen();
    };
  }

  function status(text, kind = '') {
    const el = $('#netStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'online-status ' + kind;
  }

  function setBusy(on) {
    busy = on;
    ['#create', '#join'].forEach((s) => { const b = $(s); if (b) b.disabled = on || !available(); });
  }

  // ---------------------------------------------------------------- ligar
  function loopbackId() {
    let id = load('df-lb-id');
    if (!id) { id = N.newId(); store('df-lb-id', id); }
    return id;
  }

  // `saved`: a estadia anterior deste separador na mesma sala ({ code, lobbyId, cs }), para voltar logo
  async function connect(create, joinCode, saved) {
    if (busy) return;
    setBusy(true);
    status('A ligar…');
    try {
      let transport;
      code = create ? N.newCode() : joinCode;
      if (mode === 'loopback') {
        transport = new N.LoopbackTransport(code, create, loopbackId());
      } else {
        const pf = new PF.PlayFab(titleId);
        await pf.login();
        const opts = { relayOnly: mode === 'relay' };
        transport = create ? await PF.HybridTransport.create(pf, lobbyKey(code), opts) : await PF.HybridTransport.join(pf, lobbyKey(code), opts, saved);
      }
      startSession(transport);
      if (!create) {
        status('À espera de resposta do anfitrião…');
        // No modo loopback, ninguém responder quer dizer que a sala não existe
        await waitForRoster(mode === 'loopback' ? 3000 : 45000, mode === 'loopback');
      }
      store('df-room', { code, host: create, net: mode, lobbyId: transport.lobbyId || null, cs: transport.connectionString || null });
      if (!started) lobby();
    } catch (e) {
      if (e && e.code === 'cancelled') return;
      console.warn('online', e);
      if (session) { session.close(); session = null; }
      store('df-room', null);
      if (view === 'menu') {
        status(e && e.code === 'notFound' ? 'Não há nenhuma sala com esse código.'
          : e && e.code === 22000 ? 'O jogo online está fechado de momento.'
            : 'Não foi possível ligar. Verifica a internet e tenta outra vez.', 'bad');
      }
    } finally {
      setBusy(false);
    }
  }

  // À espera de notícias do anfitrião depois de entrar. "Voltar" cancela.
  let cancelWait = null;
  function waitForRoster(ms, giveUp) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (giveUp) { const e = new Error('notFound'); e.code = 'notFound'; reject(e); return; }
        // Estamos na sala, mas o anfitrião não responde (o telemóvel dele pode estar a dormir)
        status('O anfitrião não está a responder… continuo à espera.', 'warn');
      }, ms);
      cancelWait = () => {
        clearTimeout(timer);
        cancelWait = null;
        const e = new Error('cancelled'); e.code = 'cancelled'; reject(e);
      };
      session.on('roster', () => { clearTimeout(timer); cancelWait = null; resolve(); });
    });
  }

  function startSession(transport) {
    started = false;
    roster = [];
    myLink = transport.isHost ? 'host' : '';
    const s = session = new N.Session({
      transport,
      profile: sentProfile(),
      newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 0,
      prepare: uniqueHeroes,
      game: {
        status: (a) => ui.game.status(a),
        apply: (a) => ui.game.apply(a),
        start(players, seed) {
          started = true;
          view = null;
          Wake.want('game', true);
          ui.game.start(players, seed);
        },
      },
    });
    ui.attach({
      get me() { return s.me; },
      get isHost() { return s.isHost; },
      get replaying() { return s.replaying; },
      request: (a) => s.request(a),
      onTurn: (n, h) => s.sendHash(n, h),
      rematch: () => s.startGame(),
      leave: () => leave(),
    });
    s.on('roster', (list) => {
      notifyChanges(roster, list);
      roster = list;
      if (view === 'lobby') updateLobby();
    });
    s.on('link', (id, info) => { myLink = info.link; if (view === 'lobby') updateLobby(); });
    s.on('replaying', (on) => ui.setReplaying(on));
    s.on('desync', () => ui.toast('Este jogo ficou diferente noutro dispositivo. Sai e volta a entrar na sala.', 'bad'));
    s.on('latency', (info) => { if (session === s) showLatency(info); });
    showLatency(s.latency());
    if (transport.on) transport.on('pubsub', () => { if (view === 'lobby') updateLobby(); });
    s.on('closed', (reason) => {
      if (session !== s) return;
      session = null;
      started = false;
      showLatency(null);
      store('df-room', null);
      Wake.want('room', false);
      Wake.want('game', false);
      if (ui.inGame()) ui.leaveGame();
      ui.attach(null);
      menu(reason === 'kicked' ? 'Saíste da sala.' : reason === 'hostLeft' || reason === 'roomGone' ? 'O anfitrião saiu: a sala fechou.' : 'Perdeu-se a ligação à sala.', 'bad');
    });
  }

  // Antes de começar: dois heróis não podem ter a mesma personagem nem a mesma cor (quem chegou primeiro fica com a sua)
  function uniqueHeroes(players) {
    const chars = new Set(), colors = new Set();
    return players.map((p) => {
      const q = { ...p };
      if (!ui.charById(q.charId) || chars.has(q.charId)) q.charId = CHARACTERS.find((c) => !chars.has(c.id)).id;
      if (!q.color || colors.has(q.color)) {
        const own = ui.charById(q.charId).color;
        q.color = !colors.has(own) ? own : PALETTE.find((c) => !colors.has(c));
      }
      q.name = String(q.name || ui.charById(q.charId).name).slice(0, 16);
      q.age = Math.max(5, Math.min(99, Math.round(+q.age) || 12));
      chars.add(q.charId);
      colors.add(q.color);
      return q;
    });
  }

  /** O indicador da ligação, em baixo: tempo de ida e volta e como vai a ligação. */
  function showLatency(info) {
    const el = $('#netBadge');
    if (!info || info.link === 'host') { el.hidden = true; return; }
    let text, kind;
    if (info.stalled) { text = 'sem resposta'; kind = 'bad'; }
    else if (info.rtt == null) { text = info.link === 'relay' ? 'via servidor' : 'a ligar…'; kind = info.link === 'relay' ? 'ok' : ''; }
    else {
      text = (info.rtt < 1000 ? info.rtt + ' ms' : (info.rtt / 1000).toFixed(1) + ' s') + (info.link === 'relay' ? ' · via servidor' : '');
      kind = info.rtt < 150 ? 'good' : info.rtt < 400 ? 'ok' : 'bad';
    }
    $('#netBadgeText').textContent = text;
    el.className = 'net-badge ' + kind;
    el.hidden = false;
  }

  /** Avisos quando alguém sai ou volta durante o jogo. */
  function notifyChanges(before, after) {
    if (!started) return;
    const was = Object.fromEntries(before.map((m) => [m.id, m]));
    for (const m of after) {
      const o = was[m.id];
      const name = (m.profile && m.profile.name) || 'Um jogador';
      if (o && o.online && !m.online) ui.toast(`${name} saiu da sala.`, 'bad');
      else if (o && !o.online && m.online) ui.toast(`${name} voltou!`, 'good');
    }
  }

  function leave() {
    Wake.want('room', false);
    Wake.want('game', false);
    showLatency(null);
    const s = session;
    session = null;
    started = false;
    view = null;
    store('df-room', null);
    ui.attach(null);
    if (s) {
      if (!s.isHost) s.transport.send('host', { t: 'leave' });
      s.close();
    }
  }

  // ---------------------------------------------------------- sala de espera
  const takenBy = (key) => {
    const me = session && session.me;
    return new Map(roster.filter((m) => m.id !== me && m.online && m.profile).map((m) => [m.profile[key], m.profile.name]));
  };

  function lobby() {
    view = 'lobby';
    // Na sala o ecrã fica ligado: um telemóvel a dormir sai da sala
    Wake.want('room', true);
    const c = ui.charById(profile.charId);
    ui.show(`
      <div class="panel lobby" style="--c:${profile.color}">
        <div class="progress">SALA</div>
        <div class="room-code" id="roomCode">${code}</div>
        <div class="row"><button class="btn ghost" id="share">Partilhar o link</button></div>
        <div class="my-hero">
          <div class="field-row">
            <div class="field"><label>O TEU NOME</label><input type="text" id="pname" maxlength="16" value="${ui.esc(profile.name)}" placeholder="${ui.esc(c.name)}" autocomplete="off"/></div>
            <div class="field age"><label>IDADE</label>
              <div class="stepper"><button id="ageMinus" aria-label="Menos um ano">−</button><input type="number" id="page" min="5" max="99" inputmode="numeric" value="${profile.age}"/><button id="agePlus" aria-label="Mais um ano">+</button></div>
            </div>
          </div>
          <p class="grade-hint" id="gradeHint">${ui.gradeLabel(profile.age)}</p>
          <div class="field"><label>PERSONAGEM E PEÇA</label>
            <div class="chars">${CHARACTERS.map((ch) => `
              <button class="char" data-id="${ch.id}">
                <span class="ico">${ICONS[ch.id]}</span>
                <span><b>${ch.name}</b><small>${ch.piece}</small></span>
                <span class="who"></span>
              </button>`).join('')}
            </div>
          </div>
          <div class="field"><label>COR DA PEÇA — <span id="cname"></span></label>
            <div class="swatches">${PALETTE.map((col) => `<button class="swatch" data-c="${col}" style="--c:${col}" aria-label="${COLOR_NAMES[col]}"></button>`).join('')}</div>
          </div>
        </div>
        <h3>Na sala</h3>
        <ul class="lobby-list" id="roster"></ul>
        <p class="muted" id="lobbyStatus"></p>
        <div class="row">
          <button class="btn" id="startRoom" hidden>Começar</button>
          <button class="btn ghost" id="leaveRoom">Sair da sala</button>
        </div>
      </div>`);
    const send = () => { saveProfile(); if (session) session.setProfile(sentProfile()); };
    let nameTimer = 0;
    $('#pname').oninput = (e) => {
      profile.name = e.target.value;
      clearTimeout(nameTimer);
      nameTimer = setTimeout(send, 400);
    };
    const setAge = (v) => {
      profile.age = Math.max(5, Math.min(99, Math.round(+v) || 12));
      $('#page').value = profile.age;
      $('#gradeHint').textContent = ui.gradeLabel(profile.age);
      send();
    };
    $('#page').onchange = (e) => setAge(e.target.value);
    $('#ageMinus').onclick = () => setAge(profile.age - 1);
    $('#agePlus').onclick = () => setAge(profile.age + 1);
    document.querySelectorAll('.lobby .char').forEach((b) => b.onclick = () => {
      if (b.classList.contains('taken')) return;
      profile.charId = b.dataset.id;
      const own = ui.charById(profile.charId).color;
      if (!takenBy('color').has(own)) profile.color = own;
      send();
      updateLobby();
    });
    document.querySelectorAll('.lobby .swatch').forEach((b) => b.onclick = () => {
      if (b.classList.contains('taken')) return;
      profile.color = b.dataset.c;
      send();
      updateLobby();
    });
    $('#share').onclick = shareLink;
    $('#startRoom').onclick = () => { if (session && session.isHost) session.startGame(); };
    $('#leaveRoom').onclick = () => { leave(); ui.titleScreen(); };
    updateLobby();
  }

  const linkLabel = (link) => (link === 'p2p' ? 'direto' : link === 'relay' ? 'via servidor' : link === 'local' || link === 'host' || !link ? '' : 'a ligar…');

  function updateLobby() {
    if (!session || view !== 'lobby') return;
    const me = session.me;
    // Quem chegou depois escolhe outra personagem ou cor, se as suas já estiverem ocupadas
    const myIndex = roster.findIndex((m) => m.id === me);
    const before = roster.filter((m, j) => j < myIndex && m.online && m.profile);
    let changed = false;
    if (before.some((m) => m.profile.charId === profile.charId)) {
      const used = new Set(before.map((m) => m.profile.charId));
      const free = CHARACTERS.find((c) => !used.has(c.id));
      if (free) { profile.charId = free.id; changed = true; }
    }
    if (before.some((m) => m.profile.color === profile.color)) {
      const used = new Set(before.map((m) => m.profile.color));
      const own = ui.charById(profile.charId).color;
      const free = !used.has(own) ? own : PALETTE.find((c) => !used.has(c));
      if (free) { profile.color = free; changed = true; }
    }
    if (changed) { saveProfile(); session.setProfile(sentProfile()); }

    const chars = takenBy('charId'), colors = takenBy('color');
    document.querySelector('.lobby').style.setProperty('--c', profile.color);
    document.querySelectorAll('.lobby .char').forEach((b) => {
      const on = b.dataset.id === profile.charId;
      b.classList.toggle('on', on);
      b.classList.toggle('taken', chars.has(b.dataset.id));
      b.style.setProperty('--c', on ? profile.color : ui.charById(b.dataset.id).color);
      b.querySelector('.who').textContent = chars.get(b.dataset.id) || '';
    });
    document.querySelectorAll('.lobby .swatch').forEach((b) => {
      b.classList.toggle('on', b.dataset.c === profile.color);
      b.classList.toggle('taken', colors.has(b.dataset.c));
    });
    $('#cname').textContent = COLOR_NAMES[profile.color] || '';
    $('#pname').placeholder = ui.charById(profile.charId).name;

    $('#roster').innerHTML = roster.map((m, i) => {
      const p = m.profile || { charId: 'teseu', color: '#999', name: '' };
      const isMe = m.id === me;
      const ch = ui.charById(p.charId) || CHARACTERS[0];
      const link = isMe ? (session.isHost ? '' : linkLabel(myLink)) : session.isHost ? linkLabel(m.link) : '';
      return `<li class="${m.online ? '' : 'offline'} ${isMe ? 'me' : ''}" style="--c:${p.color}">
        <span class="ico">${ICONS[ch.id]}</span>
        <span class="nm">${ui.esc(p.name || 'Jogador ' + (i + 1))}${isMe ? ' <em>(tu)</em>' : ''}<small>${ch.name} · ${p.age} anos</small></span>
        ${i === 0 ? '<span class="badge">ANFITRIÃO</span>' : ''}
        ${i >= N.MAX_PLAYERS ? '<span class="badge">A VER</span>' : ''}
        ${link ? `<span class="lk">${link}</span>` : ''}
        ${m.online ? '' : '<span class="lk">saiu</span>'}
      </li>`;
    }).join('');
    const count = roster.filter((m) => m.online).length;
    const btn = $('#startRoom');
    btn.hidden = !session.isHost;
    btn.disabled = count < 1;
    // Sozinho na sala, o anfitrião pode jogar contra o Minotauro
    btn.textContent = count <= 1 ? 'Começar sozinho contra o Minotauro' : `Começar (${Math.min(count, N.MAX_PLAYERS)} heróis)`;
    // Anfitrião sem PubSub: o PlayFab não mostra a sala, por isso o código sozinho não a encontra
    const hidden = session.isHost && session.transport.pubsubOk === false;
    $('#lobbyStatus').textContent = hidden ? 'A sala pode não aparecer pelo código: partilha o link.'
      : session.isHost ? (count < 2 ? `Partilha o código ${code} com os outros jogadores, ou começa sozinho.` : `Até ${N.MAX_PLAYERS} heróis; quem entrar a mais fica a ver.`)
        : 'À espera que o anfitrião comece…';
  }

  function shareLink() {
    // O link leva também a ligação ao lobby, para entrar mesmo quando a sala não aparece pelo código
    const cs = session && session.transport && session.transport.connectionString;
    const url = location.origin + location.pathname + '?join=' + code + (cs ? '&cs=' + encodeURIComponent(cs) : '') + (mode ? '&net=' + mode : '');
    const text = `Vem jogar Desvio Fatal comigo! Sala ${code}`;
    if (navigator.share) navigator.share({ title: 'Desvio Fatal', text, url }).catch(() => { /* cancelado */ });
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => ui.toast('Link copiado!', 'good'), () => ui.toast(url));
    else ui.toast(url);
  }

  // ------------------------------------------ anfitrião: joga por quem caiu
  // Se o dispositivo de um herói sair a meio, o anfitrião passa-lhe a vez
  // (ao fim de 5 s), para o jogo não ficar parado à espera.
  let standInKey = '';
  function standIn() {
    if (!session || !session.isHost || !started || session.replaying) return;
    const online = Object.fromEntries(roster.map((m) => [m.id, m.online]));
    online[session.me] = true;
    const now = Date.now();
    const gone = (owner) => {
      if (online[owner]) { delete offlineSince[owner]; return false; }
      offlineSince[owner] = offlineSince[owner] || now;
      return now - offlineSince[owner] > 5000;
    };
    const a = ui.standInFor(gone);
    if (!a) return;
    const key = `${a.n}|${a.type}`;
    if (key === standInKey) return;
    standInKey = key;
    session.request(a);
  }
  setInterval(standIn, 1000);

  // Ao sair da página, avisa a sala. Um jogador que só recarrega volta logo (sessionStorage); o anfitrião não.
  window.addEventListener('pagehide', () => {
    if (!session) return;
    if (session.isHost) store('df-room', null);
    else session.transport.send('host', { t: 'leave' });
    session.close();
  });

  // Um link de partilha (?join=CODE) ou recarregar a página a meio de um jogo
  function autoJoin() {
    const join = N.cleanCode(params.get('join'));
    let again = load('df-room');
    if (again && again.host) { store('df-room', null); again = null; }
    if (!available() || !(join.length === 5 || (again && again.code))) return;
    const target = join.length === 5 ? join : again.code;
    menu();
    $('#joinCode').value = target;
    const cs = params.get('cs');
    const saved = again && again.code === target ? again : cs && join === target ? { code: target, cs } : null;
    connect(false, target, saved);
  }

  // Para os testes automáticos
  globalThis.DFOnline = { get session() { return session; }, get code() { return code; }, get roster() { return roster; } };

  return { available, open, autoJoin };
}
