# Слов'янські авто-шахи (Three.js)
Запуск: `python3 -m http.server 8000` у цій папці, відкрити http://localhost:8000
(потрібен інтернет: three.js береться з CDN у importmap в index.html).
Правила й структура — див. AGENTS.md (скопіюй з проєкту Claude "SlavCheas").


## Browser playtest

https://zhuravskayyar.github.io/Autochess/

GitHub Pages source: **GitHub Actions** (Settings → Pages). The `Publish CHEES` workflow publishes the game automatically on pushes to `main`. For the initial deployment, select that source and run the workflow manually if necessary. The published `/Autochess/release.json` identifies the deployed commit. The current build is a local eight-seat prototype (one human and seven bots), not online multiplayer. Character Forge exports and game mechanics remain subject to visual playtesting.
