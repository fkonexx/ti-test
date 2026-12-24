// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 10.2 — клієнт (логіка, інтерфейс, мережа)
//  Рендер світу (біоми, туман, мінімапа) — у render.js
// ============================================================
const GAME_VERSION = '10.2';
const socket = io();
const me = { index: -1, color: null, host: false, id: null, debug: false };
let gameKind = 'multi', roomPublic = true, roomsTimer = null, quickPending = false, quickTimer = null;
function quickMatch(mode) { quickMode = mode || quickMode; quickPending = true; banner2('🔎 Шукаємо суперників…'); socket.emit('listRooms'); clearTimeout(quickTimer); quickTimer = setTimeout(() => { if (quickPending) { quickPending = false; socket.emit('createRoom', { name: profile ? profile.nickname : 'Гість', isPublic: true, quick: true, mode: quickMode }); } }, 3000); }
let quickMode = 'classic';
let activeGame = null, pendingRejoin = null, chatMsgs = [];
try { activeGame = JSON.parse(localStorage.getItem('fe_active') || 'null'); } catch (e) {}
function persistActive() { try { activeGame ? localStorage.setItem('fe_active', JSON.stringify(activeGame)) : localStorage.removeItem('fe_active'); } catch (e) {} updateResumeBtn(); }
function updateResumeBtn() { const b = document.getElementById('resumeGameBtn'); if (b) b.style.display = activeGame ? 'flex' : 'none'; }
function show(name) {
  el.auth.classList.add('hidden'); el.menu.classList.add('hidden'); el.lobby.classList.add('hidden'); el.game.classList.add('hidden'); el[name].classList.remove('hidden');
  if (name !== 'menu') { const f = document.getElementById('friendsBox'); if (f) f.classList.add('hidden'); }
  document.body.classList.toggle('ingame', name === 'game');
}
// ---------- режими (будівництво / наказ) — жовта плашка зверху з кнопкою «Скасувати» ----------
function modes() {
  const mb = document.getElementById('modebar'), mt = document.getElementById('modeText');
  let txt = '';
  if (buildMode) txt = '🏗 ' + BNAME[buildMode] + ' → тапни зелене';
  else if (attackMode) txt = (orderMode === 'defense' ? '🛡 Тримати' : '⚔ Атака') + ' → тапни точку';
  if (mb) { mb.classList.toggle('hidden', !txt); if (mt) mt.textContent = txt; }
  document.body.classList.toggle('hasmode', !!txt);
  syncDock();
}
function cancelMode() { buildMode = null; buildable = null; attackMode = false; modes(); sfx('select'); }
function banner(t) { el.banner.textContent = t; el.banner.classList.remove('hidden'); el.banner.style.animation = 'none'; void el.banner.offsetWidth; el.banner.style.animation = ''; clearTimeout(bannerTimer); bannerTimer = setTimeout(hideBanner, 2600); }
function hideBanner() { el.banner.classList.add('hidden'); }
function isOpen(e) { return !!e && !e.classList.contains('hidden'); }
function syncDock() {
  const set = (id, on) => { const b = document.getElementById(id); if (b) b.classList.toggle('on', !!on); };
  set('buildBtn', isOpen(el.buildMenu) || !!buildMode);
  set('armyBtn', isOpen(el.unitMenu));
  set('scoutBtn', sel.scout);
  set('techBtn', isOpen(el.techPanel));
  const any = [el.unitMenu, el.buildMenu, el.techPanel, orderMenu, groupMenu, el.gameMenu].some(isOpen);
  document.body.classList.toggle('sheetopen', any);
}
function toggle(which) { const u = which === 'unit'; const su = u && el.unitMenu.classList.contains('hidden'); const sb = !u && el.buildMenu.classList.contains('hidden'); closeMenus(); closePanels(); if (su) { menuSig.unit = ''; refreshUnitMenu(); el.unitMenu.classList.remove('hidden'); } if (sb) { menuSig.build = ''; refreshBuildMenu(); el.buildMenu.classList.remove('hidden'); } syncDock(); }
function closeMenus() { el.unitMenu.classList.add('hidden'); el.buildMenu.classList.add('hidden'); el.techPanel && el.techPanel.classList.add('hidden'); el.gameMenu && el.gameMenu.classList.add('hidden'); syncDock(); }

// ---------- картки найму / будівництва з картинками ----------
const UDESC = { sword: 'ближній бій', archer: 'стріляє здалеку', shield: 'приймає постріли веж', axeman: 'ламає споруди', crossbow: 'сильна, до 7 штук', mage: 'магія по площі', spear: 'міцна піхота', priest: 'лікує своїх', assassin: 'дуже швидкий', catapult: '×2,5 по спорудах, по площі', ram: '×2,5 лише по спорудах', commander: '+25% шкоди поруч' };
const BDESC = { farm: '🍞 їжа', lumber: '🌲 дерево', mine: '⛏ камінь / 💰 на Золотій косі', storage: '+100 до кожного ресурсу', barracks: 'найм · +7 до армії', wall: 'ворог не пройде', market: 'обмін 3:1, лише вдень', tower: 'стріляє сама', cannon: 'сильна, по площі', workshop: 'для облоги', alchemist: 'зілля для всієї армії', landmine: 'невидима пастка' };
const menuSig = { unit: '', build: '' };
function sprSrc(type) { const im = SPR[me.color || 'red'] && SPR[me.color || 'red'][type]; return im && im.complete && im.naturalWidth ? im.src : null; }
function cardImg(type, emo) { const s = sprSrc(type); return s ? `<img class="cimg" src="${s}" alt="">` : `<span class="cemo">${emo || '❔'}</span>`; }
function costTags(c) { const r = st && st.me ? st.me.res : {}; const out = []; for (const k of ['wood', 'stone', 'food', 'gold']) if (c[k]) out.push(`<i data-k="${k}" data-n="${c[k]}" class="${(r[k] || 0) < c[k] ? 'lack' : ''}">${curIcon(k, RES_EMO[k])}${c[k]}</i>`); return out.join(''); }
// ресурси змінюються щотіку — оновлюємо лише класи, а не всю розмітку (інакше тап «губиться»)
function refreshAfford(root) {
  if (!root || !st || !st.me) return; const r = st.me.res;
  root.querySelectorAll('.ccard').forEach(card => {
    let poor = false;
    card.querySelectorAll('.cc i[data-k]').forEach(i => { const lack = (r[i.dataset.k] || 0) < +i.dataset.n; if (lack) poor = true; if (i.classList.contains('lack') !== lack) i.classList.toggle('lack', lack); });
    if (!card.classList.contains('locked') && card.classList.contains('poor') !== poor) card.classList.toggle('poor', poor);
  });
}
function refreshUnitMenu() {
  if (!st || !st.me) return;
  const M = st.me, hasBar = st.buildings.some(b => b.o === me.index && b.t === 'barracks');
  const sig = [M.plac, M.zod, hasBar, M.army, M.cap2, M.workshop, M.hasCommander, M.xbows, M.auto, autoPick, st.me.rally ? 1 : 0, me.color, JSON.stringify(M.costs.u)].join('|');
  if (sig === menuSig.unit) { refreshAfford(el.unitMenu); return; } menuSig.unit = sig;
  const full = M.army >= M.cap2;
  let h = `<div class="sheethead"><b>⚔ Найм воїнів</b><span class="pill">Армія ${M.army}/${M.cap2}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`;
  if (hasBar) h += hireTools(M);
  if (!hasBar) h += `<div class="sheethint">🏚 Спершу збудуй <b>Казарму</b> («Будувати»). Кожна казарма дає +7 місць в армії.</div>`;
  else if (full) h += `<div class="sheethint">Армія заповнена — збудуй ще одну казарму, щоб наймати більше.</div>`;
  else if (autoPick) h += '<div class="sheethint">🔄 Обери воїна: казарми найматимуть його самі, поки є ресурси й місце.</div>';
  else h += `<div class="sheethint">Стандартні — за їжу, елітні — за золото, облога — у Майстерні. Нових воїнів відкриває <b>Плац</b>.</div>`;
  h += '<div class="cards">' + UNIT_INFO.map(([k, n, what, req]) => {
    const lv = what === 'plac' ? M.plac : M.zod; let locked = lv < req, lock = '';
    if (locked) lock = '🔒 ' + (what === 'plac' ? 'Плац ' : 'Зодчівня ') + req;
    else if (SIEGE[k] && !M.workshop) { locked = true; lock = '🔒 Майстерня'; }
    else if (k === 'commander' && M.hasCommander) { locked = true; lock = 'вже є'; }
    else if (k === 'crossbow' && M.xbows >= 7) { locked = true; lock = 'макс. 7'; }
    const c = uCost(k), poor = !locked && !canAfford(c);
    const tag = UCLS[k] === 'elite' ? '<em class="ctag el">еліта</em>' : UCLS[k] === 'siege' ? '<em class="ctag sg">облога</em>' : '';
    return `<button class="ccard${locked ? ' locked' : ''}${poor ? ' poor' : ''}" data-u="${k}">${tag}${M.auto === k ? '<em class="ctag rp">🔄</em>' : ''}${cardImg(k)}<span class="cn">${n}</span><span class="cr">${UDESC[k] || ''}</span>${locked ? `<span class="lock">${lock}</span>` : `<span class="cc">${costTags(c)}</span>`}</button>`;
  }).join('') + '</div>';
  el.unitMenu.innerHTML = h;
  el.unitMenu.querySelectorAll('[data-u]').forEach(b => b.onclick = () => autoPick ? setAuto(b.dataset.u) : produce(b.dataset.u)); hireToolsBind();
  el.unitMenu.querySelector('[data-close]').onclick = () => { el.unitMenu.classList.add('hidden'); syncDock(); };
}
function refreshBuildMenu() {
  if (!st || !st.me) return;
  const M = st.me, lvl = M.zod;
  const sig = [lvl, JSON.stringify(M.counts), M.flagCap, M.flagsTotal, me.color, JSON.stringify(M.costs.b)].join('|');
  if (sig === menuSig.build) { refreshAfford(el.buildMenu); return; } menuSig.build = sig;
  let h = `<div class="sheethead"><b>🏗 Будівництво</b><span class="pill">Зодчівня ${lvl}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`
    + `<div class="sheethint">Обери споруду, потім тапни зелену клітинку біля гільдії чи прапора. Нові споруди відкриває <b>Зодчівня</b>.</div><div class="cards">`;
  const lost = REBUILD.filter(([k]) => !M.counts[k]);
  h += lost.map(([k, n]) => { const c = bCost(k), poor = !canAfford(c); return `<button class="ccard rebuild${poor ? ' poor' : ''}" data-b="${k}">${bIcon(k)}<span class="cn">${n}</span><span class="cr">відбудувати</span><span class="cc">безкоштовно · 60 с</span></button>`; }).join('');
  h += BUILD_INFO.map(([k, n, req]) => {
    const c = bCost(k); let locked = lvl < req, lock = locked ? '🔒 Зодчівня ' + req : '';
    if (!locked && k === 'workshop' && M.counts.workshop >= 1) { locked = true; lock = 'вже є'; }
    if (!locked && (k === 'market' || k === 'alchemist') && M.counts[k] >= 1) { locked = true; lock = 'вже є'; }
    if (k === 'wall' && GM.mode === 'tree') { locked = true; lock = 'не в цьому режимі'; }
    if (!locked && k === 'storage' && M.counts.storage >= 5) { locked = true; lock = 'макс. 5'; }
    const poor = !locked && !canAfford(c);
    return `<button class="ccard${locked ? ' locked' : ''}${poor ? ' poor' : ''}" data-b="${k}"${locked ? ' disabled' : ''}>${bIcon(k)}<span class="cn">${n}</span><span class="cr">${BDESC[k] || ''}</span>${locked ? `<span class="lock">${lock}</span>` : `<span class="cc">${costTags(c)}</span>`}</button>`;
  }).join('');
  if (M.flagCap > 0) { const dis = M.flagsTotal >= M.flagCap; h += `<button class="ccard flagbuy${dis ? ' locked' : ''}" data-flag="1"${dis ? ' disabled' : ''}>${cardImg('flag')}<span class="cn">Прапор</span><span class="cr">ставить розвідник · ${M.flagsTotal}/${M.flagCap}</span><span class="cc">${costTags(bCost('flag'))}</span></button>`; }
  else h += `<button class="ccard locked" disabled>${cardImg('flag')}<span class="cn">Прапор</span><span class="cr">нова зона будівництва</span><span class="lock">🔒 Дозор 2</span></button>`;
  h += '</div>';
  el.buildMenu.innerHTML = h;
  el.buildMenu.querySelectorAll('[data-b],[data-flag]').forEach(b => b.onclick = () => {
    if (b.dataset.flag) { buyFlag(); closeMenus(); return; }
    const k = b.dataset.b; if (!canAfford(bCost(k))) { banner('🚫 ' + costLackMsg(bCost(k))); sfx('deny'); return; }
    buildMode = k; attackMode = false; closeMenus(); computeBuildable(); modes();
  });
  el.buildMenu.querySelector('[data-close]').onclick = () => { el.buildMenu.classList.add('hidden'); syncDock(); };
}
function bIcon(k) { if (k === 'wall' && !sprSrc(k)) return '<span class="cemo">🧱</span>'; if (BEMO[k] && !sprSrc(k)) return `<span class="cemo">${BEMO[k]}</span>`; return cardImg(k, BEMO[k]); }
function updateArmyBtn() {
  const b = document.getElementById('armyBadge'); if (!b || !st || !st.me) return;
  const t = st.me.army + '/' + st.me.cap2; if (b.textContent !== t) b.textContent = t; b.classList.toggle('full', st.me.cap2 > 0 && st.me.army >= st.me.cap2);
  const tb = document.getElementById('techBadge'); if (tb) { const q = st.me.quests; const can = st.me.tier >= 0 || (!q.active && q.cards.length > 0); tb.classList.toggle('hidden', !can); }
}

// ---------- контекстні дії над нижньою панеллю ----------
let ctxSig = '';
function refreshCtx() {
  if (!el.ctxbar || !st) return; const btns = [];
  if (abilityMode) btns.push('<span class="ctxinfo wide">🪨 Каменепад: тапни ворожі споруди, які бачиш</span><button class="ctxb" data-a="abCancel">✕ Скасувати</button>');
  else if (stormMode) btns.push(`<span class="ctxinfo wide">⚔ ${GM.tree ? 'Штурм: тапни Дерево або ворожу споруду' : 'Штурм: тапни ворожу споруду'}</span><button class="ctxb" data-a="stCancel">✕ Скасувати</button>`);
  else if (rallyMode) btns.push('<span class="ctxinfo wide">🚩 Тапни місце, куди йтимуть нові воїни</span><button class="ctxb" data-a="stCancel">✕ Скасувати</button>');
  else if (sel.scout) { btns.push(`<button class="ctxb${st.me && st.me.scoutAuto ? ' hot' : ''}" data-a="scoutAuto">🎁 ${st.me && st.me.scoutAuto ? 'Збирає дари сам' : 'Збирати дари самому'}</button>`); if (st.me && st.me.flags > 0) btns.push(`<button class="ctxb hot" data-a="placeFlag">🚩 Поставити прапор (${st.me.flags})</button>`); else if (st.me && st.me.flagCap > st.me.flagsTotal) btns.push('<button class="ctxb" data-a="buyFlag">🚩 Купити прапор</button>'); }
  else if (sel.units.size) {
    btns.push('<button class="ctxb act storm" data-a="storm"><b>⚔</b>Штурм</button>');
    btns.push('<button class="ctxb act" data-a="stop"><b>🛡</b>Стояти</button>');
    btns.push('<button class="ctxb act" data-a="home"><b>🏠</b>Додому</button>');
    btns.push(`<button class="ctxb act${squadAssign ? ' hot' : ''}" data-a="group"><b>💾</b>У групу</button>`);
    btns.push('<button class="ctxb act" data-a="clearSel"><b>✕</b>Зняти</button>');
  }
  if (sel.building != null) { const b = st.buildings.find(x => x.i === sel.building); if (b) {
    let info = `${b.o === me.index ? '' : (CNAME[IDX[b.o]] + ' · ')}${BNAME[b.t] || 'Споруда'} · ❤ ${b.h}/${b.m}`;
    if (b.rk && b.o === me.index) info += ` · ${RES_EMO[b.rk]} ${b.rt}/хв`;
    if (b.t === 'guild' && b.pr) info += ' · 🛡 під захистом Застави';
    btns.push(`<span class="ctxinfo">${info}</span>`);
    if (b.o === me.index) {
      if (b.t === 'barracks') btns.push('<button class="ctxb hot" data-a="hire">⚔ Найм</button>', '<button class="ctxb" data-a="rally">🚩 Точка збору</button>');
      if (b.t === 'alchemist') btns.push('<button class="ctxb hot" data-a="alch">🧪 Зілля</button>');
      if (b.t === 'drill') btns.push('<button class="ctxb hot" data-a="upg" data-w="plac">⬆ Плац</button>');
      if (b.t === 'craft') btns.push('<button class="ctxb hot" data-a="upg" data-w="zod">⬆ Зодчівня</button>');
      if (b.t === 'outpost') btns.push('<button class="ctxb hot" data-a="upg" data-w="dozor">🔭 Дозор</button>');
      if (b.t === 'market') btns.push('<button class="ctxb hot" data-a="market">🏪 Базар</button>');
      if (b.t === 'guild') btns.push('<button class="ctxb hot" data-a="guild">🏛 Гільдія</button>');
      if (b.t !== 'guild' && b.t !== 'outpost') btns.push(`<button class="ctxb danger" data-a="demolish" data-i="${b.i}">🗑 Знести</button>`);
    }
  } }
  const html = btns.join('') + (sel.units.size ? '<!--u-->' : '');
  if (html === ctxSig) { selChip(); renderSquads(); return; } ctxSig = html;
  if (btns.length || sel.units.size) { el.ctxbar.innerHTML = '<div id="selchip" class="hidden"></div>' + html; el.ctxbar.classList.remove('hidden'); el.ctxbar.querySelectorAll('.ctxb').forEach(x => x.onclick = () => ctxAction(x.dataset.a, +x.dataset.i, x.dataset.w)); }
  else el.ctxbar.classList.add('hidden');
  el.ctxbar.classList.toggle('units', !!(sel.units.size && !sel.scout)); selChip();
  renderSquads();
}
// обрано одного — його ХП, кількох — скільки їх. Оновлюється окремо від кнопок, щоб тап не «губився»
let chipSig = '';
function selChip() {
  const c = document.getElementById('selchip'); if (!c) { chipSig = ''; return; } const us = sel.units.size ? st.units.filter(u => sel.units.has(u.i)) : []; let h = '';
  if (us.length === 1) { const u = us[0], k = Math.max(0, Math.min(1, u.h / u.m)), n = u.s ? 'Розвідник' : (UNIT_INFO.find(q => q[0] === u.t) || [0, ''])[1]; h = `<b>${n}</b>${u.n > 1 ? `<em class="mg" title="Мегагерой: стільки воїнів усередині">×${u.n}</em>` : ''}<i class="${k > 0.5 ? '' : k > 0.25 ? 'mid' : 'low'}"><u style="width:${Math.round(k * 100)}%"></u></i><span>${u.h}/${u.m}</span>`; }
  else if (us.length) h = `<span>Обрано: <b>${heads(us)}</b></span>`;
  { const hd = heads(us.filter(u => u.hd)); if (hd) h += `<em class="hd" title="Біля своєї гільдії військо слабше">🏠 −20% HP, −15% шкоди${us.length > 1 && hd < heads(us) ? ` · ${hd}` : ''}</em>`; }
  if (h) h += '<button class="eye" title="Показати на карті" aria-label="Показати на карті">👁</button>';
  if (!c.firstChild || h !== chipSig) { chipSig = h; c.innerHTML = h; c.onpointerdown = e => { if (e.target.closest('.eye')) { e.preventDefault(); if (mapOverview) fitWholeMap(); focusUnits(sel.units); sfx('select'); } }; c.classList.toggle('hidden', !h); }
}
function ctxAction(a, i, w) {
  if (a === 'placeFlag') { socket.emit('command', { type: 'placeFlag' }); banner('🚩 Прапор ставиться на місці розвідника…'); }
  else if (a === 'buyFlag') buyFlag();
  else if (a === 'demolish') { if (!confirm('Знести споруду? Ресурси не повертаються.')) return; socket.emit('command', { type: 'demolish', building: i }); sel.building = null; banner('Споруду знесено'); refreshCtx(); }
  else if (a === 'stop') { socket.emit('command', { type: 'stop', ids: [...sel.units] }); banner('🛡 Стоять і боронять місце'); sfx('select'); }
  else if (a === 'home') { if (peaceHold()) return; const g = st.buildings.find(b => b.o === me.index && b.t === 'guild'); if (!g) return; socket.emit('command', { type: 'move', ids: [...sel.units], x: g.x, y: g.y + 1, march: true }); pingMark(g.x, g.y + 1, '#7fe0a0'); banner('🏠 Відступаємо до гільдії — без бою'); sfx('select'); }
  else if (a === 'group') { squadAssign = !squadAssign; renderSquads(true); if (squadAssign) banner('💾 Тапни номер групи внизу'); }
  else if (a === 'clearSel') { sel.units.clear(); sel.building = null; squadAssign = false; refreshCtx(); renderSquads(true); }
  else if (a === 'hire') toggle('unit');
  else if (a === 'upg') openUpgrade(w);
  else if (a === 'market') openMarket();
  else if (a === 'guild') openGuild();
  else if (a === 'abCancel') { abilityMode = false; }
  else if (a === 'stCancel') { stormMode = rallyMode = false; }
  else if (a === 'storm') { if (peaceHold()) return; stormMode = true; rallyMode = abilityMode = false; sfx('select'); }
  else if (a === 'rally') startRally();
  else if (a === 'alch') openAlch();
  else if (a === 'scoutAuto') { socket.emit('command', { type: 'scoutAuto' }); sfx('select'); banner(st.me.scoutAuto ? 'Розвідник чекає наказів' : '🎁 Розвідник сам збиратиме дари, які бачить'); }
  ctxSig = ''; refreshCtx(); renderSquads(true); syncDock();
}
const TKEY = 'fe_token';
let authToken = null; try { authToken = localStorage.getItem(TKEY) || null; } catch (e) {}
let profile = null, myMatches = [], guestMode = false, authMode = 'login';
function saveToken(t) { authToken = t; try { t ? localStorage.setItem(TKEY, t) : localStorage.removeItem(TKEY); } catch (e) {} }
function cacheProfile(p) { try { p ? localStorage.setItem('fe_pcache', JSON.stringify(p)) : localStorage.removeItem('fe_pcache'); } catch (e) {} }
try { if (authToken) { const pc = JSON.parse(localStorage.getItem('fe_pcache') || 'null'); if (pc) profile = pc; } } catch (e) {}
function $g(id) { return document.getElementById(id); }
let W = 130, H = 130, biomes = null, st = null;
let CELL = 26, camX = 0, camY = 0, camInit = false;
let canvas, ctx, DPR = 1;
let gridArr = null, seen = null, mem = null;
const renderU = {};
let effects = [], projectiles = [];
let darkness = 0, rain = 0;
let muted = false, selectMode = false;
const sel = { units: new Set(), building: null, scout: false, diplo: null };
let buildMode = null, attackMode = false, buildable = null;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }
function lerpAng(a, b, t) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }

const COL = { red: '#ff5a5a', blue: '#5a8cff', green: '#4ad07a', yellow: '#f5c542' };
const COL_SOFT = { red: 'rgba(255,90,90,.30)', blue: 'rgba(90,140,255,.30)', green: 'rgba(74,208,122,.30)', yellow: 'rgba(245,197,66,.30)' };
const COL_FOG = { red: 'rgba(255,90,90,.12)', blue: 'rgba(90,140,255,.12)', green: 'rgba(74,208,122,.12)', yellow: 'rgba(245,197,66,.12)' };
const IDX = ['red', 'blue', 'green', 'yellow'];
const BIOME_COL = ['#5b616f', '#456a3f', '#2c4a33', '#1d4a3a', '#2a2018', '#5a4a6a', '#8a7320'];
const BIOME_DIM = ['#2c2f37', '#26361f', '#17281c', '#0f271f', '#16110c', '#2e263a', '#453a12'];
const RARE = { 3: '🌳', 4: '🌾', 5: '⛰', 6: '💰' };
const CNAME = { red: 'червона', blue: 'синя', green: 'зелена', yellow: 'жовта' };
const FLAG_RADIUS = 3;

const SPRITE_NAME = { guild: 'guild', mine: 'mine', lumber: 'wood', farm: 'farm', barracks: 'barn', tower: 'tower', cannon: 'canon', workshop: 'workshop', market: 'bazaar', landmine: 'explosive', flag: 'flag', sword: 'sword', archer: 'archer', mage: 'mage', assassin: 'assassin', catapult: 'catapult', ram: 'ram', spear: 'spear', priest: 'healer', commander: 'commander', scout: 'peecker', shield: 'shield', axeman: 'axeman', crossbow: 'crossbow', alchemist: 'alchemist' };
// 9.1: малюнки нових споруд, монстрів і дарів. Поклади файл в assets/ — гра підхопить сама (список назв — ASSETS.md)
const NEW_SPRITE = ['avanpost', 'outpost', 'farmstead', 'drill', 'craft', 'storage', 'wall'], MOBSPR = {}, GIFTSPR = {};
fetch('/sprites.json').then(r => r.json()).then(list => {
  const has = n => list.find(f => f === n + '.webp') || list.find(f => f === n + '.png'); const img = f => { const im = new Image(); im.decoding = 'async'; im.src = 'assets/' + f + '?v=' + SPV; return im; };
  for (const c of IDX) for (const t of NEW_SPRITE) { const f = has(c + '_' + t); if (f) SPR[c][t] = img(f); }
  for (const m of ['wolf', 'bandit', 'troll', 'guardian']) { const f = has('mob_' + m); if (f) MOBSPR[m] = img(f); }
  { const f = has('neutral_avanpost'); if (f) MOBSPR.avanpost = img(f); }
  for (const g of ['wood', 'stone', 'food', 'gold']) { const f = has('gift_' + g); if (f) GIFTSPR[g] = img(f); }
}).catch(() => {});
const okImg = im => im && im.complete && im.naturalWidth ? im : null;
const SPR = {};
for (const color of ['red', 'blue', 'green', 'yellow']) { SPR[color] = {}; for (const t in SPRITE_NAME) { const im = new Image(); im.decoding = 'async'; im.src = 'assets/' + color + '_' + SPRITE_NAME[t] + '.webp?v=' + SPV; SPR[color][t] = im; } }
function sprite(color, type) { const im = SPR[color] && SPR[color][type]; return im && im.complete && im.naturalWidth ? im : null; }
const BSIZE = { guild: 2.15, alchemist: 1.85, mine: 1.7, lumber: 1.7, farm: 1.7, barracks: 1.8, wall: 1.3, tower: 1.6, outpost: 2.0, cannon: 1.3, workshop: 1.8, landmine: 0.78, flag: 1.5, drill: 1.75, market: 1.7, farmstead: 1.75, craft: 1.75, storage: 1.7 };
const USIZE = { commander: 1.4, ram: 1.35, catapult: 1.35, scout: 1.2, priest: 1.15 };

// 9.0: ціни приходять із сервера (st.me.costs) — з урахуванням перків
const UNIT_INFO = [['sword', 'Мечник', 'plac', 1], ['archer', 'Лучниця', 'plac', 1], ['spear', 'Списоносець', 'plac', 2], ['shield', 'Щитоносець', 'plac', 2], ['axeman', 'Лісоруб', 'plac', 2], ['mage', 'Маг', 'plac', 3], ['priest', 'Жрець', 'plac', 3], ['assassin', 'Ассасін', 'plac', 4], ['crossbow', 'Арбалетниця', 'plac', 4], ['commander', 'Командир', 'plac', 5], ['ram', 'Таран', 'zod', 3], ['catapult', 'Катапульта', 'zod', 4]];
const UCLS = { sword: 'std', archer: 'std', spear: 'std', shield: 'std', axeman: 'std', crossbow: 'std', mage: 'elite', priest: 'elite', assassin: 'elite', commander: 'elite', ram: 'siege', catapult: 'siege' };
const BUILD_INFO = [['farm', 'Ферма', 1], ['lumber', 'Лісорубка', 1], ['mine', 'Шахта', 1], ['storage', 'Склад', 1], ['barracks', 'Казарма', 1], ['wall', 'Стіна', 1], ['tower', 'Вежа', 2], ['market', 'Базар', 2], ['workshop', 'Майстерня', 3], ['alchemist', 'Дім алхіміка', 3], ['cannon', 'Пушка', 4], ['landmine', 'Міна', 5]];
const REBUILD = [['farmstead', 'Хутір'], ['drill', 'Плац'], ['craft', 'Зодчівня']];
const BNAME = { guild: 'Гільдія', outpost: 'Застава', farmstead: 'Хутір', drill: 'Плац', craft: 'Зодчівня', storage: 'Склад', farm: 'Ферма', lumber: 'Лісорубка', mine: 'Шахта', barracks: 'Казарма', wall: 'Стіна', tower: 'Вежа', cannon: 'Пушка', workshop: 'Майстерня', market: 'Базар', alchemist: 'Дім алхіміка', landmine: 'Міна', flag: 'Прапор' };
const BEMO = { farmstead: '🏡', craft: '📐', storage: '📦', outpost: '🗼', drill: '⚔' };
const RESNAME = { wood: 'дерево', stone: 'камінь', food: 'їжа', gold: 'золото' };
const CUR = {};
[['wood','wood'],['stone','stone'],['food','food'],['gold','gold'],['guild','guild_level']].forEach(([k,f]) => { const im = new Image(); im.src = 'assets/' + f + '.webp'; CUR[k] = im; });
function curIcon(key, emoji) { const im = CUR[key]; return (im && im.complete && im.naturalWidth) ? `<img class="curimg" src="${im.src}" alt="">` : emoji; }
const SIEGE = { catapult: 1, ram: 1 };
function uCost(k) { return (st && st.me && st.me.costs && st.me.costs.u[k]) || {}; }
function bCost(k) { return (st && st.me && st.me.costs && st.me.costs.b[k]) || {}; }

// ---- 9.0: прокачка споруд, перки, монстри ----
const UPG = {
  plac: { name: 'Плац', b: 'drill', ico: '⚔', max: 6, lv: ['Мечник, лучниця', 'Списоносець, щитоносець, лісоруб · стандартні герої +5% HP', 'Маг, жрець', 'Ассасін, арбалетниця · усі герої +5% шкоди', 'Командир · жерці лікують і в бою', 'Усі герої +10% HP і шкоди'] },
  zod: { name: 'Зодчівня', b: 'craft', ico: '📐', max: 6, lv: ['Ферма, лісорубка, шахта, склад, казарма, стіна', 'Вежа, базар', 'Майстерня, таран, дім алхіміка', 'Катапульта, пушка', 'Міни', 'Усі споруди +20% HP, ремонт ×2'], extra: 'Кожен рівень: +2 клітинки зони будівництва' },
  dozor: { name: 'Дозор', b: 'outpost', ico: '🔭', max: 5, lv: ['Розвідник з першої секунди, огляд 7', 'Прапори: 1 · огляд 8', 'Прапори: 2 · +10% швидкості · бачить міни поруч', 'Прапори: 3 · огляд 11 · міни на 4 клітинки', 'Огляд 13 · міни на 6 · розвідник за 1 хв · прапори +50% HP'] },
};
const BR_NAME = { war: '⚔ Військо', eng: '📐 Інженерія', def: '🛡 Оборона', eco: '🌾 Господарство' };
const BRS = ['war', 'eng', 'def', 'eco'];
const BR_SHORT = { war: '⚔ Військо', eng: '📐 Інжен.', def: '🛡 Оборона', eco: '🌾 Госп.' };
const TIERS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
const PERK_INFO = {
  war: [['Гартована сталь', 'стандартні герої +10% шкоди'], ['Марш', '+15% швидкості поза своєю землею'], ['Ветерани', 'після 3 вбивств — зірка: +20% HP і шкоди'], ['Дружина', 'елітні герої коштують на 30% менше золота'], ['Бойовий клич', 'КНОПКА: армія +30% швидкості й шкоди на 20 с'], ['Бойовий темп', 'усі герої б’ють на 10% частіше'], ['Гострі клинки', 'усі воїни +8% шкоди'], ['Загартування', 'усі герої +5% HP, шкоди й швидкості атаки'], ['Жага битви', 'вбивство лікує 15 HP'], ['Велике військо', 'казарма дає 11 місць замість 7']],
  eng: [['Влучні бійниці', 'усі споруди +10% шкоди'], ['Теслярі', 'споруди −15% ціни'], ['Важкі снаряди', 'облога +25% шкоди по спорудах'], ['Цілющий двір', 'армія біля гільдії лікується: 2 HP/с у радіусі 6'], ['Каменепад', 'КНОПКА: 300 шкоди спорудам у точці'], ['Майстри облоги', 'тарани й катапульти +35% HP'], ['Ковані осі', 'облога +25% швидкості'], ['Далекобійність', 'катапульти й пушки +1 дальність'], ['Швидка подача', 'вежі й пушки стріляють на 20% частіше'], ['Руйнівники', 'облога +50% шкоди по спорудах']],
  def: [['Мурування', 'стіни й вежі +25% HP'], ['Варта', 'вежі +1 дальність, б’ють розвідників'], ['Ополчення', 'коли б’ють Заставу — 4 мечники (раз на 2 хв)'], ['Твердиня', 'усі споруди +25% HP, а бойові ще й +15% шкоди'], ['Неприступність', 'КНОПКА: споруди −50% шкоди на 20 с'], ['Сапери', 'міни +75% шкоди'], ['Невтомна варта', 'бойові споруди стріляють на 20% частіше'], ['Сигнальні вогні', 'споруди бачать на 2 клітинки далі, і вночі теж'], ['Кам’яна шкіра', 'усі споруди отримують на 10% менше шкоди'], ['Великий мур', 'стіни +30% HP і лікуються самі поза боєм']],
  eco: [['Щедра земля', 'видобуток +15%'], ['Повні комори', 'місця на складі +25%'], ['Мисливці', '+50% нагород з монстрів і дарів'], ['Торговий дім', 'базар 2:1 замість 3:1'], ['Найманці', 'КНОПКА: 6 мечників, 4 лучниці й жрець на 2 хв, безкоштовно'], ['Золотий вік', 'Хутір дає ×3'], ['Щедрі жнива', 'видобуток ще +10%'], ['Ополченський збір', 'найм воїнів −15% ціни'], ['Скарбниця', '+0,3 золота за секунду'], ['Зимові запаси', 'зима не зменшує видобуток']],
};
const ABIL = { warcry: ['📯', 'Бойовий клич'], rockfall: ['🪨', 'Каменепад'], bulwark: ['🛡', 'Неприступність'], mercenaries: ['💰', 'Найманці'] };
const MOB_INFO = { wolf: ['🐺', 'Вовк', '#9aa3ad'], bandit: ['🥷', 'Розбійник', '#c9a26a'], troll: ['👹', 'Троль', '#6f9a5a'], guardian: ['⚜', 'Древній страж', '#e9c46a'] };
const GIFT_EMO = { wood: '🪵', stone: '🪨', food: '🌾', gold: '💰' };
let terr = null, nobuildC = null, WT = { w: 1200, b: 1500, c: 1800 }, sideC = null;
function computeNobuild() {
  nobuildC = new Uint8Array(W * H); if (!terr) return;
  for (let i = 0; i < W * H; i++) if (terr[i] === 1 || terr[i] === 2 || terr[i] === 4) nobuildC[i] = 1;
  if (GM.tree) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) nobuildC[(GM.tree.y + dy) * W + GM.tree.x + dx] = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (terr[y * W + x] === 2) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const c = x + dx, r = y + dy; if (c >= 0 && c < W && r >= 0 && r < H) nobuildC[r * W + c] = 1; }
  // береги: заливка суші, розділеної рікою, — щоб знати, чи шлях іде через міст
  sideC = new Uint8Array(W * H); let id = 0;
  for (let i = 0; i < W * H; i++) { if (sideC[i] || (terr[i] !== 0 && terr[i] !== 3)) continue; id = Math.min(255, id + 1); const q = [i]; sideC[i] = id; for (let k = 0; k < q.length; k++) { const j = q[k], x = j % W, y = (j / W) | 0; if (x > 0) push(j - 1); if (x < W - 1) push(j + 1); if (y > 0) push(j - W); if (y < H - 1) push(j + W); } function push(j) { if (!sideC[j] && (terr[j] === 0 || terr[j] === 3)) { sideC[j] = id; q.push(j); } } }
}

let el = {}, peaceEl = null;
window.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  el = { auth: $('auth'), menu: $('menu'), lobby: $('lobby'), game: $('game'), name: $('nameInput'), code: $('codeInput'), roomCode: $('roomCode'), playerList: $('playerList'), startBtn: $('startBtn'), lobbyHint: $('lobbyHint'), res: $('res'), banner: $('banner'), tokens: $('tokTop'), gameMenu: $('gameMenu'), unitMenu: $('unitMenu'), buildMenu: $('buildMenu'), techPanel: $('techPanel'), techList: $('techList'), overlay: $('overlay'), ctxbar: $('ctxbar') };
  renderProfile();
  document.querySelectorAll('[data-lo]').forEach(b => { b.textContent = { uk: 'УКР', en: 'EN', de: 'DE' }[LANG]; b.onclick = () => $('langOverlay').classList.remove('hidden'); });
  document.querySelectorAll('[data-l]').forEach(b => { b.classList.toggle('on', b.dataset.l === LANG); b.onclick = () => b.dataset.l === LANG ? $('langOverlay').classList.add('hidden') : setLang(b.dataset.l); }); document.querySelector('[data-lx]').onclick = () => $('langOverlay').classList.add('hidden');
  $('createBtn').onclick = once(() => socket.emit('createRoom', { name: profile ? profile.nickname : 'Гість', isPublic: false }));   // кімната для друзів — за кодом
  $('quickBtn').onclick = () => openModes();
  $('friendsBtn').onclick = () => $('friendsBox').classList.remove('hidden'); $('friendsClose').onclick = () => $('friendsBox').classList.add('hidden');
  $('joinBtn').onclick = once(() => { const cd = el.code.value.trim().toUpperCase(); if (!cd) { banner2('Введи код кімнати'); return; } socket.emit('joinRoom', { code: cd, name: profile ? profile.nickname : 'Гість' }); });
  { const tb = $('testBtn'); if (tb) tb.onclick = once(() => socket.emit('enterTest')); }
  { const tu = $('tutorialBtn'); if (tu) tu.onclick = once(() => socket.emit('startTutorial', { name: profile ? profile.nickname : 'Ти' })); }
  { const pb = $('profileBtn'); if (pb) pb.onclick = () => openProfile(); }
  { const pt = $('privToggle'); if (pt) pt.onclick = () => { roomPublic = !roomPublic; const l = $('privLabel'); if (l) l.textContent = roomPublic ? 'Відкрита кімната — видно у списку' : 'Закрита кімната — вхід лише за кодом'; pt.classList.toggle('on', roomPublic); pt.setAttribute('aria-checked', roomPublic); }; }
  { const nb = $('newsBtn'); if (nb) nb.onclick = () => openNews(); const nc = $('newsClose'); if (nc) nc.onclick = () => $('newsOverlay').classList.add('hidden'); updateNewsBadge(); }
  document.querySelectorAll('.js-ver').forEach(e => e.textContent = 'v' + GAME_VERSION);
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) { m.classList.add('hidden'); if (m.id === 'roomsOverlay') closeRooms(); } }));
  { const cc = $('copyCodeBtn'); if (cc) cc.onclick = () => copyRoomCode(); const sc = $('shareCodeBtn'); if (sc) sc.onclick = () => shareRoomCode(); }
  try { startMenuBackground(); } catch (e) { console.warn(e); }
  try { document.fonts.load('800 20px Rubik', 'Я1'); } catch (e) {}   // шрифти й для полотна карти
  { const rb = $('roomsBtn'); if (rb) rb.onclick = () => openRooms(); }
  { const rc = $('roomsClose'); if (rc) rc.onclick = () => closeRooms(); }
  { const rr = $('roomsRefresh'); if (rr) rr.onclick = () => socket.emit('listRooms'); }
  $('ptStats').onclick = () => profileTab('me'); $('ptBoard').onclick = () => profileTab('board'); $('boardBtn').onclick = () => openProfile('board'); $('infoBtn').onclick = () => openInfo(); $('infoClose').onclick = () => $('infoOverlay').classList.add('hidden'); document.querySelectorAll('#infoTabs button').forEach(b => b.onclick = () => infoRender(b.dataset.t));
  { const pc = $('profClose'); if (pc) pc.onclick = () => $g('profileOverlay').classList.add('hidden'); }
  { const lo = $('logoutBtn'); if (lo) lo.onclick = () => doLogout(); }
  { const mf = $('menuFsBtn'); if (mf) mf.onclick = () => goFullscreen(); }
  { const rg = $('resumeGameBtn'); if (rg) rg.onclick = () => { if (activeGame) socket.emit('rejoinRoom', activeGame); }; }
  updateResumeBtn();
  socket.on('chatMsg', m => { chatMsgs.push(m); if (chatMsgs.length > 80) chatMsgs.shift(); renderChat(); });
  { const tl = $('tabLogin'); if (tl) tl.onclick = () => setAuthMode('login'); }
  { const tr = $('tabReg'); if (tr) tr.onclick = () => setAuthMode('register'); }
  { const as = $('authSubmit'); if (as) as.onclick = () => submitAuth(); }
  { const gu = $('guestBtn'); if (gu) gu.onclick = () => playGuest(); }
  { const ap = $('authPass'); if (ap) ap.addEventListener('keydown', e => { if (e.key === 'Enter') submitAuth(); }); }
  { const vc = $('viewClose'); if (vc) vc.onclick = () => $g('viewOverlay').classList.add('hidden'); }
  socket.on('online', n => { document.querySelectorAll('.js-online').forEach(b => b.textContent = n + ' онлайн'); });
  socket.on('roomList', list => {
    if (quickPending) {   // швидка гра: заходимо в кімнату, де вже чекають, інакше відкриваємо свою
      quickPending = false; clearTimeout(quickTimer);
      const r = (list || []).filter(r => (r.mode || 'classic') === quickMode && !r.started && r.players > 0 && r.players < r.max).sort((a, b) => b.players - a.players)[0];
      const name = profile ? profile.nickname : 'Гість';
      if (r) socket.emit('joinRoom', { code: r.code, name }); else socket.emit('createRoom', { name, isPublic: true, quick: true, mode: quickMode });
      return;
    }
    renderRooms(list);
  });
  socket.on('authOk', d => { const wasMenu = !el.menu.classList.contains('hidden') || !el.game.classList.contains('hidden') || !el.lobby.classList.contains('hidden'); saveToken(d.token); profile = d.profile; cacheProfile(d.profile); myMatches = d.matches || []; guestMode = false; renderProfile(); if (!el.game.classList.contains('hidden') || !el.lobby.classList.contains('hidden')) return; show('menu'); if (d.fresh) { const o = $g('tutOffer'); if (o) o.classList.remove('hidden'); } });
  socket.on('authErr', m => { if (m) authMsg(m); if (!guestMode) { saveToken(null); cacheProfile(null); profile = null; if (!inScreen('game')) show('auth'); } });
  socket.on('profileSelf', p => { profile = p; cacheProfile(p); renderProfile(); });
  socket.on('leaderboard', renderBoard);
  socket.on('profileView', renderView);
  setAuthMode('login'); if (authToken && profile) { renderProfile(); show('menu'); } else { show('auth'); try { const g = sessionStorage.getItem('fe_guest'); if (g) { sessionStorage.removeItem('fe_guest'); playGuest(g); } } catch (e) {} }   // гість щойно змінив мову
  el.startBtn.onclick = () => { if (me.debug) socket.emit('startGame'); else socket.emit('setReady'); };
  $('fsBtn').onclick = toggleFullscreen;
  { const hb = $('homeBtn'); if (hb) hb.onclick = () => { if (st) { centerOnGuild(); flash(hb); } }; }
  $('armyBtn').onclick = () => { attackMode = false; buildMode = null; buildable = null; toggle('unit'); modes(); };
  $('buildBtn').onclick = () => { if (buildMode) { buildMode = null; buildable = null; modes(); return; } attackMode = false; toggle('build'); modes(); };
  $('modeCancel').onclick = () => cancelMode();
  $('menuBtn').onclick = () => { const open = isOpen(el.gameMenu); closeMenus(); closePanels(); if (!open) { el.gameMenu.classList.remove('hidden'); syncGameMenu(); } syncDock(); };
  el.gameMenu.querySelector('[data-close]').onclick = () => { el.gameMenu.classList.add('hidden'); syncDock(); };
  $('musicBtn').onclick = toggleMusic; { const mm = $('menuMusicBtn'); if (mm) mm.onclick = toggleMusic; }
  $('miniBtn').onclick = () => { RV.miniOn = !RV.miniOn; document.body.classList.toggle('nomini', !RV.miniOn); savePrefs(); syncGameMenu(); };
  $('qualBtn').onclick = () => cycleQuality();
  $('helpBtn').onclick = () => { el.gameMenu.classList.add('hidden'); syncDock(); openInfo('basics'); };
  $('exitBtn').onclick = () => { if (gameKind === 'multi' && !confirm('Вийти з бою в головне меню? (Повернутися можна кнопкою «Повернутися до бою».)')) return; el.gameMenu.classList.add('hidden'); returnToMenu(); };
  document.addEventListener('click', () => setTimeout(syncDock, 0));
  loadPrefs();
  $('scoutBtn').onclick = () => { closeMenus(); closePanels(); selectScout(); };
  $('techBtn').onclick = () => { const open = isOpen(el.techPanel); attackMode = false; buildMode = null; buildable = null; closeMenus(); closePanels(); if (!open) openGuild(); modes(); };
  { const ab = $('abilityBtn'); if (ab) tapBtn(ab, () => useAbility()); }
  { const ty = $('tutYes'), tn = $('tutNo'); if (ty) ty.onclick = () => { $g('tutOffer').classList.add('hidden'); socket.emit('startTutorial', { name: profile ? profile.nickname : 'Ти' }); }; if (tn) tn.onclick = () => $g('tutOffer').classList.add('hidden'); }
  const sb = $('selBtn'); if (sb) sb.onclick = () => { selectMode = !selectMode; sb.classList.toggle('on', selectMode); $('selIco').textContent = selectMode ? '⬚' : '✋'; $('selTxt').textContent = selectMode ? 'Рамка' : 'Рух'; banner(selectMode ? '⬚ Рамка: обведи воїнів пальцем, щоб обрати' : '✋ Рух: палець рухає карту'); };
  const mb = $('modeBtn'); if (mb) mb.onclick = () => fitWholeMap();
  const zi = $('zoomIn'), zo = $('zoomOut');
  if (zi) zi.onclick = () => { if (mapOverview) fitWholeMap(); else snapZoom(null, null, 1); };
  if (zo) zo.onclick = () => { if (mapOverview) fitWholeMap(); else snapZoom(null, null, -1); };
  { const ab = $('audioBtn'); if (ab) ab.onclick = () => { muted = !muted; savePrefs(); if (!muted) sfxInit(); syncGameMenu(); }; }
  { const pb = $('pauseBtn'); if (pb) pb.onclick = () => { sfxInit(); el.gameMenu.classList.add('hidden'); syncDock(); socket.emit('pauseToggle'); }; }
  { const le = $('lobbyExitBtn'); if (le) le.onclick = () => returnToMenu(); }
  setupCanvas(); setupHotkeys();
});
function once(fn) { let u = false; return () => { if (u) return; u = true; fn(); setTimeout(() => u = false, 1200); }; }

socket.on('connect', () => { me.id = socket.id; if (authToken) socket.emit('authToken', { token: authToken }); backOnline(); });
// 10.1.1: обрив зв'язку або перезапуск сервера — самі повертаємось у той самий бій
let resuming = false, resumeN = 0; const inScreen = k => el && el[k] && !el[k].classList.contains('hidden');
function netBox(on) { const b = document.getElementById('netBox'); if (b) b.classList.toggle('hidden', !on); }
socket.on('disconnect', () => { if (inScreen('game') && st) netBox(true); });
function backOnline() {
  if (!el) return; if (inScreen('lobby')) { returnToMenu(); banner2('Зв’язок переривався. Зайди в кімнату ще раз'); return; }
  if (!inScreen('game') || !st) return; const over = $g('overlay'); if (over && !over.classList.contains('hidden')) { netBox(false); return; }
  if (gameKind !== 'multi' || !activeGame) { netBox(false); returnToMenu(); banner2('Зв’язок переривався. Почни ще раз'); return; }
  resuming = true; resumeN = 0; netBox(true); tryResume();
}
function tryResume() { if (resuming && activeGame && socket.connected) socket.emit('rejoinRoom', Object.assign({ auto: true }, activeGame)); }
socket.on('rejoinFail', () => { if (!resuming) return; if (++resumeN < 5) { setTimeout(tryResume, 2000); return; } resuming = false; netBox(false); activeGame = null; persistActive(); returnToMenu(); alert('Бій уже завершився'); });
socket.on('joined', d => { me.index = d.index; me.color = d.color; me.host = d.host; if (d.debug) me.debug = true; pendingRejoin = d.rejoinKey ? { code: d.code, rejoinKey: d.rejoinKey } : null; if (typeof closeRooms === 'function') closeRooms(); show('lobby'); });
socket.on('empireSwitched', d => { me.index = d.index; me.color = d.color; clearSel(); resetFog(); camInit = false; techSig = ''; updateRes(); updateDbg(); });
socket.on('fogToggled', d => { resetFog(); const b = document.getElementById('dbgFog'); if (b) b.textContent = d.on ? '🌫 Туман: УВІМК' : '🌫 Туман: ВИМК'; });
let ping = 0, pingTimer = null;
socket.on('pongCheck', (ts) => { ping = Date.now() - ts; });
function startPing() { if (pingTimer) return; const send = () => socket.emit('pingCheck', Date.now()); send(); pingTimer = setInterval(send, 2000); }
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
const BOT_LV = { easy: 'легкий', normal: 'звичайний', hard: 'складний' };
socket.on('lobby', d => {
  me.host = (d.host === socket.id); el.roomCode.textContent = d.code; el.playerList.innerHTML = '';
  let myReady = false, readyN = 0;
  d.players.forEach(p => {
    if (p.ready) readyN++;
    if (p.id === socket.id) { myReady = !!p.ready; if (!me.debug) { me.index = p.index; me.color = p.color; } }
    const li = document.createElement('li');
    if (p.bot) { li.innerHTML = `<span class="dot ${p.color}"></span><b class="nmr" data-raw>${esc(p.name)}</b><button class="botlv ${p.bot}" title="Змінити рівень бота"${me.host ? '' : ' disabled'}>${BOT_LV[p.bot]}</button>` + (me.host ? '<button class="botx" aria-label="Прибрати бота">✕</button>' : ''); if (me.host) { li.querySelector('.botlv').onclick = () => socket.emit('botLevel', { id: p.id }); li.querySelector('.botx').onclick = () => socket.emit('kickBot', { id: p.id }); } el.playerList.appendChild(li); return; }
    const rdy = p.ready ? '<span class="badge rdy">✓ готовий</span>' : (p.connected ? '' : '<span class="badge">офлайн</span>');
    li.innerHTML = `<span class="dot ${p.color}"></span><b class="nmr"${/^(Гравець|Гість|Імперія|Тренувальна)/.test(p.name) ? '' : ' data-raw'}>${esc(p.name)}</b>` + (p.id === d.host ? '<span class="badge">господар</span>' : '') + rdy + (p.userId ? '<span class="vprof">›</span>' : '');
    if (p.userId) { li.classList.add('clickable'); li.onclick = () => socket.emit('getProfile', { id: p.userId }); }
    el.playerList.appendChild(li);
  });
  { const b = document.getElementById('addBotBtn'), solo = d.players.filter(p => !p.bot).length < 2 && d.players.some(p => p.bot); b.classList.toggle('hidden', !!me.debug || !me.host || d.players.length >= 4); b.onclick = () => { sfx('select'); socket.emit('addBot'); }; const n = document.getElementById('botNote'); n.classList.toggle('hidden', !solo); }
  renderLobbyMode(d);
  const enough = d.players.length >= 2;
  el.startBtn.style.display = 'block'; el.startBtn.disabled = false;
  if (me.debug) { el.startBtn.textContent = '▶ Почати гру (тест)'; el.startBtn.classList.remove('ghost'); el.lobbyHint.textContent = 'Пісочниця: усі 4 імперії — твої, перемикайся кнопкою зверху'; }
  else { el.startBtn.textContent = myReady ? 'Скасувати готовність' : 'Готово'; el.startBtn.classList.toggle('ghost', myReady); el.lobbyHint.textContent = `Готові: ${readyN}/${d.players.length}` + (enough ? ' — гра почнеться, коли всі натиснуть «Готово»' : ' · 🔎 чекаємо суперника. Надішли код другові або додай бота.'); }
});
socket.on('errorMsg', m => { if (/завершив|повернут/i.test(m || '')) { activeGame = null; persistActive(); } alert(m); });
socket.on('gameStarted', d => { W = d.W; H = d.H; setGameMode(d); biomes = d.biomes; terr = d.terr ? Uint8Array.from(d.terr) : null; WT = d.wt || WT; computeNobuild(); const back = resuming && seen && seen.length === W * H; resuming = false; netBox(false); gridArr = new Array(W * H).fill(-2); if (!back) { seen = new Uint8Array(W * H); mem = new Int8Array(W * H).fill(-1); } lastNote = 0; endMusic = null; corpses.length = 0; for (const k in renderB) delete renderB[k]; spWarm(d); warIdx = Math.floor(Math.random() * 3); tutorialStop(); initWorldRender(); gameKind = d.tutorial ? 'tutorial' : (me.debug ? 'test' : 'multi'); if (gameKind === 'multi' && pendingRejoin) { activeGame = pendingRejoin; persistActive(); } show('game'); resize(); ensurePeaceEl(); ensurePanels(); ensureHudExtras(); startPing(); if (me.debug) createDbgBar(); if (d.tutorial) { tutorialStart(); } else if (back) banner('Ти знову в бою'); else if (startText()) { banner(startText()); bannerTimer && clearTimeout(bannerTimer); bannerTimer = setTimeout(hideBanner, 6000); } else banner('🕊 Півтори хвилини миру: будуйся й наймай. Військо й розвідник рушать після нього'); if (!window._drawStarted) { window._drawStarted = true; requestAnimationFrame(draw); } });
socket.on('state', s => onState(s));
socket.on('gameOver', d => { activeGame = null; persistActive(); showEnd(d); });

function openRooms() { const ov = document.getElementById('roomsOverlay'); if (!ov) return; ov.classList.remove('hidden'); const l = document.getElementById('roomsList'); if (l) l.innerHTML = '<div class="roomsempty">Оновлення…</div>'; socket.emit('listRooms'); if (roomsTimer) clearInterval(roomsTimer); roomsTimer = setInterval(() => socket.emit('listRooms'), 3000); }
function closeRooms() { const ov = document.getElementById('roomsOverlay'); if (ov) ov.classList.add('hidden'); if (roomsTimer) { clearInterval(roomsTimer); roomsTimer = null; } }
function renderRooms(list) {
  const el2 = document.getElementById('roomsList'); if (!el2) return;
  if (!list || !list.length) { el2.innerHTML = '<div class="roomsempty">Немає публічних кімнат.<br>Створи свою — і друзі побачать її тут.</div>'; return; }
  el2.innerHTML = list.map(r => {
    const full = r.players >= r.max, inGame = r.started, dis = full || inGame;
    const status = inGame ? ('⚔ Бій іде · ' + fmtTime(r.elapsed)) : (full ? 'Повна' : '🕓 Очікування');
    const label = inGame ? 'Іде бій' : (full ? 'Повна' : 'Увійти');
    return `<div class="roomitem"><div class="ri-main"><b>${esc(r.host)}</b><small>${modeName(r.mode, r.mod)} · #${r.code} · 👥 ${r.players}/${r.max} · ${status}</small></div>`
      + `<button class="ri-join${dis ? ' dis' : ''}" data-join="${r.code}"${dis ? ' disabled' : ''}>${label}</button></div>`;
  }).join('');
  el2.querySelectorAll('[data-join]').forEach(b => b.onclick = () => socket.emit('joinRoom', { code: b.dataset.join, name: profile ? profile.nickname : 'Гість' }));
}
function setAuthMode(m) { authMode = m; const tl = $g('tabLogin'), tr = $g('tabReg'); if (tl) tl.classList.toggle('on', m === 'login'); if (tr) tr.classList.toggle('on', m === 'register'); const nk = $g('authNick'); if (nk) nk.style.display = m === 'register' ? 'block' : 'none'; const s = $g('authSubmit'); if (s) s.textContent = m === 'register' ? 'Створити акаунт' : 'Увійти'; authMsg(''); }
function authMsg(t) { const e = $g('authMsg'); if (e) e.textContent = t || ''; }
function submitAuth() { const u = ($g('authUser').value || '').trim(), p = $g('authPass').value || '', nk = ($g('authNick').value || '').trim(); if (authMode === 'register') socket.emit('register', { username: u, password: p, nickname: nk || u }); else socket.emit('login', { username: u, password: p }); }
function playGuest(auto) { const nk = typeof auto === 'string' ? auto : prompt('Нікнейм для гостя (без збереження статистики):', 'Гість'); if (nk === null) return; guestMode = true; profile = { nickname: (nk || 'Гість').slice(0, 16), guest: true, games: 0, wins: 0, losses: 0, kills: 0, made: 0, built: 0, razed: 0, gathered: 0, bestGuild: 0 }; renderProfile(); show('menu'); }
function doLogout() { saveToken(null); cacheProfile(null); profile = null; guestMode = false; try { socket.emit('logout'); } catch (e) {} const po = $g('profileOverlay'); if (po) po.classList.add('hidden'); setAuthMode('login'); show('auth'); }
function renderProfile() {
  if (!profile) return; const nm = profile.nickname || 'Гравець';
  const pn = $g('pName'); if (pn) pn.textContent = nm;
  const av = $g('pAvatar'); if (av) av.textContent = nm[0] ? nm[0].toUpperCase() : '🛡';
  const wr = profile.games ? Math.round(profile.wins / profile.games * 100) : 0;
  const sub = $g('pSub'); if (sub) sub.textContent = (profile.guest ? 'Гість · ' : '') + (profile.games ? `🎮 ${profile.games} · 🏆 ${profile.wins} · ${wr}%` : 'Новий гравець');
}
function editName() { if (!profile) return; const v = prompt('Новий нікнейм (до 16):', profile.nickname || ''); if (v === null) return; const nn = v.trim().slice(0, 16); if (!nn) return; if (profile.guest) { profile.nickname = nn; renderProfile(); openProfile(); } else socket.emit('setNick', { nickname: nn }); }
function banner2(t) { let e = document.getElementById('menuToast'); if (!e) { e = document.createElement('div'); e.id = 'menuToast'; document.body.appendChild(e); } e.textContent = t; e.classList.add('show'); clearTimeout(banner2._t); banner2._t = setTimeout(() => e.classList.remove('show'), 2600); }
function goFullscreen() {
  const d = document.documentElement;
  const req = d.requestFullscreen || d.webkitRequestFullscreen || d.msRequestFullscreen;
  if (req) { try { const p = req.call(d); if (p && p.catch) p.catch(() => {}); } catch (e) {} banner2('Порада для iPhone: «Поділитися» → «На початковий екран»'); }
  else { banner2('iPhone: «Поділитися» → «На початковий екран», запусти з іконки'); }
}


function returnToMenu() {
  modesReset();
  try { socket.emit('leaveRoom'); } catch (e) {}
  st = null; me.index = -1; me.debug = false; gameKind = 'multi'; camInit = false;
  for (const k in renderU) delete renderU[k]; effects = []; projectiles = [];
  sel.units.clear(); sel.building = null; sel.scout = false; sel.diplo = null; attackMode = false; buildMode = null; buildable = null;
  for (const n of [1, 2, 3, 4]) groups[n].clear();
  endMusic = null;
  closePanels && closePanels(); closeMenus(); modes();
  const ov = $g('overlay'); if (ov) ov.classList.add('hidden');
  ['pauseOverlay', 'pauseMini'].forEach(id => { const e = $g(id); if (e) e.style.display = 'none'; });
  tutorialStop(); ['abilityBtn'].forEach(id => { const e = $g(id); if (e) e.classList.add('hidden'); }); if (killfeedEl) { killfeedEl.innerHTML = ''; killfeedEl._h = ''; } abilityMode = false; abSig = ''; for (const k in renderM) delete renderM[k]; for (const k in renderB) delete renderB[k]; corpses.length = 0;
  const db = $g('dbgbar'); if (db) db.remove();
  updateResumeBtn(); show(profile || guestMode ? 'menu' : 'auth'); updateMusic();
}
function clearSel() { sel.units.clear(); sel.building = null; sel.scout = false; sel.diplo = null; buildMode = null; attackMode = false; buildable = null; modes(); refreshCtx(); closePanels && closePanels(); }
function resetFog() { if (gridArr) { gridArr.fill(-2); seen.fill(0); mem.fill(-1); } }

function ensurePeaceEl() { if (peaceEl) return; peaceEl = document.createElement('div'); peaceEl.id = 'peace'; document.getElementById('game').appendChild(peaceEl); }
function ensureHudExtras() { const G = document.getElementById('game'); if (!killfeedEl) { killfeedEl = document.createElement('div'); killfeedEl.id = 'killfeed'; G.appendChild(killfeedEl); } }
function chatEsc(s) { return String(s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c])); }
function ensurePauseMenu() {
  let ov = document.getElementById('pauseOverlay');
  if (!ov) {
    ov = document.createElement('div'); ov.id = 'pauseOverlay';
    ov.innerHTML = `<div class="pausecard"><div class="pausetitle" id="pauseTitle">⏸ ПАУЗА</div>`
      + `<div id="chatLog" class="chatlog"></div>`
      + `<div class="chatinput"><input id="chatInput" maxlength="200" placeholder="Написати повідомлення…" /><button id="chatSend">➤</button></div>`
      + `<button id="resumeBtn" class="btn big">▶ Зняти свою паузу</button></div>`;
    document.getElementById('game').appendChild(ov);
    ov.querySelector('#chatSend').onclick = sendChat;
    ov.querySelector('#chatInput').addEventListener('keydown', e => { if (e.key === 'Enter') sendChat(); });
    ov.querySelector('#resumeBtn').onclick = () => { if (st && st.iPaused) socket.emit('pauseToggle'); };
  }
  return ov;
}
function sendChat() { const i = document.getElementById('chatInput'); if (!i) return; const t = i.value.trim(); if (!t) return; socket.emit('chat', { text: t }); i.value = ''; }
function renderChat() {
  const log = document.getElementById('chatLog'); if (!log) return;
  if (!chatMsgs.length) { log.innerHTML = '<div class="cmsg mut">Повідомлень ще немає…</div>'; return; }
  const h = chatMsgs.slice(-50).map(m => `<div class="cmsg" data-raw><b style="color:${COL[m.color] || '#ccc'}">${chatEsc(m.name)}</b> ${chatEsc(m.text)}</div>`).join('');
  if (log._h === h) return; log._h = h; log.innerHTML = h;   // не перебудовувати й не скидати прокрутку щотіку
  log.scrollTop = log.scrollHeight;
}
function updatePause() {
  const pb = document.getElementById('pauseBtn'); if (pb && st) pb.classList.toggle('on', !!st.iPaused);
  const showPause = st && (st.paused || st.iPaused);
  if (showPause) {
    const ov = ensurePauseMenu(); ov.style.display = 'flex';
    const t = document.getElementById('pauseTitle');
    if (t) {
      if (st.leavePause > 0) t.innerHTML = '⏸ Гравець вийшов · пауза ' + fmtTime(st.leavePause) + '<small>чекаємо на повернення до бою…</small>';
      else if (st.paused) t.innerHTML = '⏸ ПАУЗА<small>гру зупинено — можна поспілкуватись</small>';
      else t.innerHTML = '⏸ Ви за паузу (' + st.pauseVotes + '/' + st.pauseTotal + ')<small>гра зупиниться, коли всі згодні</small>';
    }
    const rb = document.getElementById('resumeBtn'); if (rb) rb.style.display = st.iPaused ? 'block' : 'none';
    renderChat();
  } else { const ov = document.getElementById('pauseOverlay'); if (ov) ov.style.display = 'none'; }
  let mi = document.getElementById('pauseMini');
  const partial = st && !st.paused && !st.iPaused && st.pauseVotes > 0 && st.pauseTotal > 1;
  if (partial) { if (!mi) { mi = document.createElement('div'); mi.id = 'pauseMini'; document.getElementById('game').appendChild(mi); } mi.textContent = '⏸ ' + st.pauseVotes + '/' + st.pauseTotal + ' за паузу'; mi.style.display = 'block'; }
  else if (mi) mi.style.display = 'none';
}
function renderKillfeed() {
  if (!killfeedEl || !st) return; const feed = st.feed || [];
  const nm = o => `<b style="color:${COL[IDX[o]]}">${CNAME[IDX[o]]}</b>`;
  const h = feed.slice(-5).map(f => {
    const age = st.t - f.at, op = Math.max(0.12, 1 - age / 12).toFixed(2); let txt = '';
    if (f.k === 'kill') txt = `☠ ${nm(f.o)} імперію знищено`;
    else if (f.k === 'outpost') txt = `🗼 ${nm(f.a)} зруйнувала Заставу — ${nm(f.b)} гільдія відкрита`;
    else if (f.k === 'guardian') txt = `⚜ ${nm(f.a)} здолала Древнього стража`;
    else if (f.k === 'winter') txt = f.ph === 1 ? '❄ Зима: видобуток −30%, гільдії не лікуються' : f.ph === 2 ? '🌨 Хуртовина: Застави слабшають, удари по гільдіях — ×2 слави' : f.ph === 3 ? '🥶 Велика стужа: Застави впали, гільдії мерзнуть, карту відкрито всім' : '';
    else if (f.k === 'post') txt = `🗼 ${nm(f.o)} захопила аванпост`;
    return txt ? `<div class="kfitem" style="opacity:${op}">${txt}</div>` : '';
  }).join('');
  if (killfeedEl._h !== h) { killfeedEl._h = h; killfeedEl.innerHTML = h; }
}
function updatePeace() {
  if (!peaceEl || !st) return; let t = '';
  if (st.peace > 0) t = '🕊 Мир ' + fmtTime(st.peace) + ' · військо стоїть'; else if (st.me && st.me.storm) t = st.me.storm.ph === 'go' ? `⚔ Штурм: зібралось ${st.me.storm.k} з ${st.me.storm.n}` : '⚔ Штурм триває';
  if (peaceEl._t !== t) { peaceEl._t = t; peaceEl.textContent = t; peaceEl.style.display = t ? 'block' : 'none'; }
}
let lastNote = 0;
function showNotes() {
  if (!st || !st.me || !st.me.notes) return;
  const fresh = st.me.notes.filter(n => n.i > lastNote); if (!fresh.length) return;
  lastNote = fresh[fresh.length - 1].i;
  const n = fresh[fresh.length - 1]; banner(n.t); if (n.k === 'lvl' || n.k === 'quest') sfx('build');
}

// повернутись обличчям до того, кого б'є (найближчий чужий воїн, монстр чи споруда)
function faceFoe(r, s, o) {
  let b = null, bd = 2.4; const t = (x, y, w) => { const d = Math.hypot(x - r.tx, y - r.ty) - w; if (d < bd) { bd = d; b = [x, y]; } };
  for (const u of s.units) if (u.o !== o) t(u.x, u.y, 0); if (o >= 0) { for (const m of s.mobs || []) t(m.x, m.y, 0); for (const q of s.buildings) if (q.o !== o && q.t !== 'landmine') t(q.x, q.y, 0); }
  if (b && Math.hypot(b[0] - r.tx, b[1] - r.ty) > 0.1) r.face = { a: Math.atan2(b[1] - r.ty, b[0] - r.tx), till: performance.now() + 900 };
}
const renderB = {};                                                   // пушки: куди цілиться й коли вистрілила
function aimShot(sh, s, now) {
  const a = Math.atan2(sh.ty - sh.y, sh.tx - sh.x), b = s.buildings.find(q => q.x === sh.x && q.y === sh.y); if (b) { if (b.t === 'cannon') renderB[b.i] = { dir: spDir(a), at: now }; return; }
  let r = null, bd = 0.6; for (const id in renderU) { const u = renderU[id], d = Math.hypot(u.tx - sh.x, u.ty - sh.y); if (d < bd) { bd = d; r = u; } }
  if (r) { r.face = { a, till: now + 900 }; if (!r.ak) spHit(r, now); }
}

// ворог зник зі стану: загинув на очах чи просто зайшов у туман? Біля краю видимості віримо лише пораненому
function diedInSight(r) {
  const x = Math.round(r.tx), y = Math.round(r.ty), dark = (a, b) => a < 0 || b < 0 || a >= W || b >= gridArr.length / W || gridArr[b * W + a] === -2; if (dark(x, y)) return false;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (dark(x + i, y + j)) return r.h < r.m * 0.35; return true;
}
function onState(s) {
  st = s;
  if (s.gridFull || (s.gridDiff && s.gridDiff.length)) markWorldDirty(); if (s.gridFull) invalidateBG();
  if (s.gridFull) { gridArr = s.gridFull; for (let i = 0; i < gridArr.length; i++) if (gridArr[i] !== -2) { seen[i] = 1; mem[i] = gridArr[i]; } }
  else if (s.gridDiff) { const d = s.gridDiff; for (let k = 0; k < d.length; k += 2) { const i = d[k], v = d[k + 1]; gridArr[i] = v; if (v !== -2) { seen[i] = 1; mem[i] = v; } } markDiffDirty(d); }
  if (s.fx) for (const f of s.fx) if (f.k === 'mega') megaFx(f);
  const tNow = performance.now(), alive = new Set(s.units.map(u => u.i));
  for (const id in renderU) { if (!alive.has(+id)) { const u = renderU[id]; if (u.o === me.index ? !u.s : !u.s && diedInSight(u)) { spDie(u, IDX[u.o], performance.now()); sfx('boom'); } delete renderU[id]; } }
  for (const u of s.units) { let r = renderU[u.i]; if (!r) { r = { x: u.x, y: u.y, ang: Math.PI / 2, healT: 0, seed: (u.i * 0.37) % 1 }; renderU[u.i] = r; } r.tx = u.x; r.ty = u.y; r.o = u.o; r.t = u.t; r.h = u.h; r.m = u.m; r.s = u.s; r.v = u.v; if (r.n > (u.n || 1)) r.nT = tNow; r.n = u.n || 1; r.tmp = u.tmp; if (u.ak && !r.ak) { spHit(r, tNow); faceFoe(r, s, u.o); } r.ak = u.ak; if (u.he) { if (!(r.healT > 0)) spHit(r, tNow); r.healT = 0.4; } }
  const aliveM = new Set((s.mobs || []).map(m => m.i));
  for (const id in renderM) if (!aliveM.has(+id)) { const m = renderM[id]; if (diedInSight(m)) spDie(m, 'red', performance.now()); delete renderM[id]; }
  for (const m of (s.mobs || [])) { let r = renderM[m.i]; if (!r) { r = { x: m.x, y: m.y, ang: Math.PI / 2, seed: (m.i * 0.37) % 1 }; renderM[m.i] = r; } r.tx = m.x; r.ty = m.y; r.t = m.t; r.h = m.h; r.m = m.m; if (m.ak && !r.ak) { spHit(r, tNow); faceFoe(r, s, -1); } r.ak = m.ak; }
  for (const id of [...sel.units]) if (!alive.has(id)) sel.units.delete(id);
  if (sel.scout && !s.units.some(u => u.o === me.index && u.s)) sel.scout = false;
  if (sel.building != null && !s.buildings.some(b => b.i === sel.building)) sel.building = null;
  if (s.shots) for (const sh of s.shots) { aimShot(sh, s, tNow); projectiles.push({ x: sh.x, y: sh.y, tx: sh.tx, ty: sh.ty, k: sh.k, t: 0, dur: sh.k === 'ball' ? 0.35 : 0.2 }); sfxShoot(); }
  if (s.fx) for (const f of s.fx) { if (f.k === 'loot') { lootFx(f); continue; } if (f.k === 'mega') continue; effects.push({ x: f.x, y: f.y, t: 0, c: f.k === 'rock' ? '#c9b48a' : '#ffb36b', big: 1 }); sfx('boom'); }
  if (!camInit) { centerOnGuild(); camInit = true; }
  updateRes(); updateArmyBtn(); updateScoutBtn(); updatePeace(); refreshCtx(); renderSquads(); renderMarket(); renderUpgrade();
  updateHudInfo(); updateAbilityBtn(); showNotes(); modesTick();
  if (isOpen(el.unitMenu)) refreshUnitMenu(); if (isOpen(el.buildMenu)) refreshBuildMenu(); syncDock();
  updateMusic();
  renderKillfeed(); pruneGroups(); updatePause();
  if (isOpen(el.techPanel)) renderGuild();
  if (gameKind === 'tutorial') tutorialTick();
}
function centerOnGuild() { const g = st && st.buildings.find(b => b.o === me.index && b.t === 'guild'); if (!g) return; camX = innerWidth / 2 - (g.x * CELL + CELL / 2); camY = innerHeight / 2 - (g.y * CELL + CELL / 2); }
let resSig = '', tipK = null, tipT = 0;
// підказка на ресурсі: скільки його прибуває за хвилину
function resTip(k, ms) { clearTimeout(tipT); tipK = k; if (k && ms) tipT = setTimeout(() => resTip(null), ms); drawTip(); }
function drawTip() {
  let t = document.getElementById('resTip'); if (!tipK || !st || !st.me || !st.me.inc) { if (t) t.classList.add('hidden'); return; }
  if (!t) { t = document.createElement('div'); t.id = 'resTip'; t.setAttribute('role', 'status'); el.game.appendChild(t); }
  const c = document.getElementById('chip_' + tipK); if (!c) return; const r = c.getBoundingClientRect(), v = st.me.inc[tipK], full = st.me.res[tipK] >= st.me.cap;
  if (tipK === 'gold' && GM.mod === 'midas') { const h = '<b>Золото</b><span class="g">Дотик Мідаса: безкінечне</span>'; if (t._h !== h) { t._h = h; t.innerHTML = h; } t.classList.remove('hidden'); t.style.left = Math.max(6, Math.min(innerWidth - t.offsetWidth - 6, r.left)) + 'px'; t.style.top = r.bottom + 6 + 'px'; return; }
  const h = `<b>${RESUA[tipK]}</b><span class="g">+${dec(v)} за хвилину</span><small>${st.me.res[tipK]} / ${st.me.cap}</small>${full ? '<small class="r">Склад повний</small>' : ''}`;
  if (t._h !== h) { t._h = h; t.innerHTML = h; } t.classList.remove('hidden'); t.style.left = Math.max(6, Math.min(innerWidth - t.offsetWidth - 6, r.left)) + 'px'; t.style.top = r.bottom + 6 + 'px';
}
function buildResHud() {
  const it = [['wood', '🌲'], ['stone', '⛏'], ['food', '🍞'], ['gold', '💰']];
  el.res.innerHTML = it.map(([k, e]) => `<button class="chip" id="chip_${k}">${curIcon(k, e)}<b id="res_${k}">0</b></button>`).join('')
    + `<button class="chip gbar" id="guildChip" title="Гільдія: рівень і перки"><span class="gfill" id="res_gfill"></span>${curIcon('guild', '🏛')}<b id="res_guild">1</b></button>`;
  for (const [k] of it) { const c = document.getElementById('chip_' + k); c.onpointerenter = e => { if (e.pointerType === 'mouse') resTip(k); }; c.onpointerleave = e => { if (e.pointerType === 'mouse') resTip(null); }; c.onclick = () => { if (matchMedia('(hover:none)').matches) resTip(tipK === k ? null : k, 4000); }; c.onfocus = () => { if (c.matches(':focus-visible')) resTip(k); }; c.onblur = () => resTip(null); }
  const gc = document.getElementById('guildChip'); if (gc) gc.onclick = () => { if (isOpen(el.techPanel)) { el.techPanel.classList.add('hidden'); syncDock(); } else { closeMenus(); closePanels(); openGuild(); } };
}
function updateRes() {
  if (!st || !st.me) return; const r = st.me.res, cap = st.me.cap;
  const sig = ['wood', 'stone', 'food', 'gold', 'guild'].map(k => { const im = CUR[k]; return (im && im.complete && im.naturalWidth) ? '1' : '0'; }).join('');
  if (sig !== resSig) { buildResHud(); resSig = sig; }
  const set = (k, v) => { const e = document.getElementById('res_' + k); if (e && e.textContent !== String(v)) e.textContent = v; };
  for (const k of ['wood', 'stone', 'food', 'gold']) { const inf = k === 'gold' && GM.mod === 'midas'; set(k, inf ? '∞' : r[k]); const c = document.getElementById('chip_' + k); if (c) { const full = !inf && r[k] >= cap; if (c.classList.contains('full') !== full) c.classList.toggle('full', full); } }
  set('guild', st.me.lvl); if (tipK) drawTip();
  const gf = document.getElementById('res_gfill'); if (gf) gf.style.width = Math.round(Math.min(1, st.me.xp / st.me.xpNeed) * 100) + '%';
  const gc = document.getElementById('guildChip'); if (gc) gc.classList.toggle('ping', st.me.tier >= 0);
  if (st.me.alive === false && (st.winner === null || st.winner === undefined)) banner('Вашу гільдію знищено');
}
function updateScoutBtn() {
  const b = document.getElementById('scoutBtn'); if (!b || !st || !st.me) return;
  const sp = b.querySelector('span'); const t = st.me.hasScout ? 'Розвідник' : ('⏳ ' + fmtTime(st.me.scoutRespawn)); if (sp && sp.textContent !== t) sp.textContent = t;
}
function myUnits() { return st ? st.units.filter(u => u.o === me.index && !u.s) : []; }
const cntIds = q => { let n = 0; for (const u of st.units) if (q.has(u.i)) n += u.n || 1; return n; };
const heads = l => l.reduce((a, u) => a + (u.n || 1), 0);
// 10.2: семеро злились у мегагероя — переносимо вибір і групи на нього, а новачки плавно стають на місце
function megaFx(f) {
  const D = new Set(f.from); if (f.from.some(i => sel.units.has(i))) sel.units.add(f.id); for (const n of [1, 2, 3, 4]) if (f.from.some(i => groups[n].has(i))) groups[n].add(f.id);
  for (const i of D) { sel.units.delete(i); for (const n of [1, 2, 3, 4]) groups[n].delete(i); delete renderU[i]; } effects.push({ x: f.x, y: f.y, t: 0, c: '#ffd76a' });
}
function selectAll() { sel.units = new Set(myUnits().map(u => u.i)); sel.building = null; sel.scout = false; refreshCtx(); }
// повторний вибір того самого — знімає вибір
function unpick() { sel.units.clear(); sel.scout = false; sel.building = null; squadAssign = false; sfx('select'); ctxSig = '?'; refreshCtx(); renderSquads(true); syncDock(); }
function isPicked(set) { return !sel.scout && sameSet(sel.units, set); }
function selectScout() { const sc = st && st.units.find(u => u.o === me.index && u.s); if (sc) { if (sel.scout) return unpick(); sel.units = new Set([sc.i]); sel.scout = true; sel.building = null; flash(document.getElementById('scoutBtn')); } else banner('🔭 Розвідник повернеться до гільдії за ' + fmtTime(st.me.scoutRespawn)); refreshCtx(); }
function nearestBarracks() { const bs = st ? st.buildings.filter(b => b.o === me.index && b.t === 'barracks') : []; return bs[0] || null; }
function produce(type) {
  if (!st || !st.me) return; const M = st.me; const info = UNIT_INFO.find(x => x[0] === type); if (!info) return;
  const lv = info[2] === 'plac' ? M.plac : M.zod; if (lv < info[3]) { banner('Потрібно: ' + (info[2] === 'plac' ? 'Плац ' : 'Зодчівня ') + info[3]); return; }
  if (SIEGE[type] && !M.workshop) { banner('Потрібна Майстерня'); return; }
  if (type === 'commander' && M.hasCommander) { banner('Командир може бути лише один'); return; }
  if (!nearestBarracks()) { banner('Потрібна казарма'); return; }
  if (M.army >= M.cap2) { banner('Ліміт армії — побудуй ще казарму'); return; }
  if (!canAfford(uCost(type))) { banner('🚫 ' + costLackMsg(uCost(type))); return; }
  socket.emit('command', { type: 'produce', unit: type }); sfx('build');
}
function buyFlag() { if (!st || !st.me) return; if (st.me.flagCap <= 0) { banner('🚩 Прапори відкриває Дозор 2 у Заставі'); return; } if (st.me.flagsTotal >= st.me.flagCap) { banner('Максимум прапорів: ' + st.me.flagCap); return; } if (!canAfford(bCost('flag'))) { banner('🚫 ' + costLackMsg(bCost('flag'))); return; } socket.emit('command', { type: 'buyFlag' }); banner('🚩 Прапор куплено — обери розвідника й постав його'); }
function peaceHold() { if (!(st && st.peace > 0)) return false; banner('🕊 Мир: військо рушить через ' + fmtTime(st.peace)); sfx('deny'); return true; }
function sendMove(col, row) {
  if (!sel.units.size || peaceHold()) return;
  socket.emit('command', { type: 'move', ids: [...sel.units], x: col, y: row });
  if (!sel.scout) { const enemy = st.units.some(u => u.o !== me.index && Math.round(u.x) === col && Math.round(u.y) === row) || st.buildings.some(b => b.o !== me.index && Math.abs(b.x - col) <= 1 && Math.abs(b.y - row) <= 1) || (st.mobs || []).some(m => Math.abs(m.x - col) <= 1 && Math.abs(m.y - row) <= 1);
    pingMark(col, row, enemy ? '#ff6b6b' : '#ffdd7a'); banner(enemy ? '⚔ Атакуємо ціль!' : (seen[row * W + col] && crossesRiver(col, row) ? '⚔ Ідемо через міст' : '⚔ Ідемо — б\'ємось дорогою')); } else pingMark(col, row, '#9fe0ff');
}
function crossesRiver(col, row) { if (!sideC) return false; const u = st.units.find(u => sel.units.has(u.i)); if (!u) return false; const a = sideC[Math.round(u.y) * W + Math.round(u.x)], b = sideC[row * W + col]; return a > 0 && b > 0 && a !== b; }
function closePanels() { for (const p of [marketPanel, upgPanel, alchPanel, orderMenu, groupMenu]) if (p) p.classList.add('hidden'); abilityMode = stormMode = rallyMode = false; }
function costStr(c) { const p = []; if (c.wood) p.push(curIcon('wood','🌲') + c.wood); if (c.stone) p.push(curIcon('stone','⛏') + c.stone); if (c.food) p.push(curIcon('food','🍞') + c.food); if (c.gold) p.push(curIcon('gold','💰') + c.gold); return p.join(' '); }
function canAfford(c) { const r = st && st.me ? st.me.res : {}; return (r.wood || 0) >= (c.wood || 0) && (r.stone || 0) >= (c.stone || 0) && (r.food || 0) >= (c.food || 0) && (r.gold || 0) >= (c.gold || 0); }
function computeBuildable() {
  buildable = new Set(); if (!st) return;
  const g = st.buildings.find(b => b.o === me.index && b.t === 'guild');
  const R = st.me ? st.me.buildR : 8;
  if (g) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const c = g.x + dx, r = g.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.add(r * W + c); }
  if (buildMode !== 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag' && (b.fs === undefined || b.fu < b.fs)) for (let dy = -FLAG_RADIUS; dy <= FLAG_RADIUS; dy++) for (let dx = -FLAG_RADIUS; dx <= FLAG_RADIUS; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.add(r * W + c); }
  if (buildMode !== 'wall' && buildMode !== 'landmine') for (const b of st.buildings) { if (b.t === 'landmine') continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.delete(r * W + c); } }
  else for (const b of st.buildings) if (b.t !== 'landmine') buildable.delete(b.y * W + b.x);
  if (buildMode === 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag') for (let dy = -FLAG_RADIUS; dy <= FLAG_RADIUS; dy++) for (let dx = -FLAG_RADIUS; dx <= FLAG_RADIUS; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.delete(r * W + c); }
  if (nobuildC) for (const i of [...buildable]) if (nobuildC[i]) buildable.delete(i);
}
function inBuildZone(col, row, t) {
  const g = st.buildings.find(b => b.o === me.index && b.t === 'guild');
  const R = st.me ? st.me.buildR : 8;
  if (g && cheb(g.x, g.y, col, row) <= R) return true;
  if (t !== 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag' && (b.fs === undefined || b.fu < b.fs) && cheb(b.x, b.y, col, row) <= FLAG_RADIUS) return true;
  return false;
}
function costLackMsg(cst) { const need = [], r = st.me.res; if ((cst.wood || 0) > r.wood) need.push('дерева'); if ((cst.stone || 0) > r.stone) need.push('каменю'); if ((cst.food || 0) > r.food) need.push('їжі'); if ((cst.gold || 0) > r.gold) need.push('золота'); return 'Недостатньо ' + (need.join(', ') || 'ресурсів'); }
function buildBlockReason(col, row) {
  const t = buildMode;
  if (col < 0 || col >= W || row < 0 || row >= H) return 'Поза межами карти';
  if (terr && terr[row * W + col] === 1) return 'Це вода — тут не будують';
  if (terr && terr[row * W + col] === 4) return 'Це гори — тут не будують';
  if (GM.tree && Math.max(Math.abs(col - GM.tree.x), Math.abs(row - GM.tree.y)) <= 2) return 'Тут росте Дерево знань';
  if (GM.tree && (t === 'cannon' || t === 'landmine') && terr[row * W + col] === 3) return 'Біля Дерева можна ставити лише вежі';
  if (nobuildC && nobuildC[row * W + col]) return 'Біля мосту будувати не можна — переправа має лишатися вільною';
  if (st.buildings.some(b => b.x === col && b.y === row && b.t !== 'landmine')) return 'Тут вже є споруда';
  if (t === 'wall') { if (st.buildings.some(b => b.o === me.index && b.t === 'flag' && cheb(b.x, b.y, col, row) <= FLAG_RADIUS)) return 'Стіни не можна ставити біля прапора'; }
  else if (t !== 'landmine') { if (st.buildings.some(b => b.t !== 'landmine' && cheb(b.x, b.y, col, row) <= 1)) return 'Занадто близько до іншої споруди (потрібен проміжок)'; }
  if (!inBuildZone(col, row, t)) return 'Поза зоною гільдії/прапора';
  if (!canAfford(bCost(t))) return costLackMsg(bCost(t));
  return null;
}
let bannerTimer = null;


function flash(b) { if (!b) return; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 150); }

let techSig = '';
let actx = null;
function sfxInit() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); updateMusic(); }
// ===== Музика з /music, синхронізована з часом гри =====
// меню й лобі — main_menu · початок бою — peace · ріг перед війною — horn · війна — три треки по колу · зима — winter · кінець — win / lose
let musicOn = true, curTrack = null, endMusic = null, warIdx = 0, musicBlocked = false;
const MUSIC_VOL = 0.55, TRK = {}; let MUS_PEACE_END = 83, MUS_WAR_START = 90;   // довший мир — мелодія йде по колу
const TRK_SRC = { menu: 'main_menu_ost', peace: 'peace_music', horn: 'horn', war0: 'war_music', war1: 'war_music_2', war2: 'war_music_3', winter: 'winter_ost', win: 'win_ost', lose: 'lose_ost' };
const TRK_VOL = { menu: 0.45, winter: 0.55, win: 0.6, lose: 0.5 };
// трек вантажиться лише тоді, коли справді потрібен
function trk(k) {
  if (TRK[k]) return TRK[k]; const a = new Audio(); a.preload = 'none'; a.src = 'music/' + TRK_SRC[k] + '.mp3'; a.loop = k === 'menu' || k === 'winter' || k === 'peace';
  if (k.startsWith('war')) { const nx = () => { if (curTrack !== k) return; warIdx = (warIdx + 1) % 3; updateMusic(); }; a.addEventListener('ended', nx); a.addEventListener('error', () => setTimeout(nx, 1500)); }
  return (TRK[k] = a);
}
function musicStopAll() { for (const k in TRK) { clearInterval(TRK[k]._f); try { TRK[k].pause(); } catch (e) {} } curTrack = null; }
function fadeOut(a) { clearInterval(a._f); a._f = setInterval(() => { const v = a.volume - 0.06; if (v <= 0) { clearInterval(a._f); a.pause(); } else a.volume = v; }, 60); }
function updateMusic() {
  if (!musicOn || document.hidden) { if (curTrack) musicStopAll(); return; }
  const live = st && st.t != null, t = live ? st.t : 0;
  const want = endMusic || (!live ? 'menu' : t < MUS_PEACE_END ? 'peace' : t < MUS_WAR_START ? 'horn' : st.phase >= 1 ? 'winter' : 'war' + warIdx);
  const vol = TRK_VOL[want] || MUSIC_VOL;
  if (want !== curTrack) {
    if (musicBlocked) return;
    if (curTrack && TRK[curTrack]) fadeOut(TRK[curTrack]);
    const a = trk(want); clearInterval(a._f); curTrack = want; a.volume = vol;
    try { const at = want === 'peace' ? (a.duration ? t % a.duration : t % 83) : want === 'horn' ? t - MUS_PEACE_END : 0; if (Math.abs((a.currentTime || 0) - at) > 1.5) a.currentTime = at; } catch (e) {}
    const p = a.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') { musicBlocked = true; if (curTrack === want) curTrack = null; } });   // браузер чекає першого дотику
  } else if (want === 'peace') { const a = TRK.peace, c = t; a.volume = c < MUS_PEACE_END - 3 ? vol : Math.max(0, vol * (MUS_PEACE_END - c) / 3); }
}
for (const ev of ['pointerup', 'keydown']) addEventListener(ev, () => { if (musicBlocked || !curTrack) { musicBlocked = false; updateMusic(); } });
document.addEventListener('visibilitychange', updateMusic);
function toggleMusic() { musicOn = !musicOn; musicBlocked = false; savePrefs(); updateMusic(); syncGameMenu(); }
function tone(type, f0, f1, dur, vol) { if (muted || !actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); const t = actx.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur + 0.02); } catch (e) {} }
let lastShoot = 0;
function sfxShoot() { const n = performance.now(); if (n - lastShoot < 70) return; lastShoot = n; tone('square', 620, 240, 0.1, 0.05); }
function sfx(kind) { if (kind === 'boom') tone('sawtooth', 190, 45, 0.28, 0.09); else if (kind === 'build') tone('triangle', 300, 520, 0.12, 0.06); else if (kind === 'select') tone('sine', 480, 480, 0.06, 0.04); else if (kind === 'alarm') { tone('square', 520, 520, 0.12, 0.05); setTimeout(() => tone('square', 390, 390, 0.18, 0.05), 150); } else if (kind === 'deny') tone('square', 170, 90, 0.16, 0.06); }

const ptrs = new Map();
let mode = null, startX = 0, startY = 0, moved = false, box = null, panMid = null, pinchDist = 0, suppress = false, lastX = 0, lastY = 0;
function setupCanvas() {
  canvas = document.getElementById('cv'); ctx = canvas.getContext('2d'); addEventListener('resize', resize); resize();
  addEventListener('orientationchange', () => setTimeout(resize, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
  document.addEventListener('webkitfullscreenchange', () => setTimeout(resize, 60));
  canvas.addEventListener('pointerdown', e => {
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); canvas.setPointerCapture(e.pointerId); sfxInit();
    if (ptrs.size === 1) { if (suppress) return; startX = lastX = e.clientX; startY = lastY = e.clientY; moved = false; box = { x0: startX, y0: startY, x1: startX, y1: startY }; mode = 'single'; }
    else if (ptrs.size === 2) { mode = 'multi'; box = null; const p = [...ptrs.values()]; panMid = { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
  });
  canvas.addEventListener('pointermove', e => {
    const rec = ptrs.get(e.pointerId); if (!rec) return; rec.x = e.clientX; rec.y = e.clientY;
    if (mode === 'single' && ptrs.size === 1 && !suppress) {
      if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 8) moved = true;
      if (selectMode) { box.x1 = e.clientX; box.y1 = e.clientY; } else { camX += e.clientX - lastX; camY += e.clientY - lastY; }
      lastX = e.clientX; lastY = e.clientY;
    } else if (ptrs.size >= 2) {
      const p = [...ptrs.values()]; const mx = (p[0].x + p[1].x) / 2, my = (p[0].y + p[1].y) / 2, d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (panMid) { camX += mx - panMid.x; camY += my - panMid.y; } if (pinchDist > 0) zoomAt(mx, my, d / pinchDist); panMid = { x: mx, y: my }; pinchDist = d;
    }
  });
  canvas.addEventListener('pointerup', e => {
    const wasSingle = (mode === 'single' && ptrs.size === 1); ptrs.delete(e.pointerId);
    if (wasSingle && !suppress) { if (selectMode && moved) finalizeBox(); else if (!moved) tap(startX, startY); }
    if (ptrs.size >= 1) suppress = true;
    if (ptrs.size === 0) { if (mode === 'multi') snapZoom(panMid ? panMid.x : null, panMid ? panMid.y : null, 0); suppress = false; mode = null; box = null; panMid = null; }
  });
  canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (ptrs.size === 0) { if (mode === 'multi') snapZoom(null, null, 0); suppress = false; mode = null; box = null; } });
}
function resize() { DPR = Math.min(devicePixelRatio || 1, QUAL.mode === 'eco' ? 1 : QUAL.mode === 'high' ? 2 : QUAL.cap); canvas.width = Math.round(innerWidth * DPR); canvas.height = Math.round(innerHeight * DPR); if (typeof invalidateBG === 'function') invalidateBG(); }
let mapOverview = false, savedView = null;
function fitWholeMap() {
  const mb = document.getElementById('modeBtn');
  if (!mapOverview) { savedView = { CELL, camX, camY }; const c = Math.min(innerWidth / W, innerHeight / H); CELL = c; camX = (innerWidth - W * c) / 2; camY = (innerHeight - H * c) / 2; mapOverview = true; banner('🗺 Уся карта — тапни «Огляд» ще раз, щоб повернутись'); }
  else { if (savedView) { CELL = savedView.CELL; camX = savedView.camX; camY = savedView.camY; } mapOverview = false; banner('Звичайний масштаб'); }
  if (mb) mb.classList.toggle('on', mapOverview); document.body.classList.toggle('overview', mapOverview);
}
function zoomAt(mx, my, ratio) { if (mapOverview) { mapOverview = false; document.body.classList.remove('overview'); const mb = document.getElementById('modeBtn'); if (mb) mb.classList.remove('on'); } const old = CELL; let nw = clamp(CELL * ratio, 12, 52); if (Math.abs(nw - old) < 0.01) return; const wx = (mx - camX) / old, wy = (my - camY) / old; CELL = nw; camX = mx - wx * CELL; camY = my - wy * CELL; }
function finalizeBox() {
  const x0 = Math.min(box.x0, box.x1), x1 = Math.max(box.x0, box.x1), y0 = Math.min(box.y0, box.y1), y1 = Math.max(box.y0, box.y1); const ids = [];
  for (const u of myUnits()) { const sx = u.x * CELL + CELL / 2 + camX, sy = u.y * CELL + CELL / 2 + camY; if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) ids.push(u.i); }
  if (ids.length) { sel.units = new Set(ids); sel.building = null; sel.scout = false; sel.diplo = null; sfx('select'); refreshCtx(); }
}
let mapTap = [0, 0, -1e9];
addEventListener('click', e => { if (performance.now() - mapTap[2] < 600 && e.target !== canvas && Math.hypot(e.clientX - mapTap[0], e.clientY - mapTap[1]) < 24) { e.stopPropagation(); e.preventDefault(); } }, true);
function tap(px, py) { mapTap = [px, py, performance.now()];
  if (!st) return;
  const col = Math.floor((px - camX) / CELL), row = Math.floor((py - camY) / CELL);
  if (col < 0 || col >= W || row < 0 || row >= H) return;
  if (abilityMode) { if (gridArr[row * W + col] === -2) { banner('🪨 Треба бачити ціль — постав туди розвідника чи військо'); sfx('deny'); return; } socket.emit('command', { type: 'ability', x: col, y: row }); abilityMode = false; effects.push({ x: col, y: row, t: 0, c: '#c9b48a', big: 1 }); banner('🪨 Каменепад!'); ctxSig = ''; refreshCtx(); return; }
  if (buildMode) { const reason = buildBlockReason(col, row); if (reason) { banner('🚫 ' + reason); sfx('deny'); return; } socket.emit('command', { type: 'build', build: buildMode, cx: col, cy: row }); sfx('build'); if (buildMode !== 'wall' && buildMode !== 'landmine') { buildMode = null; buildable = null; modes(); } return; }
  if (stormMode) { stormTap(col, row); return; }
  if (rallyMode) { rallyTap(col, row); return; }
  if (attackMode) { sendOrder(col, row); return; }
  const uids = st.units.filter(u => u.o === me.index && !u.s && Math.round(u.x) === col && Math.round(u.y) === row).map(u => u.i);
  if (uids.length) { if (isPicked(new Set(uids))) return unpick(); sel.units = new Set(uids); sel.building = null; sel.scout = false; sfx('select'); refreshCtx(); return; }
  const sc = st.units.find(u => u.o === me.index && u.s && Math.round(u.x) === col && Math.round(u.y) === row);
  if (sc) { if (sel.scout) return unpick(); sel.units = new Set([sc.i]); sel.scout = true; sel.building = null; sfx('select'); refreshCtx(); return; }
  const b = st.buildings.find(bb => bb.t !== 'landmine' && bb.x === col && bb.y === row) || st.buildings.find(bb => bb.x === col && bb.y === row) || (!sel.units.size && st.buildings.find(bb => bb.x === col && bb.y === row + 1 && ['tower', 'outpost', 'guild', 'flag'].includes(bb.t)));
  if (b && b.con && !sel.units.size) { banner('🏗 ' + BNAME[b.t] + ': ще ' + b.con + ' с. Поки будується, її не можна атакувати чи прокачувати'); return; }
  if (b && !b.con && !(sel.units.size && b.o !== me.index)) {
    sel.building = b.i; sel.units.clear(); sel.scout = false; sfx('select');
    if (b.o === me.index) { if (b.t === 'drill') openUpgrade('plac'); else if (b.t === 'craft') openUpgrade('zod'); else if (b.t === 'outpost') openUpgrade('dozor'); else if (b.t === 'market') openMarket(); else if (b.t === 'alchemist') openAlch(); else if (b.t === 'farmstead') banner('🏡 Хутір: потроху дає всі чотири ресурси — навіть коли все витрачено'); else if (b.t === 'storage') banner('📦 Склад: +100 місця для кожного ресурсу (зараз ' + st.me.cap + ')'); else if (b.t === 'guild') banner(b.pr ? '🏛 Гільдія під захистом Застави — поки Застава стоїть, ворог її не зачепить' : '🏛 Гільдія відкрита — Заставу втрачено!'); else banner(`${BNAME[b.t] || 'Споруда'} — HP ${b.h}/${b.m}`); }
    else banner(`${CNAME[IDX[b.o]]} ${BNAME[b.t] || 'споруда'} — HP ${b.h}/${b.m}` + (b.t === 'guild' && b.pr ? ' · 🛡 спершу зруйнуй Заставу' : ''));
    refreshCtx(); return;
  }
  if (sel.units.size) { sendMove(col, row); return; }
  if (GM.tree && Math.max(Math.abs(col - GM.tree.x), Math.abs(row - GM.tree.y)) <= 1) { banner('🌳 Дерево знань: воїни в колі приносять очки. Рахуються до 20 на гравця'); return; }
  const mob = (st.mobs || []).find(m => Math.abs(m.x - col) <= 0.8 && Math.abs(m.y - row) <= 0.8);
  if (mob) { const I = MOB_INFO[mob.t]; banner(`${I[0]} ${I[1]} — ${mob.h}/${mob.m} HP · розбий табір заради слави й ресурсів`); return; }
  const post = (st.posts || []).find(q => Math.abs(q.x - col) <= 1 && Math.abs(q.y - row) <= 1);
  if (post) { banner(post.o === me.index ? '🗼 Твій аванпост: бачить далеко навколо. Стеж, щоб не відбили' : '🗼 ' + (post.o < 0 ? 'Нічийний аванпост' : 'Ворожий аванпост') + ' — тримай у колі воїна 1 хвилину без ворогів, і він твій'); return; }
  const wasSel = sel.building != null || sel.scout || [el.unitMenu, el.buildMenu, el.techPanel, orderMenu, marketPanel, upgPanel, alchPanel, el.gameMenu].some(isOpen);
  sel.building = null; sel.scout = false; refreshCtx(); closePanels(); closeMenus();
  if (!wasSel) {
    const i = row * W + col;
    if (gridArr[i] === -2 && !seen[i]) { banner('🌫 Нерозвідана земля — відправ розвідника'); return; }
    if (terr && terr[i] === 1) banner(GM.mod === 'bigwater' ? '🌊 Вода — у цій долині Злату можна перейти лише центральним мостом' : '🌊 Вода — Злату переходь мостами (їх три)');
    else if (terr && terr[i] === 4) banner('⛰ Гори — не пройти й не збудувати. Обходь');
    else if (terr && terr[i] === 2) banner('🌉 Міст — його не зруйнувати, і біля нього не можна будувати');
    else if (terr && terr[i] === 3) banner(GM.tree ? '🌳 Коса біля Дерева: вежі ставлять біля прапора, пушки й міни — ні' : '⚜ Золота коса — тут шахта видобуває золото. Острів стереже Древній страж');
    else { const B = BIOMES[biomes[i]]; if (B) banner('🗺 ' + B.name + ' — ' + B.info); }
  }
}

let lastFrameT = 0;
function draw(ts) {
  requestAnimationFrame(draw); if (!canvas || document.hidden) return;
  const now = ts || performance.now(); const cap = fpsCap();
  if (cap && lastFrameT && now - lastFrameT < 1000 / cap - 4) return;          // обмеження кадрів — менше гріється
  const dt = Math.min(0.1, Math.max(0, (now - (lastFrameT || now)) / 1000)); lastFrameT = now; const t0w = performance.now();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!st || !biomes || !gridArr || !RV.map) { ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight); return; }
  // плавність не залежить від частоти екрана (60/90/120 Гц)
  const k = 1 - Math.exp(-dt * 14), ka = 1 - Math.exp(-dt * 9);
  for (const id in renderU) { const r = renderU[id]; const dx = r.tx - r.x, dy = r.ty - r.y; r.x += dx * k; r.y += dy * k; spStep(r, Math.hypot(dx, dy) * k, dt); if (r.face && now < r.face.till && !(r.mvT > 0)) r.ang = lerpAng(r.ang, r.face.a, ka * 1.6); else if (Math.hypot(dx, dy) > 0.04) r.ang = lerpAng(r.ang, Math.atan2(dy, dx), ka); if (r.healT > 0) r.healT -= dt; }
  for (const id in renderM) { const r = renderM[id], dx = r.tx - r.x, dy = r.ty - r.y; r.x += dx * k; r.y += dy * k; spStep(r, Math.hypot(dx, dy) * k, dt); if (r.face && now < r.face.till) r.ang = lerpAng(r.ang, r.face.a, ka * 1.6); else if (Math.hypot(dx, dy) > 0.04) r.ang = lerpAng(r.ang, Math.atan2(dy, dx), ka); }
  spriteWork(IS_TOUCH ? 5 : 8);
  darkness += ((st.night ? 0.28 : 0) - darkness) * Math.min(1, dt * 1.8); rain += ((st.weather === 'rain' && !st.phase ? 1 : 0) - rain) * Math.min(1, dt * 1.8);
  stepZoomAnim(dt);
  drawWorldBG(now, mode === 'multi');          // місцевість+територія+туман — готове полотно, копіюється 1:1
  if (darkness > 0.01) { ctx.fillStyle = `rgba(14,22,60,${darkness * 1.5})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }   // ніч
  ctx.save(); ctx.translate(camX, camY);
  drawBuildGrid(); drawMines(); labelQueue = []; drawScene(now); drawFound(now); drawLabels(); drawProjectiles(); drawEffects();
  ctx.restore();
  if (rain > 0.02 && !lowFx()) drawRain();
  if (!lowFx()) drawSnow(now, dt); else if (st.phase) { ctx.fillStyle = 'rgba(220,232,255,.06)'; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  if (selectMode && box && moved) { const x0 = Math.min(box.x0, box.x1), y0 = Math.min(box.y0, box.y1), w = Math.abs(box.x1 - box.x0), h = Math.abs(box.y1 - box.y0); ctx.fillStyle = 'rgba(245,197,66,.10)'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = '#ffdd7a'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.strokeRect(x0, y0, w, h); ctx.setLineDash([]); }
  for (const e of effects) e.t += dt; effects = effects.filter(e => e.t < (e.d || 0.5));
  for (const p of projectiles) p.t += dt; projectiles = projectiles.filter(p => p.t < p.dur + 0.12);
  drawMinimap(now);
  qualityTick(performance.now() - t0w, now);
}
// усе, що стоїть на землі, малюємо від дальнього до ближнього: воїн за вежею ховається за нею, перед вежею — видно весь
const hpQueue = [];
function drawScene(now) {
  hpQueue.length = 0; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium'; const L = [], wm = wallConn(), gy = {}; for (const b of st.buildings) if (b.t === 'guild') gy[b.o] = b.y;
  for (let i = corpses.length - 1; i >= 0; i--) { const q = corpses[i]; if (now - q.at > 1500) corpses.splice(i, 1); else L.push([q.y - 0.4, 0, q]); }
  for (const b of st.buildings) if (b.t !== 'landmine' && !offscreen(b.x * CELL + CELL / 2 + camX, b.y * CELL + CELL / 2 + camY)) { drawBaseMarks(b); L.push([b.y, 1, b]); }
  for (const q of st.posts || []) L.push([q.y, 2, q]);
  for (const id in renderM) { const m = renderM[id]; if (!offscreen(m.x * CELL + camX, m.y * CELL + camY)) L.push([m.y + 0.1, 3, m]); }
  for (const id in renderU) { const u = renderU[id]; if (!offscreen(u.x * CELL + CELL / 2 + camX, u.y * CELL + CELL / 2 + camY)) L.push([u.y + 0.12, 4, u, +id]); }
  for (const g of st.gifts || []) L.push([g.y, 5, g]); if (GM.tree) { drawTreeZone(now); L.push([GM.tree.y + 0.9, 6, 0]); } drawRally(now);
  L.sort((a, b) => a[0] - b[0]);
  for (const q of L) if (q[1] === 4) drawUnitMark(q[2], q[3], now);
  for (const q of L) { const k = q[1], o = q[2]; if (k === 0) drawCorpse(o, now); else if (k === 1) drawBuilding(o, now, wm, gy); else if (k === 2) drawPost(o, now); else if (k === 3) drawMob(o, now); else if (k === 4) drawUnit(o, q[3], now); else if (k === 6) drawTree(now); else drawGift(o, now); }
  for (const h of hpQueue) if (h[5]) progBar(h[0], h[1], h[2], h[3], h[4]); else hpBar(...h);
}
function drawCorpse(q, now) {
  const e = now - q.at, x = q.x * CELL + CELL / 2, y = q.y * CELL + CELL * 0.62, k = CELL / (SP_UNIT[q.t] || SP_UNIT.default) / SP.metaP; if (offscreen(x + camX, y + camY)) return;
  ctx.globalAlpha = Math.max(0, Math.min(1, (1500 - e) / 600)); spDraw(q.t, q.team, 'death', q.dir, Math.min(4, e / 90), x, y, k); ctx.globalAlpha = 1;
}
function drawBaseMarks(b) {
  const x = b.x * CELL + CELL / 2, y = b.y * CELL + CELL / 2, c = COL[IDX[b.o]]; if (sel.building !== b.i) return; const sz = BSIZE[b.t] || 1.6;
  if (BUILD_RANGE[b.t]) { ctx.save(); ctx.translate(x, y); ring(c, BUILD_RANGE[b.t]); ctx.restore(); }
  const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 220); ctx.strokeStyle = `rgba(255,236,160,${pulse})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.22, CELL * 0.58 * sz, CELL * 0.42 * sz, 0, 0, 7); ctx.stroke();
}
// який атлас і яка анімація потрібні споруді зараз
function bldSprite(b, now, wm) {
  let key = b.t, anim = 'idle', dir = 0, f = now / 1000 * 9 + (b.i * 3) % 8;
  if (b.t === 'guild') key = 'guild' + (b.gl > 12 ? 3 : b.gl > 6 ? 2 : 1);
  else if (b.t === 'mine') key = biomes[b.y * W + b.x] === 6 ? 'goldmine' : 'mine';
  else if (b.t === 'market') anim = st.night ? 'closed' : 'open';
  else if (b.t === 'drill' || b.t === 'workshop') f = now / 1000 * 11 + b.i;
  else if (b.t === 'cannon') { const r = renderB[b.i]; dir = r ? r.dir : 0; if (r && now - r.at < 640) { anim = 'fire'; f = (now - r.at) / 80; } else f = 0; }
  else if (b.t === 'wall') { const h = (dx, dy) => wm.get((b.y + dy) * W + b.x + dx) === b.o; anim = (h(0, -1) ? 'N' : '') + (h(1, 0) ? 'E' : '') + (h(0, 1) ? 'S' : '') + (h(-1, 0) ? 'W' : '') || 'O'; f = 0; }
  return [key, anim, dir, f];
}
/** ставить споруду на землю; узимку — засніжений атлас, щойно він готовий */
function putBld(key, team, anim, dir, f, x, gy) {
  const k = CELL / (SP_BLD[key] || SP_BLD.default) / SP.metaP, w = key + '_w'; if (st.phase >= 1 && SP.meta && SP.meta.k[w]) { const h = spDraw(w, team, anim, dir, f, x, gy, k); if (h) return h; }
  return spDraw(key, team, anim, dir, f, x, gy, k);
}
function canUp(b, w) { const n = b.o === me.index && st.me && st.me.ups[w]; return !!n && st.me.lvl >= n.need && canAfford(n.cost); }   // вистачає і рівня гільдії, і ресурсів
function drawBuilding(b, now, wm, gy) {
  const x = b.x * CELL + CELL / 2, y = b.y * CELL + CELL / 2, c = COL[IDX[b.o]], col = IDX[b.o], sz = BSIZE[b.t] || 1.6; const nameY = gy[b.o] != null && b.y < gy[b.o] ? y - CELL * 1.0 : y + CELL * 1.0;
  if (b.con) return drawSite(b, x, y, col, now, wm);
  const [key, anim, dir, f] = bldSprite(b, now, wm), g = y + CELL * (b.t === 'wall' ? 0.25 : 0.2); let top = putBld(key, col, anim, dir, f, x, g);
  if (!top) { const im = sprite(col, b.t); if (b.t === 'wall' && !im) drawWall(b, x, y, c, wm); else if (im) drawSpr(im, x, y, CELL * sz); else drawBuildingShape(b, x, y, c); top = CELL * sz * 0.62; }
  if (b.t === 'guild' && b.gl != null) labelQueue.push({ x: x, y: y + CELL * 0.86, ic: b.pr ? '🛡' : null, text: '★' + b.gl, color: '#ffe39a', size: 0.42 });
  if (b.t === 'outpost') labelQueue.push({ x: x, y: nameY, text: 'Застава', color: c, size: 0.34, up: canUp(b, 'dozor') });
  if ((b.t === 'drill' || b.t === 'craft') && b.o === me.index && st.me) labelQueue.push({ x: x, y: nameY, text: (b.t === 'drill' ? 'Плац ' + st.me.plac : 'Зодчівня ' + st.me.zod), color: '#ffe39a', size: 0.32, up: canUp(b, b.t === 'drill' ? 'plac' : 'zod') });
  if (b.t === 'barracks' && b.q) { hpQueue.push([x, y + CELL * 0.62, CELL * 0.8, b.prog || 0, '#f5c542', 1]); if (b.q > 1) labelQueue.push({ x: x + CELL * 0.5, y: y + CELL * 0.5, text: '×' + b.q, color: '#fff', size: 0.34 }); }
  hpQueue.push([x, g - Math.min(top, CELL * 2.1) - CELL * 0.08, b.h, b.m, CELL * 0.85]);
}
// відбудова: споруда «росте» знизу вгору за риштуванням, над нею — скільки лишилось
function drawSite(b, x, y, col, now, wm) {
  const q = 1 - b.con / 60, g = y + CELL * 0.2, w = CELL * 0.72, h = CELL * 1.05, [key, anim, dir] = bldSprite(b, now, wm);
  ctx.save(); ctx.globalAlpha = 0.28; putBld(key, col, anim, dir, 0, x, g); ctx.globalAlpha = 1; ctx.beginPath(); ctx.rect(x - CELL * 1.5, g + CELL * 0.6 - CELL * 2 * q, CELL * 3, CELL * 2); ctx.clip(); putBld(key, col, anim, dir, 0, x, g); ctx.restore();
  ctx.lineCap = 'round'; for (const [cl, lw] of [['#2e1c10', 0.12], ['#b0824f', 0.065]]) { ctx.strokeStyle = cl; ctx.lineWidth = CELL * lw; ctx.beginPath(); for (const s of [-1, 0, 1]) { ctx.moveTo(x + s * w, g + CELL * 0.3); ctx.lineTo(x + s * w, g + CELL * 0.3 - h); } for (const k of [0.36, 0.86]) { ctx.moveTo(x - w * 1.12, g + CELL * 0.3 - h * k); ctx.lineTo(x + w * 1.12, g + CELL * 0.3 - h * k); } ctx.moveTo(x - w, g + CELL * 0.3); ctx.lineTo(x, g + CELL * 0.3 - h * 0.86); ctx.stroke(); }
  hpQueue.push([x, g + CELL * 0.42, CELL * 1.2, q, '#f5c542', 1]); labelQueue.push({ x, y: g - h * 0.95, text: b.con + ' с', color: '#ffe39a', size: 0.42 });
}
function progBar(cx, top, w, f, color) { const h = Math.max(3, CELL * 0.1); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(cx - w / 2 - 1, top - 1, w + 2, h + 2); ctx.fillStyle = color; ctx.fillRect(cx - w / 2, top, w * Math.max(0, Math.min(1, f)), h); }
function drawUnitMark(u, id, now) {                                      // аури й кільце кольору імперії — під усіма
  const x = u.x * CELL + CELL / 2, y = u.y * CELL + CELL * 0.62, c = COL[IDX[u.o]], usz = (USIZE[u.s ? 'scout' : u.t] || 1.15) * (u.n > 1 ? MEGA_K : 1);
  if (u.n > 1 && CELL >= 9) megaRing(u, x, y, usz, now);
  if (u.t === 'commander') drawAura(x, y, 7, c, false);
  if (u.t === 'priest') drawAura(x, y, 5, '#7fe0a0', true, u.healT);
  if (u.o === me.index && sel.units.has(id)) { const pulse = 0.65 + 0.35 * Math.sin(now / 180); ctx.strokeStyle = `rgba(255,255,255,${pulse})`; ctx.lineWidth = Math.max(2, CELL * 0.09); ctx.beginPath(); ctx.ellipse(x, y, CELL * 0.42 * usz, CELL * 0.29 * usz, 0, 0, 7); ctx.stroke(); }
  else if (CELL >= 13 && !u.nc && !(u.n > 1)) { ctx.strokeStyle = c; ctx.globalAlpha = u.o === me.index ? 0.75 : 0.95; ctx.lineWidth = Math.max(1.5, CELL * 0.06); ctx.beginPath(); ctx.ellipse(x, y, CELL * 0.34 * usz, CELL * 0.23 * usz, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
}
// мегагерой: золоте кільце з семи поділок, світиться стільки, скільки воїнів живі
const MEGA_K = 1.32;
function megaRing(u, x, y, z, now) {
  const rx = CELL * 0.46 * z, ry = CELL * 0.32 * z, hit = Math.max(0, 1 - (now - (u.nT || -9e9)) / 500), w = Math.max(2, CELL * 0.1); ctx.save(); ctx.lineCap = 'butt';
  ctx.fillStyle = COL[IDX[u.o]]; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  const arc = (a, b, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, a, b); ctx.stroke(); }; arc(0, 6.2832, 'rgba(20,14,6,.75)', w * 1.7);
  const s = 6.2832 / 7; for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + i * s + 0.09; arc(a, a + s - 0.18, i < u.n ? (hit ? '#fff1b8' : '#ffcf4a') : 'rgba(255,255,255,.16)', w); } ctx.restore();
}
function drawUnit(u, id, now) {
  const x = u.x * CELL + CELL / 2, y = u.y * CELL + CELL * 0.62, col = IDX[u.o], type = u.s ? 'scout' : u.t, usz = USIZE[type] || 1.15, [an, q] = spAnim(u, now);
  if (u.tmp) ctx.globalAlpha = 0.72;
  let top = spDraw(type, col, an, spDir(u.ang), q * spLen(type, an), x, y, CELL * (u.n > 1 ? MEGA_K : 1) / (SP_UNIT[type] || SP_UNIT.default) / SP.metaP);
  if (!top) { const im = sprite(col, type); if (im) drawSpr(im, x, y - CELL * 0.1, CELL * usz); else drawUnitShape(u, x, y, COL[col], 0); top = CELL; }
  ctx.globalAlpha = 1; top = Math.min(top, CELL * (u.n > 1 ? 1.9 : 1.45));
  if (u.v) labelQueue.push({ x: x + CELL * 0.36, y: y - top, text: '★', color: '#ffd76a', size: 0.36 });
  if (u.m && !u.s) hpQueue.push([x, y - top - CELL * 0.1, u.h, u.m, CELL * 0.5]);
}
function hpBar(cx, top, hp, max, w) {
  if (hp >= max) return; const ratio = Math.max(0, hp / max), h = Math.max(3, CELL * 0.11);
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(cx - w / 2 - 1, top - h - 1, w + 2, h + 2);
  ctx.fillStyle = ratio > .5 ? '#4ad07a' : ratio > .25 ? '#f5c542' : '#ff5a5a'; ctx.fillRect(cx - w / 2, top - h, w * ratio, h);
}
function drawSpr(im, cx, cy, targetH, rot) { const r = im.naturalWidth / im.naturalHeight, h = targetH, w = h * r; if (rot) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); } else ctx.drawImage(im, cx - w / 2, cy - h * 0.62, w, h); }
const BUILD_RANGE = { tower: 5.5, cannon: 7.0, outpost: 6.0 };
function rect(c, s) { ctx.fillStyle = c; ctx.fillRect(-s, -s, s * 2, s * 2); }
function tri(cx, cy, s) { ctx.beginPath(); ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy + s); ctx.lineTo(cx - s, cy + s); ctx.closePath(); ctx.fill(); }
function ring(c, r) { ctx.strokeStyle = c + '44'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, r * CELL, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
function drawMines() {   // нижній шар — під спорудами та героями
  for (const b of st.buildings) if (b.t === 'landmine') { const x = b.x * CELL + CELL / 2 + camX, y = b.y * CELL + CELL / 2 + camY; if (offscreen(x, y)) continue; drawMine(b, b.x * CELL + CELL / 2, b.y * CELL + CELL / 2, COL[IDX[b.o]]); }
}
function wallConn() { const m = new Map(); for (const b of st.buildings) if (b.t === 'wall') m.set(b.y * W + b.x, b.o); return m; }
function offscreen(x, y) { return x < -CELL * 3 || x > innerWidth + CELL * 3 || y < -CELL * 3 || y > innerHeight + CELL * 3; }
let labelQueue = [];
function drawLabels() {   // підписи рівнів завжди зверху — жодна будівля не перекриває
  ctx.textAlign = 'center'; const bob = Math.sin(performance.now() / 260);
  for (const L of labelQueue) {
    if (offscreen(L.x + camX, L.y + camY)) continue; if (LANG !== 'uk') L.text = tr(L.text);
    ctx.font = 'bold ' + Math.round(CELL * L.size) + 'px Rubik, system-ui';
    ctx.lineWidth = 3; ctx.strokeStyle = '#0d1017'; ctx.strokeText(L.text, L.x, L.y);
    ctx.fillStyle = L.color; ctx.fillText(L.text, L.x, L.y);
    if (L.up) {   // зелена стрілка перед назвою: можна прокачати
      const z = Math.max(5, CELL * 0.17), ax = L.x - ctx.measureText(L.text).width / 2 - z * 1.45, ay = L.y - CELL * L.size * 0.34 + bob * z * 0.18; ctx.beginPath(); ctx.moveTo(ax, ay - z); ctx.lineTo(ax + z, ay + z * 0.1); ctx.lineTo(ax + z * 0.42, ay + z * 0.1); ctx.lineTo(ax + z * 0.42, ay + z); ctx.lineTo(ax - z * 0.42, ay + z); ctx.lineTo(ax - z * 0.42, ay + z * 0.1); ctx.lineTo(ax - z, ay + z * 0.1); ctx.closePath(); ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = '#6cf08f'; ctx.fill();
    }
    if (L.ic) icon(ctx, L.ic, L.x - CELL * L.size * 1.25, L.y - CELL * L.size * 0.34, CELL * L.size, L.color);
  }
  ctx.textAlign = 'left';
}
function drawWall(b, x, y, c, wm) {
  const own = b.o; const H2 = CELL / 2;
  const has = (dx, dy) => wm.get((b.y + dy) * W + (b.x + dx)) === own;
  const N = has(0, -1), E = has(1, 0), S = has(0, 1), Wn = has(-1, 0);
  const metal = '#464b55', metalHi = '#606877', metalDk = '#2a2e36';
  const aw = CELL * 0.34, cw = CELL * 0.14;
  // метал-арми до сусідів
  ctx.fillStyle = metal;
  if (N) ctx.fillRect(x - aw / 2, y - H2, aw, H2 + 1); if (S) ctx.fillRect(x - aw / 2, y, aw, H2 + 1);
  if (E) ctx.fillRect(x, y - aw / 2, H2 + 1, aw); if (Wn) ctx.fillRect(x - H2 - 1, y - aw / 2, H2 + 1, aw);
  // світна серцевина в армах (колір команди)
  ctx.fillStyle = c;
  if (N) ctx.fillRect(x - cw / 2, y - H2, cw, H2); if (S) ctx.fillRect(x - cw / 2, y, cw, H2);
  if (E) ctx.fillRect(x, y - cw / 2, H2, cw); if (Wn) ctx.fillRect(x - H2, y - cw / 2, H2, cw);
  // вузол (метал з фаскою)
  const ns = CELL * 0.36;
  ctx.fillStyle = metalDk; ctx.fillRect(x - ns, y - ns, ns * 2, ns * 2);
  ctx.fillStyle = metal; ctx.fillRect(x - ns * 0.84, y - ns * 0.84, ns * 1.68, ns * 1.68);
  ctx.fillStyle = metalHi; ctx.fillRect(x - ns * 0.84, y - ns * 0.84, ns * 1.68, ns * 0.22);
  // світне ядро вузла (суцільні заливки — дешево навіть для сотень стін)
  ctx.fillStyle = c; ctx.fillRect(x - ns * 0.52, y - ns * 0.52, ns * 1.04, ns * 1.04);
  ctx.fillStyle = '#ffffff55'; ctx.fillRect(x - ns * 0.22, y - ns * 0.22, ns * 0.44, ns * 0.44);
}

function drawMine(b, x, y, c) {
  const col = IDX[b.o]; const im = sprite(col, 'landmine');
  const arming = (b.o === me.index) && b.arm > 0;
  ctx.save();
  if (arming) ctx.globalAlpha = 0.45;                     // під час активації — приглушено
  if (spDraw('landmine', col, b.arm > 0 ? 'arming' : 'armed', 0, performance.now() / 110, x, y + CELL * 0.05, CELL / SP_BLD.landmine / SP.metaP)); else if (im) drawSpr(im, x, y, CELL * (BSIZE.landmine || 1.0));
  else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, CELL * 0.15, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, CELL * 0.24, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  ctx.globalAlpha = 1;
  if (b.en) {                                             // виявлена ворожа міна — попередження
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 200);
    ctx.strokeStyle = `rgba(255,90,90,${0.5 + pulse * 0.4})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, CELL * 0.34, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff8a8a'; icon(ctx, '⚠', x, y - CELL * 0.58, CELL * 0.44, '#ff8a8a');
  } else if (arming) {                                    // своя міна армується — маленький лічильник
    ctx.fillStyle = '#f5c542'; ctx.font = 'bold ' + Math.round(CELL * 0.3) + 'px Rubik, system-ui'; ctx.textAlign = 'center'; ctx.fillText(b.arm, x, y - CELL * 0.42); ctx.textAlign = 'left';
  }
  ctx.restore();
}
function drawBuildingShape(b, x, y, c) {
  ctx.save(); ctx.translate(x, y); const t = b.t;
  if (t === 'guild') { const s = CELL * 0.46; ctx.fillStyle = c; ctx.fillRect(-s, -s, s * 2, s * 2); ctx.fillStyle = '#0d1017'; star(0, 0, CELL * 0.28, CELL * 0.13, 5); }
  else if (t === 'mine') { rect(c, CELL * 0.32); ctx.fillStyle = '#0d1017'; tri(0, -CELL * 0.14, CELL * 0.16); }
  else if (t === 'lumber') { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, CELL * 0.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#0d1017'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -CELL * 0.3); ctx.lineTo(0, CELL * 0.3); ctx.stroke(); }
  else if (t === 'farm') { rect(c, CELL * 0.3); ctx.fillStyle = '#0d1017'; ctx.fillRect(-CELL * 0.24, -2, CELL * 0.48, 2); ctx.fillRect(-CELL * 0.24, CELL * 0.12, CELL * 0.48, 2); }
  else if (t === 'barracks') { const s = CELL * 0.34; ctx.fillStyle = c; ctx.fillRect(-s, -s * 0.5, s * 2, s * 1.5); ctx.beginPath(); ctx.moveTo(-s, -s * 0.5); ctx.lineTo(0, -s); ctx.lineTo(s, -s * 0.5); ctx.closePath(); ctx.fill(); }
  else if (t === 'wall') { ctx.fillStyle = c; ctx.fillRect(-CELL * 0.42, -CELL * 0.28, CELL * 0.84, CELL * 0.56); ctx.fillStyle = '#0d1017'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * CELL * 0.28 - 2, -CELL * 0.28, 4, CELL * 0.14); }
  else if (t === 'tower') { ctx.fillStyle = c; tri(0, 0, CELL * 0.34); }
  else if (t === 'cannon') { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, CELL * 0.24, 0, 7); ctx.fill(); ctx.fillStyle = '#0d1017'; ctx.fillRect(0, -CELL * 0.06, CELL * 0.32, CELL * 0.12); }
  else if (t === 'workshop') { const s = CELL * 0.36; ctx.fillStyle = c; ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.4); ctx.fillStyle = '#0d1017'; ctx.beginPath(); ctx.arc(-s * 0.3, 0, s * 0.28, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(s * 0.4, s * 0.1, s * 0.2, 0, 7); ctx.fill(); }
  else if (t === 'market') { ctx.fillStyle = c; ctx.fillRect(-CELL * 0.34, -CELL * 0.02, CELL * 0.68, CELL * 0.36); ctx.fillStyle = '#0d1017'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * CELL * 0.22 - CELL * 0.045, -CELL * 0.02, CELL * 0.09, CELL * 0.36); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-CELL * 0.4, -CELL * 0.02); ctx.lineTo(0, -CELL * 0.3); ctx.lineTo(CELL * 0.4, -CELL * 0.02); ctx.closePath(); ctx.fill(); }
  else if (t === 'arsenal') { const s2 = CELL * 0.36; ctx.fillStyle = '#3a3f4a'; ctx.fillRect(-s2, -s2 * 0.8, s2 * 2, s2 * 1.6); ctx.fillStyle = c; ctx.fillRect(-s2 * 0.78, -s2 * 0.58, s2 * 1.56, s2 * 1.16); ctx.strokeStyle = '#0d1017'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-s2 * 0.38, -s2 * 0.38); ctx.lineTo(s2 * 0.38, s2 * 0.38); ctx.moveTo(s2 * 0.38, -s2 * 0.38); ctx.lineTo(-s2 * 0.38, s2 * 0.38); ctx.stroke(); }
  else if (BEMO[t]) { const s3 = CELL * (t === 'outpost' ? 0.55 : 0.42); ctx.fillStyle = '#20242e'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s3, -s3, s3 * 2, s3 * 2, s3 * 0.35) : ctx.rect(-s3, -s3, s3 * 2, s3 * 2); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, CELL * 0.08); ctx.stroke(); icon(ctx, BEMO[t], 0, 0, s3 * 1.45, '#ffe6ad'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  else if (t === 'flag') { ctx.strokeStyle = '#0d1017'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, CELL * 0.32); ctx.lineTo(0, -CELL * 0.34); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -CELL * 0.34); ctx.lineTo(CELL * 0.28, -CELL * 0.24); ctx.lineTo(0, -CELL * 0.12); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

function drawUnitShape(u, x, y, c, rot) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.fillStyle = c; const t = u.s ? 'scout' : u.t;
  if (t === 'scout') { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, CELL * 0.26, CELL * 0.16, 0, 0, 7); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, CELL * 0.07, 0, 7); ctx.fill(); }
  else if (t === 'sword') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.22, 0, 7); ctx.fill(); }
  else if (t === 'archer') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.19, 0, 7); ctx.fill(); ctx.fillStyle = '#0d1017'; tri(0, CELL * 0.02, CELL * 0.09); }
  else if (t === 'mage') { ctx.beginPath(); ctx.moveTo(0, -CELL * 0.24); ctx.lineTo(CELL * 0.21, 0); ctx.lineTo(0, CELL * 0.24); ctx.lineTo(-CELL * 0.21, 0); ctx.closePath(); ctx.fill(); }
  else if (t === 'spear') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.strokeStyle = '#0d1017'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -CELL * 0.32); ctx.lineTo(0, CELL * 0.32); ctx.stroke(); }
  else if (t === 'priest') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -CELL * 0.14); ctx.lineTo(0, CELL * 0.14); ctx.moveTo(-CELL * 0.1, 0); ctx.lineTo(CELL * 0.1, 0); ctx.stroke(); }
  else if (t === 'assassin') { tri(0, 0, CELL * 0.2); }
  else if (t === 'catapult') { const s = CELL * 0.28; ctx.fillRect(-s, -s * 0.7, s * 2, s * 1.4); ctx.fillStyle = '#0d1017'; ctx.beginPath(); ctx.arc(0, 0, s * 0.35, 0, 7); ctx.fill(); }
  else if (t === 'ram') { const s = CELL * 0.32; ctx.fillRect(-s, -s * 0.5, s * 2, s); ctx.fillStyle = '#0d1017'; ctx.fillRect(s * 0.5, -s * 0.25, s * 0.6, s * 0.5); }
  else if (t === 'commander') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.26, 0, 7); ctx.fill(); ctx.fillStyle = '#0d1017'; star(0, 0, CELL * 0.18, CELL * 0.08, 5); }
  else if (t === 'proclaimer') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(CELL * 0.26) + 'px Rubik, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🕊', 0, 0); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  else if (t === 'trader') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(CELL * 0.24) + 'px Rubik, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💰', 0, 0); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  ctx.restore();
}
function drawAura(x, y, r, col, heal, healT) {
  const t = performance.now() / 1000;
  ctx.save();
  const rad = CELL * r;
  const grad = ctx.createRadialGradient(x, y, rad * 0.2, x, y, rad);
  grad.addColorStop(0, col + '00'); grad.addColorStop(0.75, col + (heal ? '10' : '14')); grad.addColorStop(1, col + '00');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
  ctx.strokeStyle = col + '55'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 12; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  if (heal && healT > 0) {   // яскравіший зелений пульс під час хілу
    const p = healT / 0.4; ctx.globalAlpha = p; ctx.strokeStyle = '#8dffb0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, rad * (0.5 + (1 - p) * 0.5), 0, 7); ctx.stroke();
    ctx.fillStyle = '#8dffb0'; ctx.font = 'bold ' + Math.round(CELL * 0.5) + 'px Rubik, system-ui'; ctx.textAlign = 'center'; ctx.fillText('+', x, y - CELL * 0.5); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawProjectiles() {
  for (const p of projectiles) {
    const f = Math.min(1, p.t / p.dur); const sx = p.x * CELL + CELL / 2, sy = p.y * CELL + CELL / 2, tx = p.tx * CELL + CELL / 2, ty = p.ty * CELL + CELL / 2;
    const cx = sx + (tx - sx) * f, cy = sy + (ty - sy) * f - Math.sin(f * Math.PI) * (p.k === 'ball' ? CELL * 0.8 : 0);
    if (f < 1) { if (p.k === 'arrow') { ctx.strokeStyle = '#e8e2c0'; ctx.lineWidth = 2; const a = Math.atan2(ty - sy, tx - sx); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - Math.cos(a) * CELL * 0.3, cy - Math.sin(a) * CELL * 0.3); ctx.stroke(); } else if (p.k === 'magic') { ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(cx, cy, CELL * 0.12, 0, 7); ctx.fill(); } else { ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.arc(cx, cy, CELL * 0.14, 0, 7); ctx.fill(); } }
    else { const ip = (p.t - p.dur) / 0.12; ctx.globalAlpha = 1 - ip; ctx.strokeStyle = p.k === 'magic' ? '#ff7a7a' : '#ffd28a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, ty, CELL * (0.1 + ip * 0.3), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
}
function drawEffects() {
  for (const e of effects) {
    if (e.loot) { drawLoot(e); continue; }
    const x = e.x * CELL + CELL / 2, y = e.y * CELL + CELL / 2, p = e.t / 0.5;
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (e.ping) {   // маркер наказу: два кільця, що сходяться
      ctx.strokeStyle = e.c; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, CELL * (0.9 - p * 0.6), CELL * (0.45 - p * 0.3), 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, CELL * (0.5 - p * 0.3), CELL * (0.25 - p * 0.15), 0, 0, 7); ctx.stroke();
    } else {
      const kk = e.big ? 3.5 : 1; ctx.strokeStyle = e.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, CELL * (0.2 + p * 0.5) * kk, 0, 7); ctx.stroke();
      ctx.fillStyle = e.c; for (let i = 0; i < 6; i++) { const a = i / 6 * 7, d = CELL * p * 0.7; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.5 * (1 - p), 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
}
// ================= дари, монстри, засвічені імперії, сніг =================
const renderM = {};
// нейтральні аванпости: коло — їхня територія, дуга — відлік захоплення
function drawPost(q, now) {
  {
    const x = q.x * CELL + CELL / 2, y = q.y * CELL + CELL / 2; if (x + camX < -CELL * 6 || y + camY < -CELL * 6 || x + camX > innerWidth + CELL * 6 || y + camY > innerHeight + CELL * 6) return;
    const c = q.o >= 0 ? COL[IDX[q.o]] : '#e6dcc0', R0 = CELL * 4.4;
    ctx.fillStyle = c + '1c'; ctx.beginPath(); ctx.arc(x, y, R0, 0, 7); ctx.fill(); ctx.strokeStyle = c + 'aa'; ctx.lineWidth = Math.max(1.5, CELL * 0.06); ctx.setLineDash([CELL * 0.4, CELL * 0.28]); ctx.stroke(); ctx.setLineDash([]);
    if (!putBld(q.o >= 0 ? 'avanpost_own' : 'avanpost_neutral', q.o >= 0 ? IDX[q.o] : 'neutral', 'idle', 0, now / 110, x, y + CELL * 0.35)) { const im = q.o >= 0 ? okImg(SPR[IDX[q.o]].avanpost) : okImg(MOBSPR.avanpost); if (im) drawSpr(im, x, y, CELL * 2.3); }
    labelQueue.push({ x, y: y + CELL * 1.35, text: 'Аванпост', color: c, size: 0.4 });
    if (q.c >= 0) { const cc = COL[IDX[q.c]]; ctx.strokeStyle = cc; ctx.lineWidth = Math.max(3, CELL * 0.16); ctx.beginPath(); ctx.arc(x, y, R0, -Math.PI / 2, -Math.PI / 2 + (60 - q.l) / 60 * Math.PI * 2); ctx.stroke(); labelQueue.push({ x, y: y - CELL * 2.5, text: 'Захоплення ' + fmtTime(q.l), color: cc, size: 0.55 }); }
  }
}
function drawGift(g, now) {
  const x = g.x * CELL + CELL / 2, y = g.y * CELL + CELL / 2; if (offscreen(x + camX, y + camY)) return; const pulse = 0.5 + 0.5 * Math.sin(now / 250 + g.i);
  ctx.fillStyle = `rgba(255,230,140,${0.18 + pulse * 0.2})`; ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.1, CELL * 0.62, CELL * 0.45, 0, 0, 7); ctx.fill();
  if (!spDraw('gift', 'red', g.k, 0, now / 110 + g.i, x, y + CELL * 0.1, CELL / SP_BLD.gift / SP.metaP)) { const gi = okImg(GIFTSPR[g.k]) || okImg(CUR[g.k]); if (gi) { const h = CELL * 0.7, w = h * gi.naturalWidth / gi.naturalHeight; ctx.drawImage(gi, x - w / 2, y - h / 2, w, h); } }
  if (g.l <= 10) labelQueue.push({ x, y: y - CELL * 0.6, text: String(g.l), color: '#ffdf8a', size: 0.34 });
}
function drawMob(m, now) {
  const x = m.x * CELL + CELL / 2, y = m.y * CELL + CELL * 0.62, big = m.t === 'troll' ? 1.5 : m.t === 'guardian' ? 1.8 : 1, [an, q] = spAnim(m, now);
  let top = spDraw(m.t, 'red', an, spDir(m.ang), q * spLen(m.t, an), x, y, CELL / (SP_UNIT[m.t] || SP_UNIT.default) / SP.metaP);
  if (!top) { const im = okImg(MOBSPR[m.t]); if (im) drawSpr(im, x, y, CELL * 1.2 * big); top = CELL * big; }
  hpQueue.push([x, y - top - CELL * 0.1, m.h, m.m, CELL * 0.6 * big]);
}
function drawFound(now) {
  if (!st.me || !st.me.found) return;
  for (const f of st.me.found) {
    const vis = gridArr[f.y * W + f.x] !== -2; if (vis) continue;
    const x = f.x * CELL + CELL / 2, y = f.y * CELL + CELL / 2, c = COL[IDX[f.o]];
    ctx.strokeStyle = c + '88'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -now / 60; ctx.strokeRect(x - CELL * 12.5, y - CELL * 12.5, CELL * 25, CELL * 25); ctx.setLineDash([]);
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, CELL * 0.6, 0, 7); ctx.fill(); ctx.fillStyle = '#0d1017'; ctx.font = 'bold ' + Math.round(CELL * 0.8) + 'px Rubik, system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y + 1); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
}
const SNOW = []; for (let i = 0; i < 120; i++) SNOW.push({ x: Math.random(), y: Math.random(), s: 0.03 + Math.random() * 0.06, r: 1 + Math.random() * 2 });
let snowA = 0;
function drawSnow(now, dt) {
  const ph = st ? st.phase || 0 : 0; snowA += ((ph ? 0.35 + ph * 0.2 : 0) - snowA) * Math.min(1, dt * 0.8); if (snowA < 0.01) return;
  ctx.fillStyle = `rgba(220,232,255,${snowA * 0.12})`; ctx.fillRect(0, 0, innerWidth, innerHeight);
  const tt = now / 1000, n = Math.round(SNOW.length * Math.min(1, snowA)); ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < n; i++) { const f = SNOW[i]; const x = ((f.x + Math.sin(tt * 0.6 + i) * 0.01 + tt * 0.01 * (ph >= 2 ? 3 : 1)) % 1) * innerWidth, y = ((f.y + tt * f.s * (ph >= 2 ? 2 : 1)) % 1) * innerHeight; ctx.beginPath(); ctx.arc(x, y, f.r, 0, 7); ctx.fill(); }
}

// ---------- «Що нового» ----------
function renderNews() {
  const list = document.getElementById('newsList'); if (!list) return; const CL = (window.CHANGELOG || []).map((v, i) => i === 0 ? Object.assign({}, v, { now: 1 }) : v).map(v => LANG === 'uk' ? v : v[LANG] && Object.assign({}, v, v[LANG])).filter(Boolean);
  list.innerHTML = CL.map(v => `<div class="newsver" data-raw><h3>v${v.v} ${v.now ? `<em>${tr('ПОТОЧНА')}</em>` : ''}</h3><div class="nd">${v.date} · ${v.title}</div>`
    + v.sections.map(s => `<h4>${s.h}</h4><ul>${s.items.map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + `</div>`).join('');
}
function openNews() { renderNews(); document.getElementById('newsOverlay').classList.remove('hidden'); try { localStorage.setItem('fe_seenVer', GAME_VERSION); } catch (e) {} updateNewsBadge(); }
function updateNewsBadge() { let seen = null; try { seen = localStorage.getItem('fe_seenVer'); } catch (e) {} const b = document.getElementById('newsBadge'); if (b) b.classList.toggle('hidden', seen === GAME_VERSION); }
// ---------- HUD: час, день/ніч, пінг ----------
let hudSig = '';
function updateHudInfo() {
  const hi = document.getElementById('hudinfo'); if (!hi || !st) return;
  const t = st.t || 0, ph = st.phase || 0; let left;
  if (ph >= 1) { const nxt = gameKind === 'tutorial' ? null : ph === 1 ? WT.b : ph === 2 ? WT.c : null; left = `<span class="ph w">${ph === 1 ? '❄ Зима' : ph === 2 ? '🌨 Хуртовина' : '🥶 Стужа'}${nxt ? ' ' + fmtTime(nxt - t) : ''}</span>`; }
  else { const cy = GM.cycle || 110, p2 = t % cy, day = p2 < 70; left = `<span class="ph${day ? '' : ' n'}">${day ? '☀' : '🌙'} ${fmtTime(day ? 70 - p2 : cy - p2)}</span>`; if (WT.w - t <= 120) left += ` <span class="ph w">❄ ${fmtTime(WT.w - t)}</span>`; }
  const pz = st.me && st.me.potion; if (pz) left = `<span class="ph pz" title="Зілля">🧪 ${POT[pz.k][1]} ${fmtTime(pz.l)}</span> · ` + left;
  const h = `${left} · ⏱ ${fmtTime(st.tree ? st.tree.l : t)} · <span class="pg">${ping}мс</span>`;
  if (h !== hudSig) { hudSig = h; hi.innerHTML = h; }
}
// ---------- клавіатура й коліщатко (для комп'ютера) ----------
function setupHotkeys() {
  addEventListener('keydown', e => {
    if (!st || el.game.classList.contains('hidden')) return; if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase(); const click = id => { const b = document.getElementById(id); if (b) b.click(); };
    if (k === 'escape') { if (buildMode || attackMode || abilityMode || stormMode || rallyMode) { abilityMode = stormMode = rallyMode = false; cancelMode(); } else if ([el.unitMenu, el.buildMenu, el.techPanel, orderMenu, marketPanel, upgPanel, alchPanel, el.gameMenu].some(isOpen)) { closeMenus(); closePanels(); } else click('menuBtn'); }
    else if (k === 'b' || k === 'и') click('buildBtn');
    else if (k === 'u' || k === 'г') click('armyBtn');
    else if (k === 'x' || k === 'ч') { if (sel.units.size) ctxAction('stop'); }
    else if (k === 'g' || k === 'п') { if (sel.units.size) ctxAction('home'); }
    else if (k === 'a' || k === 'ф') selectArmy();
    else if (k === 'h' || k === 'р') click('scoutBtn');
    else if (k === 't' || k === 'е') click('techBtn');
    else if (k === 'q' || k === 'й') useAbility();
    else if (k === 's' || k === 'і') click('selBtn');
    else if (k === 'm' || k === 'ь') fitWholeMap();
    else if (k === ' ') { e.preventDefault(); centerOnGuild(); }
    else if (k === '+' || k === '=') snapZoom(null, null, 1);
    else if (k === '-' || k === '_') snapZoom(null, null, -1);
    else if (k === '0' || k === '`') selectFree();
    else if ('1234'.includes(k) && k.length === 1) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); assignGroup(+k); } else selectGroupUnits(+k); }
    else return;
    syncDock();
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (!zoomAnim || Date.now() - (canvas._wt || 0) > 220) { canvas._wt = Date.now(); snapZoom(e.clientX, e.clientY, e.deltaY < 0 ? 1 : -1); } }, { passive: false });
}
let rainSeed = []; for (let i = 0; i < 90; i++) rainSeed.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() });
function drawRain() { ctx.save(); ctx.globalAlpha = rain * 0.5; ctx.strokeStyle = '#9fb6d8'; ctx.lineWidth = 1; const tt = performance.now() / 1000; for (const d of rainSeed) { const x = ((d.x + tt * 0.02) % 1) * innerWidth, y = ((d.y + tt * d.s) % 1) * innerHeight; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke(); } ctx.restore(); ctx.fillStyle = `rgba(40,60,90,${rain * 0.10})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
function star(cx, cy, R, r, n) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const rad = i % 2 ? r : R, a = i * Math.PI / n - Math.PI / 2; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.fill(); }

function createDbgBar() {
  if (document.getElementById('dbgbar')) return;
  const bar = document.createElement('div'); bar.id = 'dbgbar';
  bar.style.cssText = 'position:fixed;top:130px;left:50%;transform:translateX(-50%);z-index:7;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:96%;';
  bar.innerHTML = '<button id="dbgSwitch" class="dbgbtn"></button><button id="dbgRes" class="dbgbtn">💰 +Ресурси</button><button id="dbgFog" class="dbgbtn">🌫 Туман: ВИМК</button><button id="dbgTime" class="dbgbtn">⏩ +5 хв</button><button id="dbgEnd" class="dbgbtn">🏁 Завершити</button>';
  document.getElementById('game').appendChild(bar);
  document.getElementById('dbgSwitch').onclick = () => socket.emit('switchEmpire');
  document.getElementById('dbgFog').onclick = () => socket.emit('toggleFog');
  document.getElementById('dbgRes').onclick = () => { socket.emit('debugGrant'); banner('Пісочниця: ресурси до 500, +1000 слави'); };
  document.getElementById('dbgTime').onclick = () => { socket.emit('debugTime'); banner('Пісочниця: +5 хвилин'); };
  document.getElementById('dbgEnd').onclick = () => socket.emit('debugEnd');
  updateDbg();
}
function updateDbg() { const b = document.getElementById('dbgSwitch'); if (!b) return; b.textContent = '🔧 За: ' + (CNAME[me.color] || '') + ' ▸'; b.style.background = COL[me.color] || '#f5c542'; b.style.color = '#0d1017'; }

function pseudoFS() {
  document.body.classList.toggle('pseudo-fs');
  const on = document.body.classList.contains('pseudo-fs');
  if (on) { try { window.scrollTo(0, 1); } catch (e) {} banner('Для повного екрана без адресної стрічки: Поділитися → «На початковий екран», і запусти з іконки'); }
  setTimeout(resize, 80);
}

// ================= Панелі 9.0 =================
const RES_EMO = { wood: '🌲', stone: '⛏', food: '🍞', gold: '💰' };
const RESUA = { wood: 'Дерево', stone: 'Камінь', food: 'Їжа', gold: 'Золото' };
let marketPanel = null, upgPanel = null, upgWhat = null, abilityMode = false;
let killfeedEl = null;
let orderMenu = null, groupMenu = null, orderMode = 'attack', orderTarget = 'all';
const groups = { 1: new Set(), 2: new Set(), 3: new Set(), 4: new Set() };
let mkt = { from: 'wood', to: 'gold', get: 5 };

function questWait(q) { return (q.done ? 'Завдання виконано. ' : '') + 'Наступні — за ' + fmtTime(q.next); }
// ---- гільдія: рівень, перки, завдання ----
// 9.6: розмір панелі сталий. На ПК видно все одразу, на телефоні — три вкладки; картки перків і завдань мають місце завжди
let guildSig = '', guildTab = 'perks', guildInfo = null;
function openGuild(tab) {
  if (tab) guildTab = tab; else if (st && st.me) guildTab = st.me.tier >= 0 ? 'perks' : !st.me.quests.active && st.me.quests.cards.length ? 'quests' : guildTab;
  el.techPanel.classList.remove('hidden'); guildSig = ''; guildInfo = null; renderGuild(); syncDock();
}
function guildShow(t) { guildTab = t; el.techPanel.dataset.tab = t; el.techPanel.querySelectorAll('.gtabs button').forEach(b => { b.classList.toggle('on', b.dataset.gt === t); b.setAttribute('aria-pressed', b.dataset.gt === t); }); }
function perkLine() { const g = guildInfo; return g ? `<b class="b-${g[0]}">${PERK_INFO[g[0]][g[1]][0]}</b> <span>${PERK_INFO[g[0]][g[1]][1]}</span>` : '<span>Натисни перк, щоб прочитати, що він дає.</span>'; }
function renderGuild() {
  if (!st || !st.me) return; const M = st.me, q = M.quests, P = el.techPanel;
  // розмітку перебудовуємо лише коли змінився вибір (інакше тап «губиться»); цифри й таймери оновлюємо окремо
  const sig = [M.lvl, M.tier, M.picks.join(','), q.active ? q.active.text : 'x' + q.cards.map(c => c.text).join(), q.cards.length ? 0 : 1].join('|');
  if (sig === guildSig) {
    const T = (k, v) => { for (const e of P.querySelectorAll('[data-t="' + k + '"]')) if (e.textContent !== v) e.textContent = v; }, B = (k, v) => { const e = P.querySelector('[data-w="' + k + '"]'); if (e) e.style.width = v + '%'; };
    T('xp', M.lvl >= 20 ? 'максимум' : M.xp + ' / ' + M.xpNeed + ' слави'); B('xp', Math.round(Math.min(1, M.xp / M.xpNeed) * 100)); T('win', winterText()); T('rw', `для всіх · нагорода ${q.reward} слави`);
    if (q.active) { T('qt', `${q.active.prog}/${q.active.n} · лишилось ${fmtTime(q.active.left)}`); B('q', Math.round(q.active.prog / q.active.n * 100)); } else if (q.cards.length) T('qc', `Взяти · лишилось ${fmtTime(q.next)}`); else T('qn', questWait(q));
    return;
  }
  guildSig = sig; const all = M.picks.length >= TIERS.length, can = M.tier >= 0, T = Math.min(TIERS.length - 1, M.picks.length), sc = P.scrollTop;
  let h = `<div class="sheethead"><b>🏛 Гільдія · рівень ${M.lvl}</b><span class="pill" data-t="xp">${M.lvl >= 20 ? 'максимум' : (M.xp + ' / ' + M.xpNeed + ' слави')}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`;
  h += `<div class="xpbar"><span data-w="xp" style="width:${Math.round(Math.min(1, M.xp / M.xpNeed) * 100)}%"></span></div>`;
  h += `<div class="gtabs"><button data-gt="perks">✨ Перк${can ? '<i></i>' : ''}</button><button data-gt="tree">🌳 Усі перки</button><button data-gt="quests">📜 Завдання${!q.active && q.cards.length ? '<i></i>' : ''}</button></div><div class="gbody">`;
  // вибір перка: чотири картки стоять завжди — або вибір, або те, що чекає попереду
  h += `<section data-s="perks"><div class="omttl">✨ ${all ? 'Усі десять перків обрано.' : can ? `Обери перк · рівень ${TIERS[T]}` : `Наступний вибір · рівень ${TIERS[T]}`}</div><div class="perkpick">`;
  h += BRS.map(br => { const [n, d] = PERK_INFO[br][T]; return `<button class="perk b-${br}${can ? '' : all && M.picks[T] === br ? ' got' : ' wait'}" data-br="${br}"${can ? '' : ' disabled'}><small>${BR_NAME[br]}</small><b>${n}</b><span>${d}</span></button>`; }).join('') + '</div>';
  h += `<div class="sheethint">Слава приходить за бій, монстрів, дари ріки й завдання. Після 12-го кожен рівень ще дає +3% HP гільдії, +2% видобутку і +1 місце в армії.</div></section>`;
  // дерево
  h += `<section data-s="tree"><div class="omttl">🌳 Дерево перків</div><div class="ptree"><div class="pth"></div>${BRS.map(br => `<div class="pth">${BR_SHORT[br]}</div>`).join('')}`;
  for (let k = 0; k < TIERS.length; k++) { h += `<div class="ptl">${TIERS[k]}</div>`; for (const br of BRS) { const got = M.picks[k] === br; h += `<button class="ptc b-${br}${got ? ' got' : ''}${k >= M.picks.length ? ' fut' : ''}" data-pi="${br}-${k}">${PERK_INFO[br][k][0]}</button>`; } }
  h += `</div><div class="pinfo">${perkLine()}</div></section>`;
  // завдання
  h += `<section data-s="quests"><div class="omttl">📜 Завдання гільдії <small data-t="rw">для всіх · нагорода ${q.reward} слави</small></div><div class="qbox">`;
  if (q.active) { const a = q.active; h += `<div class="quest act"><b>${a.text}</b><div class="qbar"><span data-w="q" style="width:${Math.round(a.prog / a.n * 100)}%"></span></div><small data-t="qt">${a.prog}/${a.n} · лишилось ${fmtTime(a.left)}</small></div>`; }
  else if (q.cards.length) h += '<div class="qcards">' + q.cards.map((c, i) => `<button class="quest" data-q="${i}"><small>${c.type === 'fight' ? '⚔ бій' : c.type === 'map' ? '🗺 карта' : '🌾 господарство'}</small><b>${c.text}</b><span data-t="qc">Взяти · лишилось ${fmtTime(q.next)}</span></button>`).join('') + '</div>';
  else h += `<div class="quest mut" data-t="qn">${questWait(q)}</div>`;
  h += `</div><div class="omttl">❄ Зима</div><div class="sheethint win" data-t="win">${winterText()}</div></section></div>`;
  P.innerHTML = h; P.scrollTop = sc; guildShow(guildTab);
  P.querySelector('[data-close]').onclick = () => { P.classList.add('hidden'); syncDock(); };
  P.querySelectorAll('[data-gt]').forEach(b => tapBtn(b, () => guildShow(b.dataset.gt)));
  P.querySelectorAll('[data-pi]').forEach(b => b.onclick = () => { const [br, k] = b.dataset.pi.split('-'); guildInfo = [br, +k]; P.querySelector('.pinfo').innerHTML = perkLine(); });
  if (can) P.querySelectorAll('[data-br]').forEach(b => tapBtn(b, () => { socket.emit('command', { type: 'pickPerk', branch: b.dataset.br }); sfx('build'); banner('✨ Перк обрано: ' + PERK_INFO[b.dataset.br][T][0]); }));
  P.querySelectorAll('[data-q]').forEach(b => tapBtn(b, () => { socket.emit('command', { type: 'quest', i: +b.dataset.q }); sfx('select'); }));
}
// 9.6: кнопка, що спрацьовує й тоді, коли другий палець уже на карті або панель ще докручується (звичайний click у таких випадках телефон не надсилає)
function tapBtn(b, fn) {
  let d = null, done = -1e9; const go = () => { if (performance.now() - done < 500) return; done = performance.now(); fn(); };
  b.onpointerdown = e => { d = e.pointerType === 'mouse' ? null : [e.pointerId, e.clientX, e.clientY, performance.now()]; };
  b.onpointerup = e => { const q = d; d = null; if (q && q[0] === e.pointerId && Math.hypot(e.clientX - q[1], e.clientY - q[2]) < 14 && performance.now() - q[3] < 900) { tapBtn.at = performance.now(); go(); } };
  b.onpointercancel = () => { d = null; }; b.onclick = () => { if (performance.now() - (tapBtn.at || -1e9) > 450) go(); };          // після дотику браузер ще шле click — інколи вже новій кнопці на тому ж місці
}
function winterText() {
  const t = st.tf || st.t; const ph = st.phase || 0;
  if (gameKind === 'tutorial') return 'У навчанні зиму вмикає окремий крок.';
  if (ph === 0) return `Через ${fmtTime(WT.w - t)} настане зима: видобуток −30%, гільдії й Застави перестануть лікуватися.`;
  if (ph === 1) return `Зима. Через ${fmtTime(WT.b - t)} — хуртовина: Застави слабшають, удари по гільдіях дають ×2 слави.`;
  if (ph === 2) return `Хуртовина. Через ${fmtTime(WT.c - t)} — велика стужа: Застави впадуть, гільдії почнуть мерзнути.`;
  return 'Велика стужа: гільдії втрачають 1% HP кожні 3 с. Переможе той, чия гільдія втримається найдовше.';
}
// ---- прокачка Плацу, Зодчівні, Дозору ----
function openUpgrade(w) { ensurePanels(); closeMenus(); if (marketPanel) marketPanel.classList.add('hidden'); upgWhat = w; upgPanel._h = ''; upgPanel.classList.remove('hidden'); renderUpgrade(); syncDock(); }
function renderUpgrade() {
  if (!upgPanel || upgPanel.classList.contains('hidden') || !st || !st.me || !upgWhat) return;
  const U = UPG[upgWhat], M = st.me, cur = M[upgWhat], nx = M.ups[upgWhat];
  let h = `<div class="pnhead">${U.ico} ${U.name} · рівень ${cur}<button class="pnx" data-x>✕</button></div>`;
  if (U.extra) h += `<div class="pnsub">${U.extra} (зараз ${M.buildR})</div>`;
  h += '<div class="uplist">' + U.lv.map((t, i) => { const L = i + 1; const cls = L <= cur ? 'done' : L === cur + 1 ? 'next' : ''; return `<div class="uprow ${cls}"><b>${L}</b><span>${t}</span><small>${L <= cur ? '✔' : '★' + (2 * L - 1)}</small></div>`; }).join('') + '</div>';
  if (!nx) h += '<div class="arnext">Максимальний рівень</div>';
  else {
    const lvlOk = M.lvl >= nx.need, afford = canAfford(nx.cost);
    h += `<div class="arnext">Рівень ${nx.L}: ${costStr(nx.cost)}${lvlOk ? '' : ` · потрібна гільдія ★${nx.need}`}</div>`;
    h += `<button class="pnbtn" data-up ${lvlOk && afford ? '' : 'disabled'}>${lvlOk ? (afford ? '⬆ ПОКРАЩИТИ' : 'Бракує ресурсів') : '🔒 Гільдія ★' + nx.need}</button>`;
  }
  if (upgPanel._h === h) return; upgPanel._h = h; upgPanel.innerHTML = h;
  upgPanel.querySelector('[data-x]').onclick = () => { upgPanel.classList.add('hidden'); syncDock(); };
  const b = upgPanel.querySelector('[data-up]'); if (b) b.onclick = () => { socket.emit('command', { type: 'upgrade', what: upgWhat }); sfx('build'); };
}
// ---- базар: фіксований курс ----
function openMarket() { ensurePanels(); closeMenus(); if (upgPanel) upgPanel.classList.add('hidden'); marketPanel._h = ''; marketPanel.classList.remove('hidden'); renderMarket(); syncDock(); }
function renderMarket() {
  if (!marketPanel || marketPanel.classList.contains('hidden') || !st || !st.me) return;
  const M = st.me, rate = M.rate, day = !st.night; const R = ['wood', 'stone', 'food', 'gold'];
  if (mkt.from === mkt.to) mkt.to = R.find(r => r !== mkt.from);
  const give = mkt.get * rate, can = day && M.res[mkt.from] >= give && M.marketCd <= 0;
  let h = `<div class="pnhead">🏪 БАЗАР <span class="pnstatus">${day ? '☀ відкрито' : '🌙 ніч'}</span><button class="pnx" data-x>✕</button></div>`;
  if (!M.market) h += '<div class="mknight">Базар зруйновано — збудуй новий (Зодчівня 2).</div>';
  else if (!day) h += '<div class="mknight">🌙 Уночі базар зачинений. Відкриється зранку.</div>';
  h += `<div class="pnsub">Курс ${rate}:1 — віддаєш ${rate}, отримуєш 1${rate === 3 ? ' · перк «Торговий дім» дає 2:1' : ''}</div>`;
  h += `<div class="pnrow">Віддаю:</div><div class="pnsteps">${R.map(r => `<button data-f="${r}" class="${mkt.from === r ? 'on' : ''}">${curIcon(r, RES_EMO[r])}</button>`).join('')}</div>`;
  h += `<div class="pnrow">Отримую:</div><div class="pnsteps">${R.map(r => `<button data-t="${r}" class="${mkt.to === r ? 'on' : ''}"${r === mkt.from ? ' disabled' : ''}>${curIcon(r, RES_EMO[r])}</button>`).join('')}</div>`;
  h += `<div class="pnsteps">${[1, 5, 10, 20].map(n => `<button data-g="${n}" class="${mkt.get === n ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  h += `<div class="pnprev">Віддаєш ${give} ${curIcon(mkt.from, RES_EMO[mkt.from])} → отримуєш ${mkt.get} ${curIcon(mkt.to, RES_EMO[mkt.to])}</div>`;
  h += `<button class="pnbtn" data-go ${can && M.market ? '' : 'disabled'}>🔄 ОБМІНЯТИ</button>`;
  if (marketPanel._h === h) return; marketPanel._h = h; marketPanel.innerHTML = h;
  marketPanel.querySelector('[data-x]').onclick = () => { marketPanel.classList.add('hidden'); syncDock(); };
  marketPanel.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { mkt.from = b.dataset.f; renderMarket(); });
  marketPanel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { mkt.to = b.dataset.t; renderMarket(); });
  marketPanel.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { mkt.get = +b.dataset.g; renderMarket(); });
  const go = marketPanel.querySelector('[data-go]'); if (go) go.onclick = () => { socket.emit('command', { type: 'trade', from: mkt.from, to: mkt.to, get: mkt.get }); sfx('build'); };
}
// ---- активне вміння ----
function useAbility() {
  if (!st || !st.me || !st.me.ability) return; const M = st.me;
  if (M.abilityCd > 0) { banner('⏳ Вміння перезаряджається: ' + fmtTime(M.abilityCd)); return; }
  if (M.ability === 'rockfall') { abilityMode = !abilityMode; buildMode = null; attackMode = false; modes(); ctxSig = ''; refreshCtx(); if (abilityMode) banner('🪨 Тапни ціль — ворожі споруди в радіусі 2 отримають 300 шкоди'); return; }
  socket.emit('command', { type: 'ability' }); sfx('build');
  banner(M.ability === 'warcry' ? '📯 Бойовий клич! Армія +30% швидкості й шкоди на 20 с' : M.ability === 'bulwark' ? '🛡 Неприступність! Споруди −50% шкоди на 20 с' : '💰 Найманці прибули на 2 хвилини');
}
let abSig = '';
function updateAbilityBtn() {
  const b = document.getElementById('abilityBtn'); if (!b || !st || !st.me) return; const M = st.me;
  if (!M.ability) { if (abSig !== 'none') { abSig = 'none'; b.classList.add('hidden'); document.body.classList.remove('hasab'); } return; }
  const A = ABIL[M.ability], cd = M.abilityCd, act = M.warcry || M.bulwark;
  const sig = M.ability + '|' + cd + '|' + act + '|' + abilityMode; if (sig === abSig) return; abSig = sig;
  b.classList.remove('hidden'); document.body.classList.add('hasab'); b.classList.toggle('ready', cd <= 0); b.classList.toggle('on', !!act || abilityMode);
  b.style.setProperty('--cd', cd > 0 ? (cd / 240 * 360) + 'deg' : '0deg');
  b.innerHTML = `<b>${A[0]}</b><small>${cd > 0 ? fmtTime(cd) : act ? act + 'с' : A[1]}</small>`;
}
// ================= Групи та накази =================
function pruneGroups() { if (!st) return; const alive = new Set(st.units.map(u => u.i)); for (const n of [1, 2, 3, 4]) for (const id of [...groups[n]]) if (!alive.has(id)) groups[n].delete(id); }
function armyIds() { return myUnits().filter(u => !u.nc).map(u => u.i); }   // вся армія (без дипломатів/розвідки)
function assignGroup(n) { if (!sel.units.size) { banner('Спершу виділи воїнів'); return; } for (const id of sel.units) { for (const g of [1, 2, 3, 4]) groups[g].delete(id); groups[n].add(id); } banner('Група ' + n + ': ' + groups[n].size + ' юнітів'); sfx('select'); }
function selectGroupUnits(n) { pruneGroups(); if (!groups[n].size) { banner('Група ' + n + ' порожня'); return; } if (isPicked(groups[n])) return unpick(); sel.units = new Set(groups[n]); sel.building = null; sel.scout = false; sel.diplo = null; sfx('select'); refreshCtx(); }
function clearGroup(n) { groups[n].clear(); banner('Групу ' + n + ' розпущено'); }

let orderSelIds = [];
function openGroupMenu() { openOrderMenu(); }
function renderGroupMenu() { renderOrderMenu(); }
function openOrderMenu(keep) {
  ensurePanels();
  const wasOpen = isOpen(orderMenu);
  if (sel.diplo) { sel.units.clear(); sel.diplo = null; refreshCtx(); }
  closeMenus(); closePanels(); attackMode = false; modes();
  if (wasOpen && !keep) return;
  if (!keep && sel.units.size && !sel.scout) { orderSelIds = [...sel.units]; orderTarget = 'sel'; }
  renderOrderMenu(); orderMenu.classList.remove('hidden'); syncDock();
}
function orderIds() {
  pruneGroups(); const army = new Set(armyIds());
  if (orderTarget === 'all') return [...army];
  if (orderTarget === 'sel') return orderSelIds.filter(id => army.has(id));
  return [...groups[orderTarget]];
}
function renderOrderMenu() {
  pruneGroups();
  const army = new Set(armyIds()); const selIds = [...sel.units].filter(id => army.has(id));
  if (orderTarget === 'sel' && !orderSelIds.filter(id => army.has(id)).length) orderTarget = 'all';
  const tg = [['all', 'Уся армія', army.size]];
  if (orderSelIds.filter(id => army.has(id)).length) tg.push(['sel', 'Обрані', cntIds(new Set(orderSelIds.filter(id => army.has(id))))]);
  for (const n of [1, 2, 3, 4]) tg.push([n, 'Група ' + n, groups[n].size]);
  orderMenu.innerHTML =
    `<div class="sheethead"><b>🎯 Накази</b><span class="sub">армія ${army.size}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`
    + `<div class="sheethint">1) що робити → 2) хто → 3) тапни точку на карті.</div>`
    + `<div class="omttl">Що робити</div><div class="omgrid omg2">`
    + `<button class="omb big ${orderMode === 'attack' ? 'on' : ''}" data-m="attack">⚔ Атакувати<small>іти й битися дорогою</small></button>`
    + `<button class="omb big ${orderMode === 'defense' ? 'on' : ''}" data-m="defense">🛡 Утримувати<small>стояти й боронити точку</small></button></div>`
    + `<div class="omttl">Хто</div><div class="omgrid omg3">`
    + tg.map(([k, l, n]) => `<button class="omb ${String(orderTarget) === String(k) ? 'on' : ''}" data-t="${k}"${n ? '' : ' disabled'}>${l}<small>${n} воїн.</small></button>`).join('') + `</div>`
    + `<button class="pnbtn" data-go>▶ Обрати точку на карті</button>`
    + `<div class="omsep"></div><div class="omttl">Групи — записати ${selIds.length ? 'обраних (' + selIds.length + ')' : 'обраних воїнів'}</div>`
    + `<div class="omgrid omg4">` + [1, 2, 3, 4].map(n => `<button class="omb" data-asg="${n}"${selIds.length ? '' : ' disabled'}>→ ${n}<small>${cntIds(groups[n])} зараз</small></button>`).join('') + `</div>`
    + `<div class="omttl">Розпустити групу</div><div class="omgrid omg4">` + [1, 2, 3, 4].map(n => `<button class="omb no" data-clr="${n}"${groups[n].size ? '' : ' disabled'}>🗑 ${n}</button>`).join('') + `</div>`;
  orderMenu.querySelector('[data-close]').onclick = () => { orderMenu.classList.add('hidden'); syncDock(); };
  orderMenu.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { orderMode = b.dataset.m; renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; orderTarget = t === 'all' || t === 'sel' ? t : +t; selectOrderUnits(); renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-asg]').forEach(b => b.onclick = () => { assignGroup(+b.dataset.asg); renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-clr]').forEach(b => b.onclick = () => { clearGroup(+b.dataset.clr); renderOrderMenu(); });
  orderMenu.querySelector('[data-go]').onclick = () => {
    const ids = orderIds();
    if (!ids.length) { banner(orderTarget === 'all' ? 'Армії ще немає — найми воїнів' : 'У цій групі нікого немає'); sfx('deny'); return; }
    selectOrderUnits(); orderMenu.classList.add('hidden'); attackMode = true; modes(); refreshCtx();
  };
}
function selectOrderUnits() { const ids = orderIds(); sel.units = new Set(ids); sel.building = null; sel.scout = false; sel.diplo = null; sfx('select'); refreshCtx(); }
function sendOrder(col, row) {
  if (peaceHold()) { attackMode = false; modes(); return; }
  const ids = orderIds();
  if (!ids.length) { banner('Немає воїнів для наказу'); attackMode = false; modes(); return; }
  socket.emit('command', { type: 'move', ids, x: col, y: row, hold: orderMode === 'defense' });
  pingMark(col, row, orderMode === 'defense' ? '#7aa2ff' : '#ffdd7a');
  banner(orderMode === 'defense' ? '🛡 Тримаємо точку' : '⚔ В атаку!');
}
// маркер точки наказу на карті
function pingMark(col, row, color) { effects.push({ x: col, y: row, t: 0, c: color || '#ffdd7a', ping: 1 }); }

function ensurePanels() {
  const G = document.getElementById('game');
  const mk = (id, cls) => { const e = document.createElement('div'); e.id = id; e.className = cls + ' hidden'; G.appendChild(e); return e; };
  if (!marketPanel) marketPanel = mk('marketPanel', 'sidepanel');
  if (!upgPanel) upgPanel = mk('upgPanel', 'sidepanel');
  if (!alchPanel) alchPanel = mk('alchPanel', 'sidepanel');
  if (!orderMenu) orderMenu = mk('orderMenu', 'sheet');
  if (!groupMenu) groupMenu = mk('groupMenu', 'sheet');
}

function toggleFullscreen() {
  try {
    const de = document.documentElement;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
    const req = de.requestFullscreen || de.webkitRequestFullscreen || de.mozRequestFullScreen || de.msRequestFullscreen;
    if (fsEl) { if (exit) exit.call(document); if (document.body.classList.contains('pseudo-fs')) pseudoFS(); return; }
    if (req) { const p = req.call(de); if (p && p.catch) p.catch(() => pseudoFS()); setTimeout(resize, 120); return; }
    pseudoFS();                                   // iOS Safari (iPhone): справжнього fullscreen нема
  } catch (e) { pseudoFS(); }
}

// ================= 8.0: налаштування, лобі =================
function savePrefs() { try { localStorage.setItem('fe_prefs', JSON.stringify({ muted, musicOn, mini: RV.miniOn, q: QUAL.mode })); } catch (e) {} }
function loadPrefs() { try { const p = JSON.parse(localStorage.getItem('fe_prefs') || 'null'); if (p) { muted = !!p.muted; musicOn = p.musicOn !== false; RV.miniOn = p.mini !== false; if (QUAL_LABEL[p.q]) QUAL.mode = p.q; } } catch (e) {} document.body.classList.toggle('nomini', !RV.miniOn); syncGameMenu(); }
function syncGameMenu() {
  const set = (id, ico, label, on) => { const b = document.getElementById(id); if (!b) return; b.innerHTML = `<b>${ico}</b>${label}`; b.classList.toggle('off', !on); };
  set('audioBtn', muted ? '🔇' : '🔊', 'Звуки: ' + (muted ? 'вимк' : 'увімк'), !muted);
  set('musicBtn', '🎵', 'Музика: ' + (musicOn ? 'увімк' : 'вимк'), musicOn);
  set('qualBtn', '⚡', 'Якість: ' + QUAL_LABEL[QUAL.mode], true);
  set('miniBtn', '🧭', 'Мінімапа: ' + (RV.miniOn ? 'увімк' : 'вимк'), RV.miniOn);
  const mm = document.getElementById('menuMusicBtn'); if (mm) { mm.classList.toggle('off', !musicOn); mm.title = 'Музика: ' + (musicOn ? 'увімкнена' : 'вимкнена'); }
  const pb = document.getElementById('pauseBtn'); if (pb) pb.classList.toggle('on', !!(st && st.iPaused));
}
function copyRoomCode() {
  const code = (el.roomCode && el.roomCode.textContent || '').trim(); if (!code) return;
  const ok = () => banner2('Код ' + code + ' скопійовано');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, () => prompt('Скопіюй код:', code)); else prompt('Скопіюй код:', code);
}
function shareRoomCode() {
  const code = (el.roomCode && el.roomCode.textContent || '').trim(); if (!code) return;
  const text = 'Заходь у «Чотири Імперії»! Код кімнати: ' + code;
  if (navigator.share) navigator.share({ title: tr('Чотири Імперії'), text: tr(text), url: location.origin }).catch(() => {}); else copyRoomCode();
}

// ================= 9.0.1: якість і нагрів телефона =================
// Телефон грівся, бо кадр малювався 60–120 разів/с у повній роздільності (DPR 3).
// Сервер шле стан ~8 разів/с, тож 30 кадрів/с досить для плавності.
// «Авто»: телефон — 30 кадрів/с і роздільність до 1.5×; ПК — без обмежень.
// «Економ»: 20 кадрів/с, роздільність 1×, без снігу, дощу й дрібниць на ріці.
// «Висока»: без обмежень. Автоякість міряє ЧАС МАЛЮВАННЯ кадру, а не інтервал між кадрами.
const IS_TOUCH = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
const QUAL = { mode: 'auto', cap: IS_TOUCH ? 1.5 : 2, ema: 6, coolT: 0 };
function fpsCap() { return QUAL.mode === 'high' ? 0 : QUAL.mode === 'eco' ? 20 : (IS_TOUCH ? 30 : 0); }
function qualityTick(workMs, now) {
  if (QUAL.mode !== 'auto' || document.hidden) return;
  if (!QUAL.coolT) QUAL.coolT = now + 4000;                    // перші секунди — прогрів кешу, не міряємо
  if (now < QUAL.coolT) { QUAL.ema = 6; return; }
  QUAL.ema += (Math.min(60, workMs) - QUAL.ema) * 0.05;
  if (QUAL.ema > 14 && QUAL.cap > 1) { QUAL.cap = QUAL.cap > 1.5 ? 1.5 : 1; QUAL.coolT = now + 3000; QUAL.ema = 6; resize(); }
}
function lowFx() { return QUAL.mode === 'eco'; }
const QUAL_LABEL = { auto: 'Авто', high: 'Висока', eco: 'Економ' };
function cycleQuality() { QUAL.mode = QUAL.mode === 'auto' ? 'eco' : QUAL.mode === 'eco' ? 'high' : 'auto'; QUAL.cap = IS_TOUCH ? 1.5 : 2; QUAL.coolT = 0; resize(); savePrefs(); syncGameMenu(); banner('⚡ Якість: ' + QUAL_LABEL[QUAL.mode] + (fpsCap() ? ' · ' + fpsCap() + ' кадрів/с' : '')); }

// ================= 8.1: загони (замість окремого меню наказів) =================
// Внизу завжди є «Усі» і групи 1–4. Тап — обрати. Повторний тап — камера до загону.
// Порожня група + обрані воїни → тап записує їх у групу.
let squadAssign = false, squadSig = '';
function selectArmy() { const ids = armyIds(); if (!ids.length) { banner('Армії ще немає — найми воїнів («Найм»)'); return; } if (isPicked(new Set(ids))) return unpick(); sel.units = new Set(ids); sel.building = null; sel.scout = false; sel.diplo = null; squadAssign = false; sfx('select'); ctxSig = ''; refreshCtx(); }
function freeIds() { const inG = new Set(); for (const n of [1, 2, 3, 4]) for (const id of groups[n]) inG.add(id); return new Set(armyIds().filter(id => !inG.has(id))); }
function selectFree() { const fr = freeIds(); if (!fr.size) { banner('Усі воїни вже в групах'); return; } if (isPicked(fr)) return unpick(); sel.units = fr; sel.building = null; sel.scout = false; sfx('select'); ctxSig = ''; refreshCtx(); renderSquads(true); }
function sameSet(a, b) { if (a.size !== b.size || !a.size) return false; for (const x of a) if (!b.has(x)) return false; return true; }
function focusUnits(ids) { const us = st.units.filter(u => ids.has(u.i)); if (!us.length) return; const x = us.reduce((s, u) => s + u.x, 0) / us.length, y = us.reduce((s, u) => s + u.y, 0) / us.length; camX = innerWidth / 2 - (x * CELL + CELL / 2); camY = innerHeight / 2 - (y * CELL + CELL / 2); }
function renderSquads(force) {
  const bar = document.getElementById('squadbar'); if (!bar || !st || !st.me) return;
  pruneGroups(); const army = armyIds(); const all = new Set(army); const hasSel = sel.units.size > 0 && !sel.scout && !sel.diplo;
  if (!hasSel) squadAssign = false;
  const sig = [cntIds(all), army.join(','), [1, 2, 3, 4].map(n => [...groups[n]].join('.')).join(','), [...sel.units].join(','), squadAssign, sel.scout, sel.diplo].join('|');
  if (!force && sig === squadSig) return; squadSig = sig;
  bar.classList.toggle('hidden', !army.length);
  if (!army.length) return;
  let h = `<button class="sq all${hasSel && sameSet(sel.units, all) ? ' on' : ''}" data-sq="all"><b>👥</b>Усі<i>${cntIds(all)}</i></button>`;
  const free = freeIds(), anyGroup = [1, 2, 3, 4].some(n => groups[n].size);
  if (anyGroup && free.size && !squadAssign) h += `<button class="sq free${hasSel && sameSet(sel.units, free) ? ' on' : ''}" data-sq="free" title="Усі воїни поза групами (клавіша 0)">Вільні<i>${cntIds(free)}</i></button>`;
  const firstEmpty = [1, 2, 3, 4].find(n => !groups[n].size);
  for (const n of [1, 2, 3, 4]) {
    const g = groups[n], on = hasSel && sameSet(sel.units, g);
    if (!squadAssign && !g.size && n !== firstEmpty) continue;      // порожні групи — лише одна, наступна вільна: менше тісноти
    if (squadAssign) h += `<button class="sq save" data-sq="${n}"><b>💾</b>${n}<i>${cntIds(g) || ''}</i></button>`;
    else if (g.size) h += `<button class="sq${on ? ' on' : ''}" data-sq="${n}"><b>${n}</b><i>${cntIds(g)}</i></button>`;
    else h += `<button class="sq empty${hasSel ? ' add' : ''}" data-sq="${n}"><b>${hasSel ? '＋' : n}</b>${hasSel ? n : ''}</button>`;
  }
  bar.innerHTML = h;
  bar.querySelectorAll('[data-sq]').forEach(b => b.onclick = () => {
    const k = b.dataset.sq;
    if (k === 'all') { selectArmy(); return; }
    if (k === 'free') { selectFree(); return; }
    const n = +k, g = groups[n];
    if (squadAssign || (!g.size && hasSel)) { assignGroup(n); squadAssign = false; ctxSig = ''; refreshCtx(); renderSquads(true); return; }
    if (!g.size) { banner('Група ' + n + ' порожня: обери воїнів і тапни тут, щоб записати'); return; }
    selectGroupUnits(n);
  });
}
