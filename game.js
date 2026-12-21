// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.0 — ігрова логіка (без мережі)
//  Карта з рікою Златою й трьома мостами, гільдія з рівнями 1–20,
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
const TIERS = [2, 4, 6, 8, 10, 12];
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
const QUEST_TIME = 240, QUEST_GAP = 30;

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
  farmstead: { hp: 300, cost: { wood: 10, stone: 10 }, max: 1, zod: 0 },          // Хутір
  drill:     { hp: 400, cost: { wood: 20, stone: 20 }, max: 1, zod: 0 },          // Плац
  craft:     { hp: 400, cost: { wood: 20, stone: 20 }, max: 1, zod: 0 },          // Зодчівня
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

// ---- перки: 4 гілки × 6 віх (рівні 2, 4, 6, 8, 10 — активне вміння, 12 — вершина) ----
const BRANCHES = ['war', 'eng', 'def', 'eco'];
const PERKS = {
  war: ['steel', 'march', 'veterans', 'druzhyna', 'warcry', 'legion'],
  eng: ['carpenters', 'siegeschool', 'heavyshot', 'fieldshop', 'rockfall', 'siegemasters'],
  def: ['masonry', 'watch', 'militia', 'unbreakable', 'bulwark', 'ancestors'],
  eco: ['fertile', 'granaries', 'hunters', 'tradehouse', 'mercenaries', 'goldenage'],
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
//  карта: ріка Злата, Золота коса, три мости
// ============================================================
const CY = Math.floor(H / 2);
function riverX(y) {
  const base = W / 2 + 4 * Math.sin(y * 0.06) + 2 * Math.sin(y * 0.15 + 1.3);
  const k = clamp((Math.abs(y - CY) - 12) / 10, 0, 1);                // біля центру ріка рівна — під острів
  return W / 2 + (base - W / 2) * k;
}
function buildTerrain() {
  const terr = new Uint8Array(W * H);                                // 0 суша · 1 вода · 2 міст · 3 острів
  for (let y = 0; y < H; y++) {
    const rx = riverX(y), dy = Math.abs(y - CY);
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x + 0.5 - rx); let t = 0;
      if (dy <= 6) { if (d < 4.5) t = 3; else if (d < 7.5) t = 1; }
      else if (dy <= 10) { const hw = 2 + 5.5 * (1 - (dy - 6) / 4); if (d < hw) t = 1; }
      else if (d < 2) t = 1;
      terr[y * W + x] = t;
    }
  }
  const bridges = [];
  const rowSpans = (y) => { const sp = []; let x = 0; while (x < W) { if (terr[y * W + x] === 1) { const a = x; while (x < W && terr[y * W + x] === 1) x++; sp.push([a, x - 1]); } else x++; } return sp; };
  const mk = (by) => {
    const spans = rowSpans(by);
    for (let [a, b] of spans) {
      // рівний прямокутник на 3 ряди: охоплює воду всіх трьох рядів
      for (let y = by - 1; y <= by + 1; y++) for (const [a2, b2] of rowSpans(y)) if (b2 >= a - 2 && a2 <= b + 2) { a = Math.min(a, a2); b = Math.max(b, b2); }
      for (let y = by - 1; y <= by + 1; y++) for (let x = a; x <= b; x++) if (x >= 0 && x < W && terr[y * W + x] !== 3) terr[y * W + x] = 2;
      const wa = { x: a - 1, y: by }, eb = { x: b + 1, y: by };
      bridges.push({ id: bridges.length, y: by, x0: a, x1: b, a: wa, b: eb });
    }
  };
  mk(32); mk(CY); mk(H - 32);
  const side = (x, y) => { const t = terr[y * W + x]; if (t === 3) return 2; if (t === 0) return x < riverX(y) ? 0 : 1; return -1; };
  for (const br of bridges) { br.a.side = side(br.a.x, br.a.y); br.b.side = side(br.b.x, br.b.y); }
  const nobuild = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (terr[i] === 1 || terr[i] === 2) nobuild[i] = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (terr[y * W + x] === 2) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const c = x + dx, r = y + dy; if (c >= 0 && c < W && r >= 0 && r < H) nobuild[r * W + c] = 1; }
  return { terr, bridges, nobuild };
}
function terrAt(s, x, y) { const c = Math.round(x), r = Math.round(y); if (c < 0 || c >= W || r < 0 || r >= H) return 1; return s.terr[r * W + c]; }
function isWater(s, x, y) { return terrAt(s, x, y) === 1; }
function sideAt(s, x, y) { const c = clamp(Math.round(x), 0, W - 1), r = clamp(Math.round(y), 0, H - 1); const t = s.terr[r * W + c]; if (t === 3) return 2; if (t === 0) return c < riverX(r) ? 0 : 1; return -1; }
function bridgeAt(s, x, y) { for (const br of s.bridges) if (Math.abs(y - br.y) <= 1.7 && x >= br.x0 - 0.7 && x <= br.x1 + 0.7) return br; return null; }
function onIsland(s, x, y) { return terrAt(s, x, y) === 3; }
// найближча суша (якщо тапнули у воду)
function nearestLand(s, x, y) {
  const c = clamp(Math.round(x), 0, W - 1), r = clamp(Math.round(y), 0, H - 1);
  if (s.terr[r * W + c] !== 1) return [x, y];
  for (let rad = 1; rad < 12; rad++) { let best = null, bd = 1e9; for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const cc = c + dx, rr = r + dy; if (cc < 0 || cc >= W || rr < 0 || rr >= H) continue; if (s.terr[rr * W + cc] === 1) continue; const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [cc, rr]; } } if (best) return best; }
  return [x, y];
}
// ---- навігація: граф видимості (кінці мостів + точки обходу вздовж берегів) ----
function los(terr, ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 0.4));
  for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n); if (x < 0 || x >= W || y < 0 || y >= H) return false; if (terr[y * W + x] === 1) return false; }
  return true;
}
function buildNav(terr, bridges) {
  const nodes = [];
  const okCell = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = x + dx, r = y + dy; if (c < 0 || c >= W || r < 0 || r >= H || terr[r * W + c] === 1) return false; } return true; };
  const add = (x, y, out) => { x = Math.round(x); y = Math.round(y); for (let k = 0; k < 6 && !okCell(x, y); k++) x += out; if (okCell(x, y)) nodes.push({ x, y }); };
  for (const br of bridges) { nodes.push({ x: br.a.x, y: br.a.y }); nodes.push({ x: br.b.x, y: br.b.y }); }
  for (let y = 2; y < H - 1; y += 6) { if (Math.abs(y - CY) <= 11) continue; add(riverX(y) - 4.5, y, -1); add(riverX(y) + 4.5, y, 1); }
  add(riverX(H - 2) - 4.5, H - 2, -1); add(riverX(H - 2) + 4.5, H - 2, 1);
  const rc = riverX(CY);
  for (const dy of [-12, -6, 0, 6, 12]) { add(rc - 10, CY + dy, -1); add(rc + 10, CY + dy, 1); }
  add(rc, CY - 4, 0); add(rc, CY + 4, 0);
  const n = nodes.length, adj = nodes.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = nodes[i], b = nodes[j]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 60) continue; if (los(terr, a.x, a.y, b.x, b.y)) { adj[i].push([j, d]); adj[j].push([i, d]); } }
  return { nodes, adj };
}
function routeStep(s, x, y, dx, dy) {
  const qx = Math.round(x), qy = Math.round(y);                  // перевірки видимості — від центру своєї клітинки (біля води точна позиція «чіпляє» воду)
  if (los(s.terr, x, y, dx, dy) || los(s.terr, qx, qy, dx, dy)) return [dx, dy];
  const { nodes, adj } = s.nav; const N = nodes.length;
  const D = new Float64Array(N).fill(1e9), prev = new Int16Array(N).fill(-2), done = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const nd = nodes[i]; const d = Math.hypot(nd.x - x, nd.y - y); if (d < 70 && (los(s.terr, x, y, nd.x, nd.y) || los(s.terr, qx, qy, nd.x, nd.y))) { D[i] = d; prev[i] = -1; } }
  if (!D.some(v => v < 1e9)) { let ni = -1, nd = 1e9; for (let i = 0; i < N; i++) { const d = Math.hypot(nodes[i].x - x, nodes[i].y - y); if (d < nd && sideAt(s, nodes[i].x, nodes[i].y) === sideAt(s, qx, qy)) { nd = d; ni = i; } } if (ni >= 0) { D[ni] = nd; prev[ni] = -1; } }
  let best = -1, bc = 1e9;
  for (let it = 0; it < N; it++) {
    let u = -1, bd = 1e9; for (let i = 0; i < N; i++) if (!done[i] && D[i] < bd) { bd = D[i]; u = i; }
    if (u < 0 || bd >= bc) break; done[u] = 1; const nu = nodes[u];
    const toD = Math.hypot(nu.x - dx, nu.y - dy);
    if (D[u] + toD < bc && los(s.terr, nu.x, nu.y, dx, dy)) { bc = D[u] + toD; best = u; }
    for (const [v, w] of adj[u]) if (!done[v] && D[u] + w < D[v]) { D[v] = D[u] + w; prev[v] = u; }
  }
  if (best < 0) return [dx, dy];
  let first = best; while (prev[first] >= 0) first = prev[first];
  const f = nodes[first];
  if (Math.hypot(f.x - x, f.y - y) < 0.5) { // стоїмо на вузлі — беремо наступний на шляху
    let k = best, nx = -1; while (k >= 0 && prev[k] >= 0) { nx = k; k = prev[k]; if (k === first) break; }
    if (nx >= 0 && nx !== first) return [nodes[nx].x, nodes[nx].y];
    return [dx, dy];
  }
  return [f.x, f.y];
}
function routeCached(s, u, dx, dy) {
  const c = u._rt;
  if (c && c.dx === dx && c.dy === dy && s.t - c.at < 0.6 && Math.hypot(c.wx - u.x, c.wy - u.y) > 0.6) return [c.wx, c.wy];
  const wp = routeStep(s, u.x, u.y, dx, dy);
  u._rt = { dx, dy, wx: wp[0], wy: wp[1], at: s.t };
  return wp;
}

// ---- біоми суші: великі ділянки + рідкісні плями; золото — лише на Золотій косі ----
function blob(g, terr, cx, cy, r, biome) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r * r) continue; const c = cx + dx, rw = cy + dy; if (c >= 0 && c < W && rw >= 0 && rw < H && terr[rw * W + c] === 0) g[rw * W + c] = biome; } }
function generateBiomes(spawns, terr) {
  const g = new Array(W * H); const seeds = [];
  for (let i = 0; i < 40; i++) seeds.push({ x: Math.random() * W, y: Math.random() * H, b: i % 3 });
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { let best = 1e9, b = 1; for (const s of seeds) { const d = (s.x - c) ** 2 + (s.y - r) ** 2; if (d < best) { best = d; b = s.b; } } g[r * W + c] = b; }
  // біля кожної гільдії — по клаптю кожного базового біому, щоб старт був рівним
  for (const sp of spawns) { const dir = sp.cx < W / 2 ? -1 : 1; blob(g, terr, sp.cx + 7 * dir, sp.cy - 6, 2, 0); blob(g, terr, sp.cx + 7 * dir, sp.cy + 6, 2, 2); blob(g, terr, sp.cx - 4 * dir, sp.cy - 8, 2, 1); }
  const far = (x, y, d) => spawns.every(s => dist(s.cx, s.cy, x, y) > d);
  const place = (biome, count, rad) => { let made = 0, guard = 0; while (made < count && guard++ < 400) { const x = 10 + Math.floor(Math.random() * (W - 20)), y = 10 + Math.floor(Math.random() * (H - 20)); if (far(x, y, 20) && Math.abs(x - riverX(y)) > 8) { blob(g, terr, x, y, rad, biome); made++; } } };
  place(3, 4, 2); place(4, 4, 2); place(5, 4, 2);
  for (let i = 0; i < W * H; i++) if (terr[i] === 3) g[i] = 6;
  return g;
}

// ---- старти: по берегах ----
function genSpawns(n) {
  const L = 22, R = W - 23, j = () => Math.round(rnd(-3, 3));
  let pts;
  if (n <= 2) pts = [{ cx: L + j(), cy: CY + j() }, { cx: R + j(), cy: CY + j() }];
  else if (n === 3) pts = [{ cx: L + j(), cy: 30 + j() }, { cx: L + j(), cy: H - 31 + j() }, { cx: R + j(), cy: CY + j() }];
  else pts = [{ cx: L + j(), cy: 30 + j() }, { cx: R + j(), cy: 30 + j() }, { cx: L + j(), cy: H - 31 + j() }, { cx: R + j(), cy: H - 31 + j() }];
  if (n === 2 && Math.random() < 0.5) pts.reverse();
  return pts.slice(0, n);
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
    flagsOwned: 0, scoutRespawn: 0, marketCd: 0, found: [], home: null,
    quests: { cards: [], active: null, next: 20 }, qc: { kills: 0, razed: 0, camps: 0, trolls: 0, gifts: 0, islandT: 0, flagsX: 0, found: 0, built: 0, made: 0, gathered: 0, upgrades: 0 },
    notes: [], noteId: 0, giftsTaken: 0, campsCleared: 0, stats: newStats(),
  };
}
function note(p, text, kind) { p.notes.push({ i: ++p.noteId, t: text, k: kind || '' }); if (p.notes.length > 6) p.notes.shift(); }
function xpNeed(L) { return L < PEAK ? 100 * L : 1500; }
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
function branchCount(p, br) { return p.picks.filter(b => b === br).length; }

// ---- вартість з урахуванням перків ----
function unitCost(p, type) {
  const c = Object.assign({}, UNIT[type].cost); let m = 1;
  if (UNIT[type].cls === 'elite' && has(p, 'druzhyna')) m *= 0.8;
  if (UNIT[type].cls === 'siege' && has(p, 'siegeschool')) m *= 0.75;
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
  if (type === 'flag' && p.dozor >= 5) m *= 1.5;
  return Math.round(BUILD[type].hp * m);
}
function relevelBuildings(s, p) { for (const b of s.buildings) { if (b.owner !== p.index || b.type === 'landmine') continue; const ratio = b.hp / b.maxHp; b.maxHp = buildingMaxHp(p, b.type); b.hp = Math.max(1, Math.round(b.maxHp * ratio)); } }
function relevelUnits(s, p) { for (const u of s.units) { if (u.owner !== p.index || u.scout) continue; const old = u.maxHp; u.maxHp = unitMaxHp(p, u.type, u); u.hp = Math.min(u.maxHp, u.hp + Math.max(0, u.maxHp - old)); if (u.hp < 1) u.hp = 1; } }

// ============================================================
//  створення об'єктів
// ============================================================
function claim(s, owner, cx, cy, rad) { for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const c = cx + dx, r = cy + dy; if (c >= 0 && c < W && r >= 0 && r < H && s.terr[r * W + c] !== 1) s.grid[r * W + c] = owner; } }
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
  if (flagId != null) b.flag = flagId;
  s.buildings.push(b);
  if (type !== 'landmine') claim(s, owner, cx, cy, type === 'guild' ? 2 : 1);
  if (type !== 'guild' && p && !initial) { p.stats.built++; p.qc.built++; }
  return b;
}

// ============================================================
//  нова гра
// ============================================================
function initGame(playerIdx, opts) {
  opts = opts || {};
  const map = buildTerrain();
  const spawns = genSpawns(playerIdx.length);
  const s = {
    W, H, terr: map.terr, bridges: map.bridges, nobuild: map.nobuild, nav: buildNav(map.terr, map.bridges), spawns, biomes: generateBiomes(spawns, map.terr),
    grid: new Array(W * H).fill(-1), units: [], buildings: [], players: [], mobs: [], camps: [], gifts: [], nextId: 1,
    winner: null, t: 0, peace: opts.peace != null ? opts.peace : PEACE_TIME, weather: 'clear', weatherTimer: 40, shots: [], fx: [], feed: [],
    wt: opts.winter || WINTER, xpMul: opts.xpMul || 1, giftT: opts.tutorial ? 10 : 25, phase: 0, tutorial: !!opts.tutorial,
  };
  playerIdx.forEach((pi, i) => {
    const p = newPlayer(pi); if (opts.bots && opts.bots.includes(pi)) p.bot = true; s.players.push(p);
    const sp = spawns[i]; const gx = sp.cx, gy = sp.cy, dir = gx < W / 2 ? 1 : -1;
    p.home = { x: gx, y: gy, dir };
    addBuilding(s, pi, 'guild', gx, gy, null, true);
    addBuilding(s, pi, 'outpost', gx + 6 * dir, gy, null, true);
    addBuilding(s, pi, 'farmstead', gx - 3 * dir, gy, null, true);
    addBuilding(s, pi, 'drill', gx, gy - 3, null, true);
    addBuilding(s, pi, 'craft', gx, gy + 3, null, true);
    if (!p.bot) spawnScout(s, pi, gx + dir, gy + 1);
    // табори монстрів біля кожної гільдії
    const sg = gy <= CY ? 1 : -1;
    addCamp(s, 'wolves', clamp(gx + 2 * dir, 4, W - 5), clamp(gy + 12 * sg, 5, H - 6));
    const bx = Math.round((gx + riverX(gy)) / 2) - 2 * dir;
    addCamp(s, 'bandits', clamp(bx, 4, W - 5), clamp(gy - 9 * sg, 5, H - 6));
  });
  for (const br of s.bridges) { if (br.y !== CY) addCamp(s, 'troll', Math.round((br.x0 + br.x1) / 2), br.y); }
  addCamp(s, 'guardian', Math.round(riverX(CY)), CY + 3);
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
function guildProtected(s, o) { return s.buildings.some(b => b.owner === o && b.type === 'outpost' && b.hp > 0); }
function nearestEnemyUnit(s, o, x, y, maxR, incScouts) { let best = null, bd = maxR; eachNear(s, 'u', s.units, x, y, maxR, u => { if (u.owner === o || u.hp <= 0 || (u.scout && !incScouts)) return; const d = dist(x, y, u.x, u.y); if (d <= bd) { bd = d; best = { ref: u, x: u.x, y: u.y, dist: d, kind: 'u' }; } }); return best; }
function nearestEnemyBuilding(s, o, x, y, maxR) { let best = null, bd = maxR; eachNear(s, 'b', s.buildings, x, y, maxR, b => { if (b.owner === o || b.hp <= 0 || b.type === 'landmine') return; if (b.type === 'guild' && guildProtected(s, b.owner)) return; const d = dist(x, y, b.cx, b.cy); if (d <= bd) { bd = d; best = { ref: b, x: b.cx, y: b.cy, dist: d, kind: 'b' }; } }); return best; }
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
  if (u.vet) m += 0.2;
  if (s.t < p.warcryUntil) m += 0.3;
  if (def.cls === 'siege' && tc === 'bld' && has(p, 'heavyshot')) m += 0.25;
  if (hasCommanderNear(s, u.owner, u.x, u.y)) m += UNIT.commander.auraBonus;
  return d * m;
}
function hasCommanderNear(s, o, x, y) { for (const u of (s._gok ? s._cmds : s.units)) if (u.owner === o && u.type === 'commander' && u.hp > 0 && dist(x, y, u.x, u.y) <= UNIT.commander.aura) return true; return false; }
function buildingDamage(s, b, t) {
  const def = BUILD[b.type]; let d = def.dmg * CLS.bld[tgtCls(t)];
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
    const was = ref.hp > 0; ref.hp -= dmg; ref.lastHit = s.t;
    if (ref.type === 'guild' && atk >= 0) addXP(s, playerOf(s, atk), dmg * 0.05 * (winterPhase(s) >= 2 ? 2 : 1));
    if (ref.type === 'outpost') ref._underAttack = s.t;
    if (was && ref.hp <= 0) creditBuilding(s, atk, ref);
  } else if (t.kind === 'u') {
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
  else note(p, (c.kind === 'wolves' ? '🐺 Вовків' : c.kind === 'bandits' ? '🗡 Розбійників' : '👹 Троля') + ' розбито · +' + Math.round(k.xp * mul) + ' слави', 'good');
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
  if (!dest) return;
  const wp = isWater(s, u.x, u.y) ? nearestLand(s, u.x, u.y) : routeCached(s, u, dest[0], dest[1]);
  const dx = wp[0] - u.x, dy = wp[1] - u.y, d = Math.hypot(dx, dy); if (d <= 0.01) return;
  let dirx = dx / d, diry = dy / d;
  if (!u.scout && !u.mob) { const st = avoidSteer(s, u, dirx, diry); dirx = st[0]; diry = st[1]; }
  const dstep = Math.min(d, speed * DT);
  let nx = clamp(u.x + dirx * dstep, 0, W - 1), ny = clamp(u.y + diry * dstep, 0, H - 1);
  const inW = isWater(s, u.x, u.y);
  const blocked = (x, y) => { if (!inW && isWater(s, x, y)) return true; if (!wallCell) return false; const wo = wallCell.get(Math.round(y) * W + Math.round(x)); return wo != null && wo !== u.owner; };
  if (blocked(nx, ny)) {
    if (!blocked(nx, u.y)) ny = u.y; else if (!blocked(u.x, ny)) nx = u.x; else return;
  }
  u.x = nx; u.y = ny;
}
function separate(s) {
  const arr = s.units.filter(u => !u.scout && u.hp > 0); const pairs = [];
  if (s._gok) { for (const a of arr) eachNear(s, 'u', s.units, a.x, a.y, SEP, b => { if (b.id > a.id && !b.scout && b.hp > 0 && b.owner === a.owner) pairs.push(a, b); }); }
  for (let k = 0; k < pairs.length; k += 2) {
    const a = pairs[k], b = pairs[k + 1]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const push = (o, px, py) => { const nx = clamp(o.x + px, 0, W - 1), ny = clamp(o.y + py, 0, H - 1); if (!isWater(s, nx, ny)) { o.x = nx; o.y = ny; } };
    if (d < SEP && d > 0.0001) { const pp = (SEP - d) * 0.25; dx /= d; dy /= d; push(a, -dx * pp, -dy * pp); push(b, dx * pp, dy * pp); }
    else if (d <= 0.0001) { push(a, -0.05, 0); push(b, 0.05, 0); }
  }
}

// ============================================================
//  крок симуляції
// ============================================================
function barracksOf(s, o) { return s.buildings.filter(b => b.owner === o && b.type === 'barracks' && b.hp > 0); }
function countType(s, o, t) { let n = 0; for (const b of s.buildings) if (b.owner === o && b.type === t && b.hp > 0) n++; return n; }
function findB(s, o, t) { return s.buildings.find(b => b.owner === o && b.type === t && b.hp > 0); }
function armyCap(s, p) { return countType(s, p.index, 'barracks') * ARMY_PER_BARRACKS + Math.max(0, p.lvl - PEAK) + (has(p, 'legion') ? 10 : 0); }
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
  s.weatherTimer -= DT; if (s.weatherTimer <= 0) { s.weather = Math.random() < 0.10 ? 'rain' : 'clear'; s.weatherTimer = 30 + Math.random() * 40; }
  const speedMul = s.weather === 'rain' ? 0.7 : 1;
  const phase = winterPhase(s);
  if (phase !== s.phase) {
    s.phase = phase; pushFeed(s, { k: 'winter', ph: phase });
    if (phase === 3) for (const b of s.buildings) if (b.type === 'outpost') b.hp = 0;
  }
  const prodWinter = phase >= 1 ? 0.7 : 1;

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
    if (fs) { const r = FARMSTEAD_RATE * (has(p, 'goldenage') ? 3 : 1) * prodWinter * DT; for (const k of ['wood', 'stone', 'food', 'gold']) addRes(s, p, k, r); }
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
    let r = b.rate * lvlProdMult(p.lvl) * prodWinter;
    if (has(p, 'fertile')) r *= 1.15;
    if (b.resKind === 'gold' && s.t < p.goldBuffUntil) r *= 1.5;
    const add = addRes(s, p, b.resKind, r * DT); p.stats.gathered += add; p.qc.gathered += add;
  }
  // ---- черга найму ----
  for (const b of s.buildings) {
    if (b.type !== 'barracks' || !b.queue || !b.queue.length || b.hp <= 0) continue;
    const q = b.queue[0]; q.time -= DT;
    if (q.time <= 0) { const offs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]]; let sx = b.cx, sy = b.cy; for (const [dx, dy] of offs) { const c = b.cx + dx, r = b.cy + dy; if (c >= 0 && c < W && r >= 0 && r < H && s.terr[r * W + c] !== 1) { sx = c; sy = r; break; } } spawnUnit(s, b.owner, q.type, sx, sy); b.queue.shift(); }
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
  s.giftT -= DT; if (s.giftT <= 0) { s.giftT = 45; spawnGifts(s); }
  s.gifts = s.gifts.filter(g => g.exp > s.t && !g.taken);

  buildGrids(s);
  const wallCell = new Map(); for (const b of s.buildings) if (b.type === 'wall' && b.hp > 0) wallCell.set(b.cy * W + b.cx, b.owner);

  if (!peace) {
    for (const b of s.buildings) {
      if (b.hp <= 0) continue; b.cd = Math.max(0, b.cd - DT); const def = BUILD[b.type];
      if ((b.type === 'tower' || b.type === 'cannon' || b.type === 'outpost' || b.type === 'guild') && b.cd <= 0) {
        const p = playerOf(s, b.owner); const rng = def.range + (has(p, 'watch') && b.type === 'tower' ? 1 : 0);
        const t = nearestTarget(s, b.owner, b.cx, b.cy, rng, { noBuild: true, noMobs: true, incScouts: has(p, 'watch') });
        if (t) { hit(s, b.owner, t, buildingDamage(s, b, t), def.splash || 0, def.splashPct); b.cd = def.cd; s.shots.push({ x: b.cx, y: b.cy, tx: t.x, ty: t.y, k: b.type === 'cannon' ? 'ball' : 'arrow' }); }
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
    if (u.scout) { if (u.hasCmd) { if (dist(u.x, u.y, u.mx, u.my) <= 0.15) { u.x = u.mx; u.y = u.my; u.hasCmd = false; } else moveUnit(s, u, [u.mx, u.my], (SCOUT_SPEED[p.dozor] || 3.6) * speedMul, wallCell); } pickGifts(s, u, p); continue; }
    const def = UNIT[u.type];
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
    const reach = Math.max(def.range, def.aggro);
    const t = nearestTarget(s, u.owner, u.x, u.y, reach, { noUnits: u.type === 'ram', noMobs: u.type === 'ram', incScouts: true });
    let attacked = false;
    if (t && t.dist <= def.range + 0.2 && u.cd <= 0) {
      const dmg = unitDamage(s, u, p, t);
      if (dmg > 0) {
        const wasAlive = t.ref.hp > 0;
        hit(s, u.owner, t, dmg, t.kind === 'b' ? 0 : (def.splash || 0), def.splashPct);
        if (wasAlive && t.ref.hp <= 0 && t.kind === 'u') { u.kills++; if (u.kills >= 3 && !u.vet && has(p, 'veterans')) { u.vet = true; const old = u.maxHp; u.maxHp = unitMaxHp(p, u.type, u); u.hp += u.maxHp - old; } }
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
          else { const db = dist(u.x, u.y, u.cmdBx, u.cmdBy); if (db <= def.range - 0.3) u.hasCmd = false; else dest = [u.cmdBx, u.cmdBy]; }
        } else { const d = dist(u.x, u.y, u.mx, u.my); if (d <= 0.15) { u.x = u.mx; u.y = u.my; u.hasCmd = false; } else dest = [u.mx, u.my]; }
      }
      if (!dest && !u.hold && t && t.dist <= def.aggro && t.dist > def.range + 0.1) dest = [t.x, t.y];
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
  for (const o of deadGuilds) { const p = playerOf(s, o); if (p) p.alive = false; s.units = s.units.filter(u => u.owner !== o); s.buildings = s.buildings.filter(b => b.owner !== o); for (let i = 0; i < W * H; i++) if (s.grid[i] === o) s.grid[i] = -1; pushFeed(s, { k: 'kill', o }); }
  for (const u of s.units) { if (u.scout || u.temp) continue; const c = Math.round(u.x), r = Math.round(u.y); if (c >= 0 && c < W && r >= 0 && r < H && s.grid[r * W + c] === -1 && s.terr[r * W + c] !== 1) s.grid[r * W + c] = u.owner; }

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
      else { const nx = m.x + (best.x - m.x) / bd * def.speed * DT, ny = m.y + (best.y - m.y) / bd * def.speed * DT; if (dist(nx, ny, m.hx, m.hy) <= LEASH && !isWater(s, nx, ny)) { m.x = nx; m.y = ny; } }
    } else {
      const d = dist(m.x, m.y, m.hx, m.hy);
      if (d > 0.2) { m.x += (m.hx - m.x) / d * Math.min(d, def.speed * DT); m.y += (m.hy - m.y) / d * Math.min(d, def.speed * DT); }
      if (s.t - m.lastHit > 5) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.05 * DT);
    }
  }
}

// ---- дари ріки ----
function spawnGifts(s) {
  for (let tries = 0; tries < 20; tries++) {
    let y = Math.floor(rnd(6, H - 7));
    if (s.tutorial && s.players[0] && s.players[0].home) y = clamp(Math.round(s.players[0].home.y + rnd(-14, 14)), 6, H - 7);
    if (Math.abs(y - CY) < 13) continue; if (s.bridges.some(br => Math.abs(br.y - y) < 5)) continue;
    let xa = -1, xb = -1; for (let x = 0; x < W; x++) if (s.terr[y * W + x] === 1) { if (xa < 0) xa = x; xb = x; }
    if (xa < 1 || xb > W - 2) continue;
    const r = Math.random(); const k = r < 0.35 ? 'wood' : r < 0.65 ? 'stone' : r < 0.9 ? 'food' : 'gold'; const amt = { wood: 10, stone: 8, food: 10, gold: 6 }[k];
    s.gifts.push({ id: s.nextId++, x: xa - 1, y, k, amt, exp: s.t + 60 });
    s.gifts.push({ id: s.nextId++, x: xb + 1, y, k, amt, exp: s.t + 60 });
    return;
  }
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
function stepQuests(s, p) {
  if (p.bot) return; const q = p.quests;
  if (q.active) {
    const a = q.active; const prog = p.qc[a.k] - a.base;
    if (prog >= a.n) { const xp = 150 + 10 * Math.floor(s.t / 60); addXP(s, p, xp); note(p, '📜 Завдання виконано: +' + xp + ' слави', 'quest'); p.qdone = (p.qdone || 0) + 1; q.active = null; q.next = s.t + QUEST_GAP; }
    else if (s.t >= a.until) { note(p, '⌛ Завдання провалено — нове за 30 с', 'bad'); q.active = null; q.next = s.t + QUEST_GAP; }
    return;
  }
  if (!q.cards.length && s.t >= q.next) {
    const allFound = s.players.filter(o => o.index !== p.index && o.alive).every(o => p.found.includes(o.index));
    q.cards = ['fight', 'map', 'eco'].map(type => { let pool = QUESTS[type]; if (allFound) pool = pool.filter(x => x.id !== 'find'); if (flagCapOf(p) <= 0) pool = pool.filter(x => x.id !== 'flagx'); const t = pool[Math.floor(Math.random() * pool.length)]; return Object.assign({ type }, t); });
    note(p, '📜 Гільдія пропонує завдання', 'quest');
  }
}

// ---- засвічування ворожої землі ----
function checkDiscovery(s, o, vis) {
  const p = playerOf(s, o); if (!p || !p.alive || !vis) return;
  for (const e of s.players) {
    if (e.index === o || p.found.includes(e.index) || !e.home) continue;
    const R = 12; let seen = false;
    for (let dy = -R; dy <= R && !seen; dy += 2) for (let dx = -R; dx <= R; dx += 2) { const c = e.home.x + dx, r = e.home.y + dy; if (c >= 0 && c < W && r >= 0 && r < H && vis[r * W + c]) { seen = true; break; } }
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
    let x = clamp(+cmd.x || 0, 0, W - 1), y = clamp(+cmd.y || 0, 0, H - 1); [x, y] = nearestLand(s, x, y);
    const ids = new Set(cmd.ids || []); const hold = !!cmd.hold, march = !!cmd.march;
    let bx = null, by = null;
    for (const b of s.buildings) { if (b.owner === o || b.hp <= 0 || b.type === 'landmine') continue; if (dist(b.cx, b.cy, x, y) <= 1.6) { bx = b.cx; by = b.cy; break; } }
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
    const b = s.buildings[idx]; if (b.type === 'guild' || b.type === 'outpost') return;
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
    if (tier === 5 && branchCount(me, br) < 3) return;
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
      for (const b of s.buildings) { if (b.owner === o || b.hp <= 0 || b.type === 'landmine' || dist(b.cx, b.cy, x, y) > 2.2) continue; hit(s, o, { ref: b, x: b.cx, y: b.cy, kind: 'b' }, 300, 0); }
      s.fx.push({ k: 'rock', x, y });
    }
    me.abilityCd = ABILITY_CD;
  }
  else if (t === 'quest') {
    const q = me.quests; if (q.active) return; const c = q.cards[cmd.i | 0]; if (!c) return;
    q.active = { id: c.id, type: c.type, text: c.text, n: c.n, k: c.k, base: me.qc[c.k], until: s.t + QUEST_TIME }; q.cards = [];
  }
}

// ============================================================
//  видимість і стан для гравця
// ============================================================
function visibleCells(s, o) {
  const vb = s._vis || (s._vis = []); const vis = vb[o] || (vb[o] = new Uint8Array(W * H)); vis.fill(0);
  const night = isNight(s) ? 0.62 : 1;
  const mark = (cx, cy, rr) => { const r = Math.max(2, Math.round(rr * night)), r2 = r * r; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (dx * dx + dy * dy > r2) continue; const c = (cx | 0) + dx, rw = (cy | 0) + dy; if (c >= 0 && c < W && rw >= 0 && rw < H) vis[rw * W + c] = 1; } };
  const p = playerOf(s, o); if (!p) return vis; const scoutR = SCOUT_VISION[p.dozor] || 7;
  for (const u of s.units) if (u.owner === o) mark(u.x, u.y, u.scout ? scoutR : 4);
  for (const b of s.buildings) if (b.owner === o) mark(b.cx, b.cy, b.type === 'guild' ? 7 : b.type === 'outpost' ? 7 : b.type === 'flag' ? FLAG.vision : b.type === 'landmine' ? 0 : 5);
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
    if (ud && ud.dmg > 0 && ud.range <= 1.6 && (s.t - u.lastAtk) < 0.2) uo.ak = 1;
    if (u.type === 'priest' && u._healT !== undefined && (s.t - u._healT) < 0.3) uo.he = 1;
    if (u.vet) uo.v = 1; if (u.temp) uo.tmp = 1;
    units.push(uo);
  }
  const builds = [];
  for (const b of s.buildings) {
    if (b.type === 'landmine') { if (b.owner === o) builds.push({ i: b.id, o: b.owner, t: 'landmine', x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp, arm: b.armed ? 0 : Math.ceil(b.arm) }); else if (full || mineVisible(s, o, b)) builds.push({ i: b.id, o: b.owner, t: 'landmine', x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp, en: 1 }); continue; }
    if (b.owner !== o && !full && !seen(b.cx, b.cy)) continue;
    const ob = { i: b.id, o: b.owner, t: b.type, x: b.cx, y: b.cy, h: Math.round(b.hp), m: b.maxHp };
    if (b.type === 'guild') { const gp = playerOf(s, b.owner); ob.gl = gp ? gp.lvl : 1; if (guildProtected(s, b.owner)) ob.pr = 1; }
    if (b.type === 'flag' && b.owner === o) { ob.fu = b.used; ob.fs = b.slots; }
    if (b.type === 'barracks' && b.owner === o) { ob.q = b.queue.length; if (b.queue.length) { const f = b.queue[0]; ob.prog = 1 - f.time / f.total; } }
    if (b.resKind && b.owner === o) { ob.rk = b.resKind; ob.rt = r2(b.rate * 60); }
    builds.push(ob);
  }
  const mobs = []; for (const m of s.mobs) { if (!full && !seen(Math.round(m.x), Math.round(m.y))) continue; mobs.push({ i: m.id, t: m.type, x: r2(m.x), y: r2(m.y), h: Math.round(m.hp), m: m.maxHp, ak: (s.t - (m.lastAtk || -9)) < 0.2 ? 1 : 0 }); }
  const gifts = []; for (const g of s.gifts) { if (!full && !seen(g.x, g.y)) continue; gifts.push({ i: g.id, x: g.x, y: g.y, k: g.k, l: Math.ceil(g.exp - s.t) }); }
  const shots = []; for (const sh of s.shots) if (full || vis[(sh.y | 0) * W + (sh.x | 0)] === 1 || vis[(sh.ty | 0) * W + (sh.tx | 0)] === 1) shots.push(sh);
  const fx = []; for (const f of s.fx) if (full || vis[(f.y | 0) * W + (f.x | 0)] === 1) fx.push(f);
  const p = meP; const q = p.quests;
  const costs = { u: {}, b: {} }; for (const k in UNIT) costs.u[k] = unitCost(p, k); for (const k in BUILD) if (BUILD[k].cost) costs.b[k] = buildCost(p, k);
  const ups = {}; for (const w of ['plac', 'zod', 'dozor']) { const L = p[w] + 1; ups[w] = L > UPG_MAX[w] ? null : { L, need: 2 * L - 1, cost: upgradeCost(w, L) }; }
  return {
    winner: s.winner, t: Math.floor(s.t), tf: r2(s.t), peace: Math.ceil(s.peace), units, buildings: builds, mobs, gifts, shots, fx, weather: s.weather, night: isNight(s), phase: winterPhase(s),
    feed: s.feed.filter(f => s.t - f.at < 12),
    me: {
      index: p.index, color: p.color, alive: p.alive, res: { wood: Math.floor(p.res.wood), stone: Math.floor(p.res.stone), food: Math.floor(p.res.food), gold: Math.floor(p.res.gold) }, cap: storageCap(s, p),
      lvl: p.lvl, xp: Math.floor(p.xp), xpNeed: xpNeed(p.lvl), picks: p.picks, tier: pickTier(p), plac: p.plac, zod: p.zod, dozor: p.dozor, ups,
      ability: p.ability, abilityCd: Math.ceil(p.abilityCd), warcry: Math.max(0, Math.ceil(p.warcryUntil - s.t)), bulwark: Math.max(0, Math.ceil(p.bulwarkUntil - s.t)),
      army: armyCount(s, o), cap2: armyCap(s, p), flags: p.flagsOwned, flagsTotal: flagCount(s, o), flagCap: flagCapOf(p), hasScout: s.units.some(u => u.owner === o && u.scout), scoutRespawn: Math.ceil(p.scoutRespawn),
      workshop: !!findB(s, o, 'workshop'), market: !!findB(s, o, 'market'), marketCd: Math.ceil(p.marketCd), rate: has(p, 'tradehouse') ? 2 : 3, mines: mineCount(s, o), hasCommander: hasCommander(s, o),
      counts: { farmstead: countType(s, o, 'farmstead'), drill: countType(s, o, 'drill'), craft: countType(s, o, 'craft'), storage: countType(s, o, 'storage'), workshop: countType(s, o, 'workshop'), market: countType(s, o, 'market'), outpost: countType(s, o, 'outpost') },
      buildR: buildRadius(p), costs, quests: { cards: q.cards.map(c => ({ type: c.type, text: c.text })), active: q.active ? { text: q.active.text, type: q.active.type, n: q.active.n, prog: Math.min(q.active.n, Math.floor(p.qc[q.active.k] - q.active.base)), left: Math.max(0, Math.ceil(q.active.until - s.t)) } : null, next: Math.max(0, Math.ceil(q.next - s.t)), reward: 150 + 10 * Math.floor(s.t / 60) },
      notes: p.notes, found: p.found.map(i => { const e = playerOf(s, i); return e && e.alive && e.home ? { o: i, x: e.home.x, y: e.home.y } : null; }).filter(Boolean),
      goldBuff: Math.max(0, Math.ceil(p.goldBuffUntil - s.t)), giftsTaken: p.giftsTaken, camps: p.campsCleared,
    },
    players: s.players.map(q2 => ({ index: q2.index, color: q2.color, alive: q2.alive, lvl: q2.lvl })),
  };
}
function gridFor(s, o, full, vis, out) { for (let i = 0; i < W * H; i++) { const g = s.grid[i]; out[i] = full ? g : (vis[i] ? g : (g === o ? g : -2)); } return out; }
function buildStats(s) {
  const terr = new Array(4).fill(0); for (let i = 0; i < W * H; i++) { const o = s.grid[i]; if (o >= 0) terr[o] = (terr[o] || 0) + 1; }
  return s.players.map(p => ({ index: p.index, color: p.color, alive: p.alive, made: p.stats.made, lost: p.stats.lost, built: p.stats.built, blost: p.stats.blost, kills: p.stats.kills, razed: p.stats.razed, gathered: Math.floor(p.stats.gathered), guildLevel: p.lvl, territory: terr[p.index] || 0 }));
}
function chooseWinner(s) { const st = buildStats(s); st.sort((a, b) => (b.alive - a.alive) || (b.guildLevel - a.guildLevel) || (b.kills - a.kills)); return st.length ? st[0].index : -1; }

module.exports = {
  W, H, COLORS, TICK_MS, DT, PEACE_TIME, WINTER, UNIT, BUILD, PERKS, BRANCHES, TIERS, CAMP, MOB,
  initGame, step, command, visibleCells, los, nearestLand, serialize, gridFor, buildStats, chooseWinner, checkDiscovery, playerOf, addXP, riverX, routeStep, sideAt,
};
