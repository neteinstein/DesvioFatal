#!/bin/bash
# Plays the real game in headless Chromium (driver.mjs) and captures every screen and 3D frame the launch video
# uses into work/shots/. Two sessions: a 1920×1080 window for the full-bleed hook and title, and a 412×892 phone for
# the gameplay. The page clock is paused and Math.random is seeded, so every run captures the same frames.
#
#   docs/brag/capture.sh            both sessions
#   docs/brag/capture.sh wide|phone one of them
#
# The game itself is never changed. A few moments are staged through the game's own ?debug handle (window.__df):
# the hook puts a hero two squares from a corner with the Minotaur waiting round it, the questions scene gives the
# heroes a few points first (so the powers are in reach), and the finale takes the hero to three squares from the
# centre. Everything on screen is still the game drawing its own state.
set -e
cd "$(dirname "$0")"
mkdir -p work/shots

D() { local out; out=$(curl -s "localhost:$PORT" -d "$1"); case "$out" in ERR*) echo "$out" >&2; exit 1;; esac; echo "$out"; }
start() {
  rm -f "work/driver-$1.log"
  PORT=$1 node driver.mjs "$2" > "work/driver-$1.log" 2>&1 &
  for _ in $(seq 60); do grep -q ready "work/driver-$1.log" 2>/dev/null && return; sleep 0.5; done
  cat "work/driver-$1.log"; exit 1
}
stop() { curl -s "localhost:$PORT" -d '{"quit":1}' > /dev/null || true; }
trap stop EXIT
name() { echo "{\"eval\":\"(() => { const i = document.querySelector('#pname'); i.value = '$1'; i.dispatchEvent(new Event('input')); return i.value; })()\"}"; }
# Which way leads to the centre: 0 ahead, 1 right, 2 behind, 3 left (and the steps left).
NEXT='{"eval":"(() => { const g = __df.game, p = g.current, b = g.board, d = g.distCenter; for (let k = 0; k < 4; k++) if (b.canMove(p.cell, k) && d[b.neighbor(p.cell, k)] < d[p.cell]) return [(k - p.facing + 4) % 4, p.steps]; return [-1, 0]; })()"}'
KEYS=(ArrowUp ArrowRight ArrowDown ArrowLeft)
# Walks towards the centre until the steps run out, recording 12 frames per step and 8 per turn into one take
# (from frame $2). Leaves the next frame number in $FRAME and the takes's moves in $SEGS ([first frame, move], ...).
TURNS=(step right back left)
walk() {
  local take=$1 f=${2:-0} r k s
  SEGS=''
  while :; do
    r=$(D "$NEXT"); k=$(echo "$r" | tr -d '[]' | cut -d, -f1); s=$(echo "$r" | tr -d '[]' | cut -d, -f2)
    [ "$s" = 0 ] && break
    SEGS="$SEGS[$f,\"${TURNS[$k]}\"],"
    if [ "$k" = 0 ]; then D "[{\"key\":\"ArrowUp\"},{\"rec\":[\"$take\",12,$f]}]" > /dev/null; f=$((f + 12))
    else D "[{\"key\":\"${KEYS[$k]}\"},{\"rec\":[\"$take\",8,$f]}]" > /dev/null; f=$((f + 8)); fi
  done
  echo "$take: $f frames"; FRAME=$f; SEGS="[${SEGS%,}]"
}
# Where a tap lands, in the page's 412×892 coordinates: remembered in $TAPS for meta.json.
TAPS=''
tap() {
  local xy
  xy=$(D "{\"eval\":\"(() => { const r = document.querySelector('$2').getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })()\"}")
  TAPS="$TAPS\"$1\":${xy:1:-1},"
}
# From the title screen to the first hero's turn, with every screen dismissed (n heroes, default names).
quickstart() {
  D "[{\"click\":\".count-picker button[data-n='$1']\"},{\"click\":\"#go\"},{\"run\":200}]" > /dev/null
  for _ in $(seq "$1"); do D '[{"click":"#next"},{"run":200}]' > /dev/null; done
  D '[{"click":"#start"},{"run":200},{"click":"#seeMap"},{"run":3100},{"run":2000},{"click":"#cont"},{"run":200},{"click":"#ready"},{"run":200},{"click":"#pass"},{"run":400}]' > /dev/null
}

wide() {
  PORT=7790; start 7790 1920x1080x1
  # Seven heroes (the biggest board, a heptagon), the first one has rolled. The HUD and menus are hidden here.
  quickstart 7
  D '[{"key":"Space"},{"run":2500},{"css":"#hud, #btnMusic, #screen { opacity: 0 !important; }"}]' > /dev/null
  # Title: a crane shot rising over the labyrinth towards the golden beam, the Minotaur waiting at the centre.
  # (In the game the board is never seen from above: this is the title card's camera, not gameplay.)
  D '{"eval":"(() => { const w = __df.world, b = __df.game.board, c = w.cellPos(b, b.center); let t0 = null; const s = (u) => u * u * (3 - 2 * u); w.onFrame = (dt, time) => { t0 ??= time; const u = s(Math.min(1, (time - t0) / 4.2)); const h = 2.2 + 7.3 * u, r = 9 + 13 * u, a = 0.25 + 0.5 * u; w.scene.fog.far = 24 + 24 * u; w.camera.position.set(c.x + Math.sin(a) * r, h, c.z + Math.cos(a) * r); w.camera.lookAt(c.x, 1.6 - 0.6 * u, c.z); }; return b.R; })()"}'
  D '[{"rec":["w-title",128]}]'
  # Hook: a hero walks two squares, turns the corner and steps into the Minotaur.
  turn=$(D '{"eval":"(() => { const g = __df.game, w = __df.world, b = g.board, p = g.current, side = (c, d) => !b.canMove(c, (d + 1) % 4) && !b.canMove(c, (d + 3) % 4); w.onFrame = null; w.scene.fog.far = 17; for (let a = 0; a < b.inside.length; a++) { if (!b.inside[a]) continue; for (let d = 0; d < 4; d++) { if (!b.canMove(a, d)) continue; const B = b.neighbor(a, d); if (!b.canMove(B, d) || !side(a, d) || !side(B, d)) continue; const C = b.neighbor(B, d); if (b.canMove(C, d)) continue; for (const k of [1, 3]) { const e = (d + k) % 4; if (!b.canMove(C, e) || b.canMove(C, (d + 4 - k) % 4)) continue; const M = b.neighbor(C, e); if (g.distCenter[M] < 5 || g.players.some((o) => [a, B, C, M].includes(o.cell))) continue; p.cell = a; p.facing = d; p.steps = 6; g.minotaur.cell = M; g.minotaur.facing = (e + 2) % 4; w.setMinotaur(M, (e + 2) % 4); w.layoutPieces(g.players, p.id); w.clearTrails(); w.placeCamera(a, d); return k; } } } })()"}' | tr -d '[]')
  D "[{\"run\":500},{\"key\":\"ArrowUp\"},{\"rec\":[\"w-hook\",15,0]},{\"key\":\"ArrowUp\"},{\"rec\":[\"w-hook\",15,15]},{\"key\":\"${KEYS[$turn]}\"},{\"rec\":[\"w-hook\",34,30]},{\"key\":\"ArrowUp\"},{\"rec\":[\"w-hook\",12,64]}]"
  stop
}

phone() {
  PORT=7789; start 7789 412x892x2
  # Heroes: three players, typed in and picked one by one.
  D '[{"click":".count-picker button[data-n=\"3\"]"},{"run":300},{"shot":"p-title"},{"click":"#go"},{"run":300},{"shot":"p-hero1-0"}]'
  i=1; for n in L Le Leo Leon Leono Leonor; do D "[$(name $n),{\"run\":60},{\"shot\":\"p-hero1-$i\"}]" > /dev/null; i=$((i + 1)); done
  tap ariadne '.char[data-id=ariadne]'; tap next '#next'
  D '[{"click":".char[data-id=\"ariadne\"]"},{"run":200},{"shot":"p-hero1-ariadne"},{"click":"#next"},{"run":300}]'
  D "[$(name Tomás),{\"click\":\".char[data-id='hercules']\"},{\"click\":\"#agePlus\"},{\"click\":\"#agePlus\"},{\"run\":200},{\"click\":\"#next\"},{\"run\":300}]"
  D "[$(name Rita),{\"run\":100},{\"shot\":\"p-hero3-0\"}]"
  tap atena '.char[data-id=atena]'
  tap next3 '#next'
  D "[{\"click\":\".char[data-id='atena']\"},{\"click\":\"#ageMinus\"},{\"click\":\"#ageMinus\"},{\"run\":200},{\"shot\":\"p-hero3-atena\"},{\"click\":\"#next\"},{\"freeze\":1},{\"rec\":[\"p-order\",45]}]"
  # Into the labyrinth: the map, the Minotaur's black die, passing the phone.
  D '[{"click":"#start"},{"run":300},{"shot":"p-intro"},{"click":"#seeMap"},{"run":300},{"shot":"p-map"},{"run":2710},{"freeze":1},{"rec":["p-mino",60]}]'
  # A few rounds in: some points already won, so the first hero is one right answer away from every power.
  D '{"eval":"(() => { const g = __df.game; g.round = 4; g.order.forEach((id, k) => g.players[id].points = [4, 2, 3][k]); return g.players.map((p) => p.name + p.points); })()"}'
  D '[{"click":"#cont"},{"run":300},{"shot":"p-pass"},{"click":"#ready"},{"run":300},{"shot":"p-question"}]'
  right=$(D '{"eval":"import(\"/js/questions.js\").then((m) => { const q = m.QUESTIONS.find((x) => x.q === document.querySelector(\".q\").textContent); return [...document.querySelectorAll(\".opt\")].findIndex((b) => b.textContent === q.answer); })"}' | tr -d '[]')
  tap answer ".opts .opt:nth-child($((right + 1)))"
  D "[{\"click\":\".opt[data-k='$right']\"},{\"run\":300},{\"shot\":\"p-answered\"}]"
  tap cont '#cont'
  D '[{"click":"#cont"},{"run":400},{"shot":"p-hud"}]'
  for b in powers:btnPowers action:btnAction fwd:btnFwd left:btnLeft right:btnRight back:btnBack; do tap "${b%%:*}" "#${b#*:}"; done
  D '[{"key":"p"},{"run":300},{"shot":"p-powers"}]'
  tap walls '.power[data-id=walls]'
  # Poseidon's wrath: an earthquake moves the walls.
  D '[{"click":".power[data-id=\"walls\"]"},{"rec":["p-quake",60]},{"run":3000}]'
  # Roll and walk towards the centre.
  D '[{"key":"Space"},{"rec":["p-roll",72]}]'
  walk p-walk; WALK=$SEGS
  # Finale: three squares from the centre (the Minotaur out of the way), into the golden altar.
  D '{"eval":"(() => { const g = __df.game, w = __df.world, b = g.board, p = g.current, d = g.distCenter; const X = d.findIndex((v, id) => v === 3 && b.inside[id] && [0, 1, 2, 3].some((k) => b.canMove(id, k) && d[b.neighbor(id, k)] === 2 && b.canMove(b.neighbor(id, k), k))); const k = [0, 1, 2, 3].find((k) => b.canMove(X, k) && d[b.neighbor(X, k)] === 2); p.cell = X; p.facing = k; p.steps = 3; const far = d.findIndex((v, id) => v === 6 && b.inside[id] && id !== X); g.minotaur.cell = far; w.setMinotaur(far, 0); w.layoutPieces(g.players, p.id); w.placeCamera(X, k); return [X, k]; })()"}'
  D '[{"run":2500},{"rec":["p-final",10]}]' > /dev/null
  walk p-final 10
  D "[{\"rec\":[\"p-final\",70,$FRAME]}]"
  # For video.html: where each tap lands, how the walks were recorded, and the frame where the hero reached the altar.
  echo "{\"taps\":{${TAPS%,}},\"walk\":$WALK,\"final\":$SEGS,\"finalEnd\":$FRAME}" > work/shots/meta.json
  cat work/shots/meta.json
  stop
}

case "${1:-all}" in
  wide) wide ;; phone) phone ;; *) wide; phone ;;
esac
