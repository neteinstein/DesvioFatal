# Desvio Fatal

<p align="center">
  <a href="docs/brag/brag.mp4"><img src="docs/brag/brag.gif" alt="Launch video: one wrong turn in the labyrinth and the Minotaur is waiting. Then the title over the maze, picking heroes on one phone, a school question that earns Poseidon's wrath, and the race in first person to the golden altar. Plays in the browser at desviofatal.pedrovicente.pt" width="800"></a>
  <br><sub><a href="docs/brag/brag.mp4">Watch with sound (MP4, 25 s)</a> · Em português: <a href="docs/brag/brag-pt.mp4">vídeo</a> · Made with <a href="https://github.com/latent-spaces/brag">/brag</a>.</sub>
</p>

**One wrong turn, and the Minotaur finds you.** A virtual board game in 3D and in first person, set in the labyrinth of Crete. 2 to 7 heroes share one device or play online, each on their own, and race to the centre (or one hero alone takes on the Minotaur):

- 🏛️ **The race**: roll the die and walk the maze one square at a time, in first person, with Ariadne's thread on the floor behind you and a golden beam over the centre. The first hero to reach the altar wins. Touch the Minotaur and you're out: every round starts with his black die, rolled in the dark.
- ⭐ **Questions and powers**: before each turn, answer one of 4600+ questions for your school year, from the Portuguese curriculum (1st to 12th grade): History, Science and, from 10th grade, Philosophy. Points buy the gods' powers: see the map, send the Minotaur somewhere else, or shake the walls into a new maze.
- 🌐 **Online**: create a room, share the 5-letter code, and everyone picks their hero on their own phone or computer. You play your own turns and watch the others live, through their eyes.
- 🦉 **Seven heroes**: Theseus, Ariadne, Heracles, Athena, Perseus, Icarus and Odysseus, each with their own piece and colour. Pass the device from hand to hand.

It runs in the browser on a phone, tablet or computer ([desviofatal.pedrovicente.pt](https://desviofatal.pedrovicente.pt/)), in Portuguese. It's also in [GameBox](https://gamebox.pedrovicente.pt/), which keeps a copy to play offline. Full rules, powers, sound and controls (in Portuguese): [`docs/regras.md`](docs/regras.md).

| Heroes | Map | Question | In the maze | Victory |
| --- | --- | --- | --- | --- |
| ![](docs/screenshots/heroes.png) | ![](docs/screenshots/map.png) | ![](docs/screenshots/question.png) | ![](docs/screenshots/maze.png) | ![](docs/screenshots/victory.png) |

## How it's built

A static site with no build step: plain ES modules, [Three.js](https://threejs.org/) (vendored in `js/vendor/`) for the 3D maze, and every sound and the music synthesized live with Web Audio.

- `js/maze.js`: the polygonal board (one vertex per hero) and its maze, with every start at least 18 squares from the centre.
- `js/game.js`: rules, turns, powers and the Minotaur's AI. `js/questions.js`: the questions, 1st to 12th grade (over 4600). `js/questions-pensatempo.js` holds History and Science questions taken from Pensatempo's fact-table generators (`node scripts/import-pensatempo-questions.mjs ../pensatempo` rebuilds it); `js/questions-extra.js` generates the Maths and the Philosophy questions from tables.
- `js/world.js`, `js/pieces.js`, `js/textures.js`: the 3D scene, pieces and procedural textures. `js/main.js`: screens and the game loop.
- `js/online.js`: rooms, the lobby and the glue to the game. `js/net.js`: the online protocol (the host numbers every player's action and sends it to everyone; each device runs the same game from the same seed). `js/playfab.js`: [Microsoft PlayFab](https://playfab.com) lobbies, WebRTC data channels, and the lobby itself as the fallback relay. The same system as Pensatempo, on Desvio Fatal's own PlayFab title. `js/net-config.js`: the Title ID.
- `js/ranking.js`: the world ranking. After a win, the winner can send the result (nothing is sent unless they tap the button); the ranking orders by rounds to reach the centre, then by time.
- `tests/online-smoke.mjs`: two tabs play an online game over `?net=loopback` (no PlayFab): a full game, a reload mid-game, and a player leaving. `NET=real` runs it over the real PlayFab title instead.
- [`docs/brag/`](docs/brag/brag-plan.md): the launch video, captured from the game itself and rendered frame by frame.

```bash
python3 -m http.server   # then open http://localhost:8000
```

To try online play without PlayFab, open `index.html?net=loopback` in two tabs of the same browser. To run the online test (Playwright):

```bash
python3 -m http.server 8123 &
node tests/online-smoke.mjs
```

### PlayFab setup (once, in Game Manager)

Online play and the world ranking use the PlayFab title in `js/net-config.js`. On that title:

1. Title settings → API Features: untick **Disable player creation using Client/LoginWithCustomId** (players are anonymous accounts, created on first use).
2. Title settings → API Features: tick **Allow client to post player statistics**, so a winner's device can send their result (`UpdateLeaderboardEntries`; without it PlayFab answers error 1082).
3. Leaderboards: a leaderboard named `wins` for `title_player_account` entities, with the columns `rounds` (Ascending) and `time` (Ascending, in seconds).

Every push to `main` publishes the site to GitHub Pages (`.github/workflows/pages.yml`), with the `offline.json` GameBox uses for its offline copy. The first time, set Settings → Pages → Source → **GitHub Actions**.

Game © Pedro Vicente ([pedrovicente.pt](https://www.pedrovicente.pt)). Fonts: Cinzel and EB Garamond (SIL OFL 1.1, from Google Fonts). Three.js and SignalR: MIT.
