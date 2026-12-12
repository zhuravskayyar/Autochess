# Журнал змін

Спільний журнал проєкту. Кожен запис — що саме змінилося в коді, що
викинуто і чому. Пишуть усі, хто працює над проєктом: сеанси на цьому
комп'ютері, хмарні сеанси й Кодекс. Новіші записи знизу.

Копія для Obsidian оновлюється скриптом `tools/obsidian-sync.py`.

## 2026-12-09 — Claude: три виправлення в ігровому циклі

1. **Перехід до наступного раунду не скасовувався.** `endBattle` ставив
   `setTimeout(nextRound, 2200)`. Якщо за ці 2.2 с натиснути «Грати знову»,
   нова гра встигала початись, а потім спрацьовував старий таймер: раунд
   перескакував на 2, вороги спавнилися вдруге, золото нараховувалося за
   неіснуючий бій. Тепер таймер зберігається, `cancelEnd()` його скасовує,
   і `newGame()` викликає `cancelEnd()`.
   Файли: `js/battle.js`, `js/game.js`.

2. **Відкладені ефекти доживали до нової гри.** `later()` з `fx.js` тримає
   чергу (три стріли Стрільця, метелики Мавки). Після рестарту вони
   спрацьовували на вже видалених героях. Додано `clearTimers()`, який
   `newGame()` викликає разом з `cancelEnd()`.
   Файл: `js/fx.js`.

3. **Витік матеріалів.** `destroyMesh` прибирав меші зі сцени, але не
   звільняв матеріали, створені для кожного героя окремо: диск під ногами,
   смужки HP і мани, зірки, а для Мавки — матеріал ріга. За 12 раундів це
   сотні об'єктів у пам'яті GPU. Тепер такі матеріали збираються в `u.own`
   і звільняються в `destroyMesh`. Спільні матеріали з кеша `scene.js`
   (`LM`/`BM`) не чіпаємо — вони одні на всю сцену.
   Файл: `js/heroes.js`.

Перевірено в браузері: гра стартує без помилок у консолі, герой купується,
ставиться на поле, бій проходить, раунд змінюється на 2.

### Відкрите питання

`README.md` посилається на `AGENTS.md` з Claude-проєкту «SlavCheas» —
цього файла локально немає. Доки його немає, правил проєкту (стек, межі
змін, формат брифів) у репозиторії не існує.

## 2026-12-09 — Claude: інтерфейс за референсом Underlords

**Викинуто:**

1. **Хмари** (`world.js`) — група `clouds` і цикл, що її заповнював. Затуляли
   дошку згори. Разом із ними прибрано `clouds.visible` з `setNight` і дрейф
   у кадровому циклі.
2. **Горизонтальне обертання камери.** `minAzimuthAngle=0; maxAzimuthAngle=0`
   у `scene.js`: камера ходить лише вгору-вниз, міняє перспективу, вбік не
   повертається. Полярний кут обмежено 0.08–1.28.
3. **Туторіал цілком** — `#intro`, `#bStart`, `#camHint` з розмітки, їхні
   обробники з `camera.js`, стилі з CSS. Замовник прямо заборонив підказки
   «що і як тобі робити».
4. **Кнопка «Бій»** (`#bGo`) і нижня панель `#bottom`. Бій стартує сам, коли
   спливають 30 с підготовки (`main.js`), як у референсі.
5. **Заборона бою на порожньому полі** (`battle.js`). Вона повертала гру в
   підготовку й скидала таймер на 30 — раунд зависав назавжди. Тепер бій іде
   й програється, як і має.

**Зроблено:** HUD перебудовано під фотореференси Dota Underlords — чіп раунду
згори, магазин кнопкою праворуч, альянси під ним, картка героя і статистика
знизу. Усі числа справжні, з `state`; підставних немає.
Файли: `index.html`, `css/style.css`,
`js/ui.js`, `js/camera.js`.

## 2026-12-09 — Claude: лавка, перетягування і магазин у бою

1. **Перетягування замість двох натискань.** Героя тягнуть вказівником із
   лавки на поле; тримати треба самого персонажа, клітинка під ним крутить
   камеру. `js/ui.js`.
2. **Автодобір** `autoArrange()` у `state.js`: на початку раунду лавка сама
   доповнює поле, а зайвий найслабший герой (за `sellValue`, потім зірки,
   потім ціна) повертається на лавку. Прапорець `u.benched` пам'ятає, що
   гравець зняв героя вручну, і до кінця раунду його не тягне назад.
3. **Куплений герой іде на лавку**, не на поле. `autoArrange` викликається
   лише на початку раунду.
4. **Магазин і лавка працюють під час бою**: купувати, крутити, переставляти
   на лавці можна. Поле в бою замкнене — героя звідти не зрушити, бо він
   б'ється. Злиття трьох копій **відкладається** до наступної підготовки:
   воно знищує героїв, які саме в бою.
5. **Викинуто синю/червону підставку** під героями (`heroes.js`) — диск, що
   був і маркером команди. Натискання ловлять самі деталі моделі.

**Викинуто як мертве:** прапорець `state.started` (залишок туторіалу: скрізь
`true`, ніде не змінювався; через нього `onResize` падав із
`Cannot access 'state' before initialization`), функція `refit()` у
`camera.js`, імпорт `here` в `ui.js`, імпорт `H` у `camera.js`.

## 2026-12-09 — Claude: GDD замість старого ростеру, каркас даних

1. **`gdd.md`** — дизайн-документ замовника тепер головне джерело: 62 герої
   за цінами 1–5, 16 класів, 12 походжень. `heroes.md` (попередній ростер,
   писала окрема сесія) ним **замінений**, але не видалений.
2. **Каркас даних `js/defs/`**: `classes.js`, `origins.js`, `heroes.js`,
   `validate.js`. Валідатор (`node js/defs/validate.js`) перевіряє 62 герої,
   розподіл 16/14/13/12/7, 248 умінь, досяжність порогів і збіг кольорів та
   характеристик із кодом. Зараз: помилок немає.
3. **Чисел не вигадано.** Характеристики стоять лише в чотирьох героїв
   (Мавка, Домовик, Вовкулака, Горинич) і взяті з `js/data.js`, а не з
   документа. У решти 58 їх немає — у GDD вони TBD.
4. **Ціна 5** закрита за розділом 9 GDD: золотий колір `#ffd23f` у `COSTCOL`
   і вага 1 з раунду 9 у `randType`. До того герой ціни 5 не з'явився б у
   крамниці ніколи.
5. **Кольори 16 класів** у `classes.js`. П'ять узято з гри як є, 11 нових —
   пропозиція (`ok:false`). Підбирались не на око: валідатор рахує різницю
   всіх 120 пар і завертає занадто близькі.

**Каркас навмисно не підключений до бою** — так вимагає GDD, розділ 12, етап 1.

## 2026-12-09 — Claude: проєкт на GitHub

Репозиторій https://github.com/zhuravskayyar/Autochess (публічний, за
рішенням замовника), гілка `main`, перший коміт `7b6097b`, 26 файлів.
До того проєкт не був під git узагалі.

Запущено хмарний сеанс «Конвеєр персонажів»: конвеєр виготовлення героїв,
Мавці свої моделі на ★2 і ★3, людяніша анімація. Він працює з GitHub і
**цього сховку не бачить** — сховок лежить на цьому комп'ютері. Для нього
спільне місце це сам репозиторій.

## 2026-12-09 — Claude: журнал переїхав у репозиторій

Журнал жив лише у сховку Obsidian на комп'ютері замовника. Хмарні сеанси
його не бачать, тож спільної пам'яті з ними не було.

1. Журнал тепер тут: `journal.md`. Вікі-посилання сховку замінено на звичайні
   шляхи, щоб вони читалися і на GitHub.
2. `tools/obsidian-sync.py` копіює у сховок і його теж. У сховку на старому
   місці лишився вказівник. **Писати треба в репозиторій**: копію перезапише
   наступна синхронізація.
3. З'явився `AGENTS.md` — правила проєкту для всіх, хто з ним працює: стек,
   джерела істини, заборона вигадувати числа й туторіали, обов'язок дописувати
   журнал. Доти таких правил у репозиторії не було взагалі, на що вказував і
   «Огляд» у сховку.

Хмарний сеанс «Конвеєр персонажів», запущений раніше, клонував репозиторій
**до** цієї зміни, тож `AGENTS.md` і журналу в нього немає. Наступні сеанси
отримають їх одразу.



## 2026-12-11 — ChatGPT: Forge roster and local eight-seat match foundation

- Imported 15 exact model Git blobs plus shared runtime c95744eb23fe-r3 from Character Forge commit 49e98e523bcbf37a942ec9703647ddd66f723ab2, and their ability metadata. Kept Claude's Mavka and legacy characters. Runtime uses instanced meshes; ordinary imported particles use rounded geometry, death debris remains cubic. No Vercel changes.
- Replaced 30-HP twelve-wave survival with eight local participants (human + seven bots), 100 HP, persistent bot armies, pairs and ghost fights, elimination standings, XP, shared pool, shop lock, level-based shop and interest. Starting level 3, 5 gold; income 7 and interest cap 3 follow Valve's December 18, 2019 Standard flow. Surviving hero damage uses floor(1+(tier+2*(star-1))/3) plus floor(round/10). XP thresholds follow the October 24, 2019 cumulative XP curve. Shop odds are provisional level-based values, not the complete final patch table; tiers without inventory are skipped. The visible board keeps the existing battle engine; offscreen fights use a basic-attack simulation, not full parity. No online service, items, commander draft or complete alliance/passive logic yet.
- Imported provisional stat arrays, not approved balance. Existing Qs for wolf and dragon plus Fox/Bull metadata mechanics are connected; other imported Qs visibly marked pending. Fox illusion parameters are provisional from export. New origin/class effects not represented as active. GDD TBDs remain unapproved.
- Removed fixed victory at round 12 and randomized stat inflation; removed automatic bench deployment at round transition so placement stays player-controlled. Preserved original board and village. Added compact responsive match HUD and economy controls. Export runtime does not include latest studio-only heroes and fixes. Browser render/performance not verified in this connector-only environment. No npm/build/CI changes.
- Sources: https://store.steampowered.com/oldnews/?appgroupname=Dota+Underlords&appids=1046930&enddate=1577865600&feed=steam_community_announcements ; https://store.steampowered.com/news/posts/?appids=1046930&enddate=1572065617&feed=steam_community_announcements .


## 2026-12-11 — ChatGPT: GitHub Pages playtest deployment

Merged PR #1 into main. Added a Pages deployment workflow on main pushes and manual dispatch, with syntax checks and the existing definition validator. Publishes only index.html, css, js and assets; release.json identifies the deployed commit. No npm/build or Vercel. Initial Pages source may require a repository administrator to select GitHub Actions in Settings → Pages; publication must be verified separately.


## 2026-12-11 — ChatGPT: Visible unit scale and shop interaction

- Fixed Masha's stowed Pie joint below the stage contaminating idle bounds: hidden props are excluded from scale, rendering and death debris. Standardized model height to 1.34 tiles with modest rank growth and a 2.05-tile width/depth ceiling; removed dragon-specific outer scale. Legacy rigs share the size envelope.
- Replaced shop and inspect placeholders with actual in-game meshes rendered in one offscreen WebGL context, idle-only, round-robin updates, bounded cache. Preview units never enter the match. Shop moved to top, auto opens on prep, closes at battle/result, can reopen during combat, Space/Escape/1–5/Q shortcuts; added one free reroll after loss. Purchase still goes to bench. Source: https://dotaunderlords.fandom.com/wiki/Shop and https://www.pcgamer.com/dota-underlords-is-a-streamlined-auto-chess-with-some-nice-tweaks/ .
- Actual browser frame rate and layout not yet visually verified. No Vercel.


## 2026-12-11 — ChatGPT: Physical combat spacing

- Replaced constant center-distance separation with per-model oriented body footprints (excluding identifiable handheld gear), swept ground movement, side-steering, board boundaries, initial overlap relaxation and occupied-space placement validation. Enemy formation tries free cells. Large units keep their original art scale.
- Melee reach is measured from exported attack poses and checked at windup and impact; attacks outside reach do not damage or grant attack mana. Imported melee/assassin role overrides numeric range (including ram rider). Ranged keeps configured range. Removed attack position lunge; knockback is swept and wolf jump searches a free landing spot. Blocked units change target. This is a conservative ground-plane proxy, not per-triangle collision; moving weapons/limbs can still touch during attack. Existing offscreen bot simulation unchanged.


## 2026-12-11 — ChatGPT: One-cell geometry and rendering budget

- Replaced two-cell allowance with a 0.94-cell circumscribed idle diameter including equipment at all three ranks; centered the model and ground anchor, recalculated body footprints and melee reach. Wide beasts and group units become shorter rather than overlapping neighboring cells. Attack/jump effects may extend beyond the cell.
- Batched Forge voxel geometry by emissive level using per-instance colors and shared materials; precomputed part transforms, reduced idle sample rate, throttled portrait updates, batched static environment meshes by material, reduced particle/shadow budget and added adaptive render resolution with fixed 30 Hz combat updates. FPS telemetry available in window.__ac.metrics. No measured device FPS yet.


## 2026-12-11 — ChatGPT: Current studio export pipeline

- Pages now checks out Character Forge main on every deployment and captures actual patched models and sampled animation poses via the studio's own headless Chrome runtime, without npm. Includes native studio-only heroes and a source revision catalog. The published game loads current models and downloads compressed pose tracks per hero on demand. Old versioned files remain only as local fallback when generated assets are absent.
- Captures compatible particle descriptors, not native WebGL overlays, and does not implement pending gameplay abilities/passives; rank-three duck uses the girl form until transformation gameplay is integrated. Rendering pipeline must pass deployment before considering the sync live.

- Second pass: calculate per-rank idle/walk envelopes and attack contact frames during export; use source revision in asset URLs, prefetch opponent motion during preparation, cache joint matrices, and skip repeat scheduled publication when the latest Forge SHA is already live. Hourly check plus manual and push deployment. All 63 studio rank models must satisfy 0.94-cell envelope before publishing.


## 2026-12-11 — ChatGPT: Navigation rewrite and unrestricted cell placement

- Replaced rotation-sensitive oriented collision with bounded circular footprints and segment-swept collision. Multi-goal A* plans to reachable attack positions instead of enemy centers; stable routes, periodic replanning, alternative reachable targets and local avoidance. Units face movement while walking and target while striking. Removed model-size-dependent placement rejection; one hero always owns exactly one board cell. Enemy formation uses vacant cells. Idle/walk model envelope tightened to 0.88 tile diameter.
- Deterministic simulations: four attackers reached one target; blocked fighter navigated around friendly line; eight attackers reached two targets without significant overlap. Real browser performance still to be verified.


## 2026-12-11 — ChatGPT: Native smooth Forge VFX

Export original Forge glow/ribbon/ring/ground commands, including Grey Wolf, Mavka and Magpie native sources. Activate reference contacts during VFX capture only; exclude training dummies. Directed effects adapt to target distance. Native shader overlays requiring special geometry are approximated as smooth primitives. Two capped draw calls per hero with shared materials. No claim of identical native overlays or all gameplay effects. Tightened exporter cell-fit validation to 0.88.

- Activated actual combat Q for Magpie, Hedgehog and current Sand King Crayfish with numeric values from studio; lethal-save, directional mitigation, quill stacks and 3.5 s caustic mark. Mavka current rig uses actual butterflies and heal on arrival. Other pending skills remain WIP. Global ordinary effects and projectile bodies use rounded geometry, cubic debris explicitly reserved for death. Prototype Burrowstrike width and cast delay remain tuning values.

- Hardened Chrome export startup: fixed loopback CDP port, readiness probe up to 60 seconds, browser stderr on failure, cleanup and one retry. Asset cache keys bumped for the new VFX format. Previous two attempted publications failed during browser startup, not validation; the last published build remained unchanged until this workflow completes.

## 2026-12-12 — ChatGPT: spectral summon standard
- Added violet Fox illusion and white-blue goat spirit shaders; Fox illusion HP and ATK are 50% of source.
- Browser visual QA remains outstanding.

## 2026-12-12 — ChatGPT: Forge VFX capture and playback
- Export uses studio effect sampling, merges native smooth commands, increases sampling and command budget, reports per-clip coverage and capture errors in catalog.
- Cast VFX uses independent playback so basic attacks do not interrupt it. Removed suppression of goat cast art. Native overlay-only VFX and missing combat handlers remain outstanding; browser visual QA not yet run.


## 2026-12-12 — ChatGPT: normalize board silhouettes and audit roster

- Shared scale for Forge and legacy units: height target 1.02 cell, horizontal diameter cap 0.96, rank +2.5% height; actual per-part radius instead of diagonal of whole bounds for new exports. Keep natural proportions, ground contact, collision footprint and measured attack reach consistent. Goat leader-only envelope; ghost size unchanged. Export validates idle/walk at each star. Removed 1.34 height and 0.88 conservative diagonal sizing because it makes tall humanoids dominant and wide creatures tiny.
- Board silhouette pass draws all unit geometry into a shared ID/depth mask; outlines model silhouettes, including spectral units and old models, but not individual voxel seams, health bars or VFX. Normal scene remains unchanged; WebGL depth support required. Visual/FPS QA not yet run.
- Compared current Forge source metadata (21 heroes) to GDD v0.5 (62 names). Approved replacements 14–16 recorded in GDD amendment (hedgehog, magpie, ryaba); conflicting Forge slot price/class metadata deliberately left for balance reconciliation. Legacy Domovyk is in GDD. Four other legacy runtime names are not standalone GDD heroes: Bogatyr, Strilets, Vodyanyk, Volkhv; GDD calls them migration/archive bases. Kept them as playable prototype fallbacks, not deleted without instruction. Forge missing 40 planned slots including Kоза-дереза (not found in current inspected source, even though reported built elsewhere). The other 39 remain planned. Forge duplicate ordinal metadata: fox no.10 vs GDD no.08, sirko no.11 vs GDD no.09; no ID changes. No change to combat stats or skill implementation. Vercel untouched.


## 2026-12-12 — ChatGPT: retire non-Bible heroes and start model migration

- Removed bogatyr, strilets, vodyanyk and volkhv from the active TYPES registry, therefore from shared stock, both shops, bot rosters and battle spawning. Kept their legacy asset definitions and code for named future migrations.
- Imported assets must match approved Bible names, including the three approved replacement slots; reject retired IDs even if re-exported. No new combat stats or class changes. Validator checks archived bases separately and active name eligibility.
- Domovyk remains the sole legacy-only model in the current live roster, target of the next native Forge model pass. Existing Mavka, Vovkulaka and Zmey already use current Forge assets when available.


### Domovyk Forge migration
- Native Forge model committed at 07d29fac071e0eb1146a133d0fe7b3a0aa7c5a2e: 23 joints, 290/300/307 voxel parts at ★1/★2/★3, ten clips, three attack variants, amber cast effects and shared fracture. Existing base stats, class bonuses and Q formula retained; no P or star gameplay additions. Added a shared Fresnel shield shell to show actual shield duration/absorption independent of cast and other status effects. The normal Pages sync imports the new rig; no Vercel deployment. Browser visual checks and crowded-battle FPS remain unverified.


## Native FX transport v4 (12.12)
- Root causes: old exporter flattened native water particles and art descriptors into generic sprites, truncated frame commands and sampled attack poses with training off while effects used training on. Replaced with 24 Hz aligned capture, native water material/geometry payload, surface strips, original alpha, no exporter command thinning. VFX capture errors fail CI instead of silently publishing empty clips. Exact IVA_WATER_V6 materials copied from the studio; suppress generic ranged orb/impact on live Forge characters. Continuous legacy rings instead of particle dots. Runtime still needs audit for special native layers and performance; cannot claim full pixel parity yet.

- Connected previously missing Q handlers for Ivasyk, Mouse, Hare, Frog, Kolobok, Ram rider, Sirko, Duck, Kotsky, Ryaba and Greywolf. Native effects now have actual combat triggers. Greywolf has zero mana: start-of-battle leap/disarm, stack gain and periodic rank-three pact. Ryaba spawns independent chicks with Forge geometry/approved stats; no one-shot replacement of previous chicks. Unspecified damage/heal/control coefficients are prototype values (1.65 ATK base spell, 60+3 ATK heal, etc.) and not final balance. Some passive/rank details (e.g. Hare decoy, Duck initial form) still need their own runtime state; do not claim exact gameplay parity.

## 2026-12-12 — ChatGPT: poison status rendering
- Poison now has an actual material shader on Forge models, in addition to the instance tint. Restores original (including spectral) materials on expiration. Eight rising bubbles use one instanced draw call per poisoned hero; no per-frame material creation. Handles poison DoT, poison stacks and caustic mark.
- Checked previous published Forge export: all 21 source heroes emitted VFX; current ability registry contains all of those IDs. This is coverage, not pixel parity or full passive QA. Browser shader compilation and combat FPS not yet visually verified.

- Native art schema 5: exact Sirko/Ram studio Canvas functions generated from current Forge source (viewport and silhouette mask supplied by game); raw art descriptors including streams, shields, arcs and trails kept intact. Magpie edge surfaces, layered lightning and rune crosses preserved. Primary aura made continuous. Ground art is masked using actual unit silhouette. Buffers now allocate on demand instead of reserving 72k vertices per layer for every hero. Water pools lifted to the actual board surface.

## 2026-12-12 — ChatGPT: combat regression recovery / clean Forge export
- Reduced circular navigation footprint cap from .46 to .36 without resizing visuals; permit egress from residual overlaps, cover full board, keep valid routes, retry without soft reservations when no path exists.
- Attack cooldown advances during windup, cast and crowd control. Disarm/stun cancels pending attacks. Attack sequence and cycle synchronize the Forge pose with actual attack timing; walking no longer continues to play a stale recovery pose. All Q handlers, cast VFX, spectral and poison shaders retained.
- Suppress training dummy/ruler/range geometry during smooth VFX export while retaining gameplay effects and native art. New cache version. Browser QA still required.

- Mavka V7.1: one wounded target per Q, self eligible, no cast at full HP, original healing formula retained. Forge source uses one recipient ring and no caster ring, tags caster/flight/target commands; the game remaps native commands to the actual recipient in local coordinates and only shows the target marker after confirmed healing. Old untagged multi-target art suppressed. The original passive self protection does not get a healing ring. Added CI ring check for all three ranks.

## 2026-12-12 — ChatGPT: goat lab isolation and Masha projectile events
- Excluded the goat swarm training simulation from baked combat poses and effects; use short native clips. Summons follow the Forge staggered release. Filter identified floor-guide colors at export and runtime.
- Masha attack and Q launch real layered pastry meshes from the baked Pie joint, with arc and spin, at original release times; damage/explosion/poison now occur at real impact. Disabled baked dummy projectile/explosion/poison demo to avoid duplicate effects. Masha poison now applies on her own hits without alliance activation (user request), four seconds per stack as Forge base. Impact visuals are a game-side recreation, not the original native explosion renderer. Browser QA pending.

- Captured original Masha explosion art as a separate target-local track for every rank and normal/Q hit; play only at physical projectile impact, including full original glow/strip/ring commands. Game-side burst is fallback for old catalog. Removed persistent summon floor markers; spectral shaders remain. Browser verification still pending.

## 2026-12-12 — ChatGPT: immutable ground VFX anchors
- Added scene-owned world cast tracks for fox, bull, frog, crayfish, dragon with immutable source/target positions; detached from character rotation and lifetime. Ground astral portal and resin pool use actual zone coordinates and duration. Actor-bound buffs and heals remain on their intended unit. Reset/round cleanup disposes detached tracks and zones.
- Fox portal begins at Forge cast timing .72 s, target held during windup, astral remains 2.5 s; illusion stats unchanged. Bull pool begins on impact, retains existing radius/duration. Frog impact uses fixed cast point. Browser parity not verified. Further hero-specific impact anchoring (e.g. moving epicenter) may require separate tracks.

## 2026-12-12 — ChatGPT: independent goat actors
- Replaced shared leader rig and group VFX with G0–G6 individual Forge parts and isolated per-actor pose/art tracks. Export normalizes horizontal base offsets and validates all actor roots, duration, attack art and absence of ring commands. Goat rendering now uses explicit attack/cast sequence events, distance-driven walk phase and .10s pose crossfade. Actual spawn uses spectral rising particles, no floor ring. Attack contact at original .48s phase; stats unchanged. Browser visual QA pending.

- Goat detour steering now favors forward progress and continuity instead of repeatedly selecting the opposite direction. In controlled 8v8 and 12v12 melee simulations, abrupt direction reversals fell from 202 to 7 and from 542 to 37 respectively; all units engaged. Other hero navigation unchanged.

## 2026-12-12 — ChatGPT: Masha and Kotsky ring/source correction
- Read current studio source and project standards. Removed Kotsky groundBand from game-only export; disabled dummy weakness/fear markings; retained original shadow currents and saber/cast art. Added fourth saber variant. Fear applied at arrival and anchored to cast origin. Implemented Forge rank-based ATK reduction and kill stacks, non-stacking strongest aura. Real victim tints/particles. Masha held pastry visibility exported; removed charge/impact rings while preserving native impact bloom/smoke/trails and poison. Added export validation for no decorative rings, actual held/unheld frames and fourth attack. No changes to Forge studio UI. Browser visual verification not performed.

- Startup recovery: do not block initial render on all 22 large motion/VFX JSONs; fetch models with bounded concurrency, stream native motion with two concurrent requests and gate battle on participating actors. Added visible startup failure/retry, local Three.js dependency and real headless Chrome startup/purchase smoke before deployment. No VFX/roster rollback.

## 2026-12-12 — ChatGPT: runtime optimization without art cuts
- A* indexes expanded obstacle circles and caches reservation locations per search. 120 seeded 24-unit layouts produced byte-identical route results; one local timing sample 21 ms -> 14 ms (not browser FPS).
- Forge rig sampling reads only the selected goat actor joints and directly writes instance transforms using equivalent affine multiplication. Smooth VFX and particle buffers upload active ranges only; no reduction in particle budget, hero detail or spell timing. Avoids empty particle uploads.
- Outline shader skips neighbor depth sampling when mask IDs make an outline impossible. Already rendered shop portraits stop animating during battle, but remain visible; prep portraits retain animation. Dynamic pixel ratio uses hysteresis; actual frame, simulation, animation and CPU render submission times exposed in __ac.metrics. GPU timing and browser FPS not verified.

## 2026-12-12 — ChatGPT: 60 Hz hero motion in battle
- Render visible Forge character skeleton poses at up to 60 Hz, with native VFX updated on their prior 30 Hz cadence. The battle simulation remains at 30 Hz. Interpolate each fighter's visual position and health bar between simulation snapshots so movement does not jump from one tick to the next. Goat walk phase follows distance travelled and interpolates its pose between those ticks.
- Reuse decoded joint matrix arrays within each baked character instance to reduce allocations when sampling twice as often. Existing instanced voxel rendering and colors remain intact. Removed the previous 10/20/30 Hz pose throttle because it visibly stepped animation; no VFX budget or art layers removed. Browser frame rate and crowd performance require live verification.
