// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.3 — рендер світу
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
const TEX = 4;          // пікселів на клітинку в базовій текстурі
const CH = 8;           // клітинок у чанку
const OUTSIDE = '#090c14';

// Базова текстура: кольори біомів з органічними (хвилястими) межами та плавними переходами
function buildTerrainBase(biomesArr, w, h, tr) {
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
      const b = biomesArr[br * w + bc] | 0; let B = BIOMES[b] ? BIOMES[b].base : BIOMES[1].base;
      if (tr) {   // 9.0: ріка, мости, береги
        const tc = Math.max(0, Math.min(w - 1, cx | 0)), trr = Math.max(0, Math.min(h - 1, cy | 0)); let T = tr[trr * w + tc];
        // плавний берег: частка води з 4 сусідніх клітинок (білінійно) + трохи шуму
        if (T !== 2) {
          const fx = cx - 0.5, fy = cy - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
          const wv = (c2, r2) => { c2 = Math.max(0, Math.min(w - 1, c2)); r2 = Math.max(0, Math.min(h - 1, r2)); const t2 = tr[r2 * w + c2]; return (t2 === 1 || t2 === 2) ? 1 : 0; };
          const v = wv(x0, y0) * (1 - ax) * (1 - ay) + wv(x0 + 1, y0) * ax * (1 - ay) + wv(x0, y0 + 1) * (1 - ax) * ay + wv(x0 + 1, y0 + 1) * ax * ay + (vnoise(cx * 1.7, cy * 1.7, 17) - 0.5) * 0.35;
          T = v > 0.5 ? 1 : (T === 1 ? 0 : T);
          if (T === 0 && tr[trr * w + tc] === 3) T = 3;
        }
        const i0 = (py * cw + px) * 4;
        if (T === 2 && tr[(cy | 0) * w + (cx | 0)] === 2) {
          const plank = (px % TEX === 0) ? 0.72 : 1, edge = (Math.abs(((cy % 1) + 1) % 1 - 0.5) > 0.47) ? 0.8 : 1;
          const k2 = (0.9 + 0.15 * vnoise(cx * 3, cy * 0.5, 21)) * plank; const gr = (hh(px, py, 6) - 0.5) * 8;
          d[i0] = 132 * k2 * edge + gr; d[i0 + 1] = 94 * k2 * edge + gr; d[i0 + 2] = 56 * k2 * edge + gr; d[i0 + 3] = 255; continue;
        }
        if (T === 1 || T === 2) {
          const sh = 0.85 + 0.25 * fbm(cx * 0.5 + cy * 0.15, cy * 0.9, 23); const gl = vnoise(cx * 2.2, cy * 0.6, 24) > 0.78 ? 30 : 0;
          d[i0] = 34 * sh + gl; d[i0 + 1] = 86 * sh + gl; d[i0 + 2] = 132 * sh + gl * 1.2; d[i0 + 3] = 255; continue;
        }
        if (tr[trr * w + tc] === 4) { const m = 0.62 + 0.55 * fbm(cx * 0.55, cy * 0.55, 51); d[i0] = 40 * m; d[i0 + 1] = 44 * m; d[i0 + 2] = 60 * m; d[i0 + 3] = 255; continue; }
      }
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

// «Штампи» декору: для кожного біому 8 готових варіантів клітинки (на кожен рівень якості).
// Чанк складається з копій штампів — у рази швидше, ніж малювати кожен камінчик заново.
const STAMPS = {}; const STAMP_N = 8;
function stampsFor(p) {
  if (STAMPS[p]) return STAMPS[p];
  const set = [];
  for (let b = 0; b < BIOMES.length; b++) { set[b] = []; for (let v = 0; v < STAMP_N; v++) { const cv = document.createElement('canvas'); cv.width = cv.height = p; decoCell(cv.getContext('2d'), b, v * 31 + 7, b * 101 + 13, 0, 0, p); set[b].push(cv); } }
  return (STAMPS[p] = set);
}
// Малюємо прямокутник карти (c0..c1 × r0..r1) у полотно g, p пікселів на клітинку
function paintTerrain(g, map, c0, r0, c1, r1, p) {
  g.imageSmoothingEnabled = true; try { g.imageSmoothingQuality = 'high'; } catch (e) {}
  g.drawImage(map.base, c0 * TEX, r0 * TEX, (c1 - c0) * TEX, (r1 - r0) * TEX, 0, 0, (c1 - c0) * p, (r1 - r0) * p);
  if (p < 12) { if (map.terr) { paintWater(g, map, c0, r0, c1, r1, p); paintMountains(g, map, c0, r0, c1, r1, p); } return; }
  const st8 = stampsFor(p);
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) { if (map.terr && (map.terr[r * map.W + c] === 1 || map.terr[r * map.W + c] === 2 || map.terr[r * map.W + c] === 4)) continue; const b = map.biomes[r * map.W + c]; const set = st8[b]; if (set) g.drawImage(set[(hh(c, r, 99) * STAMP_N) | 0], (c - c0) * p, (r - r0) * p); }
  if (map.terr) { paintWater(g, map, c0, r0, c1, r1, p); paintMountains(g, map, c0, r0, c1, r1, p); }
}


// ---------- 9.0.1: вода в повній роздільності ----------
// Береги рахуються попіксельно (білінійно по клітинках + дрібний шум), колір — за глибиною,
// брижі вздовж течії, піна біля берега. Мости — вектором: дошки, поручні, стовпчики.
function prepWater(map) {
  if (!map.terr || map.wv) return; const W2 = map.W, H2 = map.H, t = map.terr;
  map.wv = new Float32Array(W2 * H2); map.dep = new Float32Array(W2 * H2);
  const q = []; const D = new Int16Array(W2 * H2).fill(-1);
  for (let i = 0; i < W2 * H2; i++) { const w = t[i] === 1 || t[i] === 2; map.wv[i] = w ? 1 : 0; if (!w) { D[i] = 0; q.push(i); } }
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W2, y = (i / W2) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = x + dx, r = y + dy; if (c < 0 || c >= W2 || r < 0 || r >= H2) continue; const j = r * W2 + c; if (D[j] < 0) { D[j] = D[i] + 1; q.push(j); } } }
  for (let i = 0; i < W2 * H2; i++) map.dep[i] = Math.min(4, Math.max(0, D[i]));
  // напрямок мосту: де вода по боках. 1 — переправа вертикальна (вода ліворуч і праворуч)
  map.brv = new Uint8Array(W2 * H2); const seenB = new Uint8Array(W2 * H2);
  for (let i = 0; i < W2 * H2; i++) { if (t[i] !== 2 || seenB[i]) continue; const comp = [i]; seenB[i] = 1; let ud = 0, lr = 0; for (let k = 0; k < comp.length; k++) { const j = comp[k], x = j % W2, y = (j / W2) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= W2 || r >= H2) continue; const q2 = r * W2 + c; if (t[q2] === 1) { if (dx) lr++; else ud++; } else if (t[q2] === 2 && !seenB[q2]) { seenB[q2] = 1; comp.push(q2); } } } if (lr > ud) for (const j of comp) map.brv[j] = 1; }
  map.wnear = new Uint8Array(W2 * H2);                       // клітинки, де взагалі може бути вода (сама або сусідня)
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { let n = 0; for (let dy = -1; dy <= 1 && !n; dy++) for (let dx = -1; dx <= 1; dx++) { const c = x + dx, r = y + dy; if (c >= 0 && c < W2 && r >= 0 && r < H2 && map.wv[r * W2 + c] > 0) { n = 1; break; } } map.wnear[y * W2 + x] = n; }
}
function paintWater(g, map, c0, r0, c1, r1, p) {
  prepWater(map); const W2 = map.W, H2 = map.H, t = map.terr;
  let any = false; for (let r = Math.max(0, r0 - 1); r < Math.min(H2, r1 + 1) && !any; r++) for (let c = Math.max(0, c0 - 1); c < Math.min(W2, c1 + 1); c++) if (t[r * W2 + c] === 1 || t[r * W2 + c] === 2) { any = true; break; }
  if (!any) return;
  const pf = p, P = p > 36 ? p / 2 : p;                     // на великому зумі вода рахується вдвічі грубіше й розтягується — непомітно, а вдвічі-вчетверо швидше
  const C0 = c0, R0 = r0, C1 = c1, R1 = r1; if (P !== pf) { c0 = Math.max(0, c0 - 1); r0 = Math.max(0, r0 - 1); c1 = Math.min(W2, c1 + 1); r1 = Math.min(H2, r1 + 1); }   // запас по краю: інакше на стику плиток видно шов
  p = P; const w = Math.ceil((c1 - c0) * p), h = Math.ceil((r1 - r0) * p);
  const cv = paintWater._cv || (paintWater._cv = document.createElement('canvas'));
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const cx2 = cv.getContext('2d'); const img = cx2.createImageData(w, h), d = img.data;
  const at = (a, c, r) => a[Math.max(0, Math.min(H2 - 1, r)) * W2 + Math.max(0, Math.min(W2 - 1, c))];
  const bil = (a, fx, fy) => { const x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0; return at(a, x0, y0) * (1 - ax) * (1 - ay) + at(a, x0 + 1, y0) * ax * (1 - ay) + at(a, x0, y0 + 1) * (1 - ax) * ay + at(a, x0 + 1, y0 + 1) * ax * ay; };
  const inv = 1 / p, aa = Math.max(0.035, 1.2 / p);
  for (let cr = r0; cr < r1; cr++) for (let cc = c0; cc < c1; cc++) {
   if (!map.wnear[cr * W2 + cc]) continue;
   const pyA = Math.floor((cr - r0) * p), pyB = Math.min(h, Math.floor((cr - r0 + 1) * p)), pxA = Math.floor((cc - c0) * p), pxB = Math.min(w, Math.floor((cc - c0 + 1) * p));
   for (let py = pyA; py < pyB; py++) {
    const fy = r0 + (py + 0.5) * inv;
    for (let px = pxA; px < pxB; px++) {
      const fx = c0 + (px + 0.5) * inv;
      let v = bil(map.wv, fx - 0.5, fy - 0.5); if (v <= 0.02) continue;
      v += (vnoise(fx * 2.4, fy * 2.4, 31) - 0.5) * 0.28 + (vnoise(fx * 7, fy * 7, 32) - 0.5) * 0.06;
      const i4 = (py * w + px) * 4;
      const m = Math.max(0, Math.min(1, (v - 0.5) / aa + 0.5));
      if (m <= 0) {                                              // пляж: плавна смуга піску вздовж берега
        const sa = Math.max(0, Math.min(1, (v - 0.12) / 0.16)); if (sa <= 0) continue;
        const gr = (vnoise(fx * 9, fy * 9, 35) - 0.5) * 22, wet = Math.max(0, (v - 0.38) / 0.12) * 0.35;
        d[i4] = (196 + gr) * (1 - wet) + 120 * wet; d[i4 + 1] = (178 + gr) * (1 - wet) + 112 * wet; d[i4 + 2] = (122 + gr * 0.7) * (1 - wet) + 86 * wet; d[i4 + 3] = sa * 235; continue;
      }
      const dep = bil(map.dep, fx - 0.5, fy - 0.5) / 3.2, k = Math.min(1, Math.max(0, dep));
      let R = 70 + (22 - 70) * k, G = 150 + (74 - 150) * k, B = 168 + (122 - 168) * k;
      const rip = Math.sin(fy * 6.3 + vnoise(fx * 2.1, fy * 0.9, 33) * 9 + fx * 1.7);   // брижі вздовж течії, рвані
      const brk = vnoise(fx * 1.3, fy * 2.6, 36); const glint = rip > 0.965 && brk > 0.45 ? (rip - 0.965) * 22 * (brk - 0.45) * 2 : 0;
      const sh = (vnoise(fx * 3.5, fy * 1.3, 34) - 0.5) * 16 + (vnoise(fx * 0.8, fy * 0.5, 37) - 0.5) * 14;
      R += sh + glint * 55; G += sh + glint * 65; B += sh * 0.6 + glint * 60;
      const foam = Math.max(0, 1 - Math.abs(v - 0.6) / 0.08) * (1 - k) * 0.55 * (0.6 + vnoise(fx * 4, fy * 4, 38) * 0.8);      // піна біля берега
      R += (235 - R) * foam; G += (242 - G) * foam; B += (238 - B) * foam;
      if (m < 1) { R = R * m + 150 * (1 - m); G = G * m + 140 * (1 - m); B = B * m + 100 * (1 - m); }
      d[i4] = R; d[i4 + 1] = G; d[i4 + 2] = B; d[i4 + 3] = 255;
    }
   }
  }
  g.fillStyle = '#c4b27a';                                   // під водою — пісок: м'який край води лягає на берег
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) { const tt = t[r * W2 + c]; if (tt === 1 || tt === 2) g.fillRect((c - C0) * pf - 0.5, (r - R0) * pf - 0.5, pf + 1, pf + 1); }
  cx2.clearRect(0, 0, w, h); cx2.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(cv, 0, 0, w, h, (c0 - C0) * pf, (r0 - R0) * pf, w * pf / p, h * pf / p);
  p = pf; c0 = C0; r0 = R0; c1 = C1; r1 = R1;
  // мости
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    if (t[r * W2 + c] !== 2) continue;
    const V = map.brv[r * W2 + c]; g.save(); g.translate((c - c0) * p, (r - r0) * p); if (V) { g.translate(p, 0); g.rotate(Math.PI / 2); }   // вертикальний міст — той самий малюнок, повернутий
    const nb = (dc, dr) => { const c2 = c + dc, r2 = r + dr; return c2 >= 0 && r2 >= 0 && c2 < W2 && r2 < H2 && t[r2 * W2 + c2] === 2; };
    const up = V ? !nb(1, 0) : !nb(0, -1), dn = V ? !nb(-1, 0) : !nb(0, 1), al = V ? r : c, cr2 = V ? c : r;
    g.fillStyle = '#8a6239'; g.fillRect(0, 0, p + 0.5, p + 0.5);
    const n = 3, pw = p / n;
    for (let k2 = 0; k2 < n; k2++) { const sh2 = ((al * 7 + k2 * 13 + cr2 * 3) % 5) * 5; g.fillStyle = `rgb(${142 + sh2},${102 + sh2},${60 + sh2 * 0.6})`; g.fillRect(k2 * pw + 0.6, 0, pw - 1.2, p + 0.5); }
    g.fillStyle = 'rgba(40,26,14,.55)'; for (let k2 = 0; k2 <= n; k2++) g.fillRect(k2 * pw - 0.5, 0, 1, p + 0.5);
    const rail = Math.max(2, p * 0.13);
    if (up) { g.fillStyle = '#4a3320'; g.fillRect(0, 0, p + 0.5, rail); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, rail, p + 0.5, Math.max(1, p * 0.05)); }
    if (dn) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, p - rail - Math.max(1, p * 0.05), p + 0.5, Math.max(1, p * 0.05)); g.fillStyle = '#4a3320'; g.fillRect(0, p - rail, p + 0.5, rail); }
    if ((up || dn) && al % 2 === 0) { g.fillStyle = '#2e1f12'; const s2 = rail * 1.5; g.fillRect(p / 2 - s2 / 2, up ? -s2 * 0.2 : p - s2 * 0.8, s2, s2); }
    g.restore();
  }
}

// ---------- 9.1: гори ----------
// Один раз рахуємо безшовну плитку 16×16 клітинок (рельєф зі світлом із північного заходу),
// а край хребта — маскою по клітинках із шумом, тож він нерівний і без «сходинок».
function mtTile() {
  if (mtTile._cv) return mtTile._cv; const N = 512, cells = 16;
  // градієнтний шум (Перлін): без вертикальних і горизонтальних смуг, які давав простий
  const GA = {}, gr = (sd, per) => { const k = sd + ':' + per; if (GA[k]) return GA[k]; const a = new Float32Array(per * per * 2); for (let i = 0; i < per * per; i++) { const t = hh(i % per, (i / per) | 0, sd) * 6.2832; a[i * 2] = Math.cos(t); a[i * 2 + 1] = Math.sin(t); } return (GA[k] = a); };
  const pn = (x, y, per, sd) => { const A = gr(sd, per), xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10), x0 = xi % per, y0 = yi % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per; const a = (y0 * per + x0) * 2, b = (y0 * per + x1) * 2, c = (y1 * per + x0) * 2, d = (y1 * per + x1) * 2; const A0 = A[a] * xf + A[a + 1] * yf, B0 = A[b] * (xf - 1) + A[b + 1] * yf, C0 = A[c] * xf + A[c + 1] * (yf - 1), D0 = A[d] * (xf - 1) + A[d + 1] * (yf - 1); const p = A0 + (B0 - A0) * u, q = C0 + (D0 - C0) * u; return 0.5 + (p + (q - p) * v) * 0.95; };
  const hgt = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * cells, v = y / N * cells; let h = 0, am = 0.55; for (let o = 0; o < 4; o++) { const f = 0.25 * (1 << o); h += am * (1 - Math.abs(2 * pn(u * f, v * f, cells * f, 61 + o) - 1) * (o < 2 ? 1.5 : 1.1)); am *= 0.5; } hgt[y * N + x] = h; }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const H = (a, b) => hgt[((b + N) % N) * N + (a + N) % N]; const h = H(x, y);
    const L = Math.max(0.28, Math.min(1.5, 0.82 + (H(x + 2, y + 2) - H(x - 2, y - 2)) * -4.6));
    const k = Math.max(0, Math.min(1, (h - 0.35) / 0.6)); let R = 62 + 58 * k, G = 66 + 57 * k, B = 80 + 52 * k;
    const sn = Math.max(0, Math.min(1, (h - 0.84) / 0.06)); R += (226 - R) * sn; G += (233 - G) * sn; B += (242 - B) * sn;
    const i = (y * N + x) * 4; d[i] = R * L; d[i + 1] = G * L; d[i + 2] = B * L; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return (mtTile._cv = cv);
}
function prepMount(map) {
  if (map.mv) return; const W2 = map.W, H2 = map.H, t = map.terr; map.mv = new Float32Array(W2 * H2); const D = new Int16Array(W2 * H2).fill(-1), q = [];
  for (let i = 0; i < W2 * H2; i++) { if (t[i] === 4) map.mv[i] = 1; else { D[i] = 0; q.push(i); } }
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W2, y = (i / W2) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = x + dx, r = y + dy; if (c < 0 || c >= W2 || r < 0 || r >= H2) continue; const j = r * W2 + c; if (D[j] < 0) { D[j] = D[i] + 1; q.push(j); } } }
  const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const g = cv.getContext('2d'), im = g.createImageData(W2, H2);       // що далі від долини, то темніше
  for (let i = 0; i < W2 * H2; i++) { const v = D[i] < 0 ? 30 : D[i]; im.data[i * 4] = 9; im.data[i * 4 + 1] = 12; im.data[i * 4 + 2] = 20; const ex = i % W2, ey = (i / W2) | 0, e = Math.min(ex, ey, W2 - 1 - ex, H2 - 1 - ey); im.data[i * 4 + 3] = Math.max(0, Math.min(150, (v - 3) * 16), 255 - e * 42); } g.putImageData(im, 0, 0); map.mdark = cv;
}
function paintMountains(g, map, c0, r0, c1, r1, p) {
  prepMount(map); const W2 = map.W, H2 = map.H, mv = map.mv; const at = (c, r) => mv[Math.max(0, Math.min(H2 - 1, r)) * W2 + Math.max(0, Math.min(W2 - 1, c))];
  let any = false; for (let r = r0 - 1; r <= r1 && !any; r++) for (let c = c0 - 1; c <= c1; c++) if (at(c, r)) { any = true; break; }
  if (!any) return;
  const C0 = c0, R0 = r0; c0--; r0--; c1++; r1++;   // запас по краю — без швів
  const q = p > 18 ? p / 2 : p, w = Math.ceil((c1 - c0) * q), h = Math.ceil((r1 - r0) * q);
  const mk = (k) => { const cv = paintMountains[k] || (paintMountains[k] = document.createElement('canvas')); cv.width = w; cv.height = h; return cv; };
  const ca = mk('_a'), cb = mk('_b'), ga = ca.getContext('2d'), gb = cb.getContext('2d'); const A = ga.createImageData(w, h), B = gb.createImageData(w, h), a = A.data, b = B.data, inv = 1 / q, aa = 0.05 + 0.9 / q;
  for (let py = 0; py < h; py++) { const fy = r0 + (py + 0.5) * inv - 0.5, y0 = Math.floor(fy), ay = fy - y0; for (let px = 0; px < w; px++) {
    const fx = c0 + (px + 0.5) * inv - 0.5, x0 = Math.floor(fx), ax = fx - x0; const v00 = at(x0, y0), v10 = at(x0 + 1, y0), v01 = at(x0, y0 + 1), v11 = at(x0 + 1, y0 + 1), sm = v00 + v10 + v01 + v11; if (!sm) continue; const i = (py * w + px) * 4;
    if (sm === 4) { a[i + 3] = 255; continue; }
    let v = v00 * (1 - ax) * (1 - ay) + v10 * ax * (1 - ay) + v01 * (1 - ax) * ay + v11 * ax * ay; v += (vnoise(fx * 1.9, fy * 1.9, 71) - 0.5) * 0.42 + (vnoise(fx * 6, fy * 6, 72) - 0.5) * 0.12;
    a[i + 3] = Math.max(0, Math.min(1, (v - 0.46) / aa + 0.5)) * 255; b[i + 3] = Math.max(0, Math.min(1, (v - 0.12) / 0.34)) * 120;      // b — тінь біля підніжжя
  } }
  gb.putImageData(B, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(cb, 0, 0, w, h, (c0 - C0) * p, (r0 - R0) * p, w * p / q, h * p / q);
  ga.putImageData(A, 0, 0); ga.globalCompositeOperation = 'source-in'; ga.imageSmoothingEnabled = true;
  const T = mtTile(), u = T.width / 16; ga.save();
  for (let ty = Math.floor(r0 / 16) * 16; ty < r1; ty += 16) for (let tx = Math.floor(c0 / 16) * 16; tx < c1; tx += 16) { const x1 = Math.max(tx, c0), y1 = Math.max(ty, r0), x2 = Math.min(tx + 16, c1), y2 = Math.min(ty + 16, r1); ga.globalCompositeOperation = 'source-atop'; ga.drawImage(T, (x1 - tx) * u, (y1 - ty) * u, (x2 - x1) * u, (y2 - y1) * u, (x1 - c0) * q, (y1 - r0) * q, (x2 - x1) * q, (y2 - y1) * q); }
  ga.restore(); ga.globalCompositeOperation = 'source-atop'; ga.drawImage(map.mdark, c0, r0, c1 - c0, r1 - r0, 0, 0, w, h); ga.globalCompositeOperation = 'source-over';
  g.drawImage(ca, 0, 0, w, h, (c0 - C0) * p, (r0 - R0) * p, w * p / q, h * p / q);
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
  RV.map = { W, H, biomes, terr, base: buildTerrainBase(biomes, W, H, terr) };
  for (const v of RV.chunks.values()) v.width = 0; RV.chunks.clear(); RV.usedPx = 0;
  RV.terrCv = document.createElement('canvas'); RV.terrCv.width = W; RV.terrCv.height = H; RV.terrCtx = RV.terrCv.getContext('2d'); RV.terrImg = RV.terrCtx.createImageData(W, H);
  RV.fogCv = document.createElement('canvas'); RV.fogCv.width = W; RV.fogCv.height = H; RV.fogCtx = RV.fogCv.getContext('2d'); RV.fogImg = RV.fogCtx.createImageData(W, H);
  RV.terrDirty = true; RV.layersDirty = true; RV.miniStatic = null; BG.need = true; BG.cell = 0; BG.ready = new Set(); BG.dirty = new Set();
  RV.snowN = new Float32Array(W * H); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) RV.snowN[r * W + c] = Math.max(0, Math.min(1, (fbm(c * 0.34, r * 0.34, 77) - 0.40) * 5));   // замети
  RV.cloudN = new Float32Array(W * H); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) RV.cloudN[r * W + c] = Math.max(0, Math.min(1, (fbm(c * 0.13, r * 0.13, 41) - 0.3) * 2.2)) * Math.max(0, Math.min(1, (Math.min(c, r, W - 1 - c, H - 1 - r) - 1) / 10));   // «хмари» в тумані
  RV.mini = document.getElementById('minimap'); if (RV.mini) { RV.miniCtx = RV.mini.getContext('2d'); setupMinimap(); }
}
function markWorldDirty() { RV.terrDirty = true; RV.layersDirty = true; }

// Територія й туман — крихітні полотна W×H (1 піксель = клітинка), масштабуються з розмиттям
const TEAM_RGB = [[255, 90, 90], [90, 140, 255], [74, 208, 122], [245, 197, 66]];
function updateWorldLayers() {
  const sw = st && st.phase ? [0, 0.6, 0.85, 1][st.phase] : 0; if (sw !== (RV.snow || 0)) { RV.snow = sw; RV.layersDirty = true; BG.need = true; }
  if (!RV.layersDirty || !gridArr) return; RV.layersDirty = false;
  const td = RV.terrImg.data, fd = RV.fogImg.data;
  for (let i = 0, n = W * H; i < n; i++) {
    const v = gridArr[i], j = i * 4; let o = -1, a = 0;
    if (v !== -2) { o = v; a = 52; } else if (seen[i] && mem[i] >= 0) { o = mem[i]; a = 40; }
    const t4 = terr ? terr[i] : 0, sn = RV.snow && t4 !== 2 ? (t4 === 1 ? 0.16 : t4 === 4 ? 0.3 : 0.14 + 0.62 * RV.snowN[i]) * RV.snow : 0;      // узимку землю припорошує
    if (sn && o < 0) { td[j] = 232; td[j + 1] = 239; td[j + 2] = 250; td[j + 3] = Math.min(200, sn * 255); }
    else if (sn) { const c = TEAM_RGB[o]; td[j] = 232 * 0.62 + c[0] * 0.38; td[j + 1] = 239 * 0.62 + c[1] * 0.38; td[j + 2] = 250 * 0.62 + c[2] * 0.38; td[j + 3] = Math.min(210, sn * 235 + 25); }
    else if (o >= 0) { const c = TEAM_RGB[o]; td[j] = c[0]; td[j + 1] = c[1]; td[j + 2] = c[2]; td[j + 3] = a; } else td[j + 3] = 0;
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
const BG = { cv: null, g: null, cv2: null, cell: 0, dpr: 0, bc0: 0, br0: 0, bw: 0, bh: 0, ready: new Set(), dirty: new Set(), need: true };
function invalidateBG() { BG.need = true; }
function isZoomLevel(c) { return ZOOM_LEVELS.includes(c); }
function visRange() { return { c0: Math.max(0, Math.floor(-camX / CELL)), c1: Math.min(W, Math.ceil((innerWidth - camX) / CELL)), r0: Math.max(0, Math.floor(-camY / CELL)), r1: Math.min(H, Math.ceil((innerHeight - camY) / CELL)) }; }
function getChunk(ppc, cx, cy) {
  const key = ppc + ':' + cx + ':' + cy; let cv = RV.chunks.get(key);
  if (cv) { RV.chunks.delete(key); RV.chunks.set(key, cv); return cv; }
  const c0 = cx * CH, r0 = cy * CH, c1 = Math.min(W, c0 + CH), r1 = Math.min(H, r0 + CH);
  cv = document.createElement('canvas'); cv.width = (c1 - c0) * ppc; cv.height = (r1 - r0) * ppc;
  paintTerrain(cv.getContext('2d'), RV.map, c0, r0, c1, r1, ppc);
  RV.chunks.set(key, cv); RV.usedPx += cv.width * cv.height;
  while (RV.usedPx > RV.budgetPx && RV.chunks.size > 1) { const k0 = RV.chunks.keys().next().value; const v0 = RV.chunks.get(k0); RV.usedPx -= v0.width * v0.height; v0.width = 0; RV.chunks.delete(k0); }
  return cv;
}
// позначити плитки, де змінились клітинки (і сусідні, якщо клітинка на краю плитки)
function markDiffDirty(d) {
  if (!BG.cv) return;
  for (let k = 0; k < d.length; k += 2) {
    const i = d[k], c = i % W, r = (i / W) | 0, cx = (c / CH) | 0, cy = (r / CH) | 0;
    BG.dirty.add(cx + ',' + cy);
    const ex = c % CH === 0 ? -1 : c % CH === CH - 1 ? 1 : 0, ey = r % CH === 0 ? -1 : r % CH === CH - 1 ? 1 : 0;
    if (ex) BG.dirty.add((cx + ex) + ',' + cy); if (ey) BG.dirty.add(cx + ',' + (cy + ey)); if (ex && ey) BG.dirty.add((cx + ex) + ',' + (cy + ey));
  }
}
// намалювати одну плитку в полотно фону
function paintTile(cx, cy) {
  const g = BG.g, ppc = BG.cell * BG.dpr, C = BG.cell;
  const c0 = cx * CH, r0 = cy * CH; if (c0 < 0 || r0 < 0 || c0 >= W || r0 >= H) return;
  const cw = Math.min(CH, W - c0), chh = Math.min(CH, H - r0);
  if (c0 < BG.bc0 || r0 < BG.br0 || c0 >= BG.bc0 + BG.bw || r0 >= BG.br0 + BG.bh) return;
  g.setTransform(BG.dpr, 0, 0, BG.dpr, -BG.bc0 * ppc, -BG.br0 * ppc);           // світові CSS-пікселі → пікселі полотна
  g.save(); g.beginPath(); g.rect(c0 * C, r0 * C, cw * C, chh * C); g.clip();
  let known = false; for (let r = Math.max(0, r0 - 1); r <= Math.min(H - 1, r0 + chh) && !known; r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(W - 1, c0 + cw); c++) { const i = r * W + c; if (seen[i] || gridArr[i] !== -2) { known = true; break; } }
  g.imageSmoothingEnabled = false; if (known) g.drawImage(getChunk(ppc, cx, cy), c0 * C, r0 * C, cw * C, chh * C);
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
  const key = cx + ',' + cy; BG.ready.add(key); BG.dirty.delete(key);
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
  for (const k of visibleTiles()) if (BG.dirty.has(k)) { const [cx, cy] = k.split(',').map(Number); paintTile(cx, cy); }   // видиме — одразу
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
      let budget = 3; const vis = visibleTiles();
      for (const k of vis) { if (budget <= 0) break; if (BG.dirty.has(k)) { const [cx, cy] = k.split(',').map(Number); paintTile(cx, cy); budget--; } }
      for (const k of [...BG.dirty]) { if (budget <= 0) break; const [cx, cy] = k.split(',').map(Number); paintTile(cx, cy); budget--; BG.dirty.delete(k); }
    }
  }
  const useBG = BG.cv && !mapOverview && BG.cell > 0;
  if (!useBG) {   // огляд усієї карти: малюємо три крихітні шари напряму (карта на екрані маленька — це дешево)
    ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(RV.map.base, camX, camY, W * CELL, H * CELL); ctx.drawImage(RV.terrCv, camX, camY, W * CELL, H * CELL); ctx.drawImage(RV.fogCv, camX, camY, W * CELL, H * CELL);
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
    g.imageSmoothingEnabled = true; g.drawImage(RV.map.base, 0, 0, px, px); g.drawImage(RV.terrCv, 0, 0, px, px); g.drawImage(RV.fogCv, 0, 0, px, px); RV.miniDirty = false;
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
    paintTerrain(g, map, 0, 0, mw, mh, p);
    const things = []; camps.forEach(([fx, fy], i) => { const x = Math.round(fx * mw), y = Math.round(fy * mh), C = cols[i], f = i % 2 ? -1 : 1; things.push([C + '_guild', x, y, 3.1], [C + '_tower', x + 2.4 * f, y + 1.3, 1.9], [C + '_barn', x - 2.4 * f, y + 0.8, 2.1], [C + '_farm', x - 0.4, y + 2.6, 1.9], [C + '_flag', x + 2 * f, y - 1.5, 1.6], [C + '_sword', x + 3.4 * f, y + 2.6, 1.25], [C + '_archer', x + 2.5 * f, y + 3.2, 1.2], [C + '_spear', x + 4.3 * f, y + 3, 1.1]); });
    things.sort((a, b) => a[2] - b[2]); let left = things.length; const ims = things.map(([n]) => { const im = new Image(); im.onload = im.onerror = () => { if (--left === 0) done(); }; im.src = 'assets/' + n + '.webp?v=' + SPV; return im; });
    const done = () => {
      if (key !== k) return;
      things.forEach(([n, x, y, z], i) => { const im = ims[i]; if (!im.naturalWidth) return; const h = z * p, w = h * im.naturalWidth / im.naturalHeight, X = (x + 0.5) * p, Y = (y + 0.5) * p; g.drawImage(im, X - w / 2, Y - h * 0.62, w, h); });
      cv.width = off.width; cv.height = off.height; cv.style.width = mw * css + 'px'; cv.style.height = mh * css + 'px'; cv.getContext('2d').drawImage(off, 0, 0); off.width = 0; document.body.classList.add('bgready');
    };
  };
  paint(); addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => { if (!document.body.classList.contains('ingame')) paint(); }, 250); });
}
