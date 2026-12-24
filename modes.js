// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 10.0 — режими гри, модифікатори долини, алхімія,
//  Штурм, повтор найму, точка збору, тривога, трофеї (клієнт)
// ============================================================
const GM = { mode: 'classic', mod: null, tree: null, cycle: 110, peace: 90 };
let stormMode = false, rallyMode = false, autoPick = false, alchPanel = null, alarmN = 0;

const MODE_INFO = {
  classic: ['Класика', 'Знищ ворожі гільдії й вистій останнім.', 'red_guild'],
  valley: ['Характер долини', 'Звичайний бій з однією випадковою особливістю.', 'yellow_avanpost'],
  tree: ['Дерево знань', '15 хвилин. Тримай воїнів біля Дерева й набирай очки.', 'knowledge_tree'],
};
const MOD_INFO = {
  forest: ['🌲', 'Густі ліси', 'дерева видобувається вдвічі більше, каменю на 30% менше'],
  earlywinter: ['❄', 'Рання зима', 'зима приходить на 12-й хвилині'],
  wild: ['🐺', 'Дикі землі', 'удвічі більше монстрів і нагород за них'],
  goldrush: ['💰', 'Золота лихоманка', 'золоті жили є на обох берегах'],
  longnight: ['🌙', 'Довгі ночі', 'ніч удвічі довша'],
  bigwater: ['🌊', 'Велика вода', 'бічних мостів немає, лише центральний'],
  richriver: ['🎁', 'Щедра ріка', 'дари з’являються втричі частіше'],
  longpeace: ['🕊', 'Довгий мир', 'перші 4 хвилини без війни'],
  fertile: ['🌾', 'Родючий рік', 'увесь видобуток +25%'],
  siegeage: ['🎯', 'Час облоги', 'тарани й катапульти на 30% дешевші'],
  strongwalls: ['🧱', 'Міцні мури', 'стіни й вежі вдвічі дешевші'],
  fog: ['🌫', 'Густий туман', 'усі бачать на чверть ближче'],
  midas: ['👑', 'Дотик Мідаса', 'золото в усіх безкінечне'],
};
const POT = {
  life: ['❤', 'Життя', 'армія лікується, 2 HP/с, навіть у бою', '#ff7f8e'], fury: ['🔥', 'Лють', 'армія завдає на 20% більше шкоди', '#ff9d4a'],
  stone: ['🛡', 'Камінь', 'армія отримує на 20% менше шкоди', '#b9c4d6'], wind: ['⚡', 'Вітер', 'армія рухається на 20% швидше', '#8fd8ff'],
};
function modeName(m, k) { return m === 'tree' ? 'Дерево знань' : m === 'valley' ? (MOD_INFO[k] ? MOD_INFO[k][1] : 'Характер долини') : 'Класика'; }

// ---------- вибір режиму ----------
function openModes() { document.getElementById('modesBox').classList.remove('hidden'); }
function modeCards(cur, own) { return Object.entries(MODE_INFO).map(([k, [n, d, im]]) => `<button class="mcard${cur === k ? ' on' : ''}" data-mode="${k}"${own ? '' : ' disabled'}><img src="assets/${im}.webp?v=${SPV}" alt=""><b>${n}</b><span>${d}</span></button>`).join(''); }
window.addEventListener('DOMContentLoaded', () => {
  const b = document.getElementById('modesBox'); b.querySelector('.mcards').innerHTML = modeCards();
  b.querySelectorAll('[data-mode]').forEach(x => { x.disabled = false; x.onclick = () => { b.classList.add('hidden'); quickMatch(x.dataset.mode); }; });
  document.getElementById('modesClose').onclick = () => b.classList.add('hidden');
});
// у кімнаті: господар обирає режим і особливість, решта бачить
let lobbyModeSig = '';
function renderLobbyMode(d) {
  const c = document.getElementById('cfgToggles'); if (!c) return; const own = d.host === socket.id && !d.quick, sig = [d.mode, d.mod, d.modPick, own, d.quick].join('|'); if (c.firstChild && sig === lobbyModeSig) return; lobbyModeSig = sig;
  if (d.quick) { c.innerHTML = `<div class="cardttl">Режим</div><div class="modcard"><span class="mi">${d.mode === 'tree' ? '🌳' : d.mode === 'valley' ? '❓' : '⚔'}</span><div><b>${MODE_INFO[d.mode][0]}</b><small>${d.mode === 'valley' ? 'Яка саме особливість — дізнаєшся на старті' : MODE_INFO[d.mode][1]}</small></div></div>`; return; }
  const M = MOD_INFO[d.mod]; let h = `<div class="cardttl">Режим</div><div class="mseg">` + Object.entries(MODE_INFO).map(([k, [n]]) => `<button class="${d.mode === k ? 'on' : ''}" data-mode="${k}" aria-pressed="${d.mode === k}"${own ? '' : ' disabled'}>${n}</button>`).join('') + '</div>';
  if (d.mode === 'valley' && M) {
    h += `<div class="modcard"><span class="mi">${M[0]}</span><div><b>${M[1]}</b><small>${M[2]}</small></div>${own ? '<button class="btn second sm" data-re>🔄 Інша</button>' : ''}</div>`;
    if (own) h += `<select class="mselect" aria-label="Особливість долини">${Object.entries(MOD_INFO).map(([k, [, n]]) => `<option value="${k}"${d.mod === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  } else h += `<p class="hint l">${MODE_INFO[d.mode || 'classic'][1]}</p>`;
  c.innerHTML = h; if (!own) return; const go = (mode, mod) => { sfx('select'); socket.emit('setMode', { mode, mod }); };
  c.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => go(b.dataset.mode)); const sl = c.querySelector('.mselect'); if (sl) sl.onchange = () => go('valley', sl.value); const r = c.querySelector('[data-re]'); if (r) r.onclick = () => go('valley');
}

// ---------- старт і кінець матчу ----------
function setGameMode(d) {
  GM.mode = d.mode || 'classic'; GM.mod = d.mod || null; GM.tree = d.tree || null; GM.cycle = d.cycle || 110; GM.peace = d.peace || 90; stormMode = rallyMode = autoPick = false; alarmN = 0; scoreSig = '';
  MUS_WAR_START = Math.max(90, GM.peace); MUS_PEACE_END = MUS_WAR_START - 7; document.body.classList.toggle('treemode', !!GM.tree); const s = document.getElementById('scorebar'); if (s) s.classList.toggle('hidden', !GM.tree);
}
function modesReset() { stormMode = rallyMode = autoPick = false; GM.tree = null; GM.mode = 'classic'; GM.mod = null; document.body.classList.remove('treemode'); for (const id of ['scorebar', 'alarmBtn']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); } }
function startText() {
  if (GM.mode === 'tree') return '🌳 Дерево знань: 15 хвилин. Веди воїнів у коло біля Дерева й набирай очки';
  if (GM.mod) return `${MOD_INFO[GM.mod][0]} ${MOD_INFO[GM.mod][1]} · ${MOD_INFO[GM.mod][2]}`; return null;
}

// ---------- щотік ----------
let scoreSig = '';
function modesTick() {
  const M = st.me; if (!M) return;
  if (st.tree) {
    const s = document.getElementById('scorebar'), L = st.tree.s.slice().sort((a, b) => b[1] - a[1]), sig = JSON.stringify([L, st.tree.l, st.tree.x]);
    if (sig !== scoreSig) { scoreSig = sig; s.innerHTML = `<b class="tl">⏱ ${fmtTime(st.tree.l)}${st.tree.x > 1 ? `<em>×${st.tree.x}</em>` : ''}</b>` + L.map(([o, v, n]) => `<span class="${o === me.index ? 'me' : ''}" style="--tc:${COL[IDX[o]]}"><i></i><b>${nf(v)}</b><small>👥${Math.min(20, n)}${n > 20 ? '+' : ''}</small></span>`).join(''); s.classList.remove('hidden'); }
  }
  const a = document.getElementById('alarmBtn'), on = !!M.alarm; if (a.classList.contains('hidden') === on) a.classList.toggle('hidden', !on);
  if (on && M.alarm.n !== alarmN) { alarmN = M.alarm.n; sfx('alarm'); }
  if (alchPanel && !alchPanel.classList.contains('hidden')) renderAlch();
}
window.addEventListener('DOMContentLoaded', () => tapBtn(document.getElementById('alarmBtn'), () => { const a = st && st.me && st.me.alarm; if (!a) return; if (mapOverview) fitWholeMap(); camX = innerWidth / 2 - (a.x + 0.5) * CELL; camY = innerHeight / 2 - (a.y + 0.5) * CELL; sfx('select'); }));

// ---------- найм: повтор і точка збору ----------
function hireTools(M) {
  const n = M.auto && (UNIT_INFO.find(q => q[0] === M.auto) || [0, ''])[1];
  return `<div class="htools"><button data-ht="auto" class="${M.auto || autoPick ? 'on' : ''}">🔄 ${M.auto ? `Повтор: <b>${n}</b> ✕` : autoPick ? 'Обери воїна…' : 'Повторювати найм'}</button><button data-ht="rally" class="${M.rally ? 'on' : ''}">🚩 ${M.rally ? 'Точка збору: є ✕' : 'Точка збору'}</button></div>`;
}
function hireToolsBind() {
  el.unitMenu.querySelectorAll('[data-ht]').forEach(b => tapBtn(b, () => {
    if (b.dataset.ht === 'rally') { if (st.me.rally) { socket.emit('command', { type: 'rally' }); banner('🚩 Точку збору прибрано'); } else startRally(); return; }
    if (st.me.auto) { socket.emit('command', { type: 'auto' }); autoPick = false; banner('🔄 Повтор найму вимкнено'); } else autoPick = !autoPick; sfx('select'); menuSig.unit = ''; refreshUnitMenu();
  }));
}
function setAuto(k) {
  const q = UNIT_INFO.find(x => x[0] === k), M = st.me; if (k === 'commander') { banner('Командир може бути лише один'); return; } if ((q[2] === 'plac' ? M.plac : M.zod) < q[3] || (SIEGE[k] && !M.workshop)) { banner('Цього воїна ще не відкрито'); return; }
  autoPick = false; socket.emit('command', { type: 'auto', unit: k }); sfx('build'); banner('🔄 Казарми самі наймають: ' + q[1]);
}
function startRally() { closeMenus(); closePanels(); rallyMode = true; ctxSig = '?'; refreshCtx(); sfx('select'); }
function rallyTap(x, y) { rallyMode = false; ctxSig = '?'; socket.emit('command', { type: 'rally', x, y }); pingMark(x, y, '#ffdd7a'); banner('🚩 Нові воїни йтимуть сюди самі'); refreshCtx(); }
function drawRally(now) {
  const M = st.me; if (!M) return; if (M.rally && (sel.building != null || isOpen(el.unitMenu) || rallyMode)) flagMark(M.rally.x, M.rally.y, COL[me.color], now);
  if (M.storm) flagMark(M.storm.x, M.storm.y, '#ffb14a', now);
}
function flagMark(cx, cy, c, now) {
  const x = cx * CELL + CELL / 2, y = cy * CELL + CELL * 0.6, w = Math.sin(now / 260) * CELL * 0.05; ctx.lineWidth = Math.max(2, CELL * 0.07); ctx.strokeStyle = c; ctx.setLineDash([CELL * 0.22, CELL * 0.16]); ctx.lineDashOffset = -now / 60; ctx.beginPath(); ctx.ellipse(x, y, CELL * 0.8, CELL * 0.5, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#2e1c10'; ctx.lineWidth = Math.max(2, CELL * 0.09); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - CELL * 1.25); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - CELL * 1.25); ctx.quadraticCurveTo(x + CELL * 0.35, y - CELL * 1.3 + w, x + CELL * 0.68, y - CELL * 1.02 + w); ctx.quadraticCurveTo(x + CELL * 0.3, y - CELL * 0.92 - w, x, y - CELL * 0.78); ctx.fill();
}

// ---------- Штурм ----------
function stormTap(x, y) {
  const ok = b => b.o !== me.index && b.t !== 'landmine' && !b.con && !(GM.tree && (b.t === 'outpost' || b.t === 'guild')); let b = null, bd = 3.2; for (const q of st.buildings) { if (!ok(q)) continue; const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; b = q; } }
  if (!b && GM.tree && Math.hypot(GM.tree.x - x, GM.tree.y - y) <= 6) b = { x: GM.tree.x, y: GM.tree.y };
  if (!b) { banner('🚫 Тапни ворожу споруду, яку видно'); sfx('deny'); return; } stormMode = false; ctxSig = '?';
  socket.emit('command', { type: 'storm', ids: [...sel.units], x: b.x, y: b.y }); pingMark(b.x, b.y, '#ff6b6b'); banner('⚔ Штурм: військо збереться поруч, дочекається облоги й ударить разом'); sfx('build'); refreshCtx();
}

// ---------- алхімія ----------
let alchAt = -1e9;      // вікно щойно відкрилось під пальцем — той самий дотик зілля не варить
function openAlch() { alchAt = performance.now(); ensurePanels(); closeMenus(); closePanels(); alchPanel._h = ''; alchPanel.classList.remove('hidden'); renderAlch(); syncDock(); }
function renderAlch() {
  const M = st.me, P = M.potion, C = { food: 15, gold: 10 }, busy = !!P || M.brewCd > 0, can = !busy && M.alch && canAfford(C);
  const sig = [P ? P.k : '', busy, can, M.alch, GM.mod].join('|'), txt = !M.alch ? 'Дім алхіміка зруйновано.' : P ? `${POT[P.k][1]} діє ще ${fmtTime(P.l)}` : M.brewCd > 0 ? 'Котел холоне: ' + fmtTime(M.brewCd) : 'Обери зілля. Воно одразу подіє на всю армію на 2 хвилини.';
  if (alchPanel._h === sig) { const t = alchPanel.querySelector('[data-t]'); if (t && t.textContent !== txt) t.textContent = txt; return; } alchPanel._h = sig;
  alchPanel.innerHTML = `<div class="pnhead">🧪 Дім алхіміка<button class="pnx" data-x aria-label="Закрити">✕</button></div><div class="pnsub" data-t>${txt}</div><div class="pots">` + Object.entries(POT).map(([k, [i, n, d, c]]) => `<button class="pot${P && P.k === k ? ' on' : ''}" data-p="${k}" style="--pc:${c}"${can ? '' : ' disabled'}><img src="assets/potion_${k}.webp?v=${SPV}" alt=""><span><strong>${n}</strong><small>${d}</small></span></button>`).join('') + `</div><div class="arnext">Ціна: ${costStr(C)}</div>`;
  alchPanel.querySelector('[data-x]').onclick = () => { alchPanel.classList.add('hidden'); syncDock(); };
  alchPanel.querySelectorAll('[data-p]').forEach(b => tapBtn(b, () => { if (b.disabled || performance.now() - alchAt < 500) return; socket.emit('command', { type: 'brew', k: b.dataset.p }); sfx('build'); banner('🧪 ' + POT[b.dataset.p][1] + ' · ' + POT[b.dataset.p][2]); }));
}

// ---------- трофеї: ціна знищеної споруди злітає над руїнами ----------
function lootFx(f) { effects.push({ loot: ['wood', 'stone', 'food', 'gold'].filter(k => f.r[k]).map(k => [k, f.r[k]]), x: f.x, y: f.y, t: 0, d: 1.9 }); sfx('build'); }
function drawLoot(e) {
  const x = e.x * CELL + CELL / 2, y = e.y * CELL - CELL * (0.2 + e.t * 0.7), s = Math.max(13, CELL * 0.5), n = e.loot.length, w = s * 2.5; ctx.save(); ctx.globalAlpha = Math.min(1, (e.d - e.t) * 1.6); ctx.font = '800 ' + Math.round(s * 0.9) + 'px Rubik, system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  e.loot.forEach(([k, v], i) => { const px = x - n * w / 2 + i * w, im = CUR[k]; if (im && im.complete && im.naturalWidth) ctx.drawImage(im, px, y - s / 2, s, s); ctx.lineWidth = 3; ctx.strokeStyle = '#0d1017'; ctx.strokeText('+' + v, px + s * 1.05, y); ctx.fillStyle = '#ffe39a'; ctx.fillText('+' + v, px + s * 1.05, y); }); ctx.restore(); ctx.textBaseline = 'alphabetic';
}

// ---------- Дерево знань на карті ----------
function drawTreeZone(now) {
  const T = GM.tree, x = T.x * CELL + CELL / 2, y = T.y * CELL + CELL / 2, R = CELL * 6; if (x + camX < -R || y + camY < -R || x + camX > innerWidth + R || y + camY > innerHeight + R) return;
  const lead = st.tree && st.tree.s.slice().sort((a, b) => b[2] - a[2])[0], c = lead && lead[2] > 0 ? COL[IDX[lead[0]]] : '#8fe3ff'; ctx.fillStyle = c + '16'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); ctx.strokeStyle = c + 'cc'; ctx.lineWidth = Math.max(2, CELL * 0.08); ctx.setLineDash([CELL * 0.5, CELL * 0.3]); ctx.lineDashOffset = -now / 70; ctx.stroke(); ctx.setLineDash([]);
}
let treeA = 1;
function drawTree(now) {
  const T = GM.tree, x = T.x * CELL + CELL / 2, y = T.y * CELL + CELL * 1.75; if (x + camX < -CELL * 4 || x + camX > innerWidth + CELL * 4 || y + camY < -CELL * 2 || y + camY > innerHeight + CELL * 6) return;
  let hid = false; for (const id in renderU) { const u = renderU[id]; if (Math.abs(u.x - T.x) < 2.3 && u.y < T.y + 0.2 && u.y > T.y - 2.4) { hid = true; break; } } treeA += ((hid ? 0.62 : 1) - treeA) * 0.12;      // хтось за кроною — Дерево прозоріє
  ctx.globalAlpha = treeA; if (!spDraw('ktree', 'any', 'idle', 0, now / 130, x, y, CELL / SP_BLD.ktree / SP.metaP)) { const im = treeImg || (treeImg = Object.assign(new Image(), { src: 'assets/knowledge_tree.webp?v=' + SPV })); if (im.complete && im.naturalWidth) ctx.drawImage(im, x - CELL * 2.3, y - CELL * 4.4, CELL * 4.6, CELL * 4.6 * im.naturalHeight / im.naturalWidth); } ctx.globalAlpha = 1;
}
let treeImg = null;

// ---------- «Інформація»: вкладка «Режими» ----------
function infoModes() {
  return '<div class="minfo">' + Object.entries(MODE_INFO).map(([, [n, d, im]]) => `<div><img src="assets/${im}.webp?v=${SPV}" alt=""><b>${n}</b><p>${d}</p></div>`).join('') + '</div><h3>Дерево знань: правила</h3><ul class="rules">'
    + ['Кожен воїн у колі щосекунди приносить очки: звичайний 10, елітний 13, облога 15.', 'Рахуються до 20 воїнів гравця. Якщо їх більше, гра бере найцінніших.', 'Що ближче кінець, то дорожче коло: від 5-ї хвилини очки ×2, від 10-ї ×3.', 'Відстаєш від першого на 10 000 очок — наймаєш швидше й береш із кола більше золота. Що більше відставання, то сильніша допомога.', 'Поки в колі є хоч один твій воїн, маєш +0,5 золота за секунду.', 'Застави й гільдії знищити не можна. Стін немає.', 'Біля Дерева можна ставити вежі, але лише поруч зі своїм прапором.', 'Слава йде в 1,5 раза швидше. Перк «Великий мур» тут зміцнює вежі.', 'Очки й час видно всім. На 15-й хвилині перемагає той, у кого очок більше.'].map(t => `<li>${t}</li>`).join('')
    + '</ul><h3>Особливості долини</h3><div class="modl">' + Object.values(MOD_INFO).map(([i, n, d]) => `<div><span>${i}</span><b>${n}</b><p>${d}</p></div>`).join('') + '</div><h3>Зілля</h3><div class="modl">' + Object.values(POT).map(([i, n, d]) => `<div><span>${i}</span><b>${n}</b><p>${d}</p></div>`).join('') + '</div><p class="hint l">Зілля діє 2 хвилини. Наступне можна варити через хвилину після закінчення.</p>';
}
