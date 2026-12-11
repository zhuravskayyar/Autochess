# Слов'янські авто-шахи (Three.js)
Запуск: `python3 -m http.server 8000` у цій папці, відкрити http://localhost:8000
(потрібен інтернет: three.js береться з CDN у importmap в index.html).
Правила й структура — див. AGENTS.md (скопіюй з проєкту Claude "SlavCheas").


## Browser playtest

https://zhuravskayyar.github.io/Autochess/

GitHub Pages source: **GitHub Actions** (Settings → Pages). The `Publish CHEES` workflow publishes the game automatically on pushes to `main`. For the initial deployment, select that source and run the workflow manually if necessary. The published `/Autochess/release.json` identifies the deployed commit. The current build is a local eight-seat prototype (one human and seven bots), not online multiplayer. Character Forge exports and game mechanics remain subject to visual playtesting.


### Forge synchronization
Each Pages deployment checks out Character Forge main and exports the patched studio roster using preinstalled Chrome and Node 22. The published `assets/forge-live/catalog.json` records the exact source SHA. For local generation run `node tools/sync-forge.mjs /path/to/character-forge/docs assets/forge-live SOURCE_SHA`. Without the generated directory, the old pinned exports remain a local fallback. No external runtime studio code executes in the game.

A scheduled workflow checks the Forge SHA hourly and skips publication when unchanged; manual dispatch and main pushes also synchronize. Model and motion URLs are keyed by the source revision. The exporter validates the one-cell idle/walk footprint at all ranks.

### Active roster and Domovyk
The shop and bots use Bible-approved names only. Four retired prototype IDs are excluded while migration assets are retained. The Domovyk native Forge model replaces its local simplified fallback on a successful live sync; the original shield stats and formula remain in the game engine.
