# Desvio Fatal launch video: plan

Made with [/brag](https://github.com/latent-spaces/brag) (`/brag-slim`).

**What it is:** a 3D, first-person virtual board game in the labyrinth of Crete. 2 to 7 heroes share one device,
roll the die and race to the centre of the maze, while the Minotaur hunts them with his own black die. Before each
turn they can answer a school question (1st to 12th grade, Portuguese curriculum) to earn points that buy powers.

**Who it's for:** families, classrooms and friends around one phone or tablet; kids who like a scare and parents
or teachers who like that they're answering History and Science questions on the way.

**Angle:** the name itself. *Desvio fatal* is a "fatal wrong turn": the video opens on one, in the game's own 3D
maze, and the rest shows how to win instead.

**Hook (0–3 s):** first person, in the real maze at night: two steps down a corridor, a turn, and the Minotaur is
standing right there. "One wrong turn…", a red flash, black.

**Highlights**
1. Heroes: typing a name, picking Ariadne, the third player picking Athena, the play order being drawn.
2. Questions and powers: a 5th-grade Science question answered right (+1 point), the powers screen, Poseidon's
   wrath shaking the maze.
3. The race: the die, the walk with Ariadne's thread on the floor and the golden beam in the sky, the altar,
   *Vitória!*

**Punchline (21–25 s):** the icon, "Desvio Fatal", desviofatal.pedrovicente.pt, "In the browser, on a phone, tablet
or computer. In Portuguese."

**Tone:** `cinematic`: a trailer for a myth. Big Cinzel type, slow camera, hard red flash, a drum that drives.

**Visual identity:** the game's own (`css/style.css`): ink `#0a0c1c`, gold `#d4af37` / `#f3d77a`, marble `#efe6d2`,
terra `#a4532c`, blood `#b3201b`, the gold buttons, the Greek meander, Cinzel for titles and EB Garamond for text
(the same Google Fonts the game loads), and the game's icon.

**Real UI only:** every frame of the game is the game itself (this repo, unchanged), played in headless Chromium by
`capture.sh` with the page clock paused and `Math.random` seeded, so the 3D view, its tweens, the die and the CSS
animations are captured frame by frame and come out the same on every run. Player names are fictional (Leonor,
Tomás, Rita). Four moments are staged through the game's own `?debug` handle, and nothing else:
- the hook places a hero two squares from a corner and the Minotaur just round it (in a 7-hero game);
- the title is a crane shot over that same labyrinth. In the game the board is never seen from above (only on the
  map), so this is the title card's camera, not gameplay;
- the questions scene starts in round 4 with a few points already won (4, 2 and 3), so one right answer unlocks
  every power;
- the finale puts the hero three squares from the centre, with the Minotaur elsewhere.

**Music:** 120 BPM in D Phrygian, the game's own music made into a trailer: the drone on D, the lyre and the frame
drum in its 3-3-2 pattern. Dm Eb Dm C Dm Eb Bb C Dm from the drop at 3.0 s, D major for the outro. A beat is
0.5 s and a bar 2 s; every cut, tap, step and effect sits on that grid.

## Storyboard (25 s, 1920×1080, 30 fps)

| # | Time | Scene | On screen |
|---|------|-------|-----------|
| 1 | 0.0–3.0 | Hook | Full-bleed first person: step (0.0), step (0.5), turn (1.0), the Minotaur (1.26), a heartbeat speeding up. "One wrong turn…" (0.25). The hero steps into him: red flash (2.5), black. |
| 2 | 3.0–7.0 | Title | On the drop, a crane shot rises over the labyrinth to the golden beam. "Desvio Fatal" between two meanders (3.0), "The Minotaur's Labyrinth" (3.75), "A 3D board game for 2 to 7 heroes." (4.25). |
| 3 | 7.0–10.5 | Heroes | The phone rises. "Leonor" typed (7.25–7.875), tap Ariadne (8.25), Next (8.625), tap Athena (9.0), draw the order (9.25). Left: 2 TO 7 HEROES, "Pick your hero." / "Seven heroes of Greek myth, one phone passed from hand to hand." |
| 4 | 10.5–15.5 | Questions | The question (10.5), the right answer (11.5), Continue (12.0), Powers (12.5), Poseidon's wrath (13.25): the phone shakes as the walls move. Left: QUESTIONS & POWERS, "Answer right, earn powers." / "History, Science and Philosophy from the Portuguese curriculum, 1st to 12th grade." |
| 5 | 15.5–21.0 | Race | Roll (15.5), walk from 17.0 (a step per beat, a turn per half beat), the last squares to the altar from 18.25, a gold flash on the beat after the last step (20.25), *Vitória!* Left: THE RACE, "Roll, walk, run from the Minotaur." / "In first person, one square at a time. First to the golden altar wins." |
| 6 | 21.0–25.0 | Outro | The icon (21.0), "Desvio Fatal" (21.25), desviofatal.pedrovicente.pt (21.75), "In the browser, on a phone, tablet or computer. In Portuguese." (22.25). |

**Share caption:** see `share-copy.txt`.

## Portuguese version

`brag-pt.mp4` has the same timeline, frames and music, with Portuguese copy.

| Scene | Portuguese copy |
|-------|-----------------|
| Hook | "Um desvio…" (and the title completes it) |
| Title | "O Labirinto do Minotauro" / "Um jogo de tabuleiro em 3D, de 2 a 7 heróis." |
| Heroes | 2 A 7 HERÓIS, "Escolhe o teu herói." / "Sete heróis da mitologia grega e um só telemóvel, passado de mão em mão." |
| Questions | PERGUNTAS E PODERES, "Acerta e ganha poderes." / "História, Ciências e Filosofia do programa português, do 1.º ao 12.º ano." |
| Race | A CORRIDA, "Lança o dado, avança, foge do Minotauro." / "Na primeira pessoa, uma casa de cada vez. Ganha quem chegar primeiro ao altar dourado." |
| Outro | desviofatal.pedrovicente.pt / "No browser do telemóvel, tablet ou computador." |

## How it's built

Needs Node, ffmpeg, `uv` and a copy of Playwright with its Chromium. Everything is written to `work/` (not committed).

1. `docs/brag/capture.sh` serves the repo, plays the game with `driver.mjs` and writes every frame to
   `work/shots/`, with `meta.json` (where each tap lands and how the walks were recorded). Two sessions: a
   1920×1080 window (hook and title) and a 412×892 phone at 2× (everything else). Run it with
   `PLAYWRIGHT=<path to node_modules/playwright>` if Playwright isn't installed globally. `driver.mjs` also works
   by hand: `PORT=7789 node docs/brag/driver.mjs`, then `curl -s localhost:7789 -d '[{"click":"#go"},{"shot":"x"}]'`.
2. `node docs/brag/render.mjs --cues` writes `work/cues.json` (the taps, typing, steps and the win, from
   `video.html`'s own timeline), and `uv run --with numpy python docs/brag/music.py` writes `work/music.wav`.
3. `node docs/brag/render.mjs` renders `video.html` frame by frame (`render(t)` is a pure function of time) and muxes
   it with the music. `--pt` renders the Portuguese cut, and `--stills 3.2,8.1` writes stills only.
4. `docs/brag/finalize.sh brag|brag-pt` bakes the poster (t = 5.5 s) in as frame 0 and writes the MP4 and the README
   GIF (English only, 640 px at 10 fps).
