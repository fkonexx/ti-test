// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 8.0 — рендер світу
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
  { name: 'Золота жила',    base: [182, 146, 60],  info: 'шахта видобуває золото' },
];
const TEX = 4;          // пікселів на клітинку в базовій текстурі
const CH = 8;           // клітинок у чанку
const OUTSIDE = '#06080d';

// Базова текстура: кольори біомів з органічними (хвилястими) межами та плавними переходами
function buildTerrainBase(biomesArr, w, h) {
  const cw = w * TEX, chh = h * TEX;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = chh;
  const g = cv.getContext('2d'); const img = g.createImageData(cw, chh); const d = img.data;
  for (let py = 0; py < chh; py++) {
    const cy = (py + 0.5) / TEX;
    for (let px = 0; px < cw; px++) {
      const cx = (px + 0.5) / TEX;
      // хвиляста межа: зсуваємо точку вибірки шумом (до ±0.45 клітинки)
      const wx = cx + (vnoise(cx * 0.7, cy * 0.7, 7) - 0.5) * 0.9, wy = cy + (vnoise(cx * 0.7, cy * 0.7, 8) - 0.5) * 0.9;
      const bc = wx < 0 ? 0 : wx >= w ? w - 1 : wx | 0, br = wy < 0 ? 0 : wy >= h ? h - 1 : wy | 0;
      const b = biomesArr[br * w + bc] | 0; const B = BIOMES[b] ? BIOMES[b].base : BIOMES[1].base;
      const tone = 0.84 + 0.26 * fbm(cx * 0.32, cy * 0.32, 3);         // плями
      const hill = 0.92 + 0.14 * vnoise(cx * 0.07, cy * 0.07, 9);      // великі пагорби
      const grain = (hh(px, py, 5) - 0.5) * 7;                           // зерно
      let k = tone * hill;
      if (b === 4) k *= 0.9 + 0.1 * Math.sin(cy * Math.PI * 2 * 2.5);    // борозни чорнозему
      const i = (py * cw + px) * 4;
      d[i] = Math.max(0, Math.min(255, B[0] * k + grain)); d[i + 1] = Math.max(0, Math.min(255, B[1] * k + grain)); d[i + 2] = Math.max(0, Math.min(255, B[2] * k + grain)); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

// Декор однієї клітинки (лишається в межах клітинки — без швів між чанками)
function decoCell(g, b, c, r, x0, y0, p) {
  const R = (k) => hh(c, r, k);
  if (b === 0) {                                                     // скелі: камінці й тріщини
    const n = R(11) < 0.45 ? 1 : R(11) < 0.8 ? 2 : 0;
    for (let k = 0; k < n; k++) {
      const s = p * (0.09 + 0.08 * R(20 + k)), x = x0 + p * (0.22 + 0.56 * R(30 + k)), y = y0 + p * (0.22 + 0.56 * R(40 + k));
      g.fillStyle = 'rgba(30,32,38,.35)'; g.beginPath(); g.ellipse(x + s * 0.25, y + s * 0.35, s, s * 0.7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgb(150,154,164)'; g.beginPath(); g.ellipse(x, y, s, s * 0.72, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(x - s * 0.3, y - s * 0.25, s * 0.45, s * 0.28, 0, 0, 7); g.fill();
    }
    if (R(12) < 0.2) { g.strokeStyle = 'rgba(40,42,50,.45)'; g.lineWidth = Math.max(1, p * 0.03); g.beginPath(); const x = x0 + p * 0.2, y = y0 + p * (0.3 + 0.4 * R(13)); g.moveTo(x, y); g.lineTo(x + p * 0.25, y + p * 0.08); g.lineTo(x + p * 0.45, y - p * 0.05); g.lineTo(x + p * 0.6, y + p * 0.06); g.stroke(); }
  } else if (b === 1) {                                              // рівнина: трава і квіти
    g.strokeStyle = 'rgba(170,215,105,.55)'; g.lineWidth = Math.max(1, p * 0.035); g.lineCap = 'round';
    const n = 2 + (R(11) * 2 | 0);
    for (let k = 0; k < n; k++) { const x = x0 + p * (0.15 + 0.7 * R(20 + k)), y = y0 + p * (0.3 + 0.6 * R(30 + k)), s = p * 0.1; g.beginPath(); g.moveTo(x - s * 0.6, y - s); g.lineTo(x, y); g.lineTo(x + s * 0.6, y - s); g.moveTo(x, y); g.lineTo(x, y - s * 1.2); g.stroke(); }
    if (R(12) < 0.14) { const cols = ['#fff6d8', '#ffd54a', '#ff9ec4', '#bfe3ff']; g.fillStyle = cols[(R(13) * 4) | 0]; const x = x0 + p * (0.2 + 0.6 * R(14)), y = y0 + p * (0.2 + 0.6 * R(15)); g.beginPath(); g.arc(x, y, p * 0.045, 0, 7); g.fill(); }
  } else if (b === 2 || b === 3) {                                   // ліс / прадавній ліс: крони
    const old = b === 3; if (R(11) > (old ? 0.92 : 0.78)) return;
    const rad = p * (old ? 0.36 + 0.08 * R(21) : 0.26 + 0.08 * R(21));
    const x = x0 + rad + (p - 2 * rad) * R(22), y = y0 + rad + (p - 2 * rad) * R(23);
    g.fillStyle = 'rgba(8,20,12,.35)'; g.beginPath(); g.ellipse(x + rad * 0.18, y + rad * 0.22, rad, rad * 0.9, 0, 0, 7); g.fill();
    g.fillStyle = old ? 'rgb(22,92,76)' : 'rgb(38,106,48)'; g.beginPath(); g.arc(x, y, rad * 0.95, 0, 7); g.fill();
    g.fillStyle = old ? 'rgb(44,128,104)' : 'rgb(62,138,62)'; g.beginPath(); g.arc(x - rad * 0.22, y - rad * 0.24, rad * 0.6, 0, 7); g.fill();
    g.fillStyle = old ? 'rgba(160,240,200,.25)' : 'rgba(190,240,150,.22)'; g.beginPath(); g.arc(x - rad * 0.38, y - rad * 0.4, rad * 0.25, 0, 7); g.fill();
    if (old && R(24) < 0.35) { g.fillStyle = 'rgba(210,255,170,.9)'; g.beginPath(); g.arc(x0 + p * (0.15 + 0.7 * R(25)), y0 + p * (0.15 + 0.7 * R(26)), p * 0.03, 0, 7); g.fill(); }
  } else if (b === 4) {                                              // чорнозем: паростки
    if (R(11) < 0.55) { g.fillStyle = 'rgba(120,180,70,.8)'; for (let k = 0; k < 3; k++) { const x = x0 + p * (0.2 + 0.3 * k + 0.08 * R(20 + k)), y = y0 + p * (0.25 + 0.5 * R(30 + k)); g.beginPath(); g.ellipse(x, y, p * 0.04, p * 0.07, 0.4, 0, 7); g.fill(); } }
  } else if (b === 5) {                                              // багата руда: кристали
    if (R(11) < 0.6) {
      const x = x0 + p * (0.3 + 0.4 * R(20)), y = y0 + p * (0.35 + 0.35 * R(21)), s = p * (0.12 + 0.08 * R(22));
      const cyan = R(23) < 0.4;
      g.fillStyle = 'rgba(20,10,30,.35)'; g.beginPath(); g.ellipse(x + s * 0.3, y + s * 0.9, s * 0.9, s * 0.35, 0, 0, 7); g.fill();
      g.fillStyle = cyan ? 'rgb(110,220,232)' : 'rgb(176,140,236)';
      g.beginPath(); g.moveTo(x, y - s * 1.3); g.lineTo(x + s * 0.5, y); g.lineTo(x, y + s * 0.8); g.lineTo(x - s * 0.5, y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x, y - s * 1.3); g.lineTo(x + s * 0.18, y - s * 0.1); g.lineTo(x - s * 0.2, y); g.closePath(); g.fill();
    }
  } else if (b === 6) {                                              // золото: самородки й відблиски
    const n = 1 + (R(11) * 3 | 0);
    for (let k = 0; k < n; k++) { const x = x0 + p * (0.2 + 0.6 * R(20 + k)), y = y0 + p * (0.2 + 0.6 * R(30 + k)), s = p * (0.05 + 0.05 * R(40 + k)); g.fillStyle = 'rgb(255,214,84)'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.fillStyle = 'rgba(120,80,10,.5)'; g.beginPath(); g.arc(x + s * 0.3, y + s * 0.3, s * 0.5, 0, 7); g.fill(); }
    if (R(12) < 0.3) { const x = x0 + p * (0.2 + 0.6 * R(13)), y = y0 + p * (0.2 + 0.6 * R(14)), s = p * 0.09; g.strokeStyle = 'rgba(255,255,230,.85)'; g.lineWidth = Math.max(1, p * 0.025); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke(); }
  }
}

// Малюємо прямокутник карти (c0..c1 × r0..r1) у полотно g, p пікселів на клітинку
function paintTerrain(g, map, c0, r0, c1, r1, p) {
  g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {}
  g.drawImage(map.base, c0 * TEX, r0 * TEX, (c1 - c0) * TEX, (r1 - r0) * TEX, 0, 0, (c1 - c0) * p, (r1 - r0) * p);
  if (p < 12) return;
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) decoCell(g, map.biomes[r * map.W + c], c, r, (c - c0) * p, (r - r0) * p, p);
}

// ---------- стан рендеру гри ----------
const RV = {
  map: null, chunks: new Map(), budgetPx: 16e6, usedPx: 0,
  terrCv: null, terrCtx: null, terrImg: null, terrDirty: true,
  fogCv: null, fogCtx: null, fogImg: null,
  fogScreen: null, fogScreenCtx: null, cloud: null, cloudPat: null,
  vignette: null, vigKey: '', mini: null, miniCtx: null, miniT: 0, miniOn: true,
};
function initWorldRender() {
  RV.map = { W, H, biomes, base: buildTerrainBase(biomes, W, H) };
  for (const v of RV.chunks.values()) v.width = 0; RV.chunks.clear(); RV.usedPx = 0;
  RV.terrCv = document.createElement('canvas'); RV.terrCv.width = W; RV.terrCv.height = H; RV.terrCtx = RV.terrCv.getContext('2d'); RV.terrImg = RV.terrCtx.createImageData(W, H);
  RV.fogCv = document.createElement('canvas'); RV.fogCv.width = W; RV.fogCv.height = H; RV.fogCtx = RV.fogCv.getContext('2d'); RV.fogImg = RV.fogCtx.createImageData(W, H);
  RV.terrDirty = true;
  if (!RV.cloud) RV.cloud = makeCloudTile();
  RV.mini = document.getElementById('minimap'); if (RV.mini) { RV.miniCtx = RV.mini.getContext('2d'); setupMinimap(); }
}
function makeCloudTile() {
  // безшовний тайл хмар: періодичний шум (решітка повторюється кожні P клітин)
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s; const g = cv.getContext('2d'); const img = g.createImageData(s, s);
  const pn = (x, y, P, seed) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const m = (a) => ((a % P) + P) % P;
    const a = hh(m(xi), m(yi), seed), b = hh(m(xi + 1), m(yi), seed), c = hh(m(xi), m(yi + 1), seed), d = hh(m(xi + 1), m(yi + 1), seed); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const n = pn(x / 64, y / 64, 4, 31) * 0.55 + pn(x / 32, y / 32, 8, 32) * 0.3 + pn(x / 16, y / 16, 16, 33) * 0.15;
    const v = Math.max(0, Math.min(1, (n - 0.42) * 2.6)); const i = (y * s + x) * 4;
    img.data[i] = 78; img.data[i + 1] = 90; img.data[i + 2] = 120; img.data[i + 3] = v * 95;
  }
  g.putImageData(img, 0, 0); return cv;
}
function markWorldDirty() { RV.terrDirty = true; }

// Територія й туман — крихітні полотна W×H (1 піксель = клітинка), масштабуються з розмиттям
const TEAM_RGB = [[255, 90, 90], [90, 140, 255], [74, 208, 122], [245, 197, 66]];
function updateWorldLayers() {
  if (!RV.terrDirty || !gridArr) return; RV.terrDirty = false;
  const td = RV.terrImg.data, fd = RV.fogImg.data;
  for (let i = 0, n = W * H; i < n; i++) {
    const v = gridArr[i], j = i * 4; let o = -1, a = 0;
    if (v !== -2) { o = v; a = 52; } else if (seen[i] && mem[i] >= 0) { o = mem[i]; a = 40; }
    if (o >= 0) { const c = TEAM_RGB[o]; td[j] = c[0]; td[j + 1] = c[1]; td[j + 2] = c[2]; td[j + 3] = a; } else td[j + 3] = 0;
    fd[j] = 7; fd[j + 1] = 10; fd[j + 2] = 19; fd[j + 3] = v !== -2 ? 0 : seen[i] ? 150 : 240;
  }
  RV.terrCtx.putImageData(RV.terrImg, 0, 0); RV.fogCtx.putImageData(RV.fogImg, 0, 0);
}

function chunkBucket() { const p = CELL * DPR; const B = [12, 16, 24, 32, 48, 64]; for (const b of B) if (b >= p * 0.9) return b; return 64; }
function getChunk(bucket, cx, cy, allowNew) {
  const key = bucket + ':' + cx + ':' + cy; let cv = RV.chunks.get(key);
  if (cv) { RV.chunks.delete(key); RV.chunks.set(key, cv); return cv; }       // LRU: оновити порядок
  if (!allowNew) return null;
  const c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W, c0 + CH), r1 = Math.min(H, r0 + CH);
  cv = document.createElement('canvas'); cv.width = (c1 - c0) * bucket; cv.height = (r1 - r0) * bucket;
  paintTerrain(cv.getContext('2d'), RV.map, c0, r0, c1, r1, bucket);
  RV.chunks.set(key, cv); RV.usedPx += cv.width * cv.height;
  while (RV.usedPx > RV.budgetPx && RV.chunks.size > 1) { const k0 = RV.chunks.keys().next().value; const v0 = RV.chunks.get(k0); RV.usedPx -= v0.width * v0.height; v0.width = 0; RV.chunks.delete(k0); }
  return cv;
}
function visRange() {
  return { c0: Math.max(0, Math.floor(-camX / CELL)), c1: Math.min(W, Math.ceil((innerWidth - camX) / CELL)), r0: Math.max(0, Math.floor(-camY / CELL)), r1: Math.min(H, Math.ceil((innerHeight - camY) / CELL)) };
}
// Викликається в світових координатах (після translate(camX, camY))
function drawTerrain() {
  const vr = visRange(); if (vr.c1 <= vr.c0 || vr.r1 <= vr.r0) return;
  ctx.imageSmoothingEnabled = true;
  if (CELL * DPR < 10) { ctx.drawImage(RV.map.base, 0, 0, W * TEX, H * TEX, 0, 0, W * CELL, H * CELL); return; }
  const bucket = chunkBucket(); let budget = 6;                    // не більше 6 нових чанків за кадр — без підвисань
  const k0 = Math.floor(vr.c0 / CH), k1 = Math.floor((vr.c1 - 1) / CH), q0 = Math.floor(vr.r0 / CH), q1 = Math.floor((vr.r1 - 1) / CH);
  for (let cy = q0; cy <= q1; cy++) for (let cx = k0; cx <= k1; cx++) {
    const c0 = cx * CH, r0 = cy * CH, cw = Math.min(CH, W - c0), chh = Math.min(CH, H - r0);
    let cv = getChunk(bucket, cx, cy, false);
    if (!cv && budget > 0) { cv = getChunk(bucket, cx, cy, true); budget--; }
    if (cv) ctx.drawImage(cv, c0 * CELL, r0 * CELL, cw * CELL + 0.5, chh * CELL + 0.5);
    else ctx.drawImage(RV.map.base, c0 * TEX, r0 * TEX, cw * TEX, chh * TEX, c0 * CELL, r0 * CELL, cw * CELL + 0.5, chh * CELL + 0.5);
  }
}
function drawTerritory() {
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(RV.terrCv, 0, 0, W, H, 0, 0, W * CELL, H * CELL);
  if (CELL < 9) return;
  // чіткі кольорові кордони між володіннями (лише на видимій частині)
  const vr = visRange(); const paths = [null, null, null, null];
  const own = (c, r) => { if (c < 0 || r < 0 || c >= W || r >= H) return -1; const i = r * W + c, v = gridArr[i]; return v !== -2 ? v : (seen[i] ? mem[i] : -1); };
  for (let r = vr.r0; r < vr.r1; r++) for (let c = vr.c0; c < vr.c1; c++) {
    const o = own(c, r); if (o < 0) continue; const p = paths[o] || (paths[o] = new Path2D());
    if (own(c + 1, r) !== o) { p.moveTo((c + 1) * CELL, r * CELL); p.lineTo((c + 1) * CELL, (r + 1) * CELL); }
    if (own(c - 1, r) !== o) { p.moveTo(c * CELL, r * CELL); p.lineTo(c * CELL, (r + 1) * CELL); }
    if (own(c, r + 1) !== o) { p.moveTo(c * CELL, (r + 1) * CELL); p.lineTo((c + 1) * CELL, (r + 1) * CELL); }
    if (own(c, r - 1) !== o) { p.moveTo(c * CELL, r * CELL); p.lineTo((c + 1) * CELL, r * CELL); }
  }
  ctx.lineWidth = Math.max(1.5, CELL * 0.07); ctx.lineCap = 'round';
  for (let o = 0; o < 4; o++) if (paths[o]) { ctx.strokeStyle = COL[IDX[o]] + 'cc'; ctx.stroke(paths[o]); }
}
// Сітка й доступні клітинки — лише в режимі будівництва
function drawBuildGrid() {
  if (!buildMode || !buildable) return; const vr = visRange();
  ctx.fillStyle = 'rgba(120,255,150,.16)';
  for (let r = vr.r0; r < vr.r1; r++) for (let c = vr.c0; c < vr.c1; c++) if (buildable.has(r * W + c)) ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let c = vr.c0; c <= vr.c1; c++) { ctx.moveTo(c * CELL, vr.r0 * CELL); ctx.lineTo(c * CELL, vr.r1 * CELL); }
  for (let r = vr.r0; r <= vr.r1; r++) { ctx.moveTo(vr.c0 * CELL, r * CELL); ctx.lineTo(vr.c1 * CELL, r * CELL); }
  ctx.stroke();
}
// Туман: м'які краї + повільні хмари в невідомих зонах (рахується в половинній роздільності)
function drawFog(t) {
  const fw = Math.max(1, Math.ceil(innerWidth / 2)), fh = Math.max(1, Math.ceil(innerHeight / 2));
  if (!RV.fogScreen) { RV.fogScreen = document.createElement('canvas'); RV.fogScreenCtx = RV.fogScreen.getContext('2d'); }
  const fs = RV.fogScreen, f = RV.fogScreenCtx;
  if (fs.width !== fw || fs.height !== fh) { fs.width = fw; fs.height = fh; RV.cloudPat = null; }
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.globalAlpha = 1;
  f.fillStyle = OUTSIDE; f.fillRect(0, 0, fw, fh);
  const mx = camX / 2, my = camY / 2, mw = W * CELL / 2, mh = H * CELL / 2;
  f.clearRect(mx, my, mw, mh); f.imageSmoothingEnabled = true; f.drawImage(RV.fogCv, mx, my, mw, mh);
  if (!RV.cloudPat) RV.cloudPat = f.createPattern(RV.cloud, 'repeat');
  if (RV.cloudPat) { f.globalCompositeOperation = 'source-atop'; const ox = (camX * 0.5 + t * 6) % 256, oy = (camY * 0.5 + t * 2.5) % 256; f.translate(ox, oy); f.fillStyle = RV.cloudPat; f.fillRect(-ox - 256, -oy - 256, fw + 512, fh + 512); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(fs, 0, 0, fw, fh, 0, 0, fw * 2, fh * 2);
}
// Ніч — синій відтінок (multiply) + віньєтка, замість чорної заливки
function drawNight(dk) {
  if (dk > 0.01) {
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(70,92,170,${dk * 2.2})`; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.restore();
  }
  const key = innerWidth + 'x' + innerHeight;
  if (RV.vigKey !== key) {
    RV.vigKey = key; const v = RV.vignette || (RV.vignette = document.createElement('canvas')); v.width = 256; v.height = 256; const g = v.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 70, 128, 128, 182); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.clearRect(0, 0, 256, 256); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }
  ctx.globalAlpha = 0.28 + dk * 1.1; ctx.drawImage(RV.vignette, 0, 0, innerWidth, innerHeight); ctx.globalAlpha = 1;
}

// ---------- мінімапа ----------
function setupMinimap() {
  const m = RV.mini; if (!m || m._setup) return; m._setup = true;
  const go = (e) => { const r = m.getBoundingClientRect(); const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; if (mapOverview) fitWholeMap(); camX = innerWidth / 2 - fx * W * CELL; camY = innerHeight / 2 - fy * H * CELL; };
  let down = false;
  m.addEventListener('pointerdown', e => { down = true; m.setPointerCapture(e.pointerId); go(e); e.stopPropagation(); });
  m.addEventListener('pointermove', e => { if (down) go(e); });
  m.addEventListener('pointerup', () => { down = false; });
  m.addEventListener('pointercancel', () => { down = false; });
}
function drawMinimap(now) {
  const m = RV.mini; if (!m || !RV.miniOn || !st || mapOverview || el.game.classList.contains('hidden')) return;
  if (now - RV.miniT < 100) return; RV.miniT = now;
  const css = m.clientWidth || 120, px = Math.round(css * DPR); if (m.width !== px) { m.width = px; m.height = px; }
  const g = RV.miniCtx, s = px / W; g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(RV.map.base, 0, 0, px, px); g.drawImage(RV.terrCv, 0, 0, px, px); g.drawImage(RV.fogCv, 0, 0, px, px);
  for (const b of st.buildings) { if (b.t === 'landmine' || b.t === 'wall') continue; g.fillStyle = COL[IDX[b.o]]; const k = b.t === 'guild' ? 4 : 2.2; g.fillRect(b.x * s + s / 2 - k * DPR / 2, b.y * s + s / 2 - k * DPR / 2, k * DPR, k * DPR); if (b.t === 'guild') { g.strokeStyle = '#fff'; g.lineWidth = DPR; g.strokeRect(b.x * s + s / 2 - 2 * DPR, b.y * s + s / 2 - 2 * DPR, 4 * DPR, 4 * DPR); } }
  for (const u of st.units) { g.fillStyle = u.o === me.index ? '#ffffff' : COL[IDX[u.o]]; g.fillRect(u.x * s + s / 2 - DPR, u.y * s + s / 2 - DPR, 2 * DPR, 2 * DPR); }
  // рамка камери
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5 * DPR;
  g.strokeRect(-camX / CELL * s, -camY / CELL * s, innerWidth / CELL * s, innerHeight / CELL * s);
}

// ---------- фон головного меню: жива карта з тих самих біомів ----------
function startMenuBackground() {
  const cv = document.getElementById('menuBg'); if (!cv || cv._on) return; cv._on = true;
  const mw = 72, mh = 72, seeds = [];
  for (let i = 0; i < 26; i++) seeds.push({ x: Math.random() * mw, y: Math.random() * mh, b: i % 3 });
  for (let i = 0; i < 7; i++) seeds.push({ x: Math.random() * mw, y: Math.random() * mh, b: 3 + (i % 4) });
  const bi = new Array(mw * mh);
  for (let r = 0; r < mh; r++) for (let c = 0; c < mw; c++) { let best = 1e9, b = 1; for (const s of seeds) { const d = (s.x - c) ** 2 + (s.y - r) ** 2 * 1.1; if (d < best) { best = d; b = s.b; } } bi[r * mw + c] = b; }
  const map = { W: mw, H: mh, biomes: bi, base: buildTerrainBase(bi, mw, mh) };
  const p = 20; cv.width = mw * p; cv.height = mh * p;
  paintTerrain(cv.getContext('2d'), map, 0, 0, mw, mh, p);
}
