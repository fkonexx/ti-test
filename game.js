// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.4 — ігрова логіка (без мережі)
//  Випадкова долина серед гір, ріка Злата й три мости, гільдія з рівнями 1–20,
//  дерево перків, Плац/Зодчівня/Застава/Хутір, монстри, дари ріки,
//  квести, зима. Сервер лише передає команди й стан.
// ============================================================
'use strict';

const W = 130, H = 130;
const COLORS = ['red', 'blue', 'green', 'yellow'];
const TICK_MS = 120, DT = TICK_MS / 1000;
const PEACE_TIME = 90;
const DAY_CYCLE = 110, DAY_LEN = 70;
const WINTER = { w: 1200, b: 1500, c: 1800 };          // зима · хуртовина · велика стужа
const LVL_CAP = 20, PEAK = 12;
const TIERS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
const SEP = 0.8;
const REPAIR_DELAY = 60, REPAIR_PER_SEC = 10 / 60;
const SCOUT_RESPAWN = 120;
const FLAG = { vision: 5, slots: 2, radius: 3 };
const MINE = { arm: 5, trigger: 0.8, boom: 2.0, max: 15, spacing: 2, heavy: 130 };
const MINE_LETHAL = new Set(['sword', 'archer', 'mage', 'spear', 'assassin', 'priest']);
const ARMY_PER_BARRACKS = 7;
const BASE_RATE = 0.25;                 // ресурсу за секунду з однієї видобувної споруди
const GOLD_RATE = 0.18;                 // золота за секунду з шахти на Золотій косі
const FARMSTEAD_RATE = 0.25;            // Хутір: кожного ресурсу за секунду
const CAP_BASE = 150, CAP_STORAGE = 100;
const PASSIVE_XP = 1.5;
const ABILITY_CD = 240;
const QUEST_TIME = 240, QUEST_FIRST = 20;

// ---- Дозор: за рівнем 1..5 ----
const SCOUT_VISION = [0, 7, 8, 8, 11, 13];
const SCOUT_SPEED = [0, 3.6, 3.8, 4.2, 4.3, 4.6];
const FLAG_CAP = [0, 0, 1, 2, 3, 3];
const MINE_DETECT = [0, 0, 0, 2.5, 4, 6];

// ---- герої ----
const UNIT = {
  sword:     { hp: 85,  dmg: 10, range: 1.1, cd: 0.8,  speed: 2.6, aggro: 4.5, cost: { food: 6 }, build: 7, cls: 'std', plac: 1 },
  archer:    { hp: 55,  dmg: 9,  range: 5.5, cd: 1.0,  speed: 2.4, aggro: 7.0, cost: { food: 6 }, build: 8, cls: 'std', plac: 1 },
  spear:     { hp: 100, dmg: 11, range: 1.5, cd: 0.9,  speed: 2.5, aggro: 4.5, cost: { food: 8 }, build: 10, cls: 'std', plac: 2 },
  mage:      { hp: 50,  dmg: 14, range: 5.0, cd: 1.3,  speed: 2.2, aggro: 6.5, cost: { food: 4, gold: 6 }, build: 10, splash: 1.8, splashPct: 0.6, cls: 'elite', plac: 3 },
  priest:    { hp: 60,  dmg: 0,  range: 0,   cd: 0,    speed: 2.5, aggro: 0,   cost: { food: 5, gold: 7 }, build: 14, support: true, heal: 6, healRange: 5.0, healCd: 1.5, cls: 'elite', plac: 3 },
  assassin:  { hp: 65,  dmg: 15, range: 1.0, cd: 0.65, speed: 3.8, aggro: 5.0, cost: { food: 4, gold: 6 }, build: 12, cls: 'elite', plac: 4 },
  commander: { hp: 190, dmg: 0,  range: 0,   cd: 0,    speed: 2.6, aggro: 0,   cost: { food: 7, gold: 15 }, build: 20, support: true, aura: 7.0, auraBonus: 0.25, max1: true, cls: 'elite', plac: 5 },
  catapult:  { hp: 210, dmg: 16, range: 6.5, cd: 2.3,  speed: 1.1, aggro: 8.0, cost: { food: 4, gold: 9, wood: 6, stone: 4 }, build: 24, splash: 1.5, splashPct: 0.6, cls: 'siege', zod: 4, workshop: true },
  ram:       { hp: 240, dmg: 20, range: 1.4, cd: 2.0,  speed: 1.3, aggro: 8.0, cost: { food: 4, gold: 10, wood: 10, stone: 6 }, build: 20, antiBuilding: true, cls: 'siege', zod: 3, workshop: true },
};
// множник шкоди між класами (хто б'є → кого)
const CLS = {
  std:   { std: 1.0,  elite: 0.85, siege: 1.25, bld: 0.35 },
  elite: { std: 1.15, elite: 1.0,  siege: 1.0,  bld: 0.35 },
  siege: { std: 0.4,  elite: 0.4,  siege: 0.5,  bld: 2.0 },
  bld:   { std: 1.0,  elite: 0.8,  siege: 1.3,  bld: 0 },
};

// ---- споруди ----
const BUILD = {
  guild:     { hp: 2400, range: 6.0, dmg: 18, cd: 1.2 },
  outpost:   { hp: 2000, range: 6.0, dmg: 26, cd: 1.0 },                       // Застава
  farmstead: { hp: 300, cost: {}, max: 1, zod: 0, time: 60 },          // Хутір
  drill:     { hp: 400, cost: {}, max: 1, zod: 0, time: 60 },          // Плац
  craft:     { hp: 400, cost: {}, max: 1, zod: 0, time: 60 },          // Зодчівня
  farm:      { hp: 160, cost: { wood: 6, stone: 3 }, res: 'food', kind: 'farm', zod: 1 },
  lumber:    { hp: 180, cost: { wood: 3, stone: 6 }, res: 'wood', kind: 'lumber', zod: 1 },
  mine:      { hp: 180, cost: { wood: 7, stone: 3 }, res: 'stone', kind: 'mine', zod: 1 },
  storage:   { hp: 220, cost: { wood: 20, stone: 10 }, zod: 1, max: 5 },
  barracks:  { hp: 300, cost: { wood: 12, stone: 12 }, zod: 1 },
  wall:      { hp: 175, cost: { wood: 2, stone: 4 }, zod: 1, wall: true },
  tower:     { hp: 350, cost: { wood: 10, stone: 16 }, range: 5.5, dmg: 13, cd: 1.0, zod: 2 },
  market:    { hp: 220, cost: { wood: 22, stone: 18 }, zod: 2, max: 1 },
  workshop:  { hp: 350, cost: { wood: 16, stone: 20, gold: 12 }, zod: 3, max: 1 },
  cannon:    { hp: 450, cost: { wood: 14, stone: 24, gold: 14 }, range: 7.0, dmg: 28, cd: 2.2, splash: 1.6, splashPct: 0.6, zod: 4 },
  landmine:  { hp: 30, cost: { wood: 2, stone: 7, gold: 4 }, zod: 5, isMine: true },
  flag:      { hp: 180, cost: { wood: 20, stone: 20, gold: 50 } },
};
const RAZE_XP = { guild: 0, outpost: 300, farmstead: 40, drill: 60, craft: 60, barracks: 40, tower: 40, cannon: 60, workshop: 60, market: 40, storage: 30, flag: 40, wall: 5, landmine: 5, farm: 20, lumber: 20, mine: 20 };
const KILL_XP = { std: 5, elite: 10, siege: 15 };

// ---- біоми: 0 скелі · 1 рівнина · 2 ліс · 3 прадавній ліс · 4 чорнозем · 5 багата руда · 6 золота жила ----
const BIOME_MULT = [
  { mine: 1.5, lumber: 0.75, farm: 0.75 }, { mine: 0.75, lumber: 1.0, farm: 1.5 }, { mine: 0.75, lumber: 1.5, farm: 0.75 },
  { mine: 0.75, lumber: 2.0, farm: 0.75 }, { mine: 0.75, lumber: 1.0, farm: 2.0 }, { mine: 2.0, lumber: 0.75, farm: 0.75 }, { mine: 1.0, lumber: 1.0, farm: 1.0 },
];

// ---- перки: 4 гілки × 10 віх: рівні 2–8, 10 — активне вміння, 12 — вершина, 14–20 — легендарні ----
const BRANCHES = ['war', 'eng', 'def', 'eco'];
const PERKS = {
  war: ['steel', 'march', 'veterans', 'druzhyna', 'warcry', 'legion', 'blades', 'medics', 'bloodlust', 'champions'],
  eng: ['carpenters', 'siegeschool', 'heavyshot', 'fieldshop', 'rockfall', 'siegemasters', 'axles', 'longrange', 'overclock', 'wreckers'],
  def: ['masonry', 'watch', 'militia', 'unbreakable', 'bulwark', 'ancestors', 'bogs', 'beacons', 'stoneskin', 'laststand'],
  eco: ['fertile', 'granaries', 'hunters', 'tradehouse', 'mercenaries', 'goldenage', 'harvest', 'levy', 'treasury', 'winterstock'],
};
const ABILITIES = new Set(['warcry', 'rockfall', 'bulwark', 'mercenaries']);

// ---- монстри ----
const MOB = {
  wolf:     { hp: 70,   dmg: 6,  cd: 1.0, range: 1.1, speed: 2.8, aggro: 4.0 },
  bandit:   { hp: 110,  dmg: 9,  cd: 1.0, range: 1.2, speed: 2.5, aggro: 4.5 },
  troll:    { hp: 800,  dmg: 30, cd: 1.8, range: 1.6, speed: 1.8, aggro: 3.5 },
  guardian: { hp: 1600, dmg: 32, cd: 1.6, range: 2.2, speed: 1.6, aggro: 5.0, splash: 1.5 },
};
const CAMP = {
  wolves:   { mob: 'wolf', n: 3, xp: 40, res: { food: 12 }, respawn: 120 },
  bandits:  { mob: 'bandit', n: 3, xp: 100, res: { gold: 15 }, respawn: 240 },
  troll:    { mob: 'troll', n: 1, xp: 150, res: { wood: 15, stone: 15 }, respawn: 360 },
  guardian: { mob: 'guardian', n: 1, xp: 250, res: { gold: 20 }, respawn: 480 },
};
const LEASH = 6;

// ---- квести ----
const QUESTS = {
  fight: [
    { id: 'kill', text: 'Знищ 6 ворожих воїнів', n: 6, k: 'kills' },
    { id: 'raze', text: 'Зруйнуй 2 ворожі споруди', n: 2, k: 'razed' },
    { id: 'camp', text: 'Розбий будь-який табір монстрів', n: 1, k: 'camps' },
    { id: 'troll', text: 'Здолай троля біля мосту', n: 1, k: 'trolls' },
  ],
  map: [
    { id: 'gifts', text: 'Збери 4 дари ріки', n: 4, k: 'gifts' },
    { id: 'island', text: 'Утримай Золоту косу 60 с', n: 60, k: 'islandT' },
    { id: 'flagx', text: 'Постав прапор за річкою', n: 1, k: 'flagsX' },
    { id: 'find', text: 'Знайди ворожу імперію', n: 1, k: 'found' },
  ],
  eco: [
    { id: 'build', text: 'Збудуй 4 споруди', n: 4, k: 'built' },
    { id: 'hire', text: 'Найми 6 воїнів', n: 6, k: 'made' },
    { id: 'gather', text: 'Видобудь 120 ресурсів', n: 120, k: 'gathered' },
    { id: 'up', text: 'Прокачай Плац, Зодчівню або Дозор', n: 1, k: 'upgrades' },
  ],
};

// ============================================================
//  дрібні помічники
// ============================================================
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function r2(v) { return Math.round(v * 100) / 100; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function playerOf(s, i) { if (i == null || i < 0) return null; const pm = s._pm || (s._pm = []); const c = pm[i]; if (c && c.index === i) return c; const p = s.players.find(q => q.index === i); pm[i] = p; return p; }
function has(p, id) { return !!(p && p.perks[id]); }
function winterPhase(s) { const w = s.wt; return s.t >= w.c ? 3 : s.t >= w.b ? 2 : s.t >= w.w ? 1 : 0; }
function isNight(s) { return (s.t % DAY_CYCLE) >= DAY_LEN; }

// ============================================================
//  карта 9.1: долина неправильної форми серед гір.
//  Ріка Злата тече в будь-якому напрямку (вертикально, горизонтально, навскоси),
//  Золота коса зсунута від центру, хребти й озерця ховають закутки, старти — випадкові, але рівні.
//  terr: 0 суша · 1 вода · 2 міст · 3 острів · 4 гори
// ============================================================
const INF = 1e9;
function passT(t) { return t !== 1 && t !== 4; }
// відстані по прохідних клітинках до будь-якого з джерел (кроки 10/14, без зрізання кутів)
const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
function distField(terr, src) {
  const D = new Int32Array(W * H).fill(INF); const B = Array.from({ length: 15 }, () => []); let left = 0;
  for (const i of src) if (passT(terr[i]) && D[i] !== 0) { D[i] = 0; B[0].push(i); left++; }
  for (let d = 0; left > 0; d++) {
    const q = B[d % 15];
    while (q.length) {
      const i = q.pop(); left--; if (D[i] !== d) continue;
      const x = i % W, y = (i / W) | 0;
      for (let k = 0; k < 8; k++) {
        const nx = x + NB[k][0], ny = y + NB[k][1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (!passT(terr[j])) continue;
        if (k > 3 && (!passT(terr[y * W + nx]) || !passT(terr[ny * W + x]))) continue;
        const nd = d + NB[k][2]; if (nd < D[j]) { D[j] = nd; B[nd % 15].push(j); left++; }
      }
    }
  }
  return D;
}
function genShape() {
  const cx = W / 2 + rnd(-9, 9), cy = Math.round(H / 2 + rnd(-12, 12));
  const slope = rnd(0.1, 0.75) * (Math.random() < 0.5 ? -1 : 1), a1 = rnd(3, 8), f1 = rnd(0.045, 0.08), p1 = rnd(0, 6.3), a2 = rnd(1, 2.6), f2 = rnd(0.12, 0.18), p2 = rnd(0, 6.3);
  const rx = (y) => { const dy = y - cy, ad = Math.abs(dy); let k = clamp((ad - 12) / 16, 0, 1); k = k * k * (3 - 2 * k); return clamp(cx + k * (slope * Math.sign(dy) * (ad - 12) + a1 * Math.sin(f1 * y + p1) + a2 * Math.sin(f2 * y + p2)), 14, W - 14); };
  const rd = (x, y) => Math.abs(x + 0.5 - rx(y)) / Math.sqrt(1 + Math.min(2, (rx(y + 1) - rx(y - 1)) ** 2 / 4));   // відстань до русла
  const terr = new Uint8Array(W * H);
  // контур долини: коло з випадковими «пелюстками» + дрібна нерівність краю
  const hs = [2, 3, 4, 5, 7].map((k, i) => ({ k, a: rnd(0.4, 1) * [8, 8, 6, 4, 2.5][i], p: rnd(0, 6.3) }));
  const inside = (x, y) => { const dx = x + 0.5 - W / 2, dy = y + 0.5 - H / 2, th = Math.atan2(dy, dx); let r = 63; for (const h of hs) r += h.a * Math.cos(h.k * th + h.p); return Math.hypot(dx, dy) < r && x > 2 && y > 2 && x < W - 3 && y < H - 3; };
  for (let y = 0; y < H; y++) {
    const dy = Math.abs(y - cy);
    for (let x = 0; x < W; x++) {
      const d = rd(x, y); let t = inside(x, y) ? 0 : 4;
      if (dy <= 6) { if (d < 4.5) t = 3; else if (d < 7.5) t = 1; }
      else if (dy <= 10) { if (d < 2 + 5.5 * (1 - (dy - 6) / 4)) t = 1; }
      else if (d < 2) t = 1;
      terr[y * W + x] = t;
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 4 : terr[y * W + x];
  // ---- мости ----
  const spans = (y) => { const sp = []; let x = 0; while (x < W) { if (at(x, y) === 1) { const a = x; while (at(x, y) === 1) x++; sp.push([a, x - 1]); } else x++; } return sp; };
  const bridges = [];
  const mk = (by, main) => {
    for (let [a, b] of spans(by)) {
      for (let y = by - 1; y <= by + 1; y++) for (const [a2, b2] of spans(y)) if (b2 >= a - 2 && a2 <= b + 2) { a = Math.min(a, a2); b = Math.max(b, b2); }
      for (let y = by - 1; y <= by + 1; y++) for (let x = a; x <= b; x++) if (terr[y * W + x] !== 3) terr[y * W + x] = 2;
      bridges.push({ id: bridges.length, main, a: { x: a - 1, y: by }, b: { x: b + 1, y: by }, x: Math.round((a + b) / 2), y: by });
    }
  };
  const open = (by) => { const sp = spans(by); if (sp.length !== 1) return false; const [a, b] = sp[0]; if (b - a > 9) return false; for (let y = by - 3; y <= by + 3; y++) for (let k = 1; k <= 8; k++) { if (k < 3 && (y < by - 1 || y > by + 1)) continue; if (at(a - k, y) === 4 || at(b + k, y) === 4) return false; } return true; };
  mk(cy, true);
  for (const sgn of [-1, 1]) {
    const cand = []; for (let d = 24; d <= 44; d++) { const by = cy + sgn * d; if (by > 8 && by < H - 9 && open(by)) cand.push(by); }
    if (!cand.length) return null; mk(cand[(Math.random() * cand.length) | 0], false);
  }
  // ---- хребти та озерця всередині долини ----
  const far = (x, y, d) => rd(x, y) > d && Math.hypot(x - cx, y - cy) > 16 && bridges.every(b => Math.hypot(b.x - x, b.y - y) > 13);
  const ridges = 8 + (Math.random() * 4 | 0);
  for (let k = 0; k < ridges; k++) {
    let x = rnd(10, W - 10), y = rnd(10, H - 10), a = rnd(0, 6.3); const len = 7 + Math.random() * 11, th = rnd(1.2, 2.3);
    for (let i = 0; i < len; i++) {
      const R = th * (0.75 + 0.4 * Math.sin(i / len * Math.PI));
      for (let yy = Math.floor(y - 3); yy <= y + 3; yy++) for (let xx = Math.floor(x - 3); xx <= x + 3; xx++) if (at(xx, yy) === 0 && Math.hypot(xx - x, yy - y) < R && far(xx, yy, 7)) terr[yy * W + xx] = 4;
      a += rnd(-0.45, 0.45); x += Math.cos(a) * 1.2; y += Math.sin(a) * 1.2;
    }
  }
  for (let k = 0; k < 3; k++) { const x = rnd(14, W - 14), y = rnd(14, H - 14), rX = rnd(2, 3.8), rY = rnd(1.8, 3.2); if (!far(x, y, 11)) continue; for (let yy = Math.floor(y - 5); yy <= y + 5; yy++) for (let xx = Math.floor(x - 5); xx <= x + 5; xx++) if (at(xx, yy) === 0 && ((xx - x) / rX) ** 2 + ((yy - y) / rY) ** 2 < 1) terr[yy * W + xx] = 1; }
  // ---- недосяжні клаптики стають горами ----
  const D = distField(terr, [bridges[0].a.y * W + bridges[0].a.x]); const area = [0, 0];
  for (const b of bridges) if (D[b.a.y * W + b.a.x] >= INF || D[b.b.y * W + b.b.x] >= INF) return null;
  const side = new Int8Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (terr[i] === 0 && D[i] >= INF) terr[i] = 4; if (terr[i] === 3) side[i] = 2; else if (terr[i] === 0) { side[i] = x + 0.5 < rx(y) ? 0 : 1; area[side[i]]++; } }
  if (Math.min(area[0], area[1]) < 3300 || Math.min(area[0], area[1]) / Math.max(area[0], area[1]) < 0.62) return null;
  // ---- береги для дарів ріки: пари клітинок навпроти ----
  const banks = [];
  for (let y = 5; y < H - 5; y++) { if (Math.abs(y - cy) < 13 || bridges.some(b => Math.abs(b.y - y) < 5)) continue; const sp = spans(y).filter(([a, b]) => rx(y) >= a - 2 && rx(y) <= b + 3); if (sp.length !== 1) continue; const [a, b] = sp[0]; if (at(a - 1, y) === 0 && at(b + 1, y) === 0) banks.push([{ x: a - 1, y }, { x: b + 1, y }]); }
  if (banks.length < 12) return null;
  let M = { terr, side, bridges, banks, island: { x: Math.round(cx), y: cy } };
  // половина карт — ріка «горизонтальна»: міняємо осі місцями
  if (Math.random() < 0.5) {
    const T = (arr, C) => { const o = new C(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[x * W + y] = arr[y * W + x]; return o; }; const f = p => ({ x: p.y, y: p.x });
    M = { terr: T(terr, Uint8Array), side: T(side, Int8Array), bridges: bridges.map(b => ({ id: b.id, main: b.main, a: f(b.a), b: f(b.b), x: b.y, y: b.x })), banks: banks.map(p => p.map(f)), island: f(M.island) };
  }
  M.nobuild = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = M.terr[y * W + x]; if (t === 1 || t === 4) M.nobuild[y * W + x] = 1; if (t === 2) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const c = x + dx, r = y + dy; if (c >= 0 && c < W && r >= 0 && r < H) M.nobuild[r * W + c] = 1; } }
  return M;
}
// ---- старти: випадкові закутки, але з рівною дорогою до мосту й достатньо далеко одне від одного ----
function pickSpawns(M, n) {
  const { terr, side } = M, S = new Int32Array((W + 1) * (H + 1)), Mt = new Int32Array((W + 1) * (H + 1)), Wt = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const t = terr[y * W + x], j = (y + 1) * (W + 1) + x + 1; const f = (A, v) => { A[j] = v + A[j - 1] + A[j - W - 1] - A[j - W - 2]; }; f(S, t === 0 ? 1 : 0); f(Mt, t === 4 ? 1 : 0); f(Wt, t === 1 || t === 2 ? 1 : 0); }
  const sum = (A, x, y, r) => { const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(W, x + r + 1), y1 = Math.min(H, y + r + 1), Q = W + 1; return A[y1 * Q + x1] - A[y0 * Q + x1] - A[y1 * Q + x0] + A[y0 * Q + x0]; };
  const DB = distField(terr, M.bridges.flatMap(b => [b.a.y * W + b.a.x, b.b.y * W + b.b.x]));
  const cand = [[], []];
  for (let y = 9; y < H - 9; y++) for (let x = 9; x < W - 9; x++) { const sd = side[y * W + x]; if (sd !== 0 && sd !== 1) continue; if (sum(S, x, y, 4) < 81 || sum(S, x, y, 7) < 190 || sum(Wt, x, y, 10) > 0) continue; cand[sd].push({ cx: x, cy: y, sd, db: DB[y * W + x] / 10, nook: Math.min(1, sum(Mt, x, y, 13) / 160) }); }
  const flip = Math.random() < 0.5 ? 1 : 0, sides = (n === 3 ? [0, 0, 1] : n >= 4 ? [0, 0, 1, 1] : [0, 1]).map(v => v ^ flip).slice(0, n);
  if (sides.some(v => cand[v].length < 25)) return null;
  for (let relax = 0; relax < 4; relax++) {
    let best = null, bs = -1; const minD = (n === 2 ? 58 : 44) - relax * 5, tol = 9 + relax * 6;
    for (let k = 0; k < 500; k++) {
      const set = sides.map(v => cand[v][(Math.random() * cand[v].length) | 0]); let ok = true;
      for (let i = 0; i < n && ok; i++) for (let j = i + 1; j < n; j++) if (dist(set[i].cx, set[i].cy, set[j].cx, set[j].cy) < minD) { ok = false; break; }
      if (!ok) continue; const ds = set.map(c => c.db); if (Math.max(...ds) - Math.min(...ds) > tol) continue;
      const sc = Math.random() + set.reduce((a, c) => a + c.nook, 0) / n * 0.8; if (sc > bs) { bs = sc; best = set; }
    }
    if (best) { for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [best[i], best[j]] = [best[j], best[i]]; } return best; }
  }
  return null;
}
function buildMap(n) { for (let k = 0; k < 400; k++) { const M = genShape(); if (!M) continue; const sp = pickSpawns(M, n); if (sp) { M.spawns = sp; return M; } } throw new Error('карту не згенеровано'); }

function terrAt(s, x, y) { const c = Math.round(x), r = Math.round(y); if (c < 0 || c >= W || r < 0 || r >= H) return 4; return s.terr[r * W + c]; }
function isBlocked(s, x, y) { return !passT(terrAt(s, x, y)); }                 // вода або гори
function sideAt(s, x, y) { return s.side[clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)]; }
function onIsland(s, x, y) { return terrAt(s, x, y) === 3; }
// найближча прохідна клітинка (якщо тапнули у воду чи гори)
function nearestLand(s, x, y) {
  const c = clamp(Math.round(x), 0, W - 1), r = clamp(Math.round(y), 0, H - 1);
  if (passT(s.terr[r * W + c])) return [x, y];
  for (let rad = 1; rad < W; rad++) { let best = null, bd = 1e9; for (let dy = -rad; dy <= rad; dy++) { const st = Math.abs(dy) === rad ? 1 : 2 * rad; for (let dx = -rad; dx <= rad; dx += st) { const cc = c + dx, rr = r + dy; if (cc < 0 || cc >= W || rr < 0 || rr >= H || !passT(s.terr[rr * W + cc])) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [cc, rr]; } } } if (best) return best; }
  return [x, y];
}
// ---- навігація: поле відстаней до цілі (спільне для всього загону, кеш 48 цілей) + «зрізання» по прямій видимості ----
function los(terr, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 0.3));
  for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n); if (x < 0 || x >= W || y < 0 || y >= H) return false; if (!passT(terr[y * W + x])) return false; }
  return true;
}
function fieldTo(s, dx, dy) {
  const key = clamp(Math.round(dy), 0, H - 1) * W + clamp(Math.round(dx), 0, W - 1); const M = s._fields || (s._fields = new Map());
  let F = M.get(key); if (F) { M.delete(key); M.set(key, F); return F; }
  F = distField(s.terr, [key]); M.set(key, F); if (M.size > 48) M.delete(M.keys().next().value); return F;
}
function routeStep(s, x, y, dx, dy, stuck) {
  if (!stuck && los(s.terr, x, y, dx, dy)) return [dx, dy];
  const F = fieldTo(s, dx, dy); let c = clamp(Math.round(x), 0, W - 1), r = clamp(Math.round(y), 0, H - 1);
  if (F[r * W + c] >= INF) return [dx, dy];
  let best = null;
  for (let k = 0; k < 26; k++) {
    let bi = -1, bd = F[r * W + c];
    for (let q = 0; q < 8; q++) { const nx = c + NB[q][0], ny = r + NB[q][1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; if (q > 3 && (!passT(s.terr[r * W + nx]) || !passT(s.terr[ny * W + c]))) continue; const v = F[ny * W + nx]; if (v < bd) { bd = v; bi = q; } }
    if (bi < 0) break; c += NB[bi][0]; r += NB[bi][1];
    if (!best) { best = [c, r]; if (stuck) break; } else if (los(s.terr, x, y, c, r)) best = [c, r]; else if (k > 6) break;
  }
  return best || [dx, dy];
}
function routeCached(s, u, dx, dy) {
  const c = u._rt;
  if (c && c.dx === dx && c.dy === dy && s.t - c.at < 0.6 && Math.hypot(c.wx - u.x, c.wy - u.y) > 0.35) return [c.wx, c.wy];
  const wp = routeStep(s, u.x, u.y, dx, dy, u._stuck > 0); if (u._stuck > 0) u._stuck--;
  u._rt = { dx, dy, wx: wp[0], wy: wp[1], at: s.t };
  return wp;
}

// ---- біоми суші: великі ділянки + рідкісні плями; золото — лише на Золотій косі ----
function blob(g, terr, cx, cy, r, biome) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const c = cx + dx, rw = cy + dy; if (c >= 0 && c < W && rw >= 0 && rw < H && terr[rw * W + c] === 0) g[rw * W + c] = biome; } }
function generateBiomes(spawns, terr) {
  const g = new Array(W * H); const seeds = [], ph = Math.random() * 6.3;      // ph — хвилі, щоб межі біомів не були прямими
  for (let i = 0; i < 40; i++) seeds.push({ x: Math.random() * W, y: Math.random() * H, b: i % 3 });
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { let best = 1e9, b = 1; const wx = c + 3.4 * Math.sin(r * 0.19 + ph) + 1.6 * Math.sin(r * 0.47 + ph * 2), wy = r + 3.4 * Math.sin(c * 0.21 + ph * 3) + 1.6 * Math.sin(c * 0.43 + ph); for (const s of seeds) { const d = (s.x - wx) ** 2 + (s.y - wy) ** 2; if (d < best) { best = d; b = s.b; } } g[r * W + c] = b; }
  // біля кожної гільдії — по клаптю кожного базового біому, щоб старт був рівним
  for (const sp of spawns) { const a = Math.random() * 6.3; [0, 1, 2].forEach(b => blob(g, terr, Math.round(sp.cx + 6 * Math.cos(a + b * 2.1)), Math.round(sp.cy + 6 * Math.sin(a + b * 2.1)), 2, b)); }
  const land = (x, y, R) => { for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (terr[(y + dy) * W + x + dx] !== 0) return false; return true; };
  const place = (biome, count, rad) => { let made = 0, guard = 0; while (made < count && guard++ < 900) { const x = 8 + Math.floor(Math.random() * (W - 16)), y = 8 + Math.floor(Math.random() * (H - 16)); if (land(x, y, 2) && spawns.every(s => dist(s.cx, s.cy, x, y) > 20)) { blob(g, terr, x, y, rad, biome); made++; } } };
  place(3, 4, 2); place(4, 4, 2); place(5, 4, 2);
  for (let i = 0; i < W * H; i++) if (terr[i] === 3) g[i] = 6;
  return g;
}

// ============================================================
//  гравець
// ============================================================
function newStats() { return { made: 0, lost: 0, built: 0, blost: 0, kills: 0, razed: 0, gathered: 0 }; }
function newPlayer(index) {
  return {
    index, color: COLORS[index], alive: true, bot: false,
    res: { wood: 40, stone: 40, food: 30, gold: 15 },
    lvl: 1, xp: 0, perks: {}, picks: [], plac: 1, zod: 1, dozor: 1,
    ability: null, abilityCd: 0, warcryUntil: 0, bulwarkUntil: 0, militiaCd: 0, goldBuffUntil: 0,
    flagsOwned: 0, scoutRespawn: 0, marketCd: 0, found: [], posts: {}, home: null,
    quests: { cards: [], active: null, next: QUEST_TIME, k: -1, done: false }, qc: { kills: 0, razed: 0, camps: 0, trolls: 0, gifts: 0, islandT: 0, flagsX: 0, found: 0, built: 0, made: 0, gathered: 0, upgrades: 0 },
    notes: [], noteId: 0, giftsTaken: 0, campsCleared: 0, stats: newStats(),
  };
}
function note(p, text, kind) { p.notes.push({ i: ++p.noteId, t: text, k: kind || '' }); if (p.notes.length > 6) p.notes.shift(); }
function xpNeed(L) { return L < PEAK ? 100 * L : 700; }
function lvlHpMult(L) { return 1 + 0.05 * (Math.min(L, PEAK) - 1) + 0.03 * Math.max(0, L - PEAK); }
function lvlProdMult(L) { return 1 + 0.04 * (Math.min(L, PEAK) - 1) + 0.02 * Math.max(0, L - PEAK); }
function storageCap(s, p) { let n = 0; for (const b of s.buildings) if (b.owner === p.index && b.type === 'storage' && b.hp > 0) n++; return Math.round((CAP_BASE + CAP_STORAGE * n) * (has(p, 'granaries') ? 1.5 : 1)); }
function addRes(s, p, k, amt) { const cap = p._cap || storageCap(s, p); const cur = p.res[k] || 0; if (cur >= cap) return 0; const add = Math.min(amt, cap - cur); p.res[k] = cur + add; return add; }
function buildRadius(p) { return 6 + 2 * p.zod; }
function addXP(s, p, amt) {
  if (!p || !p.alive || amt <= 0) return;
  if (s.xpMul) amt *= s.xpMul;
  p.xp += amt;
  while (p.lvl < LVL_CAP && p.xp >= xpNeed(p.lvl)) {
    p.xp -= xpNeed(p.lvl); p.lvl++;
    note(p, '★ Гільдія — рівень ' + p.lvl + (TIERS.includes(p.lvl) ? ' · обери перк!' : ''), 'lvl');
    relevelBuildings(s, p);
  }
  if (p.lvl >= LVL_CAP) p.xp = Math.min(p.xp, xpNeed(p.lvl) - 1);
}
function pickTier(p) { const t = p.picks.length; if (t >= TIERS.length) return -1; return p.lvl >= TIERS[t] ? t : -1; }

// ---- вартість з урахуванням перків ----
function unitCost(p, type) {
  const c = Object.assign({}, UNIT[type].cost); let m = 1;
  if (UNIT[type].cls === 'elite' && has(p, 'druzhyna')) m *= 0.8;
  if (UNIT[type].cls === 'siege' && has(p, 'siegeschool')) m *= 0.75;
  if (has(p, 'levy')) m *= 0.85;
  if (m !== 1) for (const k in c) c[k] = Math.max(1, Math.round(c[k] * m));
  return c;
}
function buildCost(p, type) {
  const c = Object.assign({}, BUILD[type].cost || {});
  if (has(p, 'carpenters') && type !== 'flag') for (const k in c) c[k] = Math.max(1, Math.round(c[k] * 0.85));
  return c;
}
const UPG_MAX = { plac: 6, zod: 6, dozor: 5 };
const DOZOR_COST = [null, null, { wood: 20, stone: 20 }, { wood: 40, stone: 40, gold: 10 }, { wood: 60, stone: 60, gold: 25 }, { wood: 80, stone: 80, gold: 40 }];
function upgradeCost(what, L) {
  if (what === 'plac') return { food: 10 * L, wood: 6 * L, gold: L >= 4 ? 6 * L : 0 };
  if (what === 'zod') return { wood: 10 * L, stone: 8 * L, gold: L >= 4 ? 5 * L : 0 };
  return DOZOR_COST[L] || {};
}
function canPay(p, c) { for (const k in c) if ((p.res[k] || 0) < (c[k] || 0)) return false; return true; }
function pay(p, c) { for (const k in c) p.res[k] -= (c[k] || 0); }

// ---- HP / шкода ----
function unitMaxHp(p, type, u) {
  const def = UNIT[type]; let m = 1;
  if (def.cls === 'std' && p.plac >= 2) m += 0.05;
  if (p.plac >= 6) m += 0.10;
  if (def.cls === 'siege' && has(p, 'siegemasters')) m += 0.5;
  if (has(p, 'champions')) m += 0.10;
  if (u && u.vet) m += 0.2;
  return Math.round(def.hp * m);
}
function buildingMaxHp(p, type) {
  if (type === 'landmine') return BUILD.landmine.hp;
  let m = 1;
  if (type !== 'flag') m *= lvlHpMult(p.lvl);
  if (p.zod >= 6 && type !== 'guild' && type !== 'outpost') m *= 1.2;
  if ((type === 'wall' || type === 'tower') && has(p, 'masonry')) m *= 1.25;
  if (type === 'outpost' && has(p, 'unbreakable')) m *= 1.4;
  if (type === 'guild' && has(p, 'laststand')) m *= 1.25;
  if (type === 'flag' && p.dozor >= 5) m *= 1.5;
  return Math.round(BUILD[type].hp * m);
}
function relevelBuildings(s, p) { for (const b of s.buildings) { if (b.owner !== p.index || b.type === 'landmine') continue; const ratio = b.hp / b.maxHp; b.maxHp = buildingMaxHp(p, b.type); b.hp = Math.max(1, Math.round(b.maxHp * ratio)); } }
function relevelUnits(s, p) { for (const u of s.units) { if (u.owner !== p.index || u.scout) continue; const old = u.maxHp; u.maxHp = unitMaxHp(p, u.type, u); u.hp = Math.min(u.maxHp, u.hp + Math.max(0, u.maxHp - old)); if (u.hp < 1) u.hp = 1; } }

// ============================================================
//  створення об'єктів
// ============================================================
// володіння = клітинки довкола споруд, що стоять. Перераховуємо лише коли змінився набір споруд
function regrid(s) {
  let sig = s.buildings.length; for (const b of s.buildings) sig = (sig * 31 + b.id) | 0; if (sig === s._gridSig) return; s._gridSig = sig; s.grid.fill(-1);
  for (const b of s.buildings) { if (b.type === 'landmine') continue; const rad = b.type === 'guild' ? 2 : 1; for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const c = b.cx + dx, r = b.cy + dy, i = r * W + c; if (c >= 0 && c < W && r >= 0 && r < H && passT(s.terr[i]) && s.grid[i] === -1) s.grid[i] = b.owner; } }
}

// ============================================================
//  9.2: нейтральні аванпости — по одному на кожному березі
// ============================================================
const POST = { r: 4, hold: 60, vision: 17, xp: 100 };
function placePosts(s, D) {
  s.posts = []; const wet = i => s.terr[i] === 1 || s.terr[i] === 2 || s.terr[i] === 3;
  for (const side of [0, 1]) {
    const mine = s.spawns.map((sp, k) => ({ sp, F: D[k] })).filter(o => sideAt(s, o.sp.cx, o.sp.cy) === side), list = mine.length ? mine : s.spawns.map((sp, k) => ({ sp, F: D[k] }));
    let best = null, bs = 1e9;
    for (const river of [13, 9, 6]) {   // відстань до ріки: що далі, то краще; у тісній долині — м'якша умова
      for (let k = 0; k < 2500; k++) {
        const x = 7 + ((Math.random() * (W - 14)) | 0), y = 7 + ((Math.random() * (H - 14)) | 0); if (s.side[y * W + x] !== side) continue; let ok = true;
        for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) if (s.terr[(y + dy) * W + x + dx] !== 0) { ok = false; break; }
        if (!ok || s.spawns.some(sp => dist(sp.cx, sp.cy, x, y) < 18)) continue;
        for (let dy = -river; dy <= river && ok; dy += 2) for (let dx = -river; dx <= river; dx += 2) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= W || r >= H || dx * dx + dy * dy > river * river) continue; if (wet(r * W + c)) { ok = false; break; } }
        if (!ok) continue; const ds = list.map(o => o.F[y * W + x]); if (ds.some(d => d >= INF)) continue;
        const sc = Math.max(...ds) - Math.min(...ds) + Math.abs(Math.min(...ds) - 320) * 0.25;   // порівну від кожної гільдії цього берега, ≈32 клітинки шляху
        if (sc < bs) { bs = sc; best = { x, y }; }
      }
      if (best) break;
    }
    if (!best) continue;
    s.posts.push({ id: side, x: best.x, y: best.y, owner: -1, cap: -1, capT: 0 });
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s.nobuild[(best.y + dy) * W + best.x + dx] = 1;
  }
}
function stepPosts(s) {
  for (const q of s.posts) {
    if (q.owner >= 0) { const p = playerOf(s, q.owner); if (!p || !p.alive) q.owner = -1; }
    let one = -1, many = false; for (const u of s.units) { if (u.scout || u.hp <= 0 || dist(u.x, u.y, q.x, q.y) > POST.r) continue; if (one === -1) one = u.owner; else if (one !== u.owner) { many = true; break; } }
    if (one < 0 || many || one === q.owner) { q.cap = -1; q.capT = 0; continue; }                 // хтось чужий поруч або всі пішли — відлік з нуля
    if (q.cap !== one) { q.cap = one; q.capT = 0; } q.capT += DT;
    if (q.capT < POST.hold) continue;
    const was = playerOf(s, q.owner), now = playerOf(s, one); q.owner = one; q.cap = -1; q.capT = 0;
    if (was) { was.posts[q.id] = one; note(was, '🗼 Твій аванпост захопили', 'bad'); }
    if (now) { note(now, '🗼 Аванпост твій: видно все довкола · +' + POST.xp + ' слави', 'good'); addXP(s, now, POST.xp); }
    pushFeed(s, { k: 'post', o: one });
  }
}
function spawnUnit(s, owner, type, x, y, temp) {
  const p = playerOf(s, owner); const hp = unitMaxHp(p, type);
  const u = { id: s.nextId++, owner, type, x, y, mx: x, my: y, hasCmd: false, hp, maxHp: hp, cd: 0, lastHit: -99, lastAtk: -99, kills: 0, vet: false };
  if (temp) u.temp = s.t + temp;
  s.units.push(u);
  if (p && !temp) { p.stats.made++; p.qc.made++; }
  return u;
}
function spawnScout(s, owner, x, y) { s.units.push({ id: s.nextId++, owner, type: 'scout', scout: true, x, y, mx: x, my: y, hasCmd: false, hp: 40, maxHp: 40, cd: 0, hx: 0, hy: 1, lastHit: -99 }); }
function addBuilding(s, owner, type, cx, cy, flagId, initial) {
  const p = playerOf(s, owner); const def = BUILD[type];
  const maxHp = buildingMaxHp(p, type);
  const b = { id: s.nextId++, owner, type, cx, cy, hp: maxHp, maxHp, cd: 0, lastHit: -99 };
  if (type === 'barracks') b.queue = [];
  if (def.res) { const biome = s.biomes[cy * W + cx]; const gold = (type === 'mine' && biome === 6); b.resKind = gold ? 'gold' : def.res; b.rate = gold ? GOLD_RATE : BASE_RATE * BIOME_MULT[biome][def.kind]; b.biome = biome; b.acc = 0; }
  if (type === 'flag') { b.slots = FLAG.slots; b.used = 0; }
  if (type === 'landmine') { b.arm = MINE.arm; b.armed = false; }
  if (def.time && !initial) b.con = def.time;             // відбудова: поки триває, споруду не чіпають ні ворог, ні господар, і вона нічого не дає
  if (flagId != null) b.flag = flagId;
  s.buildings.push(b);
  regrid(s);
  if (type !== 'guild' && p && !initial) { p.stats.built++; p.qc.built++; }
  return b;
}

// ============================================================
//  нова гра
// ============================================================
function initGame(playerIdx, opts) {
  opts = opts || {};
  const map = buildMap(playerIdx.length), spawns = map.spawns;
  const s = {
    W, H, terr: map.terr, side: map.side, bridges: map.bridges, banks: map.banks, island: map.island, nobuild: map.nobuild, spawns, biomes: generateBiomes(spawns, map.terr),
    grid: new Array(W * H).fill(-1), units: [], buildings: [], players: [], mobs: [], camps: [], gifts: [], nextId: 1,
    winner: null, t: 0, peace: opts.peace != null ? opts.peace : PEACE_TIME, weather: 'clear', weatherTimer: 40, shots: [], fx: [], feed: [],
    wt: opts.winter || WINTER, xpMul: opts.xpMul || 1, giftT: opts.tutorial ? 5 : 10, phase: 0, tutorial: !!opts.tutorial,
  };
  playerIdx.forEach((pi, i) => {
    const p = newPlayer(pi); if (opts.bots && opts.bots.includes(pi)) p.bot = true; s.players.push(p);
    const gx = spawns[i].cx, gy = spawns[i].cy;
    // Застава — з боку найближчого мосту; решта — навколо гільдії, рівно через одну вільну клітинку
    const br = s.bridges.slice().sort((a, b) => dist(a.x, a.y, gx, gy) - dist(b.x, b.y, gx, gy))[0]; const vx = br.x - gx, vy = br.y - gy;
    const d = Math.abs(vx) >= Math.abs(vy) ? [Math.sign(vx) || 1, 0] : [0, Math.sign(vy) || 1], q = [-d[1], d[0]];
    p.home = { x: gx, y: gy, dir: d[0] || 1 };
    addBuilding(s, pi, 'guild', gx, gy, null, true);
    addBuilding(s, pi, 'outpost', gx + 2 * d[0], gy + 2 * d[1], null, true);
    addBuilding(s, pi, 'farmstead', gx - 2 * d[0], gy - 2 * d[1], null, true);
    addBuilding(s, pi, 'drill', gx + 2 * q[0], gy + 2 * q[1], null, true);
    addBuilding(s, pi, 'craft', gx - 2 * q[0], gy - 2 * q[1], null, true);
    if (!p.bot) spawnScout(s, pi, gx + 1, gy + 1);
  });
  // табори монстрів: вовки поруч, розбійники далі, ще кілька — у віддалених закутках
  const D = spawns.map(sp => distField(s.terr, [sp.cy * W + sp.cx]));
  placePosts(s, D);
  const spot = (ok) => { for (let k = 0; k < 4000; k++) { const x = 5 + ((Math.random() * (W - 10)) | 0), y = 5 + ((Math.random() * (H - 10)) | 0); if (s.side[y * W + x] !== 0 && s.side[y * W + x] !== 1) continue; if (s.posts.some(q => dist(q.x, q.y, x, y) < 9)) continue; let free = true; for (let dy = -1; dy <= 1 && free; dy++) for (let dx = -1; dx <= 1; dx++) if (s.terr[(y + dy) * W + x + dx] !== 0) { free = false; break; } if (free && s.camps.every(c => dist(c.x, c.y, x, y) > 9) && ok(y * W + x)) return [x, y]; } return null; };
  spawns.forEach((sp, i) => {
    const others = (j, m) => D.every((F, k) => k === i || F[j] > m);
    const w = spot(j => D[i][j] > 100 && D[i][j] < 150 && others(j, 200)); if (w) addCamp(s, 'wolves', w[0], w[1]);
    const b = spot(j => D[i][j] > 170 && D[i][j] < 260 && others(j, 200)); if (b) addCamp(s, 'bandits', b[0], b[1]);
  });
  for (let k = 0; k < spawns.length + 1; k++) { const f = spot(j => D.every(F => F[j] > 280)); if (f) addCamp(s, k % 2 ? 'wolves' : 'bandits', f[0], f[1]); }
  for (const br of s.bridges) if (!br.main) addCamp(s, 'troll', br.x, br.y);
  addCamp(s, 'guardian', s.island.x, s.island.y + 3);
  return s;
}
function addCamp(s, kind, x, y) {
  const [lx, ly] = nearestLand(s, x, y);
  const c = { id: s.camps.length, kind, x: lx, y: ly, alive: false, respawnAt: 0 };
  s.camps.push(c); spawnCamp(s, c); return c;
}
function spawnCamp(s, c) {
  const k = CAMP[c.kind], def = MOB[k.mob];
  for (let i = 0; i < k.n; i++) {
    const a = i / k.n * Math.PI * 2, r = k.n > 1 ? 0.9 : 0;
    s.mobs.push({ id: s.nextId++, camp: c.id, type: k.mob, x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, hx: c.x + Math.cos(a) * r, hy: c.y + Math.sin(a) * r, hp: def.hp, maxHp: def.hp, cd: 0, lastHit: -99, lastBy: -1 });
  }
  c.alive = true;
}

// ============================================================
//  просторова сітка
// ============================================================
const GCELL = 4, GW = Math.ceil(W / GCELL), GH = Math.ceil(H / GCELL);
function gcellOf(x, y) { return clamp((y / GCELL) | 0, 0, GH - 1) * GW + clamp((x / GCELL) | 0, 0, GW - 1); }
function buildGrids(s) {
  const ug = s._ug || (s._ug = Array.from({ length: GW * GH }, () => []));
  const bg = s._bg || (s._bg = Array.from({ length: GW * GH }, () => []));
  for (const a of ug) a.length = 0; for (const a of bg) a.length = 0;
  const cmds = s._cmds || (s._cmds = []); cmds.length = 0;
  for (const u of s.units) { if (u.hp <= 0) continue; ug[gcellOf(u.x, u.y)].push(u); if (u.type === 'commander') cmds.push(u); }
  for (const b of s.buildings) { if (b.hp <= 0) continue; bg[gcellOf(b.cx, b.cy)].push(b); }
  s._gok = true;
}
function eachNear(s, grid, list, x, y, r, fn) {
  if (!s._gok) { for (const o of list) fn(o); return; }
  const g = grid === 'u' ? s._ug : s._bg; const rr = r + 1;
  const c0 = clamp(((x - rr) / GCELL) | 0, 0, GW - 1), c1 = clamp(((x + rr) / GCELL) | 0, 0, GW - 1);
  const r0 = clamp(((y - rr) / GCELL) | 0, 0, GH - 1), r1 = clamp(((y + rr) / GCELL) | 0, 0, GH - 1);
  for (let gy = r0; gy <= r1; gy++) for (let gx = c0; gx <= c1; gx++) { const a = g[gy * GW + gx]; for (let k = 0; k < a.length; k++) fn(a[k]); }
}

// ============================================================
//  цілі та шкода
// ============================================================
// навчання: куди показувати стрілку (вовки, найближчий дар, ворожа Застава або гільдія)
function tutHint(s, p) {
  const h = p.home; if (!h) return null; const best = l => l.sort((a, b) => dist(a.x, a.y, h.x, h.y) - dist(b.x, b.y, h.x, h.y))[0]; const xy = o => o ? { x: Math.round(o.x), y: Math.round(o.y) } : null;
  const foe = s.buildings.find(b => b.owner !== p.index && b.type === 'outpost') || s.buildings.find(b => b.owner !== p.index && b.type === 'guild');
  return { w: xy(best(s.mobs.filter(m => m.type === 'wolf').map(m => ({ x: m.x, y: m.y })))), g: xy(best((s.gifts || []).map(g => ({ x: g.x, y: g.y })))), p: xy(best(s.posts.map(q => ({ x: q.x, y: q.y })))), i: xy(s.island), e: foe ? { x: foe.cx, y: foe.cy } : null, op: !!(foe && foe.type === 'outpost') };
}
function guildProtected(s, o) { return s.buildings.some(b => b.owner === o && b.type === 'outpost' && b.hp > 0); }
function nearestEnemyUnit(s, o, x, y, maxR, incScouts) { let best = null, bd = maxR; eachNear(s, 'u', s.units, x, y, maxR, u => { if (u.owner === o || u.hp <= 0 || (u.scout && !incScouts)) return; const d = dist(x, y, u.x, u.y); if (d <= bd) { bd = d; best = { ref: u, x: u.x, y: u.y, dist: d, kind: 'u' }; } }); return best; }
function nearestEnemyBuilding(s, o, x, y, maxR) { let best = null, bd = maxR; eachNear(s, 'b', s.buildings, x, y, maxR, b => { if (b.owner === o || b.hp <= 0 || b.con || b.type === 'landmine') return; if (b.type === 'guild' && guildProtected(s, b.owner)) return; const d = dist(x, y, b.cx, b.cy); if (d <= bd) { bd = d; best = { ref: b, x: b.cx, y: b.cy, dist: d, kind: 'b' }; } }); return best; }
function nearestMob(s, x, y, maxR) { let best = null, bd = maxR; for (const m of s.mobs) { if (m.hp <= 0) continue; const d = dist(x, y, m.x, m.y); if (d <= bd) { bd = d; best = { ref: m, x: m.x, y: m.y, dist: d, kind: 'm' }; } } return best; }
function nearestTarget(s, o, x, y, maxR, opts) {
  let best = null;
  const cand = [];
  if (!s.peace) {
    if (!opts.noUnits) cand.push(nearestEnemyUnit(s, o, x, y, maxR, opts.incScouts));
    if (!opts.noBuild) cand.push(nearestEnemyBuilding(s, o, x, y, maxR));
  }
  if (!opts.noMobs) cand.push(nearestMob(s, x, y, maxR));
  for (const c of cand) if (c && (!best || c.dist < best.dist)) best = c;
  return best;
}
function tgtCls(t) { if (t.kind === 'b') return 'bld'; if (t.kind === 'm') return 'std'; return UNIT[t.ref.type] ? UNIT[t.ref.type].cls : 'std'; }
function unitDamage(s, u, p, t) {
  const def = UNIT[u.type]; const tc = tgtCls(t);
  if (u.type === 'ram' && tc !== 'bld') return 0;
  let d = def.dmg * CLS[def.cls][tc];
  let m = 1;
  if (def.cls === 'std' && has(p, 'steel')) m += 0.10;
  if (p.plac >= 4) m += 0.05;
  if (p.plac >= 6) m += 0.10;
  if (has(p, 'blades')) m += 0.08;
  if (def.cls === 'siege' && tc === 'bld' && has(p, 'wreckers')) m += 0.2;
  if (u.vet) m += 0.2;
  if (s.t < p.warcryUntil) m += 0.3;
  if (def.cls === 'siege' && tc === 'bld' && has(p, 'heavyshot')) m += 0.25;
  if (hasCommanderNear(s, u.owner, u.x, u.y)) m += UNIT.commander.auraBonus;
  return d * m;
}
function hasCommanderNear(s, o, x, y) { for (const u of (s._gok ? s._cmds : s.units)) if (u.owner === o && u.type === 'commander' && u.hp > 0 && dist(x, y, u.x, u.y) <= UNIT.commander.aura) return true; return false; }
function buildingDamage(s, b, t) {
  const def = BUILD[b.type]; let d = def.dmg * CLS.bld[tgtCls(t)];
  if (b.type === 'guild' && has(playerOf(s, b.owner), 'laststand')) d *= 2;
  if (b.type === 'outpost') { const p = playerOf(s, b.owner); if (has(p, 'unbreakable')) d *= 1.4; if (winterPhase(s) >= 2) d *= 0.75; }
  return d;
}
// застосувати шкоду; atk — індекс гравця (або -1 для монстра)
function hit(s, atk, t, dmg, splash, splashPct) {
  const ref = t.ref;
  if (t.kind === 'b') {
    const owner = playerOf(s, ref.owner);
    if (ref.type === 'guild' && guildProtected(s, ref.owner)) return;
    if (owner && s.t < owner.bulwarkUntil) dmg *= 0.5;
    if (has(owner, 'stoneskin')) dmg *= 0.9;
    if (s.tutorial && ref.owner !== 0) dmg *= 4;                              // навчальний ворог слабший: одна хвиля з 12–14 воїнів має впоратись
    const was = ref.hp > 0; ref.hp -= dmg; ref.lastHit = s.t;
    if (ref.type === 'guild' && atk >= 0) addXP(s, playerOf(s, atk), dmg * 0.05 * (winterPhase(s) >= 2 ? 2 : 1));
    if (ref.type === 'outpost') ref._underAttack = s.t;
    if (was && ref.hp <= 0) creditBuilding(s, atk, ref);
  } else if (t.kind === 'u') {
    if (s.tutorial && ref.owner === 0) dmg *= 0.5;
    const was = ref.hp > 0; ref.hp -= dmg; ref.lastHit = s.t;
    if (was && ref.hp <= 0) creditUnit(s, atk, ref);
  } else if (t.kind === 'm') {
    const was = ref.hp > 0; ref.hp -= dmg; ref.lastHit = s.t; if (atk >= 0) ref.lastBy = atk;
    if (was && ref.hp <= 0) mobDied(s, ref);
  }
  if (splash > 0) {
    const sd = dmg * (splashPct || 0.6);
    eachNear(s, 'u', s.units, t.x, t.y, splash, u => { if (u.owner === atk || u.hp <= 0 || u.scout || u === ref) return; if (dist(t.x, t.y, u.x, u.y) <= splash) { const w = u.hp > 0; u.hp -= sd; u.lastHit = s.t; if (w && u.hp <= 0) creditUnit(s, atk, u); } });
    if (atk >= 0) for (const m of s.mobs) { if (m === ref || m.hp <= 0) continue; if (dist(t.x, t.y, m.x, m.y) <= splash) { const w = m.hp > 0; m.hp -= sd; m.lastHit = s.t; m.lastBy = atk; if (w && m.hp <= 0) mobDied(s, m); } }
  }
}
function creditUnit(s, atk, u) {
  const killer = playerOf(s, atk), victim = playerOf(s, u.owner);
  if (!killer || u.temp) return;
  killer.stats.kills++; killer.qc.kills++;
  const cls = UNIT[u.type] ? UNIT[u.type].cls : 'std';
  const gap = victim ? Math.max(0, victim.lvl - killer.lvl) : 0;
  addXP(s, killer, (KILL_XP[cls] || 3) * (1 + 0.25 * gap));
}
function creditBuilding(s, atk, b) {
  const p = playerOf(s, atk); if (!p) return;
  p.stats.razed++; p.qc.razed++;
  const victim = playerOf(s, b.owner); const gap = victim ? Math.max(0, victim.lvl - p.lvl) : 0;
  addXP(s, p, (RAZE_XP[b.type] || 20) * (1 + 0.25 * gap));
  if (b.type === 'outpost') { pushFeed(s, { k: 'outpost', a: atk, b: b.owner }); }
}
function mobDied(s, m) {
  const c = s.camps[m.camp];
  if (s.mobs.some(o => o !== m && o.camp === m.camp && o.hp > 0)) return;
  c.alive = false; c.respawnAt = s.t + CAMP[c.kind].respawn;
  const p = playerOf(s, m.lastBy); if (!p) return;
  const k = CAMP[c.kind], mul = has(p, 'hunters') ? 1.5 : 1;
  addXP(s, p, k.xp * mul);
  for (const r in k.res) addRes(s, p, r, Math.round(k.res[r] * mul));
  p.qc.camps++; p.campsCleared++; if (c.kind === 'troll') p.qc.trolls++;
  if (c.kind === 'guardian') { p.goldBuffUntil = s.t + 180; pushFeed(s, { k: 'guardian', a: p.index }); note(p, '⚜ Древнього стража здолано: +50% золота з Коси на 3 хв', 'good'); }
  else note(p, (c.kind === 'wolves' ? '🐺 Вовків' : c.kind === 'bandits' ? '🥷 Розбійників' : '👹 Троля') + ' розбито · +' + Math.round(k.xp * mul) + ' слави', 'good');
}
function pushFeed(s, obj) { s.feed.push(Object.assign({ at: s.t }, obj)); if (s.feed.length > 40) s.feed.shift(); }

// ============================================================
//  рух
// ============================================================
function avoidSteer(s, u, vx, vy) {
  const LOOK = 2.2; const px = -vy, py = vx; let sx = 0, sy = 0, hitAny = false;
  eachNear(s, 'u', s.units, u.x, u.y, LOOK, o => {
    if (o === u || o.owner !== u.owner || o.scout || o.hp <= 0) return;
    const dx = o.x - u.x, dy = o.y - u.y, d = Math.hypot(dx, dy); if (d > LOOK || d < 0.0001) return;
    if (dx * vx + dy * vy <= 0.1) return;
    hitAny = true; const w = (LOOK - d) / LOOK; const side = dx * px + dy * py; let sgn = side >= 0 ? -1 : 1; if (Math.abs(side) < 0.05) sgn = (u.id % 2 === 0) ? 1 : -1;
    sx += px * sgn * w; sy += py * sgn * w;
  });
  if (!hitAny) return [vx, vy];
  const nx = vx + sx * 1.8, ny = vy + sy * 1.8, m = Math.hypot(nx, ny); if (m < 0.0001) return [vx, vy]; return [nx / m, ny / m];
}
function moveUnit(s, u, dest, speed, wallCell) {
  if (!dest || (s.peace > 0 && !u.mob)) return;              // мир: військо й розвідник стоять на місці
  const inB = isBlocked(s, u.x, u.y);
  const wp = inB ? nearestLand(s, u.x, u.y) : routeCached(s, u, dest[0], dest[1]);
  const dx = wp[0] - u.x, dy = wp[1] - u.y, d = Math.hypot(dx, dy); if (d <= 0.01) return;
  let dirx = dx / d, diry = dy / d;
  if (!u.scout && !u.mob && !(u._stuck > 0)) { const st = avoidSteer(s, u, dirx, diry); dirx = st[0]; diry = st[1]; }
  const dstep = Math.min(d, speed * DT);
  let nx = clamp(u.x + dirx * dstep, 0, W - 1), ny = clamp(u.y + diry * dstep, 0, H - 1);
  const blocked = (x, y) => { if (!inB && isBlocked(s, x, y)) return true; if (!wallCell) return false; const wo = wallCell.get(Math.round(y) * W + Math.round(x)); return wo != null && wo !== u.owner; };
  if (blocked(nx, ny)) {
    if (!blocked(nx, u.y) && Math.abs(nx - u.x) > dstep * 0.3) ny = u.y; else if (!blocked(u.x, ny) && Math.abs(ny - u.y) > dstep * 0.3) nx = u.x;
    else { u._stuck = 3; u._rt = null; return; }                 // вперлися в кут — наступні кроки йдемо строго по центрах клітинок
  }
  u.x = nx; u.y = ny;
}
function separate(s) {
  const arr = s.units.filter(u => !u.scout && u.hp > 0); const pairs = [];
  if (s._gok) { for (const a of arr) eachNear(s, 'u', s.units, a.x, a.y, SEP, b => { if (b.id > a.id && !b.scout && b.hp > 0 && b.owner === a.owner) pairs.push(a, b); }); }
  for (let k = 0; k < pairs.length; k += 2) {
    const a = pairs[k], b = pairs[k + 1]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const push = (o, px, py) => { const nx = clamp(o.x + px, 0, W - 1), ny = clamp(o.y + py, 0, H - 1); if (!isBlocked(s, nx, ny)) { o.x = nx; o.y = ny; } };
    if (d < SEP && d > 0.0001) { const pp = (SEP - d) * 0.25; dx /= d; dy /= d; push(a, -dx * pp, -dy * pp); push(b, dx * pp, dy * pp); }
    else if (d <= 0.0001) { push(a, -0.05, 0); push(b, 0.05, 0); }
  }
}

// ============================================================
//  крок симуляції
// ============================================================
function barracksOf(s, o) { return s.buildings.filter(b => b.owner === o && b.type === 'barracks' && b.hp > 0); }
function countType(s, o, t) { let n = 0; for (const b of s.buildings) if (b.owner === o && b.type === t && b.hp > 0) n++; return n; }
function findB(s, o, t) { return s.buildings.find(b => b.owner === o && b.type === t && b.hp > 0 && !b.con); }
function armyCap(s, p) { return countType(s, p.index, 'barracks') * ARMY_PER_BARRACKS + Math.max(0, p.lvl - PEAK) + (has(p, 'legion') ? 10 : 0) + (has(p, 'champions') ? 5 : 0) + (s.tutorial && s.t >= s.wt.w ? 10 : 0); }
function armyCount(s, o) { let n = 0; for (const u of s.units) if (u.owner === o && !u.scout && !u.temp) n++; for (const b of barracksOf(s, o)) n += (b.queue ? b.queue.length : 0); return n; }
function hasCommander(s, o) { if (s.units.some(u => u.owner === o && u.type === 'commander')) return true; for (const b of barracksOf(s, o)) if (b.queue && b.queue.some(q => q.type === 'commander')) return true; return false; }
function flagCount(s, o) { const p = playerOf(s, o); return countType(s, o, 'flag') + (p ? p.flagsOwned : 0); }
function flagCapOf(p) { return FLAG_CAP[p.dozor] || 0; }
function mineCount(s, o) { return countType(s, o, 'landmine'); }

function step(s) {
  if (s.winner !== null) return;
  s.t += DT; s.shots = [];
  if (s.peace > 0) s.peace = Math.max(0, s.peace - DT);
  const peace = s.peace > 0;
  s.weatherTimer -= DT; if (s.weatherTimer <= 0) { s.weather = Math.random() < 0.10 && s.t < s.wt.w - 75 ? 'rain' : 'clear'; s.weatherTimer = 30 + Math.random() * 40; }
  if (s.t >= s.wt.w - 5) s.weather = 'clear';              // узимку йде сніг, а не дощ
  const speedMul = s.weather === 'rain' ? 0.7 : 1;
  const phase = winterPhase(s);
  if (phase !== s.phase) {
    s.phase = phase; pushFeed(s, { k: 'winter', ph: phase });
    if (phase === 3) for (const b of s.buildings) if (b.type === 'outpost') b.hp = 0;
  }
  const prodWinter = phase >= 1 ? 0.7 : 1;

  if (!(s.t < s.histAt)) { s.histAt = s.t + 15; (s.hist || (s.hist = [])).push(s.players.map(p => { let n = 0; for (const u of s.units) if (u.owner === p.index && !u.scout) n++; return n; })); }   // для графіка в підсумку бою
  // ---- гравці: економіка, досвід, розвідник, квести, тимчасові ----
  for (const p of s.players) {
    if (!p.alive) continue;
    p._cap = storageCap(s, p);
    addXP(s, p, PASSIVE_XP * DT);
    if (p.marketCd > 0) p.marketCd = Math.max(0, p.marketCd - DT);
    if (p.abilityCd > 0) p.abilityCd = Math.max(0, p.abilityCd - DT);
    if (p.militiaCd > 0) p.militiaCd = Math.max(0, p.militiaCd - DT);
    if (!p.bot && p.scoutRespawn > 0) { p.scoutRespawn -= DT; if (p.scoutRespawn <= 0 && !s.units.some(u => u.owner === p.index && u.scout)) { const g = findB(s, p.index, 'guild'); if (g) spawnScout(s, p.index, g.cx + p.home.dir, g.cy + 1); } }
    const fs = findB(s, p.index, 'farmstead');
    if (fs) { const r = FARMSTEAD_RATE * (has(p, 'goldenage') ? 3 : 1) * (has(p, 'winterstock') ? 1 : prodWinter) * DT; for (const k of ['wood', 'stone', 'food', 'gold']) addRes(s, p, k, r); }
    if (has(p, 'treasury')) addRes(s, p, 'gold', 0.15 * DT);
    // острів
    if (!peace || true) {
      let mine = false, foe = false;
      for (const u of s.units) { if (u.scout || u.hp <= 0) continue; if (!onIsland(s, u.x, u.y)) continue; if (u.owner === p.index) mine = true; else foe = true; }
      if (mine && !foe) p.qc.islandT += DT;
    }
    stepQuests(s, p);
  }
  // ---- видобуток ----
  for (const b of s.buildings) {
    if (!b.resKind || b.hp <= 0) continue; const p = playerOf(s, b.owner); if (!p || !p.alive) continue;
    let r = b.rate * lvlProdMult(p.lvl) * (has(p, 'winterstock') ? 1 : prodWinter);
    if (has(p, 'fertile')) r *= 1.15;
    if (has(p, 'harvest')) r *= 1.10;
    if (b.resKind === 'gold' && s.t < p.goldBuffUntil) r *= 1.5;
    const add = addRes(s, p, b.resKind, r * DT); p.stats.gathered += add; p.qc.gathered += add;
  }
  // ---- відбудова ----
  for (const b of s.buildings) if (b.con) { b.con -= DT; if (b.con <= 0) { b.con = 0; b.lastHit = s.t; const p = playerOf(s, b.owner); if (p) note(p, '🏗 Відбудовано: ' + ({ farmstead: 'Хутір', drill: 'Плац', craft: 'Зодчівня' })[b.type], 'good'); } }
  // ---- черга найму ----
  for (const b of s.buildings) {
    if (b.type !== 'barracks' || !b.queue || !b.queue.length || b.hp <= 0) continue;
    const q = b.queue[0]; q.time -= DT;
    if (q.time <= 0) { const offs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]]; let sx = b.cx, sy = b.cy; for (const [dx, dy] of offs) { const c = b.cx + dx, r = b.cy + dy; if (c >= 0 && c < W && r >= 0 && r < H && passT(s.terr[r * W + c])) { sx = c; sy = r; break; } } spawnUnit(s, b.owner, q.type, sx, sy); b.queue.shift(); }
  }
  // ---- ремонт ----
  for (const b of s.buildings) {
    if (b.type === 'landmine' || b.hp <= 0 || b.hp >= b.maxHp) continue;
    const p = playerOf(s, b.owner); const core = b.type === 'guild' || b.type === 'outpost';
    if (core && phase >= 1) continue;
    let rate = REPAIR_PER_SEC * (p && p.zod >= 6 ? 2 : 1);
    if (core && has(p, 'ancestors') && s.t - b.lastHit >= 10) { b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.02 * DT); continue; }
    if (s.t - b.lastHit >= REPAIR_DELAY) b.hp = Math.min(b.maxHp, b.hp + rate * DT);
  }
  // ---- велика стужа ----
  if (phase >= 3) for (const b of s.buildings) if (b.type === 'guild') { b.hp -= b.maxHp * 0.01 / 3 * DT; if (b.hp <= 0) b.hp = 0; }
  // ---- табори та дари ----
  for (const c of s.camps) if (!c.alive && s.t >= c.respawnAt && !s.units.some(u => dist(u.x, u.y, c.x, c.y) < 4)) spawnCamp(s, c);
  if (!peace) s.giftT -= DT; if (s.giftT <= 0) { s.giftT = 45; spawnGifts(s); }
  s.gifts = s.gifts.filter(g => g.exp > s.t && !g.taken);

  buildGrids(s);
  const wallCell = new Map(); for (const b of s.buildings) if (b.type === 'wall' && b.hp > 0) wallCell.set(b.cy * W + b.cx, b.owner);

  if (!peace) {
    for (const b of s.buildings) {
      if (b.hp <= 0) continue; b.cd = Math.max(0, b.cd - DT); const def = BUILD[b.type];
      if ((b.type === 'tower' || b.type === 'cannon' || b.type === 'outpost' || b.type === 'guild') && b.cd <= 0) {
        const p = playerOf(s, b.owner); const rng = def.range + (has(p, 'watch') && b.type === 'tower' ? 1 : 0) + (has(p, 'longrange') && b.type === 'cannon' ? 1 : 0);
        const t = nearestTarget(s, b.owner, b.cx, b.cy, rng, { noBuild: true, noMobs: true, incScouts: has(p, 'watch') });
        if (t) { hit(s, b.owner, t, buildingDamage(s, b, t), def.splash || 0, def.splashPct); b.cd = def.cd * (has(p, 'overclock') && (b.type === 'tower' || b.type === 'cannon') ? 0.8 : 1); s.shots.push({ x: b.cx, y: b.cy, tx: t.x, ty: t.y, k: b.type === 'cannon' ? 'ball' : 'arrow' }); }
      }
    }
    // ополчення
    for (const b of s.buildings) {
      if (b.type !== 'outpost' || b.hp <= 0 || !b._underAttack || s.t - b._underAttack > 1) continue;
      const p = playerOf(s, b.owner); if (!has(p, 'militia') || p.militiaCd > 0) continue;
      p.militiaCd = 180; for (let i = 0; i < 4; i++) spawnUnit(s, b.owner, 'sword', b.cx + (i % 2 ? 1 : -1), b.cy + (i < 2 ? 1 : -1), 40);
      note(p, '🛡 Ополчення вийшло боронити Заставу', 'good');
    }
    // міни
    for (const b of s.buildings) {
      if (b.type !== 'landmine' || b.hp <= 0) continue;
      if (!b.armed) { b.arm -= DT; if (b.arm <= 0) b.armed = true; continue; }
      let direct = null, dd = MINE.trigger;
      eachNear(s, 'u', s.units, b.cx, b.cy, MINE.trigger, u => { if (u.owner === b.owner || u.hp <= 0 || u.scout) return; const d = dist(b.cx, b.cy, u.x, u.y); if (d <= dd) { dd = d; direct = u; } });
      if (direct) {
        if (MINE_LETHAL.has(direct.type)) { const w = direct.hp > 0; direct.hp = 0; if (w) creditUnit(s, b.owner, direct); }
        else { const w = direct.hp > 0; direct.hp -= MINE.heavy; direct.lastHit = s.t; if (w && direct.hp <= 0) creditUnit(s, b.owner, direct); }
        for (const u of s.units) { if (u.owner === b.owner || u.hp <= 0 || u.scout || u === direct) continue; const d = dist(b.cx, b.cy, u.x, u.y); if (d <= MINE.boom) { const dm = d <= 1.4 ? 80 : 40; const w = u.hp > 0; u.hp -= dm; u.lastHit = s.t; if (w && u.hp <= 0) creditUnit(s, b.owner, u); } }
        b.hp = 0; s.fx.push({ k: 'boom', x: b.cx, y: b.cy });
      }
    }
  }

  // ---- герої ----
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    u.cd = Math.max(0, u.cd - DT);
    const p = playerOf(s, u.owner); if (!p) continue;
    let spd = 1 * speedMul; if (s.t < p.warcryUntil) spd *= 1.3;
    if (has(p, 'march')) { const c = Math.round(u.x), r = Math.round(u.y); if (s.grid[r * W + c] !== u.owner) spd *= 1.15; }
    { const go = s.grid[Math.round(u.y) * W + Math.round(u.x)]; if (go >= 0 && go !== u.owner && has(playerOf(s, go), 'bogs')) spd *= 0.85; }
    if (u.scout) { if (u.hasCmd) { if (dist(u.x, u.y, u.mx, u.my) <= 0.15) { u.x = u.mx; u.y = u.my; u.hasCmd = false; } else moveUnit(s, u, [u.mx, u.my], (SCOUT_SPEED[p.dozor] || 3.6) * speedMul, wallCell); } pickGifts(s, u, p); continue; }
    const def = UNIT[u.type];
    if (def.cls === 'siege' && has(p, 'axles')) spd *= 1.25;
    if (def.cls !== 'siege' && u.hp < u.maxHp && has(p, 'medics') && s.t - u.lastHit > 5 && !(s.t - u.lastAtk < 5)) u.hp = Math.min(u.maxHp, u.hp + DT);
    if (def.cls === 'siege' && has(p, 'fieldshop') && u.hp < u.maxHp && s.buildings.some(b => b.owner === u.owner && b.type === 'flag' && b.hp > 0 && dist(b.cx, b.cy, u.x, u.y) <= 4)) u.hp = Math.min(u.maxHp, u.hp + 3 * DT);
    if (def.support) {
      if (u.hasCmd) { if (dist(u.x, u.y, u.mx, u.my) <= 0.15) { u.x = u.mx; u.y = u.my; u.hasCmd = false; } else moveUnit(s, u, [u.mx, u.my], def.speed * spd, wallCell); }
      if (u.type === 'priest') priestHeal(s, u, p);
      pickGifts(s, u, p); continue;
    }
    if (u.march && u.hasCmd) {
      if (dist(u.x, u.y, u.mx, u.my) <= 0.6) { u.hasCmd = false; u.march = false; u.hold = true; }
      else moveUnit(s, u, [u.mx, u.my], def.speed * spd, wallCell);
      pickGifts(s, u, p); continue;
    }
    const rng = def.range + (u.type === 'catapult' && has(p, 'longrange') ? 1 : 0);
    const reach = Math.max(rng, def.aggro);
    const t = nearestTarget(s, u.owner, u.x, u.y, reach, { noUnits: u.type === 'ram', noMobs: u.type === 'ram', incScouts: true });
    let attacked = false;
    if (t && t.dist <= rng + 0.2 && u.cd <= 0) {
      const dmg = unitDamage(s, u, p, t);
      if (dmg > 0) {
        const wasAlive = t.ref.hp > 0;
        hit(s, u.owner, t, dmg, t.kind === 'b' ? 0 : (def.splash || 0), def.splashPct);
        if (wasAlive && t.ref.hp <= 0 && t.kind === 'u') { u.kills++; if (u.kills >= 3 && !u.vet && has(p, 'veterans')) { u.vet = true; const old = u.maxHp; u.maxHp = unitMaxHp(p, u.type, u); u.hp += u.maxHp - old; } }
        if (wasAlive && t.ref.hp <= 0 && t.kind !== 'b' && has(p, 'bloodlust')) u.hp = Math.min(u.maxHp, u.hp + 15);
        u.cd = def.cd; u.lastAtk = s.t;
        if (def.range > 1.6) s.shots.push({ x: u.x, y: u.y, tx: t.x, ty: t.y, k: u.type === 'mage' ? 'magic' : u.type === 'catapult' ? 'ball' : 'arrow' });
        attacked = true;
      }
    }
    if (!attacked) {
      let dest = null;
      if (u.hasCmd) {
        if (u.cmdBx != null && def.range > 1.6) {
          const stillB = s.buildings.some(b => b.owner !== u.owner && b.hp > 0 && Math.abs(b.cx - u.cmdBx) < 0.6 && Math.abs(b.cy - u.cmdBy) < 0.6);
          if (!stillB) { u.cmdBx = null; u.cmdBy = null; const d = dist(u.x, u.y, u.mx, u.my); if (d <= 0.15) u.hasCmd = false; else dest = [u.mx, u.my]; }
          else { const db = dist(u.x, u.y, u.cmdBx, u.cmdBy); if (db <= rng - 0.3) u.hasCmd = false; else dest = [u.cmdBx, u.cmdBy]; }
        } else { const d = dist(u.x, u.y, u.mx, u.my); if (d <= 0.15) { u.x = u.mx; u.y = u.my; u.hasCmd = false; } else dest = [u.mx, u.my]; }
      }
      if (!dest && !u.hold && t && t.dist <= def.aggro && t.dist > rng + 0.1 && los(s.terr, u.x, u.y, t.x, t.y)) dest = [t.x, t.y];
      if (dest) moveUnit(s, u, dest, def.speed * spd, wallCell);
    }
    pickGifts(s, u, p);
  }
  stepMobs(s);
  separate(s);

  s._gok = false;
  // ---- прибирання ----
  const kept = [];
  for (const u of s.units) {
    if (u.temp && s.t >= u.temp) continue;
    if (u.hp > 0) { kept.push(u); continue; }
    const p = playerOf(s, u.owner); if (!p) continue;
    if (u.scout) p.scoutRespawn = p.dozor >= 5 ? 60 : SCOUT_RESPAWN; else if (!u.temp) p.stats.lost++;
  }
  s.units = kept;
  s.mobs = s.mobs.filter(m => m.hp > 0);
  const deadGuilds = [], deadFlags = [];
  s.buildings = s.buildings.filter(b => { if (b.hp > 0) return true; const p = playerOf(s, b.owner); if (p) p.stats.blost++; if (b.type === 'guild') deadGuilds.push(b.owner); if (b.type === 'flag') deadFlags.push(b.id); return false; });
  if (deadFlags.length) s.buildings = s.buildings.filter(b => !(b.flag != null && deadFlags.includes(b.flag)));
  for (const o of deadGuilds) { const p = playerOf(s, o); if (p) p.alive = false; s.units = s.units.filter(u => u.owner !== o); s.buildings = s.buildings.filter(b => b.owner !== o); pushFeed(s, { k: 'kill', o }); }
  regrid(s);        // 9.2: землю дають лише споруди, що стоять; воїни й зруйновані прапори слідів не лишають
  stepPosts(s);

  const alive = s.players.filter(p => p.alive);
  if (!s.sandbox && s.players.length > 1 && alive.length <= 1) s.winner = alive.length === 1 ? alive[0].index : -1;
}
function priestHeal(s, u, p) {
  if (u._hcd === undefined) u._hcd = 0; u._hcd = Math.max(0, u._hcd - DT); if (u._hcd > 0) return;
  const battleMed = p.plac >= 5; let best = null, bd = UNIT.priest.healRange;
  eachNear(s, 'u', s.units, u.x, u.y, bd, o => { if (o.owner !== u.owner || o === u || o.hp <= 0 || o.scout) return; if (o.type === 'priest' || o.type === 'commander') return; if (o.hp >= o.maxHp) return; const d = dist(u.x, u.y, o.x, o.y); if (d <= bd) { bd = d; best = o; } });
  if (!best) return;
  const inCombat = (s.t - best.lastHit < 4) || (s.t - best.lastAtk < 4);
  if (!battleMed && inCombat) return;
  best.hp = Math.min(best.maxHp, best.hp + (battleMed && inCombat ? 3 : 6)); u._hcd = UNIT.priest.healCd; u._healT = s.t;
}
function stepMobs(s) {
  for (const m of s.mobs) {
    if (m.hp <= 0) continue; const def = MOB[m.type]; m.cd = Math.max(0, m.cd - DT);
    let best = null, bd = def.aggro;
    eachNear(s, 'u', s.units, m.x, m.y, def.aggro, u => { if (u.hp <= 0) return; if (dist(u.x, u.y, m.hx, m.hy) > LEASH + 1) return; const d = dist(m.x, m.y, u.x, u.y); if (d <= bd) { bd = d; best = u; } });
    if (best) {
      if (bd <= def.range + 0.2) { if (m.cd <= 0) { const t = { ref: best, x: best.x, y: best.y, kind: 'u' }; const dmg = def.dmg * (UNIT[best.type] && UNIT[best.type].cls === 'siege' ? 1.25 : 1); hit(s, -1, t, dmg, 0); if (def.splash) for (const u of s.units) { if (u === best || u.hp <= 0) continue; if (dist(u.x, u.y, best.x, best.y) <= def.splash) { u.hp -= dmg * 0.5; u.lastHit = s.t; } } m.cd = def.cd; m.lastAtk = s.t; } }
      else { const nx = m.x + (best.x - m.x) / bd * def.speed * DT, ny = m.y + (best.y - m.y) / bd * def.speed * DT; if (dist(nx, ny, m.hx, m.hy) <= LEASH && !isBlocked(s, nx, ny)) { m.x = nx; m.y = ny; } }
    } else {
      const d = dist(m.x, m.y, m.hx, m.hy);
      if (d > 0.2) { m.x += (m.hx - m.x) / d * Math.min(d, def.speed * DT); m.y += (m.hy - m.y) / d * Math.min(d, def.speed * DT); }
      if (s.t - m.lastHit > 5) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.05 * DT);
    }
  }
}

// ---- дари ріки ----
function spawnGifts(s) {
  if (!s.banks.length) return;
  let pair = s.banks[(Math.random() * s.banks.length) | 0];
  if (s.tutorial && s.players[0] && s.players[0].home) { const h = s.players[0].home, dd = q => Math.min(dist(q[0].x, q[0].y, h.x, h.y), dist(q[1].x, q[1].y, h.x, h.y)); const near = s.banks.slice().sort((a, b) => dd(a) - dd(b)).slice(0, 10); pair = near[(Math.random() * near.length) | 0]; }
  const r = Math.random(); const k = r < 0.35 ? 'wood' : r < 0.65 ? 'stone' : r < 0.9 ? 'food' : 'gold'; const amt = { wood: 10, stone: 8, food: 10, gold: 6 }[k];
  for (const q of pair) s.gifts.push({ id: s.nextId++, x: q.x, y: q.y, k, amt, exp: s.t + 60 });
}
function pickGifts(s, u, p) {
  if (!s.gifts.length) return;
  for (const g of s.gifts) {
    if (g.taken || Math.abs(g.x - u.x) > 0.9 || Math.abs(g.y - u.y) > 0.9) continue;
    g.taken = true; const mul = has(p, 'hunters') ? 1.5 : 1; addRes(s, p, g.k, Math.round(g.amt * mul)); addXP(s, p, 10 * mul); p.qc.gifts++; p.giftsTaken++;
    note(p, '🎁 Дар ріки: +' + Math.round(g.amt * mul) + ' ' + ({ wood: 'дерева', stone: 'каменю', food: 'їжі', gold: 'золота' })[g.k], 'gift');
  }
}

// ---- квести ----
// Спільний годинник: кожні 4 хвилини гільдії всіх імперій отримують ті самі три завдання.
// Не встиг — завдання згоріло; виконав раніше — чекаєш на наступну пропозицію.
function questSlot(s) {
  const k = Math.floor(s.t / QUEST_TIME); if (s.t < QUEST_FIRST || s.qk === k) return k; s.qk = k; const al = s.players.filter(p => p.alive && !p.bot);
  const allFound = al.some(p => s.players.every(o => o.index === p.index || !o.alive || p.found.includes(o.index))), noFlag = al.some(p => flagCapOf(p) <= 0), prev = new Set((s.qcards || []).map(c => c.id));
  s.qcards = ['fight', 'map', 'eco'].map(type => { let pool = QUESTS[type].filter(x => !(allFound && x.id === 'find') && !(noFlag && x.id === 'flagx')); const fresh = pool.filter(x => !prev.has(x.id)); if (fresh.length) pool = fresh; return Object.assign({ type }, pool[Math.floor(Math.random() * pool.length)]); });
  return k;
}
function stepQuests(s, p) {
  if (p.bot) return; const q = p.quests, k = questSlot(s); q.next = (k + 1) * QUEST_TIME;
  if (q.active) { const a = q.active; if (p.qc[a.k] - a.base >= a.n) { const xp = questXp(s); addXP(s, p, xp); note(p, '📜 Завдання виконано: +' + xp + ' слави', 'quest'); p.qdone = (p.qdone || 0) + 1; q.active = null; q.done = true; } }
  if (s.qk === k && q.k !== k) { const late = !!q.active; q.k = k; q.active = null; q.done = false; q.cards = s.qcards.slice(); note(p, (late ? '⌛ Не встиг. ' : '📜 ') + 'Гільдія пропонує нові завдання', 'quest'); }
}
function questXp(s) { return 150 + 10 * Math.floor(s.t / 60); }

// ---- засвічування ворожої землі ----
function checkDiscovery(s, o, vis) {
  const p = playerOf(s, o); if (!p || !p.alive || !vis) return;
  for (const e of s.players) {
    if (e.index === o || p.found.includes(e.index) || !e.home) continue;
    // базу знайдено, коли видно хоч одну споруду біля гільдії. Прапор і споруди в його зоні не рахуються
    const seen = s.buildings.some(b => b.owner === e.index && b.hp > 0 && b.type !== 'flag' && b.type !== 'landmine' && b.flag == null && vis[b.cy * W + b.cx]);
    if (seen) { p.found.push(e.index); p.qc.found++; addXP(s, p, 50); note(p, '🔍 Знайдено ' + ['червону', 'синю', 'зелену', 'жовту'][e.index] + ' імперію · +50 слави', 'good'); const ep = e; if (ep) note(ep, '👁 Твою імперію помітили', 'bad'); }
  }
}

// ============================================================
//  команди гравця
// ============================================================
function inZone(s, o, cx, cy) {
  const p = playerOf(s, o); const guild = findB(s, o, 'guild');
  if (guild && cheb(cx, cy, guild.cx, guild.cy) <= buildRadius(p)) return { ok: true, flag: null };
  let best = null, bd = 1e9;
  for (const b of s.buildings) if (b.owner === o && b.type === 'flag' && b.hp > 0 && b.used < b.slots) { const d = cheb(cx, cy, b.cx, b.cy); if (d <= FLAG.radius && d < bd) { bd = d; best = b; } }
  if (best) return { ok: true, flag: best.id };
  return { ok: false };
}
function buildPlacement(s, o, type, cx, cy) {
  if (cx < 0 || cx >= W || cy < 0 || cy >= H) return { ok: false };
  if (s.nobuild[cy * W + cx]) return { ok: false, reason: 'water' };
  if (s.buildings.some(b => b.cx === cx && b.cy === cy)) return { ok: false };
  if (type !== 'wall' && type !== 'landmine' && s.buildings.some(b => b.type !== 'landmine' && cheb(b.cx, b.cy, cx, cy) <= 1)) return { ok: false, reason: 'gap' };
  if (type === 'wall' && s.buildings.some(b => b.owner === o && b.type === 'flag' && cheb(b.cx, b.cy, cx, cy) <= FLAG.radius)) return { ok: false, reason: 'flagwall' };
  if (s.camps.some(c => cheb(c.x, c.y, cx, cy) <= 2)) return { ok: false, reason: 'camp' };
  return inZone(s, o, cx, cy);
}
function placeMineOk(s, o, cx, cy) {
  if (cx < 0 || cx >= W || cy < 0 || cy >= H || s.nobuild[cy * W + cx]) return false;
  if (s.buildings.some(b => b.cx === cx && b.cy === cy)) return false;
  if (s.units.some(u => u.owner !== o && !u.scout && Math.round(u.x) === cx && Math.round(u.y) === cy)) return false;
  const cell = s.grid[cy * W + cx]; if (cell >= 0 && cell !== o) return false;
  if (mineCount(s, o) >= MINE.max) return false;
  if (s.buildings.some(b => b.owner === o && b.type === 'landmine' && cheb(b.cx, b.cy, cx, cy) < MINE.spacing)) return false;
  return inZone(s, o, cx, cy).ok;
}
function command(s, o, cmd) {
  const me = playerOf(s, o); if (!me || !me.alive || s.winner !== null || !cmd) return;
  const t = cmd.type;
  if (t === 'move') {
    if (s.peace > 0) return;
    let x = clamp(+cmd.x || 0, 0, W - 1), y = clamp(+cmd.y || 0, 0, H - 1); [x, y] = nearestLand(s, x, y);
    const ids = new Set(cmd.ids || []); const hold = !!cmd.hold, march = !!cmd.march;
    let bx = null, by = null;
    for (const b of s.buildings) { if (b.owner === o || b.hp <= 0 || b.con || b.type === 'landmine') continue; if (dist(b.cx, b.cy, x, y) <= 1.6) { bx = b.cx; by = b.cy; break; } }
    for (const u of s.units) { if (u.owner !== o || !ids.has(u.id)) continue; u.mx = x; u.my = y; u.hasCmd = true; u.hold = hold; u.march = march; u.cmdBx = march ? null : bx; u.cmdBy = march ? null : by; }
  }
  else if (t === 'stop') { const ids = new Set(cmd.ids || []); for (const u of s.units) { if (u.owner !== o || !ids.has(u.id)) continue; u.hasCmd = false; u.march = false; u.hold = true; u.mx = u.x; u.my = u.y; } }
  else if (t === 'produce') {
    const type = cmd.unit, def = UNIT[type]; if (!def) return;
    if (def.plac && me.plac < def.plac) return;
    if (def.zod && me.zod < def.zod) return;
    if (def.max1 && hasCommander(s, o)) return;
    if (def.workshop && !findB(s, o, 'workshop')) return;
    const bars = barracksOf(s, o); if (!bars.length) return;
    if (armyCount(s, o) >= armyCap(s, me)) return;
    const c = unitCost(me, type); if (!canPay(me, c)) return; pay(me, c);
    let best = bars[0], bt = Infinity; for (const bb of bars) { let tt = 0; for (const q of bb.queue) tt += q.time; if (tt < bt) { bt = tt; best = bb; } }
    best.queue.push({ type, time: def.build, total: def.build });
  }
  else if (t === 'build') {
    const type = cmd.build, def = BUILD[type]; if (!def || type === 'guild' || type === 'outpost' || type === 'flag') return;
    if (me.zod < (def.zod || 0)) return;
    if (def.max && countType(s, o, type) >= def.max) return;
    if ((type === 'drill' || type === 'craft' || type === 'farmstead') && countType(s, o, type) >= 1) return;
    const cx = cmd.cx | 0, cy = cmd.cy | 0; let flagId = null;
    if (type === 'landmine') { if (!placeMineOk(s, o, cx, cy)) return; }
    else { const pl = buildPlacement(s, o, type, cx, cy); if (!pl.ok) return; flagId = pl.flag; }
    const c = buildCost(me, type); if (!canPay(me, c)) return; pay(me, c);
    addBuilding(s, o, type, cx, cy, type === 'landmine' ? null : flagId);
    if (type !== 'landmine' && flagId != null) { const fb = s.buildings.find(x => x.id === flagId); if (fb) fb.used++; }
  }
  else if (t === 'demolish') {
    const idx = s.buildings.findIndex(bb => bb.id === cmd.building && bb.owner === o); if (idx < 0) return;
    const b = s.buildings[idx]; if (b.type === 'guild' || b.type === 'outpost' || b.con) return;
    if (b.flag != null) { const fb = s.buildings.find(x => x.id === b.flag); if (fb) fb.used = Math.max(0, fb.used - 1); }
    s.buildings.splice(idx, 1); if (b.type === 'flag') s.buildings = s.buildings.filter(x => x.flag !== b.id);
  }
  else if (t === 'buyFlag') {
    if (flagCount(s, o) >= flagCapOf(me)) return; const c = buildCost(me, 'flag'); if (!canPay(me, c)) return; pay(me, c); me.flagsOwned++;
  }
  else if (t === 'placeFlag') {
    if (me.flagsOwned <= 0) return; const sc = s.units.find(u => u.owner === o && u.scout); if (!sc) return;
    const cx = Math.round(sc.x), cy = Math.round(sc.y);
    if (s.nobuild[cy * W + cx]) return;
    if (s.buildings.some(b => b.type !== 'landmine' && cheb(b.cx, b.cy, cx, cy) <= 1)) return;
    const cell = s.grid[cy * W + cx]; if (cell >= 0 && cell !== o) return;
    me.flagsOwned--; addBuilding(s, o, 'flag', cx, cy);
    if (me.home && sideAt(s, cx, cy) !== sideAt(s, me.home.x, me.home.y)) me.qc.flagsX++;
  }
  else if (t === 'trade') {
    if (!findB(s, o, 'market') || isNight(s) || me.marketCd > 0) return;
    const R = ['wood', 'stone', 'food', 'gold']; if (!R.includes(cmd.from) || !R.includes(cmd.to) || cmd.from === cmd.to) return;
    const rate = has(me, 'tradehouse') ? 2 : 3; const get = Math.floor(+cmd.get || 0); if (!(get > 0)) return;
    const give = get * rate; if ((me.res[cmd.from] || 0) < give) return;
    me.res[cmd.from] -= give; me.res[cmd.to] = (me.res[cmd.to] || 0) + get; me.marketCd = 1;
  }
  else if (t === 'upgrade') {
    const what = cmd.what; if (!UPG_MAX[what]) return; const L = me[what] + 1; if (L > UPG_MAX[what]) return;
    if (me.lvl < 2 * L - 1) return;
    const bt = what === 'plac' ? 'drill' : what === 'zod' ? 'craft' : 'outpost'; if (!findB(s, o, bt)) return;
    const c = upgradeCost(what, L); if (!canPay(me, c)) return; pay(me, c);
    me[what] = L; me.qc.upgrades++;
    if (what === 'plac') relevelUnits(s, me); if (what === 'zod' || what === 'dozor') relevelBuildings(s, me);
    note(me, '⬆ ' + ({ plac: 'Плац', zod: 'Зодчівня', dozor: 'Дозор' })[what] + ' — рівень ' + L, 'good');
  }
  else if (t === 'pickPerk') {
    const tier = pickTier(me); if (tier < 0) return; const br = cmd.branch; if (!BRANCHES.includes(br)) return;
    const id = PERKS[br][tier]; me.picks.push(br); me.perks[id] = true;
    if (ABILITIES.has(id)) me.ability = id;
    relevelUnits(s, me); relevelBuildings(s, me);
  }
  else if (t === 'ability') {
    if (!me.ability || me.abilityCd > 0) return; const id = me.ability;
    if (id === 'warcry') { me.warcryUntil = s.t + 20; }
    else if (id === 'bulwark') { me.bulwarkUntil = s.t + 20; }
    else if (id === 'mercenaries') { const c = { gold: 15 }; if (!canPay(me, c)) return; pay(me, c); const g = findB(s, o, 'guild'); if (!g) return; for (let i = 0; i < 6; i++) { const [lx, ly] = nearestLand(s, g.cx + me.home.dir * 2 + (i % 3) - 1, g.cy + (i < 3 ? 1 : 2)); spawnUnit(s, o, 'sword', lx, ly, 60); } }
    else if (id === 'rockfall') {
      const x = clamp(+cmd.x || 0, 0, W - 1), y = clamp(+cmd.y || 0, 0, H - 1);
      const vis = s._vis && s._vis[o]; if (vis && !vis[Math.round(y) * W + Math.round(x)]) return;
      for (const b of s.buildings) { if (b.owner === o || b.hp <= 0 || b.con || b.type === 'landmine' || dist(b.cx, b.cy, x, y) > 2.2) continue; hit(s, o, { ref: b, x: b.cx, y: b.cy, kind: 'b' }, 300, 0); }
      s.fx.push({ k: 'rock', x, y });
    }
    me.abilityCd = ABILITY_CD;
  }
  else if (t === 'tut' && s.tutorial) {                     // навчання: сервер підкидає потрібне, щоб не чекати
    if (cmd.k === 'grant') for (const k of ['wood', 'stone', 'food', 'gold']) me.res[k] = Math.max(me.res[k], Math.min(storageCap(s, me), 150));
    else if (cmd.k === 'lvl') { const L = clamp(cmd.n | 0, 1, 6); for (let i = 0; i < 40 && me.lvl < L; i++) addXP(s, me, 60); }
    else if (cmd.k === 'reveal') s.reveal = true;
    else if (cmd.k === 'winter' && s.wt.w > s.t) { s.wt = { w: s.t, b: 1e9, c: 1e9 }; }
    else if (cmd.k === 'army' && armyCount(s, o) < (s.tutArmy ? 4 : 99)) { s.tutArmy = true;       // підкріплення; якщо військо полягло — приходить ще
      const h = findB(s, o, 'guild'); if (h) for (let i = 0; i < 8; i++) { const [x, y] = nearestLand(s, h.cx - 2 + (i % 4), h.cy + 2 + (i >> 2)); spawnUnit(s, o, i < 5 ? 'sword' : 'archer', x, y); } }
  }
  else if (t === 'quest') {
    const q = me.quests; if (q.active) return; const c = q.cards[cmd.i | 0]; if (!c) return;
    q.active = { id: c.id, type: c.type, text: c.text, n: c.n, k: c.k, base: me.qc[c.k], until: q.next }; q.cards = [];
  }
}

// ============================================================
//  видимість і стан для гравця
// ============================================================
function visibleCells(s, o) {
  const vb = s._vis || (s._vis = []); const vis = vb[o] || (vb[o] = new Uint8Array(W * H)); vis.fill(0);
  if (winterPhase(s) >= 3 || s.reveal) { vis.fill(1); return vis; }      // від початку Великої стужі (30 хв) карту видно всю
  const night = isNight(s) ? 0.62 : 1;
  const mark = (cx, cy, rr, nn) => { const r = Math.max(2, Math.round(rr * (nn || night))), r2 = r * r; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r2) continue; const c = (cx | 0) + dx, rw = (cy | 0) + dy; if (c >= 0 && c < W && rw >= 0 && rw < H) vis[rw * W + c] = 1; } };
  const p = playerOf(s, o); if (!p) return vis; const scoutR = SCOUT_VISION[p.dozor] || 7;
  for (const u of s.units) if (u.owner === o) mark(u.x, u.y, u.scout ? scoutR : 4);
  for (const q of s.posts) if (q.owner === o) mark(q.x, q.y, POST.vision, 1);                       // аванпост бачить однаково вдень і вночі
  const bc = has(p, 'beacons');
  for (const b of s.buildings) if (b.owner === o) mark(b.cx, b.cy, (b.type === 'guild' ? 7 : b.type === 'outpost' ? 7 : b.type === 'flag' ? FLAG.vision : b.type === 'landmine' ? 0  :5) + (bc && b.type !== 'landmine' ? 2 : 0), bc ? 1 : 0);
  return vis;
}
function mineVisible(s, o, mb) { const p = playerOf(s, o); const det = MINE_DETECT[p.dozor] || 0; if (det <= 0) return false; for (const u of s.units) if (u.owner === o && u.scout && dist(u.x, u.y, mb.cx, mb.cy) <= det) return true; return false; }
function serialize(s, o, full, vis) {
  const seen = (c, r) => full || vis[r * W + c] === 1;
  const meP = playerOf(s, o) || s.players[0];
  const units = [];
  for (const u of s.units) {
    const c = Math.round(u.x), r = Math.round(u.y);
    if (u.owner !== o && !full && !seen(c, r)) continue;
    if (u.scout) { units.push({ i: u.id, o: u.owner, t: 'scout', x: r2(u.x), y: r2(u.y), h: Math.round(u.hp), m: u.maxHp, s: 1 }); continue; }
    const uo = { i: u.id, o: u.owner, t: u.type, x: r2(u.x), y: r2(u.y), h: Math.round(u.hp), m: u.maxHp };
    const ud = UNIT[u.type];
    if (ud && ud.dmg > 0 && (s.t - u.lastAtk) < 0.2) uo.ak = 1;
    if (u.type === 'priest' && u._healT !== undefined && (s.t - u._healT) < 0.3) uo.he = 1;
    if (u.vet) uo.v = 1; if (u.temp) uo.tmp = 1;
    units.push(uo);
  }
  const builds = [];
  for (const b of s.buildings) {
    if (b.type === 'landmine') { if (b.owner === o) builds.push({ i: b.id, o: b.owner, t: 'landmine', x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp, arm: b.armed ? 0 : Math.ceil(b.arm) }); else if (full || mineVisible(s, o, b)) builds.push({ i: b.id, o: b.owner, t: 'landmine', x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp, en: 1 }); continue; }
    if (b.owner !== o && !full && !seen(b.cx, b.cy)) continue;
    const ob = { i: b.id, o: b.owner, t: b.type, x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp };
    if (b.con) ob.con = Math.ceil(b.con);
    if (b.type === 'guild') { const gp = playerOf(s, b.owner); ob.gl = gp ? gp.lvl : 1; if (guildProtected(s, b.owner)) ob.pr = 1; }
    if (b.type === 'flag' && b.owner === o) { ob.fu = b.used; ob.fs = b.slots; }
    if (b.type === 'barracks' && b.owner === o) { ob.q = b.queue.length; if (b.queue.length) { const f = b.queue[0]; ob.prog = 1 - f.time / f.total; } }
    if (b.resKind && b.owner === o) { ob.rk = b.resKind; ob.rt = r2(b.rate * 60); }
    builds.push(ob);
  }
  const mobs = []; for (const m of s.mobs) { if (!full && !seen(Math.round(m.x), Math.round(m.y))) continue; mobs.push({ i: m.id, t: m.type, x: r2(m.x), y: r2(m.y), h: Math.round(m.hp), m: m.maxHp, ak: (s.t - (m.lastAtk || -9)) < 0.2 ? 1 : 0 }); }
  const gifts = []; for (const g of s.gifts) { if (!full && !seen(g.x, g.y)) continue; gifts.push({ i: g.id, x: g.x, y: g.y, k: g.k, l: Math.ceil(g.exp - s.t) }); }
  const posts = [];
  for (const q of s.posts) {
    const v = full || q.owner === o || seen(q.x, q.y); if (v && !full) meP.posts[q.id] = q.owner; const kn = v ? q.owner : meP.posts[q.id]; if (kn === undefined) continue;
    posts.push({ i: q.id, x: q.x, y: q.y, o: kn, c: v ? q.cap : -1, l: v && q.cap >= 0 ? Math.ceil(POST.hold - q.capT) : 0 });
  }
  const shots = []; for (const sh of s.shots) if (full || vis[(sh.y | 0) * W + (sh.x | 0)] === 1 || vis[(sh.ty | 0) * W + (sh.tx | 0)] === 1) shots.push(sh);
  const fx = []; for (const f of s.fx) if (full || vis[(f.y | 0) * W + (f.x | 0)] === 1) fx.push(f);
  const p = meP; const q = p.quests;
  const costs = { u: {}, b: {} }; for (const k in UNIT) costs.u[k] = unitCost(p, k); for (const k in BUILD) if (BUILD[k].cost) costs.b[k] = buildCost(p, k);
  const ups = {}; for (const w of ['plac', 'zod', 'dozor']) { const L = p[w] + 1; ups[w] = L > UPG_MAX[w] ? null : { L, need: 2 * L - 1, cost: upgradeCost(w, L) }; }
  return {
    winner: s.winner, t: Math.floor(s.t), tf: r2(s.t), peace: Math.ceil(s.peace), units, buildings: builds, mobs, gifts, posts, shots, fx, weather: s.weather, night: isNight(s), phase: winterPhase(s),
    feed: s.feed.filter(f => s.t - f.at < 12),
    me: {
      index: p.index, color: p.color, alive: p.alive, res: { wood: Math.floor(p.res.wood), stone: Math.floor(p.res.stone), food: Math.floor(p.res.food), gold: Math.floor(p.res.gold) }, cap: storageCap(s, p),
      lvl: p.lvl, xp: Math.floor(p.xp), xpNeed: xpNeed(p.lvl), picks: p.picks, tier: pickTier(p), plac: p.plac, zod: p.zod, dozor: p.dozor, ups,
      ability: p.ability, abilityCd: Math.ceil(p.abilityCd), warcry: Math.max(0, Math.ceil(p.warcryUntil - s.t)), bulwark: Math.max(0, Math.ceil(p.bulwarkUntil - s.t)),
      army: armyCount(s, o), cap2: armyCap(s, p), flags: p.flagsOwned, flagsTotal: flagCount(s, o), flagCap: flagCapOf(p), hasScout: s.units.some(u => u.owner === o && u.scout), scoutRespawn: Math.ceil(p.scoutRespawn),
      workshop: !!findB(s, o, 'workshop'), market: !!findB(s, o, 'market'), marketCd: Math.ceil(p.marketCd), rate: has(p, 'tradehouse') ? 2 : 3, mines: mineCount(s, o), hasCommander: hasCommander(s, o),
      counts: { farmstead: countType(s, o, 'farmstead'), drill: countType(s, o, 'drill'), craft: countType(s, o, 'craft'), storage: countType(s, o, 'storage'), workshop: countType(s, o, 'workshop'), market: countType(s, o, 'market'), outpost: countType(s, o, 'outpost') },
      buildR: buildRadius(p), costs, quests: { cards: q.cards.map(c => ({ type: c.type, text: c.text })), active: q.active ? { text: q.active.text, type: q.active.type, n: q.active.n, prog: Math.min(q.active.n, Math.floor(p.qc[q.active.k] - q.active.base)), left: Math.max(0, Math.ceil(q.active.until - s.t)) } : null, next: Math.max(0, Math.ceil(s.t < QUEST_FIRST ? QUEST_FIRST - s.t : q.next - s.t)), done: q.done, reward: questXp(s) },
      hint: s.tutorial ? tutHint(s, p) : undefined,
      notes: p.notes, found: p.found.map(i => { const e = playerOf(s, i); return e && e.alive && e.home ? { o: i, x: e.home.x, y: e.home.y } : null; }).filter(Boolean),
      goldBuff: Math.max(0, Math.ceil(p.goldBuffUntil - s.t)), giftsTaken: p.giftsTaken, camps: p.campsCleared,
    },
    players: s.players.map(q2 => ({ index: q2.index, color: q2.color, alive: q2.alive, lvl: q2.lvl })),
  };
}
function gridFor(s, o, full, vis, out) { for (let i = 0; i < W * H; i++) { const g = s.grid[i]; out[i] = full ? g : (vis[i] ? g : (g === o ? g : -2)); } return out; }
function buildStats(s) {
  const terr = new Array(4).fill(0); for (let i = 0; i < W * H; i++) { const o = s.grid[i]; if (o >= 0) terr[o] = (terr[o] || 0) + 1; }
  return s.players.map(p => ({ index: p.index, color: p.color, alive: p.alive, made: p.stats.made, lost: p.stats.lost, built: p.stats.built, blost: p.stats.blost, kills: p.stats.kills, razed: p.stats.razed, gathered: Math.floor(p.stats.gathered), guildLevel: p.lvl, territory: terr[p.index] || 0, quests: p.qdone || 0 }));
}
function chooseWinner(s) { const st = buildStats(s); st.sort((a, b) => (b.alive - a.alive) || (b.guildLevel - a.guildLevel) || (b.kills - a.kills)); return st.length ? st[0].index : -1; }

// усі числа для розділу «Інформація»
function info() {
  const cp = (o, ks) => { const r = {}; for (const k in o) { r[k] = {}; for (const q of ks) if (o[k][q] !== undefined) r[k][q] = o[k][q]; } return r; };
  return { unit: Object.assign(cp(UNIT, ['hp', 'dmg', 'range', 'cd', 'speed', 'cost', 'build', 'cls', 'splash', 'splashPct', 'heal', 'healRange', 'healCd', 'aura', 'auraBonus', 'workshop']), { scout: { hp: 40, speed: SCOUT_SPEED[1] } }), build: cp(BUILD, ['hp', 'dmg', 'range', 'cd', 'cost', 'max', 'zod', 'res', 'kind', 'splash', 'splashPct', 'time']), peace: PEACE_TIME, cls: CLS, mob: MOB, camp: CAMP, biome: BIOME_MULT, rate: BASE_RATE, goldRate: GOLD_RATE, farmstead: FARMSTEAD_RATE, capBase: CAP_BASE, capStorage: CAP_STORAGE, army: ARMY_PER_BARRACKS, mineMax: MINE.max, mineHeavy: MINE.heavy, abilityCd: ABILITY_CD, scout: { vision: SCOUT_VISION.slice(1), respawn: SCOUT_RESPAWN }, upg: { plac: [1, 2, 3, 4, 5, 6].map(L => upgradeCost('plac', L)), zod: [1, 2, 3, 4, 5, 6].map(L => upgradeCost('zod', L)), dozor: [1, 2, 3, 4, 5].map(L => upgradeCost('dozor', L)) } };
}

module.exports = {
  info,
  W, H, COLORS, TICK_MS, DT, PEACE_TIME, WINTER, UNIT, BUILD, PERKS, BRANCHES, TIERS, CAMP, MOB,
  initGame, step, command, visibleCells, los, nearestLand, buildMap, distField, isBlocked, serialize, gridFor, buildStats, chooseWinner, checkDiscovery, playerOf, addXP, routeStep, sideAt,
};
