/* Desvio Fatal — o ranking mundial: vitórias enviadas para um leaderboard PlayFab.
 *
 * Enviar é opcional: depois de uma vitória, o dispositivo do vencedor mostra um
 * botão e nada sai do dispositivo sem ele ser carregado. Cada nome em cada
 * dispositivo é uma conta PlayFab anónima, por isso o ranking guarda o melhor
 * resultado de cada jogador uma só vez.
 *
 * Leaderboard (PlayFab Game Manager → Leaderboards): "wins", entidades
 * title_player_account, colunas "rounds" (Ascending) e "time" (Ascending, em
 * segundos, desempate). Nome, herói, cor e nº de jogadores vão nos metadados.
 */
import './playfab.js';
import './net-config.js';

const LEADERBOARD = 'wins';
const NAME_MAX = 16;
const store = (() => { try { return globalThis.localStorage; } catch { return null; } })();

const titleId = () => String(globalThis.DF_PLAYFAB_TITLE_ID || '').trim();
export const available = () => !!titleId() && typeof fetch === 'function' && !!globalThis.DFPlayFab;

function deviceId() {
  let id = store && store.getItem('df-device');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    try { store && store.setItem('df-device', id); } catch { /* não fica guardado */ }
  }
  return id;
}

/** Impressão digital curta e estável de um nome (FNV-1a), para o nome não ir no id da conta. */
export function nameKey(name) {
  const s = String(name || '').trim().toLowerCase();
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16);
}

const count = (v, max) => (typeof v === 'number' && v >= 0 && v <= max ? Math.round(v) : null);

export function encodeMeta(e) {
  return JSON.stringify({ n: String(e.name || '').trim().slice(0, NAME_MAX), h: e.charId, c: e.color, p: e.players });
}

/** Dos metadados para algo seguro de mostrar: o que for estranho é descartado. O nome continua texto simples (a página escapa-o). */
export function decodeMeta(s, charIds) {
  let m = {};
  try { m = JSON.parse(s || '{}') || {}; } catch { m = {}; }
  return {
    name: typeof m.n === 'string' ? m.n.slice(0, NAME_MAX) : '',
    charId: charIds && charIds.includes(m.h) ? m.h : null,
    color: /^#[0-9a-f]{6}$/i.test(m.c) ? m.c : '#888888',
    players: count(m.p, 7) || null,
  };
}

/** Menos rondas é melhor; com as mesmas rondas, menos tempo. */
export const better = (a, b) => !b || a.rounds < b.rounds || (a.rounds === b.rounds && a.time < b.time);

function bests() {
  try { return JSON.parse((store && store.getItem('df-world-best')) || '{}') || {}; } catch { return {}; }
}
export const bestFor = (name) => bests()[nameKey(name)] || null;
function setBest(name, r) {
  const b = bests();
  b[nameKey(name)] = { rounds: r.rounds, time: r.time };
  try { store && store.setItem('df-world-best', JSON.stringify(b)); } catch { /* não fica guardado */ }
}

function wrap(err) {
  const e = new Error((err && err.message) || 'ranking');
  e.code = err && (err.code === 1567 || /leaderboard.*not.*found/i.test(err.message || '')) ? 'notSetUp'
    : err && (err.code === 1082 || /APINotEnabledForGameClientAccess/i.test(err.message || '')) ? 'notEnabled'
      : 'failed';
  return e;
}

async function login(customId) {
  const pf = new globalThis.DFPlayFab.PlayFab(titleId());
  const data = await pf.call('/Client/LoginWithCustomID', { TitleId: titleId(), CustomId: customId, CreateAccount: true });
  pf.token = data.EntityToken.EntityToken;
  pf.entity = data.EntityToken.Entity;
  return pf;
}

/**
 * Envia uma vitória. `entry`: { name, charId, color, players, rounds, time }.
 * Resolve { sent: true, rank, entityId } ou { sent: false, best } se este nome já tem
 * aqui um resultado melhor. Rejeita com code 'notSetUp', 'notEnabled' ou 'failed'.
 */
export async function submit(entry) {
  const best = bestFor(entry.name);
  if (!better(entry, best)) return { sent: false, best };
  let pf;
  try {
    pf = await login('df-w-' + deviceId() + '-' + nameKey(entry.name));
    await pf.call('/Leaderboard/UpdateLeaderboardEntries', {
      LeaderboardName: LEADERBOARD,
      Entries: [{ EntityId: pf.entity.Id, Scores: [String(entry.rounds), String(entry.time)], Metadata: encodeMeta(entry) }],
    });
  } catch (err) { throw wrap(err); }
  setBest(entry.name, entry);
  cache = null;
  let rank = null;
  try {
    const r = await pf.call('/Leaderboard/GetLeaderboardAroundEntity', {
      LeaderboardName: LEADERBOARD, Entity: { Id: pf.entity.Id, Type: pf.entity.Type }, MaxSurroundingEntries: 1,
    });
    const mine = (r.Rankings || []).find((x) => x.Entity && x.Entity.Id === pf.entity.Id);
    rank = mine ? mine.Rank : null;
  } catch { /* enviado; só não se mostra a posição */ }
  return { sent: true, rank, entityId: pf.entity.Id };
}

let cache = null;
/** As `n` melhores entradas: [{ rank, entityId, rounds, time, name, charId, color, players }]. Guardado durante um minuto. */
export async function top(n, charIds) {
  if (cache && Date.now() - cache.at < 60000 && cache.n >= n) return cache.list.slice(0, n);
  let r;
  try {
    const pf = await login('df-w-' + deviceId());
    r = await pf.call('/Leaderboard/GetLeaderboard', { LeaderboardName: LEADERBOARD, StartingPosition: 1, PageSize: n });
  } catch (err) { throw wrap(err); }
  const list = (r.Rankings || []).map((x) => {
    const s = x.Scores || [];
    return { rank: x.Rank, entityId: x.Entity && x.Entity.Id, rounds: +s[0] || 0, time: +s[1] || 0, ...decodeMeta(x.Metadata, charIds) };
  });
  cache = { at: Date.now(), n, list };
  return list;
}
