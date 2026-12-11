/* Валідатор каркаса даних — gdd.md, розділ 12 (етап 1) і чек-лист QA.
   Запуск: node js/defs/validate.js
   Нічого не виправляє, лише звітує. Код виходу 1, якщо є помилка. */
import {CLASSES} from './classes.js';
import {ORIGINS} from './origins.js';
import {HEROES, HERO_IDS, COST_PLAN} from './heroes.js';
import {TYPES, LEGACY_TYPES, KEYS, isBibleHero, CLSCOL} from '../data.js';

const err = [], warn = [], ok = [];
const fail = m => err.push(m);
const pass = m => ok.push(m);

/* 1. Кількість героїв і розподіл за цінами */
const total = HERO_IDS.length, planTotal = Object.values(COST_PLAN).reduce((a, b) => a + b, 0);
total === planTotal ? pass(`героїв: ${total}`) : fail(`героїв ${total}, а за планом ${planTotal}`);
const byCost = {};
for (const id of HERO_IDS) byCost[HEROES[id].cost] = (byCost[HEROES[id].cost] || 0) + 1;
for (const c of Object.keys(COST_PLAN)) {
  const have = byCost[c] || 0, want = COST_PLAN[c];
  have === want ? pass(`ціна ${c}: ${have}`) : fail(`ціна ${c}: ${have}, а має бути ${want}`);
}
for (const c of Object.keys(byCost)) if (!COST_PLAN[c]) fail(`ціна ${c} не передбачена планом, а герої з нею є`);

/* 2. Рівно 4 вміння в кожного, разом 248 */
let skills = 0;
for (const id of HERO_IDS) {
  const h = HEROES[id], miss = [];
  if (!h.q || !h.q.n || !h.q.d) miss.push('q');
  if (!h.p || !h.p.n || !Array.isArray(h.p.d)) miss.push('p');
  else if (h.p.d.length !== 3) fail(`${id}: пасивка має ${h.p.d.length} рівні, а треба 3 (базова → поріг 2 → поріг 3)`);
  if (!h.s2) miss.push('s2');
  if (!h.s3) miss.push('s3');
  if (miss.length) fail(`${id}: немає вмінь ${miss.join(', ')}`);
  else skills += 4;
}
skills === total * 4 ? pass(`вмінь: ${skills} (${total} × 4)`) : fail(`вмінь ${skills}, а має бути ${total * 4}`);

/* 3. Імена, класи, походження */
const names = new Map();
for (const id of HERO_IDS) {
  const h = HEROES[id];
  if (names.has(h.n)) fail(`ім'я «${h.n}» у двох героїв: ${names.get(h.n)} і ${id}`);
  names.set(h.n, id);
  if (!Array.isArray(h.cls) || h.cls.length < 1 || h.cls.length > 2) fail(`${id}: має бути 1–2 класи, а є ${h.cls && h.cls.length}`);
  for (const c of h.cls || []) if (!CLASSES[c]) fail(`${id}: невідомий клас «${c}»`);
  if (new Set(h.cls).size !== (h.cls || []).length) fail(`${id}: клас повторюється`);
  if (!ORIGINS[h.org]) fail(`${id}: невідоме походження «${h.org}»`);
}

/* 4. Кожен клас і походження можуть дійти до свого максимального порогу */
const count = (key, dict) => {
  const n = {};
  for (const k of Object.keys(dict)) n[k] = 0;
  for (const id of HERO_IDS) {
    const v = HEROES[id][key];
    for (const x of Array.isArray(v) ? v : [v]) if (n[x] !== undefined) n[x]++;
  }
  return n;
};
const clsN = count('cls', CLASSES), orgN = count('org', ORIGINS);
const reach = (dict, n, what) => {
  for (const k of Object.keys(dict)) {
    const max = dict[k].th[dict[k].th.length - 1];
    if (n[k] === 0) fail(`${what} «${dict[k].n}» не має жодного героя`);
    else if (n[k] < max) fail(`${what} «${dict[k].n}»: ${n[k]} героїв, а найвищий поріг ${max} — недосяжний`);
  }
};
reach(CLASSES, clsN, 'клас');
reach(ORIGINS, orgN, 'походження');

/* 5. Старі асети, які GDD велить зберегти */
for (const id of HERO_IDS) {
  const l = HEROES[id].legacy;
  if (!l) continue;
  if (!LEGACY_TYPES[l.asset] && !TYPES[l.asset]) fail(`${id}: посилається на асет «${l.asset}», якого немає в js/data.js`);
  if (l.keepId && id !== l.asset) fail(`${id}: GDD велить зберегти старий id «${l.asset}»`);
}
for (const k of Object.keys(TYPES)) {
  const used = isBibleHero(TYPES[k].n);
  if (!used) warn.push(`асет «${k}» (${TYPES[k].n}) не закріплений за жодним героєм нового ростеру`);
}

for (const k of KEYS) if (!isBibleHero(TYPES[k].n) || ['bogatyr','strilets','vodyanyk','volkhv'].includes(k)) fail(`непогоджений активний герой ${k}`);
pass(`активний ростер: ${KEYS.length} героїв Біблії; архівні ID виключено`);

/* 6. Числа: де вони є, а де їх ще немає */
const withBase = HERO_IDS.filter(id => HEROES[id].base);
for (const id of withBase) {
  const b = HEROES[id].base, t = LEGACY_TYPES[HEROES[id].legacy && HEROES[id].legacy.asset];
  if (!t) continue;
  for (const f of ['hp', 'atk', 'rng', 'as', 'spd', 'mana'])
    if (b[f] !== t[f]) fail(`${id}.base.${f} = ${b[f]}, а в js/data.js ${t[f]}`);
}
warn.push(`характеристик немає в ${total - withBase.length} з ${total} героїв — у GDD вони TBD (розділ 13)`);

/* 7. Кольори класів */
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// «redmean» — наближення людського сприйняття різниці кольорів, дешевше за Lab
const dist = (a, b) => {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b), rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
};
const cols = [];
for (const k of Object.keys(CLASSES)) {
  const c = CLASSES[k];
  if (!hex(c.col)) { fail(`клас «${c.n}»: «${c.col}» не схоже на колір #rrggbb`); continue; }
  cols.push([k, c]);
  if (c.ok) {
    const live = CLSCOL[c.legacy || c.n];
    if (!live) fail(`клас «${c.n}» позначений як наявний, але в CLSCOL його немає`);
    else if (live.toLowerCase() !== c.col.toLowerCase()) fail(`клас «${c.n}»: ${c.col}, а в js/data.js ${live}`);
  }
}
for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
  const d = dist(cols[i][1].col, cols[j][1].col);
  if (d < 1) fail(`однаковий колір у «${cols[i][1].n}» і «${cols[j][1].n}»`);
  else if (d < 90) warn.push(`кольори «${cols[i][1].n}» і «${cols[j][1].n}» близькі (${Math.round(d)}) — на малому чипі можуть зливатися`);
}
const notOk = cols.filter(([, c]) => !c.ok).length;
if (notOk) warn.push(`${notOk} з ${cols.length} кольорів класів чекають рішення замовника (ok:false)`);

/* Звіт */
const line = (s, p) => console.log(`${p} ${s}`);
for (const s of ok) line(s, '  ok');
console.log('');
console.log('класи:', Object.keys(CLASSES).map(k => `${CLASSES[k].n} ${clsN[k]}`).join(', '));
console.log('походження:', Object.keys(ORIGINS).map(k => `${ORIGINS[k].n} ${orgN[k]}`).join(', '));
console.log('');
for (const s of warn) line(s, 'увага');
for (const s of err) line(s, 'ПОМИЛКА');
console.log('');
console.log(err.length ? `${err.length} помилок` : 'помилок немає');
process.exit(err.length ? 1 : 0);
