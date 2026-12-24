// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 10.1 — боти
//  Бот грає за тими самими правилами, що й людина: ті самі ціни, туман, ліміти й команди.
//  Рівні різняться лише тим, як часто бот думає, скільки будує й коли наважується на штурм.
// ============================================================
'use strict';
const G = require('./game');
const { W, H } = G;

const LEVELS = {
  easy:   { think: 3.0, first: 540, army: 12, need: 0.75, top: 0.55, bar: 3, siege: 1, alch: false, camps: 0.6, back: 0.45 },
  normal: { think: 1.4, first: 330, army: 15, need: 0.80, top: 0.80, bar: 7, siege: 3, alch: true,  camps: 1.0, back: 0.32 },
  hard:   { think: 0.6, first: 240, army: 18, need: 0.88, top: 1.00, bar: 10, siege: 5, alch: true,  camps: 1.0, back: 0.25 },
};
const NAMES = ['Остап', 'Соломія', 'Данило', 'Мирослава', 'Ярема', 'Зоряна', 'Тарас', 'Любава', 'Богдан', 'Роксолана'];
// вдача: яким гілкам перків бот віддає перевагу
const STYLES = [{ war: 4, eng: 2, def: 1, eco: 2 }, { war: 2, eng: 4, def: 1, eco: 2 }, { war: 2, eng: 1, def: 3, eco: 3 }, { war: 2, eng: 2, def: 1, eco: 4 }];
// порядок забудови: [споруда, скільки, потрібний рівень Зодчівні]
const PLAN = [['farm', 2, 1], ['lumber', 1, 1], ['barracks', 1, 1], ['mine', 1, 1], ['lumber', 2, 1], ['farm', 3, 1], ['mine', 2, 1], ['barracks', 2, 1], ['storage', 1, 1], ['tower', 1, 2], ['farm', 4, 1], ['barracks', 3, 1], ['workshop', 1, 3], ['lumber', 3, 1], ['mine', 3, 1], ['alchemist', 1, 3], ['market', 1, 2], ['barracks', 4, 1], ['tower', 2, 2], ['farm', 5, 1], ['storage', 2, 1], ['cannon', 1, 4], ['tower', 4, 2], ['barracks', 5, 1], ['cannon', 2, 4], ['farm', 6, 1], ['barracks', 7, 1]];
// бажана частка кожного воїна в армії
const MIX = { sword: 0.17, archer: 0.17, spear: 0.13, shield: 0.09, axeman: 0.09, crossbow: 0.12, mage: 0.11, assassin: 0.04, priest: 0.05 };
const FIGHT = { wolves: 5, bandits: 8, troll: 15, guardian: 26 };

const dist = (a, b, c, d) => Math.hypot(a - c, b - d), rnd = (a, b) => a + Math.random() * (b - a);
const pick = o => { let t = 0; for (const k in o) t += o[k]; t *= Math.random(); for (const k in o) if ((t -= o[k]) <= 0) return k; return Object.keys(o)[0]; };

function attach(s, index, lvl) { const p = G.playerOf(s, index); if (p) p.ai = { lvl: LEVELS[lvl] ? lvl : 'normal', at: rnd(0.5, 2), style: STYLES[(Math.random() * STYLES.length) | 0], seen: new Uint8Array(W * H), task: null, vt: 0, strong: 0 }; }
function detach(s, index) { const p = G.playerOf(s, index); if (p) { p.ai = null; p.auto = null; p.storm = null; p.scoutAuto = false; } }

/** викликається щотіку після G.step */
function step(s) {
  for (const p of s.players) {
    const A = p.ai; if (!A || !p.alive) continue;
    if (s.t >= A.vt) { A.vt = s.t + 0.6; const v = G.visibleCells(s, p.index); G.checkDiscovery(s, p.index, v); for (let i = 0; i < v.length; i++) if (v[i]) A.seen[i] = 1; A.vis = v; }
    if (s.t < A.at) continue; A.at = s.t + LEVELS[A.lvl].think * rnd(0.8, 1.2);
    try { think(s, p, A, LEVELS[A.lvl]); } catch (e) { if (!A.err) { A.err = true; console.error('bot', e); } }
  }
}

function think(s, p, A, L) {
  const o = p.index, cmd = c => G.command(s, o, c), h = p.home; if (!h) return;
  // перки, завдання, прокачка
  if (G.pickTier(p) >= 0) cmd({ type: 'pickPerk', branch: pick(A.style) });
  if (!p.quests.active && p.quests.cards.length) { const easy = { build: 5, hire: 5, gather: 5, up: 3, gifts: 3, kill: 3, camp: 3, find: 2, island: s.tree ? 6 : 1 }; let b = 0, bv = -1; p.quests.cards.forEach((c, i) => { const v = (easy[c.id] || 0) + Math.random(); if (v > bv) { bv = v; b = i; } }); cmd({ type: 'quest', i: b }); }
  if (A.lvl !== 'easy') trade(s, p, cmd); upgrades(s, p, cmd); build(s, p, A, L, cmd); hire(s, p, A, L, cmd); scout(s, p, A, cmd); army(s, p, A, L, cmd);
}

// на що збираємо золото просто зараз (наступний рівень Плацу чи Зодчівні) — щоб найм не з'їдав усе
function saving(p) {
  for (const w of ['plac', 'zod']) { const lv = p[w] + 1; if (lv > G.UPG_MAX[w] || p.lvl < 2 * lv - 1) continue; const c = G.upgradeCost(w, lv); if (c.gold && (p.res.gold || 0) < c.gold) return c.gold; }
  return 0;
}
// зайве міняємо на базарі: спершу на золото, а коли золота вдосталь — на те, чого бракує
function trade(s, p, cmd) {
  if (p.marketCd > 0 || !G.countType(s, p.index, 'market')) return; const cap = G.storageCap(s, p), R = ['wood', 'stone', 'food'], from = R.reduce((a, b) => p.res[b] > p.res[a] ? b : a); if (p.res[from] < cap * 0.6) return;
  const to = p.res.gold < 60 ? 'gold' : R.reduce((a, b) => p.res[b] < p.res[a] ? b : a); if (to !== from) cmd({ type: 'trade', from, to, get: Math.floor(p.res[from] * 0.3 / 3) });
}

function upgrades(s, p, cmd) {
  const order = p.zod < 3 || p.zod <= p.plac ? ['zod', 'plac', 'dozor'] : ['plac', 'zod', 'dozor'];
  for (const w of order) {
    const lv = p[w] + 1; if (lv > G.UPG_MAX[w] || p.lvl < 2 * lv - 1) continue; if (w === 'dozor' && (p.zod < 3 || lv > 3)) continue;
    if (G.canPay(p, G.upgradeCost(w, lv))) { cmd({ type: 'upgrade', what: w }); return; }
  }
}

// ---- забудова ----
function build(s, p, A, L, cmd) {
  const o = p.index, cnt = t => G.countType(s, o, t);
  for (const t of ['craft', 'drill', 'farmstead']) if (!cnt(t)) { place(s, p, t, cmd); return; }
  const lim = Math.ceil(PLAN.length * L.top), keep = saving(p);
  for (let i = 0; i < lim; i++) {
    const [t, n, z] = PLAN[i]; if (t === 'barracks' && n > L.bar) continue; if (p.zod < z || cnt(t) >= n) continue; if (t === 'alchemist' && !L.alch) continue;
    const c = G.buildCost(p, t); if (c.gold && keep) continue; if (G.canPay(p, c)) place(s, p, t, cmd); return;             // на решту збираємо
  }
  // план виконано, склади повні — ще казарми, ферми й вежі
  const cap = G.storageCap(s, p); if (A.lvl === 'easy') return;
  if (p.res.food < cap * 0.25 && cnt('farm') < 9) { if (G.canPay(p, G.buildCost(p, 'farm'))) place(s, p, 'farm', cmd); return; }
  if (p.res.wood > cap * 0.35 && p.res.stone > cap * 0.35) { const t = cnt('barracks') < L.bar ? 'barracks' : cnt('tower') < 8 * L.top && p.zod > 1 ? 'tower' : null; if (t) place(s, p, t, cmd); }
}
function place(s, p, t, cmd) {
  const o = p.index, h = p.home, R = Math.min(12, G.buildRadius(p)), kind = G.BUILD[t].kind; let best = null, bs = -1e9;
  const br = s.bridges.reduce((a, b) => dist(b.x, b.y, h.x, h.y) < dist(a.x, a.y, h.x, h.y) ? b : a), a = Math.atan2(br.y - h.y, br.x - h.x), front = t === 'tower' || t === 'cannon';
  for (let k = 0; k < 90; k++) {
    const x = h.x + Math.round(rnd(-R, R)), y = h.y + Math.round(rnd(-R, R)); if (!G.buildPlacement(s, o, t, x, y).ok) continue; const d = dist(x, y, h.x, h.y); let v = Math.random() * 0.3 - d * 0.05;
    if (kind) v = G.BIOME_MULT[s.biomes[y * W + x]][kind] * 3 - d * 0.06 + Math.random() * 0.2;
    else if (front) v = Math.cos(Math.atan2(y - h.y, x - h.x) - a) * 1.6 - Math.abs(d - 5) * 0.3 + Math.random() * 0.4;
    if (v > bs) { bs = v; best = [x, y]; }
  }
  if (best) cmd({ type: 'build', build: t, cx: best[0], cy: best[1] });
}

// ---- найм: беремо того, кого найбільше бракує до бажаного складу ----
function hire(s, p, A, L, cmd) {
  const keep = saving(p), needRam = G.countType(s, p.index, 'workshop') && !G.typeCount(s, p.index, 'ram') && G.armyCount(s, p.index) > 9;
  const o = p.index, bars = s.buildings.filter(b => b.owner === o && b.type === 'barracks' && b.hp > 0); if (!bars.length) return;
  let q = 0; for (const b of bars) q += b.queue.length; const cap = G.armyCap(s, p), have = G.armyCount(s, o);
  for (let k = 0; k < 3 && q + k < bars.length * 2 && have + k < cap; k++) {
    const list = []; const add = (t, want) => { const u = G.UNIT[t]; if ((u.plac && p.plac < u.plac) || (u.zod && p.zod < u.zod)) return; const n = G.typeCount(s, o, t); if ((u.max && n >= u.max) || (u.max1 && n >= 1)) return; const gap = want - n; if (gap > 0) list.push([gap / Math.max(1, want), t]); };
    for (const t in MIX) add(t, Math.max(1, MIX[t] * Math.max(10, cap)));
    if (have > 10) add('commander', 1); if (G.countType(s, o, 'workshop')) { add('ram', Math.ceil(L.siege * (s.tree ? 0.4 : 0.6))); if (have > 8) add('catapult', Math.floor(L.siege * 0.6)); }
    list.sort((a, b) => b[0] - a[0]); const t = list.find(e => { const c = G.unitCost(p, e[1]); return (!c.gold || (!keep && !(needRam && e[1] !== 'ram'))) && G.canPay(p, c); }); if (!t) return;
    cmd({ type: 'produce', unit: t[1] });
  }
}

// ---- розвідник: спершу шукає ворогів, далі сам збирає дари ----
function scout(s, p, A, cmd) {
  const u = s.units.find(q => q.owner === p.index && q.scout); if (!u || s.peace > 0) return;
  const foes = s.players.filter(e => e.alive && e.index !== p.index).length; if (p.found.length >= foes || (s.gifts.length && Math.random() < 0.02)) { if (!p.scoutAuto) cmd({ type: 'scoutAuto' }); return; }
  if (u.hasCmd) return; let best = null, bs = -1e9;
  for (let k = 0; k < 60; k++) { const x = (rnd(6, W - 6)) | 0, y = (rnd(6, H - 6)) | 0, i = y * W + x; if (A.seen[i] || s.terr[i] !== 0) continue; const v = -dist(x, y, u.x, u.y) * 0.4 + dist(x, y, p.home.x, p.home.y) * 0.25 + rnd(0, 10); if (v > bs) { bs = v; best = [x, y]; } }
  if (best) cmd({ type: 'move', ids: [u.id], x: best[0], y: best[1] });
}

// ---- військо ----
function army(s, p, A, L, cmd) {
  if (s.peace > 0) return; const o = p.index, h = p.home, U = s.units.filter(u => u.owner === o && !u.scout); if (!U.length) { A.task = null; return; }
  const cap = G.armyCap(s, p), n = G.headcount(U), ids = l => l.map(u => u.id), go = (l, x, y, march) => { if (l.length) cmd({ type: 'move', ids: ids(l), x, y, march }); };
  const zone = G.buildRadius(p) + 4, near = s.units.filter(e => e.owner !== o && !e.scout && e.hp > 0 && dist(e.x, e.y, h.x, h.y) < zone && (!A.vis || A.vis[Math.round(e.y) * W + Math.round(e.x)]));
  // вміння й зілля — коли б'ємося
  const fight = U.some(u => s.t - u.lastAtk < 2 && s.t - u.lastHit < 3), T = A.task;
  if (p.ability && p.abilityCd <= 0) {
    if ((p.ability === 'warcry' && fight && n >= 8) || (p.ability === 'mercenaries' && (near.length >= 3 || (T && T.k === 'storm'))) || (p.ability === 'bulwark' && p.alarm && s.t - p.alarm.at < 4 && near.length >= 4)) cmd({ type: 'ability' });
    else if (p.ability === 'rockfall') { const b = s.buildings.find(b => b.owner !== o && b.hp > 0 && (b.type === 'outpost' || b.type === 'tower' || b.type === 'cannon' || b.type === 'guild') && A.vis && A.vis[b.cy * W + b.cx] && !(s.tree && b.type === 'outpost') && !(b.type === 'guild' && G.guildProtected(s, b.owner))); if (b) cmd({ type: 'ability', x: b.cx, y: b.cy }); }
  }
  if (L.alch && fight && n >= 8 && s.t >= p.potionUntil && p.brewCd <= 0) { const hurt = U.reduce((a, u) => a + u.hp / u.maxHp, 0) / U.length; cmd({ type: 'brew', k: hurt < 0.6 ? 'life' : Math.random() < 0.6 ? 'fury' : 'stone' }); }
  // оборона: усі, хто недалеко, йдуть на ворога біля бази
  if (near.length >= 2 || (p.alarm && s.t - p.alarm.at < 5)) {
    const home = U.filter(u => dist(u.x, u.y, h.x, h.y) < 34 && !(p.storm && p.storm.ids.has(u.id) && p.storm.ph === 'hit')); if (home.length) { const e = near[0] || { x: p.alarm.x, y: p.alarm.y }; const idle = home.filter(u => s.t - u.lastAtk > 2); go(idle, e.x, e.y); A.def = s.t; }
    if (home.length === U.length) { A.task = null; return; }
  }
  if (s.tree) return treeArmy(s, p, A, L, cmd, U, cap);
  if (T && T.k === 'storm') {
    const S = U.filter(u => T.ids.has(u.id)); if (G.headcount(S) < T.n * L.back) { go(S, h.x, h.y + 3, true); p.storm = null; A.task = { k: 'rest', until: s.t + 25 }; return; }
    if (p.storm) return; const f = G.playerOf(s, T.foe); if (!f || !f.alive) { A.task = null; return; } if (strike(s, p, f, S, cmd)) T.ids = new Set(ids(S)); else A.task = null; return;
  }
  if (T && T.k === 'rest') { if (s.t < T.until) return; A.task = null; }
  // великий штурм
  const foes = s.players.filter(e => e.alive && e.index !== o && (p.found.includes(e.index) || s.t > 600)), want = Math.max(L.army, cap * L.need), late = s.phase >= 2;
  if (foes.length && s.t > (late ? 0 : L.first) && n >= (late ? Math.min(want, 12) : want)) {
    const f = foes.reduce((a, b) => foeCost(s, p, b) < foeCost(s, p, a) ? b : a), S = U;
    if (strike(s, p, f, S, cmd)) { A.task = { k: 'storm', foe: f.index, n: G.headcount(S), ids: new Set(ids(S)) }; if (L.alch) cmd({ type: 'brew', k: 'stone' }); return; }
  }
  // дрібні справи: табори монстрів та аванпост
  if (T && T.k === 'camp') { const c = s.camps[T.id]; if (c.alive && n >= FIGHT[c.kind] * 0.5 && s.t < T.until) { go(U.filter(u => !u.hasCmd && dist(u.x, u.y, c.x, c.y) > 3), c.x, c.y); return; } A.task = null; }
  if (T && T.k === 'post') { const q = s.posts[T.id]; if (q.owner !== o && s.t < T.until) { go(U.filter(u => !u.hasCmd && dist(u.x, u.y, q.x, q.y) > 2.5), q.x, q.y); return; } A.task = null; go(U, h.x + rnd(-2, 2), h.y + 3); return; }
  if (Math.random() < L.camps * 0.5) {
    const c = s.camps.filter(c => c.alive && n >= FIGHT[c.kind] && A.seen[c.y * W + c.x] && dist(c.x, c.y, h.x, h.y) < 48).sort((a, b) => dist(a.x, a.y, h.x, h.y) - dist(b.x, b.y, h.x, h.y))[0];
    if (c) { A.task = { k: 'camp', id: c.id, until: s.t + 80 }; go(U, c.x, c.y); return; }
    const q = s.posts.find((q, i) => q.owner !== o && n >= 7 && A.seen[q.y * W + q.x] && G.sideAt(s, q.x, q.y) === G.sideAt(s, h.x, h.y)); if (q) { A.task = { k: 'post', id: s.posts.indexOf(q), until: s.t + 130 }; go(U, q.x, q.y); return; }
  }
  // решта стоїть перед базою, за межею зони будівництва (там військо не слабшає)
  const m = muster(s, p, A); go(U.filter(u => !u.hasCmd && dist(u.x, u.y, m[0], m[1]) > 6), m[0] + rnd(-2, 2), m[1] + rnd(-2, 2));
}
function muster(s, p, A) {
  if (A.mp && A.mr === p.zod) return A.mp; A.mr = p.zod; const h = p.home, br = s.bridges.reduce((a, b) => dist(b.x, b.y, h.x, h.y) < dist(a.x, a.y, h.x, h.y) ? b : a), d = dist(br.x, br.y, h.x, h.y), r = Math.min(d * 0.6, G.buildRadius(p) * 0.75 + 2);
  return (A.mp = G.nearestLand(s, h.x + (br.x - h.x) / d * r, h.y + (br.y - h.y) / d * r));
}
function foeCost(s, p, e) { return dist(e.home.x, e.home.y, p.home.x, p.home.y) + G.headcount(s.units.filter(u => u.owner === e.index && !u.scout)) * 0.8; }
function strike(s, p, f, S, cmd) {
  const c = S.reduce((a, u) => [a[0] + u.x / S.length, a[1] + u.y / S.length], [0, 0]), B = s.buildings.filter(b => b.owner === f.index && b.hp > 0 && !b.con && b.type !== 'landmine' && b.type !== 'flag');
  const b = B.find(b => b.type === 'outpost') || B.find(b => b.type === 'guild') || B.sort((a, b) => dist(a.cx, a.cy, c[0], c[1]) - dist(b.cx, b.cy, c[0], c[1]))[0]; if (!b) return false;
  cmd({ type: 'storm', ids: S.map(u => u.id), x: b.cx, y: b.cy }); return !!p.storm;
}
// ---- режим «Дерево знань» ----
function treeArmy(s, p, A, L, cmd, U, cap) {
  const T = s.tree, inz = U.filter(u => dist(u.x, u.y, T.x, T.y) <= 5.5), out = U.filter(u => dist(u.x, u.y, T.x, T.y) > 5.5), foes = G.headcount(s.units.filter(u => u.owner !== p.index && !u.scout && dist(u.x, u.y, T.x, T.y) <= 7));
  if (p.storm) { if (G.headcount(out) > p.storm.n + 6 && p.storm.ph === 'go') p.storm = null; else return; }
  // сил менше — відступаємо й збираємось, інакше підсилюємо тих, хто біля Дерева
  const free = out.filter(u => !u.hasCmd || s.t - u.lastAtk > 6), need = inz.length ? 4 : Math.max(5, Math.min(cap * L.need, foes * 0.95 + 2, s.t < 200 ? 7 : 40));
  if (G.headcount(free) >= need) { cmd({ type: 'storm', ids: free.map(u => u.id), x: T.x, y: T.y }); return; }
  if (!inz.length) { const m = muster(s, p, A); const l = free.filter(u => !u.hasCmd && dist(u.x, u.y, m[0], m[1]) > 6); if (l.length) cmd({ type: 'move', ids: l.map(u => u.id), x: m[0] + rnd(-2, 2), y: m[1] + rnd(-2, 2) }); }
}

module.exports = { step, attach, detach, LEVELS, NAMES };
