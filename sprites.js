// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.3 — анімовані спрайти
//  Атлас = картинка з усіма кадрами героя чи споруди (sprites/*.webp) + маска кольору команди (*.m.webp).
//  • Вантажиться лише те, що з'явилось на екрані; доти видно звичайну картинку з assets/.
//  • Фарбування в колір команди йде смужками, по кілька мілісекунд за кадр, — без ривків.
//  • Давно не потрібні атласи звільняють пам'ять.
// ============================================================
const SPV = 100;                                                      // номер у ?v= — щоб браузер не показував старі картинки з кешу
const SP = { meta: null, img: {}, tex: new Map(), work: [], used: 0, metaP: 50, budget: ((navigator.maxTouchPoints || 0) > 0 ? 26 : 90) * 1e6 };
SP.s = (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) < 620 ? 0.75 : 1;   // телефон: атлас на чверть менший — пам'яті потрібно майже вдвічі менше, а на екрані різниці не видно
const SP_TINT = { red: '#be1f27', blue: '#2b63d6', green: '#259a48', yellow: '#e3a514', neutral: '#a39d90' };
fetch('sprites/atlas.json?v=' + SPV).then(r => r.json()).then(j => { SP.meta = j; SP.metaP = j.p; }).catch(() => {});

function spImg(key) {                                               // завантаження атласу й маски
  let e = SP.img[key]; if (e) return e; e = SP.img[key] = { ok: 0, need: 1 + SP.meta.k[key].m };
  const ld = f => { const im = new Image(); im.decoding = 'async'; im.onload = () => e.ok++; im.onerror = () => { e.bad = true; }; im.src = 'sprites/' + f + '.webp?v=' + SPV; return im; };
  e.a = ld(key); if (SP.meta.k[key].m) e.m = ld(key + '.m'); return e;
}
// готовий атлас у кольорі команди або null, якщо ще не готовий
function spTex(key, team) {
  if (!SP.meta || !SP.meta.k[key]) return null; if (!SP.meta.k[key].m) team = 'any';
  const id = key + '|' + team; let t = SP.tex.get(id);
  if (!t) { const e = spImg(key); if (e.bad || e.ok < e.need) return null; const K = SP.meta.k[key]; t = { key, team, w: K.w, h: K.h, y: 0, cv: null, at: 0 }; SP.tex.set(id, t); SP.work.push(t); SP.used += K.w * K.h * SP.s * SP.s; }
  t.at = performance.now(); return t.cv;
}
let spScr = null;
function spriteWork(ms) {                                           // викликається щокадру, фарбує невеликими порціями
  const end = performance.now() + ms;
  while (SP.work.length && performance.now() < end) {
    const t = SP.work[0], e = SP.img[t.key];
    if (!t.out) { t.out = document.createElement('canvas'); t.out.width = Math.ceil(t.w * SP.s); t.out.height = Math.ceil(t.h * SP.s); t.g = t.out.getContext('2d'); t.g.imageSmoothingQuality = 'high'; }
    if (!e.m) { t.g.drawImage(e.a, 0, 0, t.w * SP.s, t.h * SP.s); t.y = t.h; }
    else {
      const H = 48, h = Math.min(H, t.h - t.y);
      if (!spScr) { const mk = () => { const c = document.createElement('canvas'); c.width = 1536; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }; spScr = [mk(), mk()]; }
      const [a, b] = spScr; a.clearRect(0, 0, 1536, H); b.clearRect(0, 0, 1536, H); a.drawImage(e.a, 0, t.y, t.w, h, 0, 0, t.w, h); b.drawImage(e.m, 0, t.y, t.w, h, 0, 0, t.w, h);
      const A = a.getImageData(0, 0, t.w, h), x = A.data, M = b.getImageData(0, 0, t.w, h).data, c = SP_TINT[t.team], r = parseInt(c.slice(1, 3), 16) / 229.5 - 1, g = parseInt(c.slice(3, 5), 16) / 229.5 - 1, l = parseInt(c.slice(5, 7), 16) / 229.5 - 1;
      for (let i = 0; i < x.length; i += 4) { const q = M[i]; if (q > 5 && x[i + 3]) { const f = q / 255; x[i] *= 1 + f * r; x[i + 1] *= 1 + f * g; x[i + 2] *= 1 + f * l; } }
      if (SP.s === 1) t.g.putImageData(A, 0, t.y); else { a.putImageData(A, 0, 0); t.g.drawImage(a.canvas, 0, 0, t.w, h, 0, t.y * SP.s, t.w * SP.s, h * SP.s); } t.y += h;
    }
    if (t.y >= t.h) { t.cv = t.out; t.out = t.g = null; SP.work.shift(); }
  }
  if (SP.used > SP.budget && !SP.work.length) {                       // пам'ять: прибираємо те, чого не було на екрані понад 20 с
    let old = null, id = null; for (const [k, t] of SP.tex) if (t.cv && (!old || t.at < old.at)) { old = t; id = k; }
    if (old && performance.now() - old.at > (SP.s < 1 ? 9000 : 20000)) { old.cv.width = 0; SP.used -= old.w * old.h * SP.s * SP.s; SP.tex.delete(id); } 
  }
}
// ряд кадрів: напрямок 0..7 (↓ ↘ → ↗ ↑ ↖ ← ↙); три останні — дзеркальні
const SP_ROW = [0, 1, 2, 3, 4, 3, 2, 1];
function spDir(ang) { return [2, 1, 0, 7, 6, 5, 4, 3][((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8]; }
/** малює кадр: (gx, gy) — точка на землі, k — екранних пікселів на піксель атласу. Повертає висоту верху над землею або 0 */
function spDraw(key, team, anim, dir, frame, gx, gy, k) {
  const cv = spTex(key, team); if (!cv) return 0; const R = SP.meta.k[key].a[anim]; if (!R) return 0; const many = R.length > 1, r = R[many ? SP_ROW[dir] : 0], n = r.length / 6, i = (((frame | 0) % n) + n) % n * 6;
  const w = r[i + 2], h = r[i + 3], ox = r[i + 4] * k, oy = r[i + 5] * k, z = SP.s, sx = r[i] * z, sy = r[i + 1] * z;
  if (many && dir > 4) { ctx.save(); ctx.translate(gx, 0); ctx.scale(-1, 1); ctx.drawImage(cv, sx, sy, w * z, h * z, ox, gy + oy, w * k, h * k); ctx.restore(); }
  else ctx.drawImage(cv, sx, sy, w * z, h * z, gx + ox, gy + oy, w * k, h * k);
  return -r[5] * k;                                                  // за першим кадром ряду, щоб смужка життя не стрибала
}
function spLen(key, anim) { const K = SP.meta && SP.meta.k[key]; return K && K.a[anim] ? K.a[anim][0].length / 6 : 1; }

// ---------- поведінка героїв ----------
// скільки «світових» одиниць моделі припадає на клітинку: менше число — більший спрайт
const SP_UNIT = { default: 1.45, commander: 1.35, shield: 1.4, axeman: 1.4, crossbow: 1.42, troll: 1.3, guardian: 1.15, scout: 1.5, ram: 1.5, catapult: 1.55 };
const SP_BLD = { default: 1.62, guild1: 1.5, guild2: 1.5, guild3: 1.5, outpost: 1.6, wall: 2, landmine: 1.8, flag: 1.5, tower: 1.55, cannon: 1.75, alchemist: 1.62, ktree: 1.02, avanpost_neutral: 1.35, avanpost_own: 1.35, gift: 1.6 };
const SP_HIT = { archer: 0.64, crossbow: 0.56, shield: 0.6, axeman: 0.58, catapult: 0.32, mage: 0.55, priest: 0.4, assassin: 0.36, bandit: 0.56, troll: 0.64, guardian: 0.66, wolf: 0.5 };   // мить удару в анімації (0..1)
const SP_STEP = { default: 0.95, scout: 1.7, assassin: 1.25, wolf: 1.1, ram: 0.9, catapult: 0.9 };                               // клітинок за один цикл ходи
/** подія «вдарив»: r — запис героя; запам'ятовуємо темп, щоб замах закінчувався саме в наступний удар */
function spHit(r, now) { if (r.hitAt && now - r.hitAt < 3500) r.gap = Math.max(350, now - r.hitAt); r.hitAt = now; }
function spStep(r, moved, dt) { r.mvT = moved > 0.012 ? 0.16 : (r.mvT || 0) - dt; r.walk = (r.walk || 0) + moved / (SP_STEP[r.t] || SP_STEP.default); }
function spAnim(r, now) {                                            // → [анімація, частка 0..1]
  const hit = SP_HIT[r.s ? 'scout' : r.t] || 0.58, T = 780;           // T — тривалість повного удару, мс
  if (r.hitAt) { const e = now - r.hitAt, gap = r.gap || 1000, L = Math.min(T, gap); if (e < L * (1 - hit)) return ['attack', hit + e / L]; const pre = gap - e; if (r.gap && !(r.mvT > 0) && pre < L * hit && pre > -140) return ['attack', Math.max(0, Math.min(hit, hit - pre / L))]; }
  if (r.mvT > 0) return ['walk', r.walk % 1];
  if (r.s && ((now / 1000 + (r.seed || 0)) % 9) < 1.6) return ['attack', ((now / 1000 + r.seed) % 9) / 1.6];   // розвідник час від часу дивиться в трубу
  return ['idle', (now / 1000 + (r.seed || 0)) % 1];
}
const corpses = [];                                                  // хто щойно загинув: падає й тане
function spDie(r, team, now) { if (corpses.length > 50) corpses.shift(); corpses.push({ x: r.x, y: r.y, t: r.s ? 'scout' : r.t, team, dir: spDir(r.ang == null ? Math.PI / 2 : r.ang), at: now }); }
// на старті матчу одразу готуємо те, що точно побачимо
function spWarm() { const go = () => { if (!SP.meta) return setTimeout(go, 300); const c = me.color || 'red'; for (const k of ['guild1', 'outpost', 'farmstead', 'drill', 'craft', 'scout', 'sword', 'archer', 'barracks', 'farm', 'lumber', 'mine', 'gift']) spTex(k, c) || SP.img[k] && (SP.warm = SP.warm || []).push(k); }; go(); }
