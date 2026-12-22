// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.4 — рендер світу
//  Місцевість (власні біоми з декором), територія, м'який туман війни,
//  ніч, мінімапа. Карта малюється шматками (чанками) і кешується —
//  щокадру лише кілька drawImage замість тисяч fillRect.
// ============================================================

// ---------- шум (детермінований, щоб у всіх гравців однаковий вигляд) ----------
function hh(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hh(xi, yi, s), b = hh(xi + 1, yi, s), c = hh(xi, yi + 1, s), d = hh(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { return vnoise(x, y, s) * 0.5 + vnoise(x * 2.03, y * 2.03, s + 1) * 0.3 + vnoise(x * 4.1, y * 4.1, s + 2) * 0.2; }

// ---------- біоми ----------
// 0 скелі · 1 рівнина · 2 ліс · 3 прадавній ліс · 4 чорнозем · 5 багата руда · 6 золота жила
const BIOMES = [
  { name: 'Скелі',          base: [104, 108, 118], info: 'шахта ×1.5 · ферма і лісорубка ×0.75' },
  { name: 'Родюча рівнина', base: [96, 140, 66],   info: 'ферма ×1.5 · шахта ×0.75' },
  { name: 'Ліс',            base: [54, 98, 58],    info: 'лісорубка ×1.5 · шахта і ферма ×0.75' },
  { name: 'Прадавній ліс',  base: [28, 86, 74],    info: 'лісорубка ×2 (рідкісний)' },
  { name: 'Чорнозем',       base: [70, 52, 38],    info: 'ферма ×2 (рідкісний)' },
  { name: 'Багата руда',    base: [98, 84, 122],   info: 'шахта ×2 (рідкісний)' },
  { name: 'Золота коса',    base: [182, 146, 60],  info: 'шахта видобуває золото' },
];
const CH = 8;           // клітинок у чанку
const OUTSIDE = '#090c14';

// ---------- стан рендеру гри ----------
const RV = {
  map: null, chunks: new Map(), budgetPx: 16e6, usedPx: 0,
  terrCv: null, terrCtx: null, terrImg: null, terrDirty: true,
  fogCv: null, fogCtx: null, fogImg: null,
  fogScreen: null, fogScreenCtx: null, cloud: null, cloudPat: null,
  vignette: null, vigKey: '', mini: null, miniCtx: null, miniT: 0, miniOn: true,
};
function initWorldRender() {
  RV.map = { W, H, biomes, terr, base: buildTerrainBase(biomes, W, H, terr) };
  for (const v of RV.chunks.values()) v.width = 0; RV.chunks.clear(); RV.usedPx = 0;
  RV.gen = (RV.gen || 0) + 1; WAIT.clear(); RV.over = null; RV.overN = 0; RV.snow = 0; RV.clr = new Set(); if (!TR.ok) TR.cbs.push(repaintWorld);
  RV.terrCv = document.createElement('canvas'); RV.terrCv.width = W; RV.terrCv.height = H; RV.terrCtx = RV.terrCv.getContext('2d'); RV.terrImg = RV.terrCtx.createImageData(W, H);
  RV.fogCv = document.createElement('canvas'); RV.fogCv.width = W; RV.fogCv.height = H; RV.fogCtx = RV.fogCv.getContext('2d'); RV.fogImg = RV.fogCtx.createImageData(W, H);
  prepMap(RV.map); propBuckets(RV.map); RV.terrDirty = true; RV.layersDirty = true; RV.miniStatic = null; BG.need = true; BG.cell = 0; BG.ready = new Set(); BG.dirty = new Set();
  RV.cloudN = new Float32Array(W * H); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) RV.cloudN[r * W + c] = Math.max(0, Math.min(1, (fbm(c * 0.13, r * 0.13, 41) - 0.3) * 2.2)) * Math.max(0, Math.min(1, (Math.min(c, r, W - 1 - c, H - 1 - r) - 1) / 10));   // «хмари» в тумані
  RV.mini = document.getElementById('minimap'); if (RV.mini) { RV.miniCtx = RV.mini.getContext('2d'); setupMinimap(); }
}
// земля змінилась (зима, довантажились текстури) — перемальовуємо плитки по кілька за кадр
function repaintWorld() {
  if (!RV.map) return; for (const v of RV.chunks.values()) v.width = 0; RV.chunks.clear(); RV.usedPx = 0; RV.overN = 0; RV.miniDirty = true; RV.gen = (RV.gen || 0) + 1; WAIT.clear();
  if (!BG.ready.size) BG.need = true; for (const k of BG.ready) BG.dirty.add(k);
}
// де стоїть споруда — там немає дерев і каміння
function clearUnderBuildings() {
  if (!st || !RV.map.props || !TR.meta) return; const cl = RV.map.clr;
  for (const b of st.buildings) { if (RV.clr.has(b.i)) continue; RV.clr.add(b.i); if (b.t === 'landmine') continue; const big = b.t === 'guild' || b.t === 'outpost'; for (let y = b.y - (big ? 1 : 0); y <= b.y + 1; y++) for (let x = b.x - (big ? 1 : 0); x <= b.x + (big ? 1 : 0); x++) dropProp(x, y, cl); }
  for (const q of st.posts || []) { const k = 'p' + q.i; if (RV.clr.has(k)) continue; RV.clr.add(k); for (let y = q.y - 1; y <= q.y + 2; y++) for (let x = q.x - 1; x <= q.x + 1; x++) dropProp(x, y, cl); }
}
function dropProp(x, y, cl) {
  if (x < 0 || y < 0 || x >= W || y >= H || cl[y * W + x] || terr[y * W + x] === 4) return; cl[y * W + x] = 1;
  for (const [dx, dy] of [[-1, -2], [1, -2], [-1, 1], [1, 1]]) { const cx = Math.floor((x + dx) / CH), cy = Math.floor((y + dy) / CH), k = cx + ',' + cy; for (const z of [...RV.chunks.keys()]) if (z.endsWith(':' + cx + ':' + cy)) { const v = RV.chunks.get(z); RV.usedPx -= v.width * v.height; RV.chunks.delete(z); } if (BG.ready.has(k)) BG.dirty.add(k); }
}
// уся карта в малому розмірі — для огляду й мінімапи; одна-дві плитки за кадр
const OVP = 8;
function paintOver() {
  if (!TR.ok || !RV.map) return; const nx = Math.ceil(W / CH), n = nx * Math.ceil(H / CH); if (RV.overN >= n) return;
  if (!RV.over) { RV.over = document.createElement('canvas'); RV.over.width = W * OVP; RV.over.height = H * OVP; }
  if (TW.w) {
    if (TW.busy || BG.dirty.size) return; const cx = RV.overN % nx, cy = (RV.overN / nx) | 0, c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W, c0 + CH), r1 = Math.min(H, r0 + CH), map = RV.map, sn = RV.snow, gen = RV.gen; RV.overN++;
    askGround(map, groundSpec(c0, r0, c1, r1, OVP), sn, px => { if (RV.map === map && RV.gen === gen) overTile(c0, r0, c1, r1, px); if (RV.overN >= n) RV.miniDirty = true; }); return;
  }
  for (let k = 0; k < 2 && RV.overN < n; k++, RV.overN++) { const cx = RV.overN % nx, cy = (RV.overN / nx) | 0, c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W, c0 + CH), r1 = Math.min(H, r0 + CH); overTile(c0, r0, c1, r1); }
  if (RV.overN >= n) RV.miniDirty = true;
}
function overTile(c0, r0, c1, r1, px) { const g = RV.over.getContext('2d'); g.save(); g.translate(c0 * OVP, r0 * OVP); g.beginPath(); g.rect(0, 0, (c1 - c0) * OVP, (r1 - r0) * OVP); g.clip(); paintTerrain(g, RV.map, c0, r0, c1, r1, OVP, RV.snow, px); g.restore(); }
function markWorldDirty() { RV.terrDirty = true; RV.layersDirty = true; }

// Територія й туман — крихітні полотна W×H (1 піксель = клітинка), масштабуються з розмиттям
const TEAM_RGB = [[255, 90, 90], [90, 140, 255], [74, 208, 122], [245, 197, 66]];
function updateWorldLayers() {
  const sw = st && st.phase ? [0, 0.55, 0.75, 0.9][st.phase] : 0; if (sw !== RV.snow) { RV.snow = sw; if (sw) TR.winter(); repaintWorld(); }
  clearUnderBuildings(); paintOver();
  if (!RV.layersDirty || !gridArr) return; RV.layersDirty = false;
  const td = RV.terrImg.data, fd = RV.fogImg.data;
  for (let i = 0, n = W * H; i < n; i++) {
    const v = gridArr[i], j = i * 4; let o = -1, a = 0;
    if (v !== -2) { o = v; a = 52; } else if (seen[i] && mem[i] >= 0) { o = mem[i]; a = 40; }
    if (o >= 0) { const c = TEAM_RGB[o]; td[j] = c[0]; td[j + 1] = c[1]; td[j + 2] = c[2]; td[j + 3] = a; } else td[j + 3] = 0;
    // нерозвідане — суцільна темрява: ні біомів, ні ріки, ні гір. Розвідане, але зараз не видно — напівпрозоре
    const un = v === -2 && !seen[i], n = un ? RV.cloudN[i] : 0.3; fd[j] = 9 + n * 13; fd[j + 1] = 12 + n * 15; fd[j + 2] = 20 + n * 20; fd[j + 3] = v !== -2 ? 0 : un ? 255 : 140;
  }
  RV.terrCtx.putImageData(RV.terrImg, 0, 0); RV.fogCtx.putImageData(RV.fogImg, 0, 0); RV.miniDirty = true; RV.layersReady = true;
}

// ============================================================
//  ФОН (8.1): місцевість + територія + туман — одне полотно з «плиток» 8×8 клітинок.
//  • Щокадру: одне копіювання 1:1 (без масштабування) — найдешевша операція.
//  • Камера рухається: полотно зсувається, домальовуються лише нові плитки (по кілька за кадр).
//  • Туман/територія змінились: перемальовуються лише плитки, де змінились клітинки.
//  • Масштаб має фіксовані рівні; під час щипка старе полотно просто розтягується,
//    після відпускання — масштаб «доїжджає» до найближчого рівня і полотно будується заново.
// ============================================================
const ZOOM_LEVELS = [12, 16, 20, 26, 32, 40, 52];
const BG = { cv: null, g: null, cv2: null, cell: 0, dpr: 0, bc0: 0, br0: 0, bw: 0, bh: 0, ready: new Set(), dirty: new Set(), fog: new Set(), need: true };   // fog — плитка змінила туман чи кордони: оновити, навіть якщо земля ще рахується
function invalidateBG() { BG.need = true; }
function isZoomLevel(c) { return ZOOM_LEVELS.includes(c); }
function visRange() { return { c0: Math.max(0, Math.floor(-camX / CELL)), c1: Math.min(W, Math.ceil((innerWidth - camX) / CELL)), r0: Math.max(0, Math.floor(-camY / CELL)), r1: Math.min(H, Math.ceil((innerHeight - camY) / CELL)) }; }
function getChunk(ppc, cx, cy, px) {
  const key = ppc + ':' + cx + ':' + cy; let cv = RV.chunks.get(key);
  if (cv) { RV.chunks.delete(key); RV.chunks.set(key, cv); return cv; }
  const c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W, c0 + CH), r1 = Math.min(H, r0 + CH);
  cv = document.createElement('canvas'); cv.width = (c1 - c0) * ppc; cv.height = (r1 - r0) * ppc;
  paintTerrain(cv.getContext('2d'), RV.map, c0, r0, c1, r1, ppc, RV.snow, px);
  RV.chunks.set(key, cv); RV.usedPx += cv.width * cv.height;
  while (RV.usedPx > RV.budgetPx && RV.chunks.size > 1) { const k0 = RV.chunks.keys().next().value; const v0 = RV.chunks.get(k0); RV.usedPx -= v0.width * v0.height; v0.width = 0; RV.chunks.delete(k0); }
  return cv;
}
// просимо потік порахувати землю плитки; готова сама стає «брудною» і домальовується
const WAIT = new Set();
function askChunk(ppc, cx, cy) {
  const key = ppc + ':' + cx + ':' + cy; if (WAIT.has(key) || TW.busy >= 2) return; WAIT.add(key); const map = RV.map, sn = RV.snow, gen = RV.gen, c0 = cx * CH, r0 = cy * CH;
  askGround(map, groundSpec(c0, r0, Math.min(W, c0 + CH), Math.min(H, r0 + CH), ppc), sn, px => { WAIT.delete(key); if (RV.map !== map || RV.snow !== sn || RV.gen !== gen || BG.cell * BG.dpr !== ppc) return; getChunk(ppc, cx, cy, px); BG.dirty.add(cx + ',' + cy); });
}
// позначити плитки, де змінились клітинки (і сусідні, якщо клітинка на краю плитки)
function markDiffDirty(d) {
  if (!BG.cv) return;
  for (let k = 0; k < d.length; k += 2) {
    const i = d[k], c = i % W, r = (i / W) | 0, cx = (c / CH) | 0, cy = (r / CH) | 0;
    BG.dirty.add(cx + ',' + cy); BG.fog.add(cx + ',' + cy);
    const ex = c % CH === 0 ? -1 : c % CH === CH - 1 ? 1 : 0, ey = r % CH === 0 ? -1 : r % CH === CH - 1 ? 1 : 0;
    if (ex) BG.dirty.add((cx + ex) + ',' + cy); if (ey) BG.dirty.add(cx + ',' + (cy + ey)); if (ex && ey) BG.dirty.add((cx + ex) + ',' + (cy + ey));
  }
}
// намалювати одну плитку в полотно фону
function tileKnown(cx, cy) { const c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W - 1, c0 + CH), r1 = Math.min(H - 1, r0 + CH); for (let r = Math.max(0, r0 - 1); r <= r1; r++) for (let c = Math.max(0, c0 - 1); c <= c1; c++) { const i = r * W + c; if (seen[i] || gridArr[i] !== -2) return true; } return false; }
function paintTile(cx, cy, quick) {   // quick — одразу грубий вигляд, а різкий домалюється за кілька кадрів
  const g = BG.g, ppc = BG.cell * BG.dpr, C = BG.cell;
  const c0 = cx * CH, r0 = cy * CH; if (c0 < 0 || r0 < 0 || c0 >= W || r0 >= H) return;
  const cw = Math.min(CH, W - c0), chh = Math.min(CH, H - r0);
  if (c0 < BG.bc0 || r0 < BG.br0 || c0 >= BG.bc0 + BG.bw || r0 >= BG.br0 + BG.bh) return;
  g.setTransform(BG.dpr, 0, 0, BG.dpr, -BG.bc0 * ppc, -BG.br0 * ppc);           // світові CSS-пікселі → пікселі полотна
  g.save(); g.beginPath(); g.rect(c0 * C, r0 * C, cw * C, chh * C); g.clip();
  const known = tileKnown(cx, cy);
  g.imageSmoothingEnabled = false;
  const fine = known && (!quick || RV.chunks.has(ppc + ':' + cx + ':' + cy));
  if (fine) g.drawImage(getChunk(ppc, cx, cy), c0 * C, r0 * C, cw * C, chh * C); else if (known) { g.imageSmoothingEnabled = true; g.drawImage(RV.map.base, c0, r0, cw, chh, c0 * C, r0 * C, cw * C, chh * C); if (RV.over) g.drawImage(RV.over, c0 * OVP, r0 * OVP, cw * OVP, chh * OVP, c0 * C, r0 * C, cw * C, chh * C); }
  // територія і туман: крихітні полотна (1 піксель = клітинка) з запасом 1 клітинку для м'яких країв
  const pc0 = Math.max(0, c0 - 1), pr0 = Math.max(0, r0 - 1), pc1 = Math.min(W, c0 + cw + 1), pr1 = Math.min(H, r0 + chh + 1);
  g.imageSmoothingEnabled = true;
  g.drawImage(RV.terrCv, pc0, pr0, pc1 - pc0, pr1 - pr0, pc0 * C, pr0 * C, (pc1 - pc0) * C, (pr1 - pr0) * C);
  if (C >= 9) {   // кордони володінь
    const paths = [null, null, null, null];
    const own = (c, r) => { if (c < 0 || r < 0 || c >= W || r >= H) return -1; const i = r * W + c, v = gridArr[i]; return v !== -2 ? v : (seen[i] ? mem[i] : -1); };
    for (let r = pr0; r < pr1; r++) for (let c = pc0; c < pc1; c++) {
      const o = own(c, r); if (o < 0) continue; const p = paths[o] || (paths[o] = new Path2D());
      if (own(c + 1, r) !== o) { p.moveTo((c + 1) * C, r * C); p.lineTo((c + 1) * C, (r + 1) * C); }
      if (own(c - 1, r) !== o) { p.moveTo(c * C, r * C); p.lineTo(c * C, (r + 1) * C); }
      if (own(c, r + 1) !== o) { p.moveTo(c * C, (r + 1) * C); p.lineTo((c + 1) * C, (r + 1) * C); }
      if (own(c, r - 1) !== o) { p.moveTo(c * C, r * C); p.lineTo((c + 1) * C, r * C); }
    }
    g.lineWidth = Math.max(1.5, C * 0.07); g.lineCap = 'round';
    for (let o = 0; o < 4; o++) if (paths[o]) { g.strokeStyle = COL[IDX[o]] + 'cc'; g.stroke(paths[o]); }
  }
  g.drawImage(RV.fogCv, pc0, pr0, pc1 - pc0, pr1 - pr0, pc0 * C, pr0 * C, (pc1 - pc0) * C, (pr1 - pr0) * C);
  g.restore();
  const key = cx + ',' + cy; BG.ready.add(key); if (fine || !known) BG.dirty.delete(key); else BG.dirty.add(key);
}
// діапазон плиток для полотна: видима частина + запас (вирівняно по плитках, обмежено картою і розміром полотна)
function bgRange() {
  const vr = visRange(); const ppc = CELL * DPR;
  let mc = Math.ceil(Math.max(innerWidth, innerHeight) * 0.3 / CELL);
  const fits = (m) => { const w = Math.min(W, vr.c1 + m) - Math.max(0, vr.c0 - m), h = Math.min(H, vr.r1 + m) - Math.max(0, vr.r0 - m); return (w + CH) * ppc * (h + CH) * ppc < 12e6; };
  while (mc > 0 && !fits(mc)) mc -= 2;
  const c0 = Math.max(0, Math.floor((vr.c0 - mc) / CH) * CH), r0 = Math.max(0, Math.floor((vr.r0 - mc) / CH) * CH);
  const c1 = Math.min(Math.ceil(W / CH) * CH, Math.ceil((vr.c1 + mc) / CH) * CH), r1 = Math.min(Math.ceil(H / CH) * CH, Math.ceil((vr.r1 + mc) / CH) * CH);
  return { c0, r0, w: Math.max(CH, c1 - c0), h: Math.max(CH, r1 - r0) };
}
function visibleTiles() { const vr = visRange(); const out = []; for (let cy = Math.floor(vr.r0 / CH); cy <= Math.floor((vr.r1 - 1) / CH); cy++) for (let cx = Math.floor(vr.c0 / CH); cx <= Math.floor((vr.c1 - 1) / CH); cx++) out.push(cx + ',' + cy); return out; }
// перебудувати / зсунути полотно під поточну камеру
function placeBG(full) {
  const R = bgRange(), ppc = CELL * DPR, pw = R.w * ppc, ph = R.h * ppc;
  if (!BG.cv) { BG.cv = document.createElement('canvas'); BG.g = BG.cv.getContext('2d', { alpha: false }); BG.cv2 = document.createElement('canvas'); }
  const keepOld = !full && BG.cell === CELL && BG.dpr === DPR;
  const tgt = keepOld ? BG.cv2 : BG.cv;
  if (tgt.width !== pw || tgt.height !== ph) { tgt.width = pw; tgt.height = ph; }
  const g = tgt.getContext('2d', { alpha: false }); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = OUTSIDE; g.fillRect(0, 0, pw, ph);
  const oldReady = BG.ready; const newReady = new Set();
  if (keepOld) {
    g.drawImage(BG.cv, (BG.bc0 - R.c0) * ppc, (BG.br0 - R.r0) * ppc);   // переносимо вже намальоване
    for (const k of oldReady) { const [cx, cy] = k.split(',').map(Number); if (cx * CH >= R.c0 && cy * CH >= R.r0 && cx * CH < R.c0 + R.w && cy * CH < R.r0 + R.h) newReady.add(k); }
    const t = BG.cv; BG.cv = BG.cv2; BG.cv2 = t; BG.g = g;
  }
  BG.ready = newReady; BG.bc0 = R.c0; BG.br0 = R.r0; BG.bw = R.w; BG.bh = R.h; BG.cell = CELL; BG.dpr = DPR; BG.need = false;
  if (!keepOld) BG.dirty.clear();
  for (let cy = R.r0 / CH; cy < (R.r0 + R.h) / CH; cy++) for (let cx = R.c0 / CH; cx < (R.c0 + R.w) / CH; cx++) { const k = cx + ',' + cy; if (!BG.ready.has(k)) BG.dirty.add(k); }
  const tq = performance.now(); for (const k of visibleTiles()) if (BG.dirty.has(k)) { const [cx, cy] = k.split(',').map(Number); paintTile(cx, cy, !!TW.w || performance.now() - tq > 24); }   // видиме — одразу
}
function bgCovers() {
  const vr = visRange(); if (vr.c1 <= vr.c0 || vr.r1 <= vr.r0) return true;
  const inside = vr.c0 >= BG.bc0 && vr.r0 >= BG.br0 && vr.c1 <= BG.bc0 + BG.bw && vr.r1 <= BG.br0 + BG.bh;
  if (!inside) return false;
  // підсуваємо заздалегідь, коли до краю полотна лишилась одна плитка (і цей край — не край карти)
  const near = (vr.c0 - BG.bc0 < CH && BG.bc0 > 0) || (vr.r0 - BG.br0 < CH && BG.br0 > 0) || (BG.bc0 + BG.bw - vr.c1 < CH && BG.bc0 + BG.bw < W) || (BG.br0 + BG.bh - vr.r1 < CH && BG.br0 + BG.bh < H);
  return !near;
}
// Викликається щокадру (екранні координати)
function drawWorldBG(now, pinching) {
  updateWorldLayers();
  const levelOK = isZoomLevel(CELL) && !mapOverview;
  if (levelOK && !pinching) {
    if (!BG.cv || BG.need || BG.cell !== CELL || BG.dpr !== DPR) placeBG(true);
    else if (!bgCovers()) placeBG(false);
    // домальовуємо змінені/нові плитки: спершу видимі, потім запас (кілька за кадр)
    if (BG.dirty.size) {
      const end = performance.now() + 7, vis = visibleTiles(), go = (k) => { const [cx, cy] = k.split(',').map(Number), ppc = BG.cell * BG.dpr; if (cx < 0 || cy < 0 || cx * CH >= W || cy * CH >= H) { BG.dirty.delete(k); BG.fog.delete(k); return false; } if (TW.w && TR.ok && !RV.chunks.has(ppc + ':' + cx + ':' + cy) && tileKnown(cx, cy)) { askChunk(ppc, cx, cy); if (!BG.ready.has(k) || BG.fog.has(k)) { BG.fog.delete(k); paintTile(cx, cy, true); } return performance.now() > end; } BG.dirty.delete(k); BG.fog.delete(k); paintTile(cx, cy); return performance.now() > end; }; let stop = false;
      for (const k of vis) if (!stop && BG.dirty.has(k)) stop = go(k);
      if (!stop) for (const k of [...BG.dirty]) if (go(k)) break;
    }
  }
  const useBG = BG.cv && !mapOverview && BG.cell > 0;
  if (!useBG) {   // огляд усієї карти: малюємо три крихітні шари напряму (карта на екрані маленька — це дешево)
    ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(RV.map.base, camX, camY, W * CELL, H * CELL); if (RV.over) ctx.drawImage(RV.over, camX, camY, W * CELL, H * CELL); ctx.drawImage(RV.terrCv, camX, camY, W * CELL, H * CELL); ctx.drawImage(RV.fogCv, camX, camY, W * CELL, H * CELL);
    return;
  }
  const x = camX + BG.bc0 * CELL, y = camY + BG.br0 * CELL, w = BG.bw * CELL, h = BG.bh * CELL;
  if (x > 0 || y > 0 || x + w < innerWidth || y + h < innerHeight) { ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  if (BG.cell === CELL && BG.dpr === DPR) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(BG.cv, Math.round(x * DPR), Math.round(y * DPR)); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  else { ctx.imageSmoothingEnabled = true; ctx.drawImage(BG.cv, x, y, w, h); }   // під час щипка
  ctx.fillStyle = OUTSIDE;   // рівний край карти, без волосяної лінії
  if (camX > 0) ctx.fillRect(camX - 2, 0, 4, innerHeight); if (camY > 0) ctx.fillRect(0, camY - 2, innerWidth, 4);
  if (camX + W * CELL < innerWidth) ctx.fillRect(camX + W * CELL - 2, 0, 4, innerHeight); if (camY + H * CELL < innerHeight) ctx.fillRect(0, camY + H * CELL - 2, innerWidth, 4);
}
// плавне «доїжджання» масштабу до найближчого рівня
let zoomAnim = null;
function snapZoom(cx, cy, dir) {
  if (mapOverview) return; let t;
  if (dir > 0) t = ZOOM_LEVELS.find(z => z > CELL + 0.5) || ZOOM_LEVELS[ZOOM_LEVELS.length - 1];
  else if (dir < 0) t = [...ZOOM_LEVELS].reverse().find(z => z < CELL - 0.5) || ZOOM_LEVELS[0];
  else { t = ZOOM_LEVELS[0]; for (const z of ZOOM_LEVELS) if (Math.abs(z - CELL) < Math.abs(t - CELL)) t = z; }
  zoomAnim = { t, cx: cx == null ? innerWidth / 2 : cx, cy: cy == null ? innerHeight / 2 : cy };
}
function stepZoomAnim(dt) {
  if (!zoomAnim) return; const a = zoomAnim; let nw = CELL + (a.t - CELL) * Math.min(1, dt * 16);
  if (Math.abs(nw - a.t) < 0.15) { nw = a.t; zoomAnim = null; }
  const wx = (a.cx - camX) / CELL, wy = (a.cy - camY) / CELL; CELL = nw; camX = a.cx - wx * CELL; camY = a.cy - wy * CELL;
}
// Сітка й доступні клітинки — лише в режимі будівництва (у світових координатах)
function drawBuildGrid() {
  if (!buildMode || !buildable) return; const vr = visRange();
  ctx.fillStyle = 'rgba(120,255,150,.16)';
  for (let r = vr.r0; r < vr.r1; r++) for (let c = vr.c0; c < vr.c1; c++) if (buildable.has(r * W + c)) ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let c = vr.c0; c <= vr.c1; c++) { ctx.moveTo(c * CELL, vr.r0 * CELL); ctx.lineTo(c * CELL, vr.r1 * CELL); }
  for (let r = vr.r0; r <= vr.r1; r++) { ctx.moveTo(vr.c0 * CELL, r * CELL); ctx.lineTo(vr.c1 * CELL, r * CELL); }
  ctx.stroke();
}

// ---------- мінімапа: статичний шар кешується, щокадру не малюється ----------
function setupMinimap() {
  const m = RV.mini; if (!m || m._setup) return; m._setup = true;
  const go = (e) => { const r = m.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; if (mapOverview) fitWholeMap(); camX = innerWidth / 2 - fx * W * CELL; camY = innerHeight / 2 - fy * H * CELL; RV.miniT = 0; };
  let down = false;
  m.addEventListener('pointerdown', e => { down = true; m.setPointerCapture(e.pointerId); go(e); e.stopPropagation(); });
  m.addEventListener('pointermove', e => { if (down) go(e); });
  m.addEventListener('pointerup', () => { down = false; });
  m.addEventListener('pointercancel', () => { down = false; });
}
function drawMinimap(now) {
  const m = RV.mini; if (!m || !RV.miniOn || !st || mapOverview || el.game.classList.contains('hidden')) return;
  if (now - RV.miniT < 250) return; RV.miniT = now;
  const css = m.clientWidth || 110, px = Math.round(css * Math.min(DPR, 2)); if (m.width !== px) { m.width = px; m.height = px; RV.miniStatic = null; }
  if (!RV.miniStatic || RV.miniDirty) {
    const sc = RV.miniStatic || (RV.miniStatic = document.createElement('canvas')); sc.width = px; sc.height = px; const g = sc.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(RV.map.base, 0, 0, px, px); if (RV.over) g.drawImage(RV.over, 0, 0, px, px); g.drawImage(RV.terrCv, 0, 0, px, px); g.drawImage(RV.fogCv, 0, 0, px, px); RV.miniDirty = false;
  }
  const g = RV.miniCtx, s = px / W, d = Math.max(1, px / 110); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(RV.miniStatic, 0, 0);
  for (const b of st.buildings) { if (b.t === 'landmine' || b.t === 'wall') continue; g.fillStyle = COL[IDX[b.o]]; const k = (b.t === 'guild' ? 4 : 2.2) * d; g.fillRect(b.x * s + s / 2 - k / 2, b.y * s + s / 2 - k / 2, k, k); if (b.t === 'guild') { g.strokeStyle = '#fff'; g.lineWidth = d; g.strokeRect(b.x * s + s / 2 - k / 2, b.y * s + s / 2 - k / 2, k, k); } }
  for (const q of st.posts || []) { const k = 3.6 * d, x = q.x * s + s / 2, y = q.y * s + s / 2; g.fillStyle = q.o >= 0 ? COL[IDX[q.o]] : '#e6dcc0'; g.strokeStyle = '#0d1017'; g.lineWidth = d; g.beginPath(); g.moveTo(x, y - k); g.lineTo(x + k, y); g.lineTo(x, y + k); g.lineTo(x - k, y); g.closePath(); g.fill(); g.stroke(); }
  for (const u of st.units) { g.fillStyle = u.o === me.index ? '#ffffff' : COL[IDX[u.o]]; g.fillRect(u.x * s + s / 2 - d, u.y * s + s / 2 - d, 2 * d, 2 * d); }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5 * d;
  g.strokeRect(-camX / CELL * s, -camY / CELL * s, innerWidth / CELL * s, innerHeight / CELL * s);
}

// ---------- фон головного меню: жива карта з тих самих біомів ----------
// Фон меню: справжня місцевість гри на ВЕСЬ екран (розмір рахується від вікна), з чотирма заснованими гільдіями
function startMenuBackground() {
  const cv = document.getElementById('menuBg'); if (!cv || cv._on) return; cv._on = true; const seed = Math.random() * 100; let tm = null, key = '';
  const paint = () => {
    const vw = innerWidth, vh = innerHeight, k = vw + 'x' + vh; if (k === key) return; key = k;
    const css = vh > vw ? Math.max(24, vw / 15) : Math.max(28, Math.min(50, vw / 41)), dpr = Math.min(devicePixelRatio || 1, 1.5), p = Math.round(css * dpr), mw = Math.ceil(vw * 1.1 / css) + 1, mh = Math.ceil(vh * 1.1 / css) + 1;
    const bi = new Array(mw * mh), tr = new Uint8Array(mw * mh), N = (x, y, s) => vnoise(x + seed, y + seed, s), port = vh > vw;
    // ріка біля мосту йде рівно, а по краях вигинається; табори стоять на берегах
    const bx = Math.round(mw * (port ? 0.5 : 0.655)), amp = port ? 1.2 : mh * 0.11, riv = x => mh * (port ? 0.475 : 0.56) - amp * Math.cos((x - bx) * (port ? 0.3 : 0.13)) + 0.35 * Math.sin(x * 0.7 + seed);
    for (let r = 0; r < mh; r++) for (let c = 0; c < mw; c++) {
      const i = r * mw + c, n = N(c * 0.11, r * 0.11, 3), n2 = N(c * 0.13, r * 0.13, 5); bi[i] = n > 0.62 ? 2 : n < 0.3 ? 0 : n2 > 0.78 ? 3 : n2 < 0.16 ? 5 : 1;
      const d = Math.abs(r + 0.5 - riv(c)); const e = Math.min(c, r, mw - 1 - c, mh - 1 - r);
      if (d < 1.7) tr[i] = 1; else if (d > 5 && (e < 1.2 + 4.2 * N(c * 0.17, r * 0.17, 9) || N(c * 0.16, r * 0.16, 12) > 0.86)) tr[i] = 4;
    }
    // міст
    { const y = riv(bx); for (let c = bx - 1; c <= bx + 1; c++) for (let r = Math.round(y - 2.3); r <= Math.round(y + 1.4); r++) if (r >= 0 && r < mh) tr[r * mw + c] = 2; }
    // чотири табори
    const at = (fx, up) => { const x = fx * mw, y = up ? riv(x) - (port ? 5.4 : 6.6) : riv(x) + (port ? 4.8 : 5.4); return [fx, Math.max(3, Math.min(mh - 4.6, y)) / mh]; };
    const camps = port ? [at(0.24, 1), at(0.77, 1), at(0.23, 0), at(0.78, 0)] : [at(0.46, 1), at(0.85, 1), at(0.5, 0), at(0.84, 0)], cols = ['red', 'blue', 'green', 'yellow'];
    camps.forEach(([fx, fy]) => { const x = Math.round(fx * mw), y = Math.round(fy * mh); for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= mw || r >= mh || dx * dx + dy * dy > 18) continue; const i = r * mw + c; if (tr[i] === 4) tr[i] = 0; if (dx * dx + dy * dy < 10) bi[i] = 1; } });
    const map = { W: mw, H: mh, biomes: bi, terr: tr, base: buildTerrainBase(bi, mw, mh, tr) }; const off = document.createElement('canvas'); off.width = mw * p; off.height = mh * p; const g = off.getContext('2d');
    const things = []; camps.forEach(([fx, fy], i) => { const x = Math.round(fx * mw), y = Math.round(fy * mh), C = cols[i], f = i % 2 ? -1 : 1; things.push([C + '_guild', x, y, 3.1], [C + '_tower', x + 2.4 * f, y + 1.3, 1.9], [C + '_barn', x - 2.4 * f, y + 0.8, 2.1], [C + '_farm', x - 0.4, y + 2.6, 1.9], [C + '_flag', x + 2 * f, y - 1.5, 1.6], [C + '_sword', x + 3.4 * f, y + 2.6, 1.25], [C + '_archer', x + 2.5 * f, y + 3.2, 1.2], [C + '_spear', x + 4.3 * f, y + 3, 1.1]); });
    things.sort((a, b) => a[2] - b[2]); let left = things.length; const ims = things.map(([n]) => { const im = new Image(); im.onload = im.onerror = () => { if (--left === 0) done(); }; im.src = 'assets/' + n + '.webp?v=' + SPV; return im; });
    prepMap(map); camps.forEach(([fx, fy]) => { const x = Math.round(fx * mw), y = Math.round(fy * mh); for (let dy = -3; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const i = (y + dy) * mw + x + dx; if (map.terr[i] === 0) map.clr[i] = 1; } });
    const done = () => {
      if (key !== k) return; if (!TR.ok) { TR.cbs.push(done); return; } paintTerrain(g, map, 0, 0, mw, mh, p);
      things.forEach(([n, x, y, z], i) => { const im = ims[i]; if (!im.naturalWidth) return; const h = z * p, w = h * im.naturalWidth / im.naturalHeight, X = (x + 0.5) * p, Y = (y + 0.5) * p; g.drawImage(im, X - w / 2, Y - h * 0.62, w, h); });
      cv.width = off.width; cv.height = off.height; cv.style.width = mw * css + 'px'; cv.style.height = mh * css + 'px'; cv.getContext('2d').drawImage(off, 0, 0); off.width = 0; document.body.classList.add('bgready');
    };
  };
  paint(); addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (!document.body.classList.contains('ingame')) paint(); }, 250); });
}
