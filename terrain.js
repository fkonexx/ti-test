// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.4 — місцевість
//  Земля: безшовні текстури (sprites/ground.webp), змішані попіксельно з нерівними межами біомів.
//  Ріка: глибина, каустика, піна, урвистий північний берег. Предмети — дерева, скелі, гори, мости —
//  готові спрайти (sprites/terrain.webp, узимку terrain_w.webp), розкладені за номером клітинки,
//  тож у всіх гравців карта однакова. Усе малюється в плитки 8×8 клітинок один раз і кешується.
// ============================================================
const TR = { ok: false, tex: null, meta: null, at: [null, null], mip: [null, null], cbs: [] };
const TXN = { rock: 0, grass: 1, forest: 2, old: 3, soil: 4, ore: 5, gold: 6, mount: 7, sand: 8, snow: 9, water: 10 };
(function loadTerrain() {
  const im = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'sprites/' + n + '?v=' + SPV; });
  const cvOf = (i, k) => { const c = document.createElement('canvas'); c.width = Math.ceil(i.width * k); c.height = Math.ceil(i.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, i.width * k, i.height * k); return c; };
  const load = () => Promise.all([fetch('sprites/terrain.json?v=' + SPV).then(r => r.json()), im('ground.webp'), im('terrain.webp')]).then(([m, gr, a]) => {
    const c = cvOf(gr, 1), g = c.getContext('2d', { willReadFrequently: true }); TR.tex = []; for (let i = 0; i < 11; i++) TR.tex.push(new Uint32Array(g.getImageData((i % 4) * 544 + 16, (i >> 2) * 544 + 16, 512, 512).data.buffer)); c.width = 0;
    TR.meta = m; TR.at[0] = a; TR.mip[0] = cvOf(a, 0.5); TR.ok = true; startTerrainWorker(); TR.cbs.splice(0).forEach(f => f());
  });
  load().catch(() => setTimeout(() => load().catch(() => {}), 2500));
  TR.winter = () => { if (TR.wq) return; TR.wq = true; im('terrain_w.webp').then(a => { TR.at[1] = a; TR.mip[1] = cvOf(a, 0.5); if (typeof repaintWorld === 'function') repaintWorld(); }).catch(() => { TR.wq = false; }); };
})();

// швидкий плавний шум із таблиці 256×256
const NTAB = (() => { const a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = hh(i & 255, i >> 8, 4242); return a; })();
function nt(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8, a = NTAB[y0 + x0], b = NTAB[y0 + x1], c = NTAB[y1 + x0], d = NTAB[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- підготовка карти: один раз на матч ----------
const LAB_PR = [2, 5, 6, 7, 1, 3, 0, 8];      // хто на кого «налазить» краєм
function prepMap(map) {
  if (map.lab) return; const W2 = map.W, H2 = map.H, N = W2 * H2, t = map.terr || (map.terr = new Uint8Array(N)), bi = map.biomes, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const bfs = (zero) => { const D = new Int16Array(N).fill(-1), q = []; for (let i = 0; i < N; i++) if (zero(i)) { D[i] = 0; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W2, y = (i / W2) | 0; for (const [dx, dy] of dirs) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= W2 || r >= H2) continue; const j = r * W2 + c; if (D[j] < 0) { D[j] = D[i] + 1; q.push(j); } } } return D; };
  map.wv = new Float32Array(N); map.lab = new Uint8Array(N); for (let i = 0; i < N; i++) { map.wv[i] = t[i] === 1 || t[i] === 2 ? 1 : 0; map.lab[i] = t[i] === 4 ? 7 : bi[i]; }
  // під водою беремо біом найближчого берега — щоб берег не міняв колір посеред піску
  { const q = []; const L = new Int16Array(N).fill(-1); for (let i = 0; i < N; i++) if (!map.wv[i]) { L[i] = map.lab[i]; q.push(i); } for (let k = 0; k < q.length; k++) { const i = q[k], x = i % W2, y = (i / W2) | 0; for (const [dx, dy] of dirs) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= W2 || r >= H2) continue; const j = r * W2 + c; if (L[j] < 0) { L[j] = L[i]; q.push(j); } } } for (let i = 0; i < N; i++) if (map.wv[i]) map.lab[i] = Math.max(0, L[i]); }
  const Dw = bfs(i => !map.wv[i]), Dm = bfs(i => t[i] !== 4); map.dep = new Float32Array(N); for (let i = 0; i < N; i++) map.dep[i] = Math.min(4, Math.max(0, Dw[i]));
  map.kind = new Uint8Array(N);               // 0 — суцільна клітинка (швидко), 1 — межа біомів, 2 — є вода поруч
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { let k = 0; const l = map.lab[y * W2 + x]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = Math.max(0, Math.min(W2 - 1, x + dx)), r = Math.max(0, Math.min(H2 - 1, y + dy)), j = r * W2 + c; if (map.wv[j]) k = 2; else if (map.lab[j] !== l && k < 1) k = 1; } map.kind[y * W2 + x] = k; }
  // що далі в гори, то темніше
  { const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2; const g = cv.getContext('2d'), im = g.createImageData(W2, H2); for (let i = 0; i < N; i++) { const v = Dm[i] < 0 ? 30 : Dm[i], ex = i % W2, ey = (i / W2) | 0, e = Math.min(ex, ey, W2 - 1 - ex, H2 - 1 - ey); im.data[i * 4] = 9; im.data[i * 4 + 1] = 12; im.data[i * 4 + 2] = 20; im.data[i * 4 + 3] = v < 3 ? 0 : Math.max(0, Math.min(215, (v - 3) * 34), 255 - e * 42); } g.putImageData(im, 0, 0); map.mdark = cv; }
  // ---- мости: з'єднані клітинки = один міст ----
  map.br = []; const sb = new Uint8Array(N);
  for (let i = 0; i < N; i++) { if (t[i] !== 2 || sb[i]) continue; const q = [i]; sb[i] = 1; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, lr = 0, ud = 0; for (let k = 0; k < q.length; k++) { const j = q[k], x = j % W2, y = (j / W2) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const [dx, dy] of dirs) { const c = x + dx, r = y + dy; if (c < 0 || r < 0 || c >= W2 || r >= H2) continue; const j2 = r * W2 + c; if (t[j2] === 1) { if (dx) lr++; else ud++; } else if (t[j2] === 2 && !sb[j2]) { sb[j2] = 1; q.push(j2); } } } map.br.push({ x0, x1, y0, y1, v: ud >= lr }); }
  // ---- предмети ----
  const P = [], put = (n, x, y, k, i, solid) => P.push({ n, x, y, k, i, f: hh(i, 5, 7) < 0.5 && !solid ? -1 : 1 }), H1 = (x, y, s) => hh(x, y, s), is4 = (x, y) => x < 0 || y < 0 || x >= W2 || y >= H2 || t[y * W2 + x] === 4;
  const cov = new Uint8Array(N), noL = new Uint8Array(N), noM = new Uint8Array(N), disc = (A, x, y, R) => { for (let r = Math.floor(y - R); r <= y + R; r++) for (let c = Math.floor(x - R); c <= x + R; c++) if (c >= 0 && r >= 0 && c < W2 && r < H2 && (c - x) ** 2 + (r - y) ** 2 <= R * R) A[r * W2 + c] = 1; };
  const M = []; for (let i = 0; i < N; i++) if (t[i] === 4 && Dm[i] <= 9) M.push([hh(i % W2, (i / W2) | 0, 301), i]); M.sort((a, b) => a[0] - b[0]);
  const fits = (x, y, rx, u, d) => { for (let r = -u; r <= d; r++) for (let c = -rx; c <= rx; c++) if ((c / (rx + 0.4)) ** 2 + (r / ((r < 0 ? u : d) + 0.4)) ** 2 <= 1 && !is4(x + c, y + r)) return false; return true; };
  for (const [h, i] of M) { const x = i % W2, y = (i / W2) | 0; if (noL[i] || !fits(x, y, 2, 3, 2)) continue; put('mt3' + (H1(x, y, 11) < 0.5 ? 0 : 1), x + H1(x, y, 12) * 0.5 - 0.25, y + 0.3, 1.02 + 0.22 * H1(x, y, 13), i); disc(noL, x, y, 3.3); disc(noM, x, y, 2.3); disc(cov, x, y + 0.3, 1.8); }
  for (const [h, i] of M) { const x = i % W2, y = (i / W2) | 0; if (noM[i] || !fits(x, y, 1, 2, 1)) continue; put('mt2' + ((H1(x, y, 14) * 3) | 0), x + H1(x, y, 15) * 0.4 - 0.2, y + 0.15, 0.92 + 0.25 * H1(x, y, 16), i); disc(noM, x, y, 1.7); disc(cov, x, y + 0.2, 1.05); }
  for (const [h, i] of M) { const x = i % W2, y = (i / W2) | 0; if (cov[i]) continue; disc(cov, x, y, 1); put('crag' + ((H1(x, y, 17) * 4) | 0), x + H1(x, y, 18) * 0.24 - 0.12, y + H1(x, y, 19) * 0.16, 0.95 + 0.4 * H1(x, y, 20), i); }
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = y * W2 + x, T = t[i]; if (T === 4 || T === 2) continue; const R = s => hh(x, y, s), a = R(31), jx = x + (R(32) - 0.5) * 0.5, jy = y + (R(33) - 0.5) * 0.45, v = (n, s) => (R(s || 34) * n) | 0;
    const nb = (f) => dirs.some(([dx, dy]) => { const c = x + dx, r = y + dy; return c >= 0 && r >= 0 && c < W2 && r < H2 && f(t[r * W2 + c]); }), nearB = map.br.some(b => x >= b.x0 - 3 && x <= b.x1 + 3 && y >= b.y0 - 3 && y <= b.y1 + 3);
    if (T === 1) { if (nearB) continue; if (map.dep[i] === 1 && a < 0.13) put('reeds' + v(2), jx, jy, 0.95 + 0.3 * R(35), i); else if (map.dep[i] === 2 && a < 0.07) put('lily' + v(2), jx, jy, 1, i); continue; }
    const wet = nb(q => q === 1 || q === 2), b = bi[i], tall = !wet && !nearB;
    if (b === 0) { if (a < 0.13 && tall) put('boulder' + v(4), jx, jy, 0.8 + 0.35 * R(35), i); else if (a < 0.3) put('pebbles' + v(3), jx, jy, 1, i); else if (a < 0.36) put('grass' + v(4), jx, jy, 0.9, i); }
    else if (b === 1) { if (a < 0.26) put('grass' + v(4), jx, jy, 0.9 + 0.25 * R(35), i); else if (a < 0.36) put('flowers' + v(4), jx, jy, 1, i); else if (a < 0.39) put('bush' + v(2), jx, jy, 1, i); else if (a < 0.415 && tall) put('oak' + v(3), jx, jy, 0.95, i); }
    else if (b === 2) { if (a < 0.7 && tall) put((nt(x * 0.16 + 9, y * 0.16) + (R(36) - 0.5) * 0.3 > 0.5 ? 'pine' : 'oak') + v(3), jx, jy, 0.84 + 0.26 * R(35), i); else if (a < 0.82) put('bush' + v(2), jx, jy, 0.9, i); else if (a < 0.92) put('grass' + v(4), jx, jy, 0.95, i); }
    else if (b === 3) { if (a < 0.82 && tall) put('old' + v(3), jx, jy, 0.88 + 0.22 * R(35), i); }
    else if (b === 4) { if (a < 0.72) put('sprout' + (nt(x * 0.3, y * 0.3 + 40) > 0.5 ? 1 : 0), x, y, 1, i); }
    else if (b === 5) { if (a < 0.44) put('crystal' + v(3), jx, jy, 0.85 + 0.35 * R(35), i); else if (a < 0.6) put('pebbles' + v(3), jx, jy, 1, i); }
    else if (b === 6) { if (a < 0.24 && tall) put('nugget' + v(3), jx, jy, 0.85 + 0.35 * R(35), i); }
  }
  P.sort((a, b) => a.y - b.y || a.x - b.x); map.props = P; map.clr = new Uint8Array(N);
}
function propBuckets(map) {   // які предмети зачіпають яку плитку
  if (map.bk || !TR.meta) return; const nx = Math.ceil(map.W / CH), ny = Math.ceil(map.H / CH), B = map.bk = Array.from({ length: nx * ny }, () => []);
  for (const q of map.props) { const m = TR.meta.s[q.n], k = q.k / 64, l = q.f > 0 ? m[4] : -m[4] - m[2], x0 = q.x + 0.5 + l * k, x1 = x0 + m[2] * k, y0 = q.y + 0.62 + m[5] * k, y1 = y0 + m[3] * k; for (let cy = Math.max(0, Math.floor(y0 / CH)); cy <= Math.min(ny - 1, Math.floor(y1 / CH)); cy++) for (let cx = Math.max(0, Math.floor(x0 / CH)); cx <= Math.min(nx - 1, Math.floor(x1 / CH)); cx++) B[cy * nx + cx].push(q); }
}

// ---------- земля й вода попіксельно ----------

// Чиста функція без полотна: працює і в окремому потоці (Worker), і тут, якщо потоків немає.
function groundPixels(map, T, c0, r0, c1, r1, p, snow) {
  const w = Math.round((c1 - c0) * p), h = Math.round((r1 - r0) * p), out = new Uint32Array(w * h), W2 = map.W, H2 = map.H, wv = map.wv, dep = map.dep, lab = map.lab, SN = T[9], SD = T[8], WT2 = T[10], inv = 1 / p, aaB = 1.6 / p, aaW = Math.max(0.03, 1.3 / p);
  const X = c => c < 0 ? 0 : c >= W2 ? W2 - 1 : c, Y = r => r < 0 ? 0 : r >= H2 ? H2 - 1 : r, ws = new Float32Array(8);
  const bil = (a, fx, fy) => { const x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, a0 = Y(y0) * W2, a1 = Y(y0 + 1) * W2, l = X(x0), r = X(x0 + 1); return (a[a0 + l] * (1 - u) + a[a0 + r] * u) * (1 - v) + (a[a1 + l] * (1 - u) + a[a1 + r] * u) * v; };
  const thr = 1.02 - snow * 0.92;
  for (let cr = r0; cr < r1; cr++) for (let cc = c0; cc < c1; cc++) {
    const ci = Y(cr) * W2 + X(cc), kind = map.kind[ci], L0 = lab[ci], pyA = Math.round((cr - r0) * p), pyB = Math.min(h, Math.round((cr - r0 + 1) * p)), pxA = Math.round((cc - c0) * p), pxB = Math.min(w, Math.round((cc - c0 + 1) * p));
    for (let py = pyA; py < pyB; py++) {
      const fy = r0 + (py + 0.5) * inv, ty = ((fy * 64) & 511) << 9;
      if (kind === 0 && snow === 0) {                              // суцільний біом — швидкий шлях
        const tx = T[L0]; let k = 0.88 + 0.24 * nt(cc * 0.23, fy * 0.23 + 17); const dk = (0.88 + 0.24 * nt((cc + 1) * 0.23, fy * 0.23 + 17) - k) / (pxB - pxA); let o = py * w + pxA;
        for (let px = pxA; px < pxB; px++, k += dk) { const c = tx[ty + (((c0 + (px + 0.5) * inv) * 64) & 511)]; let R = (c & 255) * k, G = ((c >> 8) & 255) * k, B = ((c >> 16) & 255) * k; if (R > 255) R = 255; if (G > 255) G = 255; if (B > 255) B = 255; out[o++] = 0xff000000 | (B << 16) | (G << 8) | R; }
        continue;
      }
      for (let px = pxA; px < pxB; px++) {
        const fx = c0 + (px + 0.5) * inv, ti = ty + ((fx * 64) & 511), o = py * w + px; let v = 0, R, G, B;
        if (kind === 2) v = bil(wv, fx - 0.5 + (nt(fx * 0.5 + 40, fy * 0.5) - 0.5) * 0.7, fy - 0.5 + (nt(fx * 0.5, fy * 0.5 + 80) - 0.5) * 0.7) + (nt(fx * 1.7 + 5, fy * 1.7) - 0.5) * 0.30 + (nt(fx * 6, fy * 6 + 9) - 0.5) * 0.07;
        const mw = v <= 0 ? 0 : Math.max(0, Math.min(1, (v - 0.5) / aaW + 0.5));
        if (mw < 1) {                                               // суша
          let l1 = L0, l2 = -1, d12 = 1;
          if (kind) {
            const sx = fx - 0.5 + (nt(fx * 1.1, fy * 1.1 + 31) - 0.5) * 0.9 + (nt(fx * 4.2 + 3, fy * 4.2) - 0.5) * 0.28, sy = fy - 0.5 + (nt(fx * 1.1 + 57, fy * 1.1) - 0.5) * 0.9 + (nt(fx * 4.2, fy * 4.2 + 71) - 0.5) * 0.28;
            const x0 = Math.floor(sx), y0 = Math.floor(sy), u = sx - x0, q = sy - y0, a0 = Y(y0) * W2, a1 = Y(y0 + 1) * W2, l = X(x0), r = X(x0 + 1), A = lab[a0 + l], Bb = lab[a0 + r], C = lab[a1 + l], D = lab[a1 + r];
            if (A === Bb && C === D && A === C) l1 = A; else { ws.fill(0); ws[A] += (1 - u) * (1 - q); ws[Bb] += u * (1 - q); ws[C] += (1 - u) * q; ws[D] += u * q; let b1 = -1, b2 = -1; for (let k = 0; k < 8; k++) { const e = ws[k]; if (e > b1) { b2 = b1; l2 = l1; b1 = e; l1 = k; } else if (e > b2) { b2 = e; l2 = k; } } if (b2 <= 0) l2 = -1; else d12 = b1 - b2; }
          }
          const c = T[l1][ti]; R = c & 255; G = (c >> 8) & 255; B = (c >> 16) & 255; let k = 0.88 + 0.24 * nt(fx * 0.23, fy * 0.23 + 17);
          if (l2 >= 0) {
            if (LAB_PR[l2] > LAB_PR[l1] && d12 < 0.26) k *= 0.70 + 0.30 * Math.min(1, Math.max(0, d12 - aaB) / 0.24);       // тінь від вищого краю
            if (d12 < aaB) { const m = 0.5 - 0.5 * d12 / aaB, c2 = T[l2][ti]; R += ((c2 & 255) - R) * m; G += (((c2 >> 8) & 255) - G) * m; B += (((c2 >> 16) & 255) - B) * m; }
          }
          R *= k; G *= k; B *= k;
          if (v > 0.2 && l1 !== 7) {                                // пісок і мокра смуга
            const m = Math.min(1, Math.max(0, (v - 0.27) / 0.05)); if (m > 0) { const c2 = SD[ti], wet = 1 - 0.34 * Math.min(1, Math.max(0, (v - 0.41) / 0.035)); R += ((c2 & 255) * wet - R) * m; G += (((c2 >> 8) & 255) * wet - G) * m; B += (((c2 >> 16) & 255) * wet - B) * m; } else { const e = 1 - 0.22 * (v - 0.2) / 0.07; R *= e; G *= e; B *= e; }
          }
          if (snow > 0) { const n = nt(fx * 0.36 + fy * 0.2 + 11, fy * 0.36 - fx * 0.2) * 0.62 + nt(fx * 0.8 - fy * 0.6, fy * 0.8 + fx * 0.6 + 23) * 0.26 + nt(fx * 2.6 + fy * 1.4, fy * 2.6 - fx * 1.4 + 5) * 0.12, m = Math.min(1, Math.max(0, (n - thr) * 11 - (v > 0.38 ? 3 : 0))); if (m > 0) { const c2 = SN[ti], e = 0.93 + 0.07 * m; R += ((c2 & 255) * e - R) * m * 0.97; G += (((c2 >> 8) & 255) * e - G) * m * 0.97; B += (((c2 >> 16) & 255) - B) * m * 0.97; } else if (m === 0) { const s = Math.max(0, 1 - (thr - n) * 16) * 0.16; R *= 1 - s; G *= 1 - s; B *= 1 - s * 0.7; } }
        }
        if (mw > 0) {                                               // вода
          const k = Math.min(1, Math.max(0, (bil(dep, fx - 0.5, fy - 0.5) - 0.35) / 2.6)), t1 = WT2[(((fy * 52 + 3 * nt(fx, fy) * 8) & 511) << 9) + ((fx * 40) & 511)], ca = (t1 & 255) / 255, sf = ((t1 >> 8) & 255) / 255 - 0.5, t3 = WT2[(((fy * 88 + 200) & 511) << 9) + ((fx * 66 + 90) & 511)], cb = (t3 & 255) / 255;
          let r = 74 + (24 - 74) * k, gg = 172 + (92 - 172) * k, b = 190 + (150 - 190) * k; const li = (ca * (0.30 - 0.14 * k) + cb * 0.10) * 1.0; r += (215 - r) * li + sf * 26; gg += (246 - gg) * li + sf * 30; b += (252 - b) * li + sf * 24;
          let vn = 1; if (v < 1.05) vn = bil(wv, fx - 0.5 + (nt(fx * 0.5 + 40, (fy - 0.3) * 0.5) - 0.5) * 0.7, fy - 0.8 + (nt(fx * 0.5, (fy - 0.3) * 0.5 + 80) - 0.5) * 0.7) + (nt(fx * 1.7 + 5, (fy - 0.30) * 1.7) - 0.5) * 0.30 + (nt(fx * 6, (fy - 0.30) * 6 + 9) - 0.5) * 0.07;
          const e = Math.min(v, vn), fo = Math.max(0, 1 - Math.abs(e - 0.585) / 0.028) * 0.85 + Math.max(0, 1 - Math.abs(e - 0.70 - 0.05 * nt(fx * 3, fy * 3)) / 0.016) * 0.34 * (nt(fx * 2.6, fy * 2.6 + 5) > 0.42 ? 1 : 0); r += (240 - r) * fo; gg += (250 - gg) * fo; b += (252 - b) * fo;
          if (snow > 0) { const ic = Math.min(1, Math.max(0, (0.50 + snow * 0.20 + 0.16 * nt(fx * 1.6, fy * 1.6 + 3) - e) / 0.02)); if (ic > 0) { const z = 0.9 + 0.1 * sf; r += (206 * z - r) * ic * 0.92; gg += (226 * z - gg) * ic * 0.92; b += (240 * z - b) * ic * 0.92; } }
          if (vn < 0.55) { const fm = Math.min(1, (0.55 - vn) / 0.04), q = Math.min(1, Math.max(0, (v - 0.5) / 0.42)), z = 1 - 0.5 * q + (nt(fx * 9, fy * 3) - 0.5) * 0.22; r += (134 * z - r) * fm; gg += (104 * z - gg) * fm; b += (70 * z - b) * fm; }   // урвище північного берега
          if (mw < 1) { R += (r - R) * mw; G += (gg - G) * mw; B += (b - B) * mw; } else { R = r; G = gg; B = b; }
        }
        out[o] = 0xff000000 | (Math.max(0, Math.min(255, B)) << 16) | (Math.max(0, Math.min(255, G)) << 8) | Math.max(0, Math.min(255, R));
      }
    }
  }
  return out;
}
// на великому зумі рахуємо вдвічі грубіше й розтягуємо; запас у клітинку — щоб на стиках плиток не було швів
function groundSpec(c0, r0, c1, r1, p) { return p > 48 ? { c0: c0 - 1, r0: r0 - 1, c1: c1 + 1, r1: r1 + 1, p: p / 2 } : { c0, r0, c1, r1, p }; }
function blitGround(g, q, px, c0, r0, pf) {
  const w = Math.round((q.c1 - q.c0) * q.p), h = Math.round((q.r1 - q.r0) * q.p), im = new ImageData(new Uint8ClampedArray(px.buffer), w, h), m = g.getTransform();
  if (q.p === pf && Number.isInteger(m.e) && Number.isInteger(m.f)) return g.putImageData(im, m.e, m.f);      // прямо в плитку, без проміжного полотна
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d', { willReadFrequently: true }).putImageData(im, 0, 0);   // щоразу нове: спільне на iPhone підмінялось раніше, ніж домалювалось
  g.imageSmoothingEnabled = true; g.drawImage(cv, 0, 0, w, h, (q.c0 - c0) * pf, (q.r0 - r0) * pf, w * pf / q.p, h * pf / q.p); setTimeout(() => { cv.width = cv.height = 0; }, 400);
}

// ---------- окремий потік для важкої частини: гра не смикається, поки малюється карта ----------
const TW = { w: null, busy: 0, id: 0, cb: new Map(), map: null };
function startTerrainWorker() {
  try {
    const src = `const LAB_PR=${JSON.stringify(LAB_PR)};let NTAB,T,map,mid;${nt};${groundPixels};onmessage=e=>{const d=e.data;if(d.init){NTAB=d.ntab;T=d.tex;return}if(d.map){map=d.map;mid=d.mid;return}const o=d.mid===mid?groundPixels(map,T,d.q.c0,d.q.r0,d.q.c1,d.q.r1,d.q.p,d.snow):null;postMessage({id:d.id,o},o?[o.buffer]:[])}`;
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); w.onerror = () => { TW.w = null; TW.busy = 0; TW.cb.clear(); if (typeof BG !== 'undefined') BG.need = true; };
    w.onmessage = e => { const f = TW.cb.get(e.data.id); TW.cb.delete(e.data.id); TW.busy = TW.cb.size; if (f && e.data.o) f(e.data.o); }; w.postMessage({ init: 1, ntab: NTAB, tex: TR.tex }); TW.w = w;
  } catch (e) { TW.w = null; }
}
function askGround(map, q, snow, cb) {
  if (TW.map !== map) { TW.map = map; map.mid = ++TW.id; TW.w.postMessage({ mid: map.mid, map: { W: map.W, H: map.H, wv: map.wv, dep: map.dep, lab: map.lab, kind: map.kind } }); }
  const id = ++TW.id; TW.cb.set(id, cb); TW.busy = TW.cb.size; TW.w.postMessage({ id, mid: map.mid, q, snow });
}

/** Прямокутник карти (c0..c1 × r0..r1) у полотно g, p пікселів на клітинку */
function paintTerrain(g, map, c0, r0, c1, r1, p, snow, px) {   // px — земля, вже порахована в потоці
  snow = snow || 0; if (!TR.ok) { g.imageSmoothingEnabled = true; g.drawImage(map.base, c0, r0, c1 - c0, r1 - r0, 0, 0, (c1 - c0) * p, (r1 - r0) * p); return; }
  prepMap(map); propBuckets(map); const qs = groundSpec(c0, r0, c1, r1, p); blitGround(g, qs, px || groundPixels(map, TR.tex, qs.c0, qs.r0, qs.c1, qs.r1, qs.p, snow), c0, r0, p);
  const wi = snow > 0 && TR.at[1] ? 1 : 0, small = p <= 34, z = small ? 0.5 : 1, K = p / 64, dr = (n, x, y, k, f) => {
    let m = wi && TR.meta.w[n], A = small ? TR.mip[1] : TR.at[1]; if (!m) { m = TR.meta.s[n]; A = small ? TR.mip[0] : TR.at[0]; } k *= K; const dx = m[4] * k, dy = y + m[5] * k, dw = m[2] * k, dh = m[3] * k;
    if (f < 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(A, m[0] * z, m[1] * z, m[2] * z, m[3] * z, dx, dy, dw, dh); g.restore(); } else g.drawImage(A, m[0] * z, m[1] * z, m[2] * z, m[3] * z, x + dx, dy, dw, dh);
  };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (const b of map.br) {
    if (b.x1 < c0 - 2 || b.x0 > c1 + 2 || b.y1 < r0 - 2 || b.y0 > r1 + 2) continue; g.fillStyle = 'rgba(8,24,44,.34)';
    if (b.v) { const y = (b.y0 + b.y1 + 1) / 2; g.fillRect((b.x0 - c0 + 0.1) * p, (b.y1 + 1 - r0 - 0.2) * p, (b.x1 - b.x0 + 0.9) * p, p * 0.95); } else g.fillRect((b.x1 + 1 - c0 - 0.2) * p, (b.y0 - r0 + 0.2) * p, p * 0.75, (b.y1 - b.y0 + 0.7) * p);
    const n = b.v ? b.x1 - b.x0 + 1 : b.y1 - b.y0 + 1, md = ((b.v ? b.y0 + b.y1 : b.x0 + b.x1) + 1) / 2, wk = ((b.v ? b.y1 - b.y0 : b.x1 - b.x0) + 1) / 3;
    for (let k = 0; k < n; k++) { const f = k === 0 ? 0 : k === n - 1 ? 6 : 1 + (k * 2) % 5; if (b.v) dr('bridgeh' + f, (b.x0 + k + 0.5 - c0) * p, (md - r0) * p, 1, 1); else dr('bridgev' + f, (md - c0) * p, (b.y0 + k + 0.5 - r0) * p, 1, 1); }
  }
  const nx = Math.ceil(map.W / CH), L = c0 % CH === 0 && r0 % CH === 0 && c1 - c0 <= CH && r1 - r0 <= CH ? map.bk[(r0 / CH) * nx + c0 / CH] : map.props;
  for (const q of L) if (!map.clr[q.i]) dr(q.n, (q.x + 0.5 - c0) * p, (q.y + 0.62 - r0) * p, q.k, q.f);
  g.drawImage(map.mdark, c0, r0, c1 - c0, r1 - r0, 0, 0, (c1 - c0) * p, (r1 - r0) * p);
}
/** Прості кольори клітинок — поки вантажаться текстури */
function buildTerrainBase(bi, w, h, tr) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); const C = [[123, 126, 135], [97, 140, 59], [56, 95, 54], [29, 76, 70], [77, 53, 33], [97, 85, 123], [201, 160, 74]];
  for (let i = 0; i < w * h; i++) { const t = tr ? tr[i] : 0, c = t === 1 ? [46, 126, 168] : t === 2 ? [150, 118, 84] : t === 4 ? [52, 55, 68] : C[bi[i]] || C[1]; im.data[i * 4] = c[0]; im.data[i * 4 + 1] = c[1]; im.data[i * 4 + 2] = c[2]; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return cv;
}
