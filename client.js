// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 8.0 — клієнт (логіка, інтерфейс, мережа)
//  Рендер світу (біоми, туман, мінімапа) — у render.js
// ============================================================
const GAME_VERSION = '8.0.0';
const socket = io();
const me = { index: -1, color: null, host: false, id: null, debug: false };
let gameKind = 'multi', roomPublic = true, roomsTimer = null;
let activeGame = null, pendingRejoin = null, chatMsgs = [];
try { activeGame = JSON.parse(localStorage.getItem('fe_active') || 'null'); } catch (e) {}
function persistActive() { try { activeGame ? localStorage.setItem('fe_active', JSON.stringify(activeGame)) : localStorage.removeItem('fe_active'); } catch (e) {} updateResumeBtn(); }
function updateResumeBtn() { const b = document.getElementById('resumeGameBtn'); if (b) b.style.display = activeGame ? 'flex' : 'none'; }
function show(name) {
  el.auth.classList.add('hidden'); el.menu.classList.add('hidden'); el.lobby.classList.add('hidden'); el.game.classList.add('hidden'); el[name].classList.remove('hidden');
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
  set('attackBtn', isOpen(orderMenu) || isOpen(groupMenu) || attackMode);
  set('scoutBtn', isOpen(heroMenu));
  set('techBtn', isOpen(el.techPanel));
  const any = [el.unitMenu, el.buildMenu, el.techPanel, heroMenu, orderMenu, groupMenu, marketPanel, arsenalPanel, trucePanel, tradePanel, respondPanel, el.gameMenu].some(isOpen);
  document.body.classList.toggle('sheetopen', any);
}
function toggle(which) { const u = which === 'unit'; const su = u && el.unitMenu.classList.contains('hidden'); const sb = !u && el.buildMenu.classList.contains('hidden'); closeMenus(); closePanels(); if (su) { menuSig.unit = ''; refreshUnitMenu(); el.unitMenu.classList.remove('hidden'); } if (sb) { menuSig.build = ''; refreshBuildMenu(); el.buildMenu.classList.remove('hidden'); } syncDock(); }
function closeMenus() { el.unitMenu.classList.add('hidden'); el.buildMenu.classList.add('hidden'); el.techPanel && el.techPanel.classList.add('hidden'); el.gameMenu && el.gameMenu.classList.add('hidden'); syncDock(); }

// ---------- картки найму / будівництва з картинками ----------
const UDESC = { sword: 'ближній бій', archer: 'стріляє здалеку', mage: 'магія по площі', spear: 'міцна піхота', priest: 'лікує своїх', assassin: 'дуже швидкий', catapult: 'облога, по площі', ram: 'б\'є лише споруди', commander: '+25% шкоди поруч' };
const BDESC = { farm: '🍞 їжа', lumber: '🌲 дерево', mine: '⛏ камінь / 💰 на жилі', barracks: 'найм · +7 до армії', wall: 'ворог не пройде', market: 'обмін ресурсів', tower: 'стріляє сама', cannon: 'сильна, по площі', workshop: 'для облоги', arsenal: 'прокачка армії', landmine: 'невидима пастка' };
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
  const lvl = st.me.tech.army, hasBar = st.buildings.some(b => b.o === me.index && b.t === 'barracks');
  const sig = [lvl, hasBar, st.me.army, st.me.cap, st.me.workshops, st.me.hasCommander, me.color].join('|');
  if (sig === menuSig.unit) { refreshAfford(el.unitMenu); return; } menuSig.unit = sig;
  const full = st.me.army >= st.me.cap;
  let h = `<div class="sheethead"><b>⚔ Найм воїнів</b><span class="pill">Армія ${st.me.army}/${st.me.cap}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`;
  if (!hasBar) h += `<div class="sheethint">🏚 Спершу збудуй <b>Казарму</b> («Будувати»). Кожна казарма дає +7 місць в армії.</div>`;
  else if (full) h += `<div class="sheethint">Армія заповнена — збудуй ще одну казарму, щоб наймати більше.</div>`;
  else h += `<div class="sheethint">Тапни воїна — він стане в чергу в найменш зайнятій казармі.</div>`;
  h += '<div class="cards">' + UNIT_INFO.map(([k, n, req]) => {
    let locked = lvl < req, lock = '';
    if (locked) lock = '🔒 Армія ' + req;
    else if (SIEGE[k] && st.me.workshops === 0) { locked = true; lock = '🔒 Майстерня'; }
    else if (k === 'commander' && st.me.hasCommander) { locked = true; lock = 'вже є'; }
    const poor = !locked && !canAfford(UCOST[k]);
    return `<button class="ccard${locked ? ' locked' : ''}${poor ? ' poor' : ''}" data-u="${k}">${cardImg(k)}<span class="cn">${n}</span><span class="cr">${UDESC[k] || ''}</span>${locked ? `<span class="lock">${lock}</span>` : `<span class="cc">${costTags(UCOST[k])}</span>`}</button>`;
  }).join('') + '</div>';
  el.unitMenu.innerHTML = h;
  el.unitMenu.querySelectorAll('[data-u]').forEach(b => b.onclick = () => produce(b.dataset.u));
  el.unitMenu.querySelector('[data-close]').onclick = () => { el.unitMenu.classList.add('hidden'); syncDock(); };
}
function refreshBuildMenu() {
  if (!st || !st.me) return;
  const lvl = st.me.tech.construction;
  const sig = [lvl, st.me.workshops, st.me.hasMarket, st.me.hasArsenal, st.me.flagCap, st.me.flagsTotal, me.color].join('|');
  if (sig === menuSig.build) { refreshAfford(el.buildMenu); return; } menuSig.build = sig;
  let h = `<div class="sheethead"><b>🏗 Будівництво</b><span class="pill">Рівень ${lvl}</span><button class="x" data-close aria-label="Закрити">✕</button></div>`
    + `<div class="sheethint">${lvl === 0 ? '🔒 Спершу вивчи <b>Будівництво 1</b> у «📜 Розвиток» — це відкриє ферму, лісорубку й шахту.' : 'Обери споруду, потім тапни зелену клітинку біля гільдії чи прапора. Між спорудами — проміжок 1 клітинка.'}</div><div class="cards">`;
  h += BUILD_INFO.map(([k, n, req]) => {
    const c = COST[k]; let locked = lvl < req, lock = locked ? '🔒 Будівн. ' + req : '';
    if (!locked && k === 'workshop' && st.me.workshops >= 1) { locked = true; lock = 'вже є (1 макс)'; }
    if (!locked && k === 'market' && st.me.hasMarket) { locked = true; lock = 'вже є (1 макс)'; }
    if (!locked && k === 'arsenal' && st.me.hasArsenal) { locked = true; lock = 'вже є (1 макс)'; }
    const poor = !locked && !canAfford(c);
    return `<button class="ccard${locked ? ' locked' : ''}${poor ? ' poor' : ''}" data-b="${k}"${locked ? ' disabled' : ''}>${k === 'wall' ? '<span class="cemo">🧱</span>' : cardImg(k)}<span class="cn">${n}</span><span class="cr">${BDESC[k] || ''}</span>${locked ? `<span class="lock">${lock}</span>` : `<span class="cc">${costTags(c)}</span>`}</button>`;
  }).join('');
  if (st.me.flagCap > 0) { const dis = st.me.flagsTotal >= st.me.flagCap; h += `<button class="ccard flagbuy${dis ? ' locked' : ''}" data-flag="1"${dis ? ' disabled' : ''}>${cardImg('flag')}<span class="cn">Прапор</span><span class="cr">нова зона будівництва · ${st.me.flagsTotal}/${st.me.flagCap}</span><span class="cc">${costTags(FLAG_COST)}</span></button>`; }
  h += '</div>';
  el.buildMenu.innerHTML = h;
  el.buildMenu.querySelectorAll('[data-b],[data-flag]').forEach(b => b.onclick = () => {
    if (b.dataset.flag) { buyFlag(); closeMenus(); return; }
    const k = b.dataset.b; if (!canAfford(COST[k])) { banner('🚫 ' + costLackMsg(COST[k])); sfx('deny'); return; }
    buildMode = k; attackMode = false; closeMenus(); computeBuildable(); modes();
  });
  el.buildMenu.querySelector('[data-close]').onclick = () => { el.buildMenu.classList.add('hidden'); syncDock(); };
}
function updateArmyBtn() {
  const b = document.getElementById('armyBadge'); if (!b || !st || !st.me) return;
  const t = st.me.army + '/' + st.me.cap; if (b.textContent !== t) b.textContent = t; b.classList.toggle('full', st.me.cap > 0 && st.me.army >= st.me.cap);
  const tb = document.getElementById('techBadge'); if (tb) { const tk = st.me.res.tokens, can = TECH.some(([k]) => st.me.tech[k] < 5 && tk >= TECH_COST[st.me.tech[k]]) || (!st.me.autoCollect && tk >= 5); tb.classList.toggle('hidden', !can); }
}

// ---------- контекстні дії над нижньою панеллю ----------
let ctxSig = '';
function refreshCtx() {
  if (!el.ctxbar || !st) return; const btns = [];
  if (sel.scout) { btns.push('<span class="ctxinfo">🔭 Розвідник: тапни, куди йти</span>'); if (st.me && st.me.flags > 0) btns.push(`<button class="ctxb hot" data-a="placeFlag">🚩 Поставити прапор (${st.me.flags})</button>`); }
  else if (sel.diplo) { const u = diploUnit(); if (u) { const near = nearEnemyGuild(u, 4); const pending = u.prop && u.prop.from === me.index;
    if (sel.diplo === 'proclaimer') { if (st.me.truce) btns.push('<button class="ctxb" disabled>🤝 Ви вже в мирі</button>'); else if (st.me.peaceCd > 0) btns.push('<button class="ctxb" disabled>🕊 Мир на кулдауні (' + st.me.peaceCd + 'с)</button>'); else if (pending) btns.push('<button class="ctxb" disabled>🕊 Пропозицію надіслано…</button>'); else if (near) btns.push('<button class="ctxb hot" data-a="proposeTruce">🕊 Запропонувати мир</button>'); else btns.push('<span class="ctxinfo">🕊 Веди до ворожої гільдії (≤4 клітинки)</span>'); }
    else if (sel.diplo === 'trader') { if (u.carry) btns.push('<button class="ctxb" disabled>💰 Несе ресурси до гільдії…</button>'); else if (pending) btns.push('<button class="ctxb" disabled>🤝 Пропозицію надіслано…</button>'); else if (near) btns.push('<button class="ctxb hot" data-a="proposeTrade">🤝 Запропонувати обмін</button>'); else btns.push('<span class="ctxinfo">💰 Веди до ворожої гільдії (≤4 клітинки)</span>'); } } }
  else if (sel.units.size && !attackMode) {
    btns.push(`<span class="ctxinfo">👥 Обрано: ${sel.units.size} · тапни карту — піти</span>`);
    btns.push('<button class="ctxb hot" data-a="orderSel">🎯 Наказ</button>');
    btns.push('<button class="ctxb" data-a="clearSel">✕</button>');
  }
  if (sel.building != null) { const b = st.buildings.find(x => x.i === sel.building); if (b) {
    btns.push(`<span class="ctxinfo">${b.o === me.index ? '' : (CNAME[IDX[b.o]] + ' · ')}${BNAME[b.t] || 'Споруда'} · ❤ ${b.h}/${b.m}</span>`);
    if (b.o === me.index) { if (b.rd) btns.push(`<button class="ctxb hot" data-a="collect" data-i="${b.i}">📦 Забрати ${b.am} ${RESNAME[b.rk] || ''}</button>`); if (b.t === 'barracks') btns.push('<button class="ctxb" data-a="hire">⚔ Найм</button>'); if (b.t === 'market') btns.push('<button class="ctxb" data-a="market">🏪 Базар</button>'); if (b.t === 'arsenal') btns.push('<button class="ctxb" data-a="arsenal">🏛 Арсенал</button>'); if (b.t !== 'guild') btns.push(`<button class="ctxb danger" data-a="demolish" data-i="${b.i}">🗑 Знести</button>`); }
  } }
  const html = btns.join('');
  if (html === ctxSig) return; ctxSig = html;
  if (btns.length) { el.ctxbar.innerHTML = html; el.ctxbar.classList.remove('hidden'); el.ctxbar.querySelectorAll('.ctxb').forEach(x => x.onclick = () => ctxAction(x.dataset.a, +x.dataset.i)); }
  else el.ctxbar.classList.add('hidden');
}
function ctxAction(a, i) {
  if (a === 'placeFlag') { socket.emit('command', { type: 'placeFlag' }); banner('Прапор встановлюється на місці розвідника…'); }
  else if (a === 'collect') { socket.emit('command', { type: 'collect', building: i }); sfx('build'); }
  else if (a === 'demolish') { if (!confirm('Знести споруду? Ресурси не повертаються.')) return; socket.emit('command', { type: 'demolish', building: i }); sel.building = null; banner('Споруду знесено'); refreshCtx(); }
  else if (a === 'proposeTruce') openTruceChooser();
  else if (a === 'proposeTrade') openTradePanel();
  else if (a === 'orderSel') { orderSelIds = [...sel.units]; orderTarget = 'sel'; openOrderMenu(true); }
  else if (a === 'clearSel') { sel.units.clear(); sel.building = null; refreshCtx(); }
  else if (a === 'hire') toggle('unit');
  else if (a === 'market') { ensurePanels(); openMarket(); }
  else if (a === 'arsenal') { ensurePanels(); openArsenal(); }
  ctxSig = ''; refreshCtx(); syncDock();
}
const TKEY = 'fe_token';
let authToken = null; try { authToken = localStorage.getItem(TKEY) || null; } catch (e) {}
let profile = null, myMatches = [], guestMode = false, authMode = 'login';
function saveToken(t) { authToken = t; try { t ? localStorage.setItem(TKEY, t) : localStorage.removeItem(TKEY); } catch (e) {} }
function cacheProfile(p) { try { p ? localStorage.setItem('fe_pcache', JSON.stringify(p)) : localStorage.removeItem('fe_pcache'); } catch (e) {} }
try { if (authToken) { const pc = JSON.parse(localStorage.getItem('fe_pcache') || 'null'); if (pc) profile = pc; } } catch (e) {}
function $g(id) { return document.getElementById(id); }
let W = 130, H = 130, biomes = null, st = null, spawns = null;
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

const SPRITE_NAME = { guild: 'guild', mine: 'mine', lumber: 'wood', farm: 'farm', barracks: 'barn', tower: 'tower', cannon: 'canon', workshop: 'workshop', market: 'bazaar', arsenal: 'arsenal', landmine: 'explosive', flag: 'flag', sword: 'sword', archer: 'archer', mage: 'mage', assassin: 'assassin', catapult: 'catapult', ram: 'ram', spear: 'spear', priest: 'healer', commander: 'commander', scout: 'peecker', proclaimer: 'proclaimer', trader: 'traider' };
const SPR = {};
for (const color of ['red', 'blue', 'green', 'yellow']) { SPR[color] = {}; for (const t in SPRITE_NAME) { const im = new Image(); im.decoding = 'async'; im.src = 'assets/' + color + '_' + SPRITE_NAME[t] + '.webp'; SPR[color][t] = im; } }
function sprite(color, type) { const im = SPR[color] && SPR[color][type]; return im && im.complete && im.naturalWidth ? im : null; }
const BSIZE = { guild: 2.2, mine: 1.7, lumber: 1.7, farm: 1.7, barracks: 1.8, wall: 1.3, tower: 1.6, cannon: 1.3, workshop: 1.8, landmine: 0.78, flag: 1.5 };
const USIZE = { commander: 1.4, ram: 1.35, catapult: 1.35, scout: 1.2, priest: 1.15, proclaimer: 0.9, trader: 0.9 };

// баланс: має збігатися з сервером
const COST = { farm: { wood: 30, stone: 15, gold: 15 }, lumber: { wood: 15, stone: 30, gold: 15 }, mine: { wood: 35, stone: 15, gold: 15 }, barracks: { wood: 60, stone: 60, gold: 30 }, wall: { wood: 10, stone: 20 }, tower: { wood: 50, stone: 80, gold: 40 }, cannon: { wood: 70, stone: 120, gold: 70 }, workshop: { wood: 80, stone: 100, gold: 60 }, market: { wood: 110, stone: 90, gold: 70 }, arsenal: { wood: 150, stone: 180, gold: 150 }, landmine: { wood: 10, stone: 35, gold: 20 } };
const FLAG_COST = { wood: 100, stone: 100, gold: 250 };
const UCOST = { sword: { food: 18, gold: 12 }, archer: { food: 16, gold: 16 }, mage: { food: 20, gold: 28 }, spear: { food: 22, gold: 20 }, priest: { food: 25, gold: 35 }, assassin: { food: 22, gold: 32 }, catapult: { food: 20, gold: 45, wood: 30, stone: 20 }, ram: { food: 20, gold: 50, wood: 50, stone: 30 }, commander: { food: 35, gold: 75 } };
const UNLOCK = { sword: 1, archer: 1, mage: 2, spear: 3, priest: 3, assassin: 4, catapult: 4, ram: 5, commander: 5 };
const TECH_COST = [1, 2, 3, 5, 7];
const TECH = [['construction', 'Будівництво', 'відкриває споруди'], ['army', 'Армія', 'відкриває воїнів'], ['influence', 'Вплив', 'ширша зона від гільдії'], ['mining', 'Шахтарство', '+ камінь'], ['lumber', 'Лісорубство', '+ дерево'], ['farming', 'Фермерство', '+ їжа'], ['defense', 'Захист', '+6% HP споруд/рів.'], ['scouting', 'Розвідка', 'розвідник, прапори, детекція мін'], ['engineering', 'Інженерія', 'швидші жетони']];
const UNIT_INFO = [['sword', 'Мечник', 1], ['archer', 'Лучниця', 1], ['mage', 'Маг', 2], ['spear', 'Списоносець', 3], ['priest', 'Священник', 3], ['assassin', 'Ассасін', 4], ['catapult', 'Катапульта', 4], ['ram', 'Таран', 5], ['commander', 'Командир', 5]];
const BUILD_INFO = [['farm', 'Ферма', 1], ['lumber', 'Лісорубка', 1], ['mine', 'Шахта', 1], ['barracks', 'Казарма', 2], ['wall', 'Стіна', 2], ['market', 'Базар', 2], ['tower', 'Вежа', 3], ['cannon', 'Пушка', 4], ['workshop', 'Майстерня', 4], ['arsenal', 'Арсенал', 5], ['landmine', 'Міна', 5]];
const BNAME = { guild: 'Гільдія', farm: 'Ферма', lumber: 'Лісорубка', mine: 'Шахта', barracks: 'Казарма', wall: 'Стіна', tower: 'Вежа', cannon: 'Пушка', workshop: 'Майстерня', market: 'Базар', arsenal: 'Арсенал', landmine: 'Міна', flag: 'Прапор' };
const RESNAME = { wood: 'дерево', stone: 'камінь', food: 'їжа', gold: 'золото' };
const MELEE = { sword: 1, spear: 1, assassin: 1 };
const CUR = {};
[['wood','wood'],['stone','stone'],['food','food'],['gold','gold'],['tokens','eng_credits'],['guild','guild_level']].forEach(([k,f]) => { const im = new Image(); im.src = 'assets/' + f + '.webp'; CUR[k] = im; });
function curIcon(key, emoji) { const im = CUR[key]; return (im && im.complete && im.naturalWidth) ? `<img class="curimg" src="${im.src}" alt="">` : emoji; }
const SIEGE = { catapult: 1, ram: 1 };

let el = {}, peaceEl = null;
window.addEventListener('DOMContentLoaded', () => {
  const $ = id => document.getElementById(id);
  el = { auth: $('auth'), menu: $('menu'), lobby: $('lobby'), game: $('game'), name: $('nameInput'), code: $('codeInput'), roomCode: $('roomCode'), playerList: $('playerList'), startBtn: $('startBtn'), lobbyHint: $('lobbyHint'), res: $('res'), banner: $('banner'), tokens: $('tokTop'), gameMenu: $('gameMenu'), unitMenu: $('unitMenu'), buildMenu: $('buildMenu'), techPanel: $('techPanel'), techList: $('techList'), overlay: $('overlay'), ctxbar: $('ctxbar') };
  renderProfile();
  $('createBtn').onclick = once(() => socket.emit('createRoom', { name: profile ? profile.nickname : 'Гість', isPublic: roomPublic }));
  $('joinBtn').onclick = once(() => { const cd = el.code.value.trim().toUpperCase(); if (!cd) { banner2('Введи код кімнати'); return; } socket.emit('joinRoom', { code: cd, name: profile ? profile.nickname : 'Гість' }); });
  { const tb = $('testBtn'); if (tb) tb.onclick = once(() => socket.emit('enterTest')); }
  { const tu = $('tutorialBtn'); if (tu) tu.onclick = once(() => socket.emit('startTutorial', { name: profile ? profile.nickname : 'Ти' })); }
  { const pb = $('profileBtn'); if (pb) pb.onclick = () => openProfile(); }
  { const pt = $('privToggle'); if (pt) pt.onclick = () => { roomPublic = !roomPublic; const l = $('privLabel'); if (l) l.textContent = roomPublic ? 'Відкрита кімната — видно у списку' : 'Закрита кімната — вхід лише за кодом'; pt.classList.toggle('on', roomPublic); pt.setAttribute('aria-checked', roomPublic); }; }
  { const nb = $('newsBtn'); if (nb) nb.onclick = () => openNews(); const nc = $('newsClose'); if (nc) nc.onclick = () => $('newsOverlay').classList.add('hidden'); updateNewsBadge(); }
  document.querySelectorAll('.js-ver').forEach(e => e.textContent = 'v' + GAME_VERSION);
  document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m) { m.classList.add('hidden'); if (m.id === 'roomsOverlay') closeRooms(); } }));
  { const cc = $('copyCodeBtn'); if (cc) cc.onclick = () => copyRoomCode(); const sc = $('shareCodeBtn'); if (sc) sc.onclick = () => shareRoomCode(); }
  try { startMenuBackground(); } catch (e) {}
  { const rb = $('roomsBtn'); if (rb) rb.onclick = () => openRooms(); }
  { const rc = $('roomsClose'); if (rc) rc.onclick = () => closeRooms(); }
  { const rr = $('roomsRefresh'); if (rr) rr.onclick = () => socket.emit('listRooms'); }
  { const en = $('editNameBtn'); if (en) en.onclick = () => editName(); }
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
  { const a = $('ptStats'), b = $('ptMatches'), c2 = $('ptBoard'); if (a) a.onclick = () => profileTab('stats'); if (b) b.onclick = () => profileTab('matches'); if (c2) c2.onclick = () => profileTab('board'); }
  { const vc = $('viewClose'); if (vc) vc.onclick = () => $g('viewOverlay').classList.add('hidden'); }
  socket.on('online', n => { document.querySelectorAll('.js-online').forEach(b => b.textContent = '🟢 ' + n + ' онлайн'); });
  socket.on('roomList', renderRooms);
  socket.on('authOk', d => { saveToken(d.token); profile = d.profile; cacheProfile(d.profile); myMatches = d.matches || []; guestMode = false; renderProfile(); show('menu'); });
  socket.on('authErr', m => { if (m) authMsg(m); if (!guestMode) { saveToken(null); cacheProfile(null); profile = null; show('auth'); } });
  socket.on('profileSelf', p => { profile = p; cacheProfile(p); renderProfile(); });
  socket.on('leaderboard', renderBoard);
  socket.on('profileView', renderView);
  setAuthMode('login'); if (authToken && profile) { renderProfile(); show('menu'); } else show('auth');
  el.startBtn.onclick = () => { if (me.debug) socket.emit('startGame'); else socket.emit('setReady'); };
  $('fsBtn').onclick = toggleFullscreen;
  { const hb = $('homeBtn'); if (hb) hb.onclick = () => { if (st) { centerOnGuild(); flash(hb); } }; }
  $('attackBtn').onclick = () => openOrderMenu();
  $('armyBtn').onclick = () => { attackMode = false; buildMode = null; buildable = null; toggle('unit'); modes(); };
  $('buildBtn').onclick = () => { if (buildMode) { buildMode = null; buildable = null; modes(); return; } attackMode = false; toggle('build'); modes(); };
  $('modeCancel').onclick = () => cancelMode();
  $('menuBtn').onclick = () => { const open = isOpen(el.gameMenu); closeMenus(); closePanels(); if (!open) { el.gameMenu.classList.remove('hidden'); syncGameMenu(); } syncDock(); };
  el.gameMenu.querySelector('[data-close]').onclick = () => { el.gameMenu.classList.add('hidden'); syncDock(); };
  $('musicBtn').onclick = () => { musicOn = !musicOn; savePrefs(); if (!musicOn) musicStopAll(); else { sfxInit(); updateMusic(); } syncGameMenu(); };
  $('miniBtn').onclick = () => { RV.miniOn = !RV.miniOn; document.body.classList.toggle('nomini', !RV.miniOn); savePrefs(); syncGameMenu(); };
  $('helpBtn').onclick = () => { el.gameMenu.classList.add('hidden'); syncDock(); showTutorial(); };
  $('exitBtn').onclick = () => { if (gameKind === 'multi' && !confirm('Вийти з бою в головне меню? (Повернутися можна кнопкою «Повернутися до бою».)')) return; el.gameMenu.classList.add('hidden'); returnToMenu(); };
  document.addEventListener('click', () => setTimeout(syncDock, 0));
  loadPrefs();
  $('scoutBtn').onclick = () => selectHeroes();
  $('techBtn').onclick = () => { const open = !el.techPanel.classList.contains('hidden'); attackMode = false; buildMode = null; buildable = null; closeMenus(); closePanels(); if (!open) { el.techPanel.classList.remove('hidden'); techSig = ''; renderTech(); } modes(); };
  $('techClose').onclick = () => { el.techPanel.classList.add('hidden'); syncDock(); };
  const sb = $('selBtn'); if (sb) sb.onclick = () => { selectMode = !selectMode; sb.classList.toggle('on', selectMode); $('selIco').textContent = selectMode ? '⬚' : '✋'; $('selTxt').textContent = selectMode ? 'Рамка' : 'Рух'; banner(selectMode ? '⬚ Рамка: обведи воїнів пальцем, щоб обрати' : '✋ Рух: палець рухає карту'); };
  const mb = $('modeBtn'); if (mb) mb.onclick = () => fitWholeMap();
  const zi = $('zoomIn'), zo = $('zoomOut');
  if (zi) zi.onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 1.25);
  if (zo) zo.onclick = () => zoomAt(innerWidth / 2, innerHeight / 2, 0.8);
  { const ab = $('audioBtn'); if (ab) ab.onclick = () => { muted = !muted; savePrefs(); if (!muted) sfxInit(); syncGameMenu(); }; }
  { const pb = $('pauseBtn'); if (pb) pb.onclick = () => { sfxInit(); el.gameMenu.classList.add('hidden'); syncDock(); socket.emit('pauseToggle'); }; }
  { const le = $('lobbyExitBtn'); if (le) le.onclick = () => returnToMenu(); }
  setupCanvas(); setupHotkeys();
});
function once(fn) { let u = false; return () => { if (u) return; u = true; fn(); setTimeout(() => u = false, 1200); }; }

socket.on('connect', () => { me.id = socket.id; if (authToken) socket.emit('authToken', { token: authToken }); });
socket.on('joined', d => { me.index = d.index; me.color = d.color; me.host = d.host; if (d.debug) me.debug = true; pendingRejoin = d.rejoinKey ? { code: d.code, rejoinKey: d.rejoinKey } : null; if (typeof closeRooms === 'function') closeRooms(); show('lobby'); });
socket.on('empireSwitched', d => { me.index = d.index; me.color = d.color; clearSel(); resetFog(); camInit = false; techSig = ''; updateRes(); updateDbg(); });
socket.on('fogToggled', d => { resetFog(); const b = document.getElementById('dbgFog'); if (b) b.textContent = d.on ? '🌫 Туман: УВІМК' : '🌫 Туман: ВИМК'; });
let ping = 0, pingTimer = null;
socket.on('pongCheck', (ts) => { ping = Date.now() - ts; });
function startPing() { if (pingTimer) return; const send = () => socket.emit('pingCheck', Date.now()); send(); pingTimer = setInterval(send, 2000); }
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
socket.on('lobby', d => {
  me.host = (d.host === socket.id); el.roomCode.textContent = d.code; el.playerList.innerHTML = '';
  let myReady = false, readyN = 0;
  d.players.forEach(p => {
    if (p.ready) readyN++;
    if (p.id === socket.id) myReady = !!p.ready;
    const li = document.createElement('li');
    const rdy = p.ready ? '<span class="badge rdy">✓ готовий</span>' : (p.connected ? '' : '<span class="badge">офлайн</span>');
    li.innerHTML = `<span class="dot ${p.color}"></span>${p.name}` + (p.id === d.host ? '<span class="badge">господар</span>' : '') + rdy + (p.userId ? '<span class="vprof">›</span>' : '');
    if (p.userId) { li.classList.add('clickable'); li.onclick = () => socket.emit('getProfile', { id: p.userId }); }
    el.playerList.appendChild(li);
  });
  const cfg = d.cfg || { proclaimer: true, trader: true };
  const ct = document.getElementById('cfgToggles');
  if (ct) {
    const mk = (key, label, emo) => `<button class="cfgtog ${cfg[key] ? 'on' : 'off'}" data-cfg="${key}"${me.host ? '' : ' disabled'}>${emo} ${label}: <b>${cfg[key] ? 'увімк' : 'вимк'}</b></button>`;
    ct.innerHTML = `<div class="cfghdr">Дипломатичні юніти:</div>` + mk('proclaimer', 'Прокламентерка', '🕊') + mk('trader', 'Торговець', '💰') + (me.host ? '' : '<div class="cfghint">Змінює лише господар</div>');
    ct.querySelectorAll('[data-cfg]').forEach(b => b.onclick = () => { if (me.host) socket.emit('setUnitCfg', { key: b.dataset.cfg, on: !cfg[b.dataset.cfg] }); });
  }
  const enough = d.players.length >= 2;
  el.startBtn.style.display = 'block'; el.startBtn.disabled = false;
  if (me.debug) { el.startBtn.textContent = '▶ Почати гру (тест)'; el.startBtn.classList.remove('ghost'); el.lobbyHint.textContent = 'Тестовий режим — виставте дипломатичних юнітів і почніть'; }
  else { el.startBtn.textContent = myReady ? 'Скасувати готовність' : 'Готово'; el.startBtn.classList.toggle('ghost', myReady); el.lobbyHint.textContent = `Готові: ${readyN}/${d.players.length}` + (enough ? ' — гра почнеться, коли всі натиснуть «Готово»' : ' — потрібно мінімум 2 гравці'); }
});
socket.on('errorMsg', m => { if (/завершив|повернут/i.test(m || '')) { activeGame = null; persistActive(); } alert(m); });
socket.on('gameStarted', d => { W = d.W; H = d.H; biomes = d.biomes; spawns = d.spawns; gridArr = new Array(W * H).fill(-2); seen = new Uint8Array(W * H); mem = new Int8Array(W * H).fill(-1); initWorldRender(); gameKind = d.tutorial ? 'tutorial' : (me.debug ? 'test' : 'multi'); if (gameKind === 'multi' && pendingRejoin) { activeGame = pendingRejoin; persistActive(); } show('game'); resize(); ensurePeaceEl(); ensurePanels(); ensureHudExtras(); startPing(); if (me.debug) createDbgBar(); if (d.tutorial) { showTutorial(); banner('🎓 Тренування — знищ ворожу гільдію'); } else banner('🕊 Перші 2 хвилини — мир: будуйся й розвідуй'); if (!window._drawStarted) { window._drawStarted = true; requestAnimationFrame(draw); } });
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
    return `<div class="roomitem"><div class="ri-main"><b>${r.host}</b><small>#${r.code} · 👥 ${r.players}/${r.max} · ${status}</small></div>`
      + `<button class="ri-join${dis ? ' dis' : ''}" data-join="${r.code}"${dis ? ' disabled' : ''}>${label}</button></div>`;
  }).join('');
  el2.querySelectorAll('[data-join]').forEach(b => b.onclick = () => socket.emit('joinRoom', { code: b.dataset.join, name: profile ? profile.nickname : 'Гість' }));
}
function setAuthMode(m) { authMode = m; const tl = $g('tabLogin'), tr = $g('tabReg'); if (tl) tl.classList.toggle('on', m === 'login'); if (tr) tr.classList.toggle('on', m === 'register'); const nk = $g('authNick'); if (nk) nk.style.display = m === 'register' ? 'block' : 'none'; const s = $g('authSubmit'); if (s) s.textContent = m === 'register' ? 'Створити акаунт' : 'Увійти'; authMsg(''); }
function authMsg(t) { const e = $g('authMsg'); if (e) e.textContent = t || ''; }
function submitAuth() { const u = ($g('authUser').value || '').trim(), p = $g('authPass').value || '', nk = ($g('authNick').value || '').trim(); if (authMode === 'register') socket.emit('register', { username: u, password: p, nickname: nk || u }); else socket.emit('login', { username: u, password: p }); }
function playGuest() { const nk = prompt('Нікнейм для гостя (без збереження статистики):', 'Гість'); if (nk === null) return; guestMode = true; profile = { nickname: (nk || 'Гість').slice(0, 16), guest: true, games: 0, wins: 0, losses: 0, kills: 0, made: 0, built: 0, razed: 0, gathered: 0, bestGuild: 0 }; renderProfile(); show('menu'); }
function doLogout() { saveToken(null); cacheProfile(null); profile = null; guestMode = false; try { socket.emit('logout'); } catch (e) {} const po = $g('profileOverlay'); if (po) po.classList.add('hidden'); setAuthMode('login'); show('auth'); }
function renderProfile() {
  if (!profile) return; const nm = profile.nickname || 'Гравець';
  const pn = $g('pName'); if (pn) pn.textContent = nm;
  const av = $g('pAvatar'); if (av) av.textContent = nm[0] ? nm[0].toUpperCase() : '🛡️';
  const wr = profile.games ? Math.round(profile.wins / profile.games * 100) : 0;
  const sub = $g('pSub'); if (sub) sub.textContent = (profile.guest ? '👤 Гість · ' : '') + (profile.games ? `🎮 ${profile.games} ігор · 🏆 ${profile.wins} · ${wr}% перемог` : 'Новий гравець · профіль і статистика');
}
function statRows(p) { const wr = p.games ? Math.round(p.wins / p.games * 100) : 0; return [['🎮 Ігор', p.games], ['🏆 Перемог', p.wins], ['💀 Поразок', p.losses], ['📈 % перемог', wr + '%'], ['⚔ Вбито', p.kills], ['👥 Створено військ', p.made], ['🏗 Збудовано', p.built], ['🏚 Знищено споруд', p.razed], ['📦 Ресурсів', p.gathered], ['🏛 Макс. гільдія', p.bestGuild]]; }
function renderStatsInto(el2, p) { if (el2) el2.innerHTML = statRows(p).map(([l, v]) => `<div class="prow"><span>${l}</span><b>${v}</b></div>`).join(''); }
function renderMatchesInto(el2, matches) { if (!el2) return; if (!matches || !matches.length) { el2.innerHTML = '<div class="roomsempty">Ще немає зіграних матчів.</div>'; return; } el2.innerHTML = matches.map(m => { const win = m.result === 'win'; return `<div class="matchrow ${win ? 'win' : 'loss'}"><span class="dot ${m.color || 'red'}"></span><b>${win ? 'Перемога' : 'Поразка'}</b><small>⏱ ${fmtTime(m.duration)} · 👥 ${m.players} · ⚔ ${m.kills}</small></div>`; }).join(''); }
function renderBoard(lb) { const el2 = $g('profBoard'); if (!el2) return; if (!lb || !lb.length) { el2.innerHTML = '<div class="roomsempty">Поки порожньо — зіграй перший матч!</div>'; return; } el2.innerHTML = lb.map((u, i) => `<div class="matchrow"><span class="place">#${i + 1}</span><b>${u.nickname}</b><small>🏆 ${u.wins} · 🎮 ${u.games} · ⚔ ${u.kills}</small></div>`).join(''); }
function renderView(d) { const ov = $g('viewOverlay'); if (!ov) return; const p = d.profile; $g('vName').textContent = p.nickname; $g('vUser').textContent = '@' + p.username; const av = $g('vAvatar'); if (av) av.textContent = p.nickname[0] ? p.nickname[0].toUpperCase() : '🛡️'; renderStatsInto($g('vStats'), p); renderMatchesInto($g('vMatches'), d.matches); ov.classList.remove('hidden'); }
function profileTab(t) {
  ['ptStats', 'ptMatches', 'ptBoard'].forEach((id, i) => { const b = $g(id); if (b) b.classList.toggle('on', ['stats', 'matches', 'board'][i] === t); });
  const s = $g('profStats'), m = $g('profMatches'), b = $g('profBoard');
  if (s) s.style.display = t === 'stats' ? 'flex' : 'none'; if (m) m.style.display = t === 'matches' ? 'block' : 'none'; if (b) b.style.display = t === 'board' ? 'block' : 'none';
  if (t === 'stats') renderStatsInto(s, profile);
  else if (t === 'matches') renderMatchesInto(m, myMatches);
  else if (t === 'board') { if (b) b.innerHTML = '<div class="roomsempty">Завантаження…</div>'; socket.emit('getLeaderboard'); }
}
function openProfile() { if (!profile) return; const ov = $g('profileOverlay'); if (!ov) return; const nm = profile.nickname || 'Гравець'; $g('pName2').textContent = nm + (profile.guest ? ' (гість)' : ''); const av = $g('pAvatar2'); if (av) av.textContent = nm[0] ? nm[0].toUpperCase() : '🛡️'; const lo = $g('logoutBtn'); if (lo) lo.style.display = profile.guest ? 'none' : 'block'; profileTab('stats'); ov.classList.remove('hidden'); }
function editName() { if (!profile) return; const v = prompt('Новий нікнейм (до 16):', profile.nickname || ''); if (v === null) return; const nn = v.trim().slice(0, 16); if (!nn) return; if (profile.guest) { profile.nickname = nn; renderProfile(); openProfile(); } else socket.emit('setNick', { nickname: nn }); }
function banner2(t) { let e = document.getElementById('menuToast'); if (!e) { e = document.createElement('div'); e.id = 'menuToast'; document.body.appendChild(e); } e.textContent = t; e.classList.add('show'); clearTimeout(banner2._t); banner2._t = setTimeout(() => e.classList.remove('show'), 2600); }
function goFullscreen() {
  const d = document.documentElement;
  const req = d.requestFullscreen || d.webkitRequestFullscreen || d.msRequestFullscreen;
  if (req) { try { const p = req.call(d); if (p && p.catch) p.catch(() => {}); } catch (e) {} banner2('Порада для iPhone: «Поділитися» → «На початковий екран»'); }
  else { banner2('iPhone: «Поділитися» → «На початковий екран», запусти з іконки'); }
}


function returnToMenu() {
  try { socket.emit('leaveRoom'); } catch (e) {}
  st = null; me.index = -1; me.debug = false; gameKind = 'multi'; camInit = false;
  for (const k in renderU) delete renderU[k]; effects = []; projectiles = [];
  sel.units.clear(); sel.building = null; sel.scout = false; sel.diplo = null; attackMode = false; buildMode = null; buildable = null;
  for (const n of [1, 2, 3, 4]) groups[n].clear();
  try { musicStopAll(); } catch (e) {}
  closePanels && closePanels(); closeMenus(); modes();
  const ov = $g('overlay'); if (ov) ov.classList.add('hidden');
  ['pauseOverlay', 'pauseMini', 'tutOverlay', 'killfeed', 'truceHud'].forEach(id => { const e = $g(id); if (e) e.style.display = 'none'; });
  const db = $g('dbgbar'); if (db) db.remove();
  updateResumeBtn(); show('menu');
}
function clearSel() { sel.units.clear(); sel.building = null; sel.scout = false; sel.diplo = null; buildMode = null; attackMode = false; buildable = null; modes(); refreshCtx(); closePanels && closePanels(); }
function resetFog() { if (gridArr) { gridArr.fill(-2); seen.fill(0); mem.fill(-1); } }

function ensurePeaceEl() { if (peaceEl) return; peaceEl = document.createElement('div'); peaceEl.id = 'peace'; document.getElementById('game').appendChild(peaceEl); }
function ensureHudExtras() { const G = document.getElementById('game'); if (!truceEl) { truceEl = document.createElement('div'); truceEl.id = 'truceHud'; truceEl.style.display = 'none'; G.appendChild(truceEl); } if (!killfeedEl) { killfeedEl = document.createElement('div'); killfeedEl.id = 'killfeed'; G.appendChild(killfeedEl); } }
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
  const h = chatMsgs.slice(-50).map(m => `<div class="cmsg"><b style="color:${COL[m.color] || '#ccc'}">${chatEsc(m.name)}</b> ${chatEsc(m.text)}</div>`).join('');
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
function updateTruce() { if (!truceEl || !st || !st.me) return; const t = st.me.truce; if (t) { const m = Math.floor(t.left / 60), s = t.left % 60; truceEl.innerHTML = `🤝 Мир з <b style="color:${COL[IDX[t.who]]}">${CNAME[IDX[t.who]]}</b> ${m}:${String(s).padStart(2, '0')}`; truceEl.style.display = 'block'; } else truceEl.style.display = 'none'; }
function renderKillfeed() {
  if (!killfeedEl || !st) return; const feed = st.feed || [];
  killfeedEl.innerHTML = feed.slice(-5).map(f => {
    const age = st.t - f.at, op = Math.max(0.12, 1 - age / 12).toFixed(2); let txt = '';
    if (f.k === 'kill') txt = `☠ <b style="color:${COL[IDX[f.o]]}">${CNAME[IDX[f.o]]}</b> знищено`;
    else if (f.k === 'truce') txt = `🕊 Перемирʼя: <b style="color:${COL[IDX[f.a]]}">${CNAME[IDX[f.a]]}</b> ↔ <b style="color:${COL[IDX[f.b]]}">${CNAME[IDX[f.b]]}</b>`;
    else if (f.k === 'truceEnd') txt = `⚔ Мир завершено: ${CNAME[IDX[f.a]]} ↔ ${CNAME[IDX[f.b]]}`;
    else if (f.k === 'trade') txt = `🤝 Обмін: ${CNAME[IDX[f.a]]} ↔ ${CNAME[IDX[f.b]]}`;
    return txt ? `<div class="kfitem" style="opacity:${op}">${txt}</div>` : '';
  }).join('');
}
function updatePeace() { if (!peaceEl || !st) return; if (st.peace > 0) { const m = Math.floor(st.peace / 60), sec = st.peace % 60; peaceEl.textContent = '🕊 Мир: ' + m + ':' + String(sec).padStart(2, '0'); peaceEl.style.display = 'block'; } else peaceEl.style.display = 'none'; }

function onState(s) {
  st = s;
  if (s.gridFull || (s.gridDiff && s.gridDiff.length)) markWorldDirty();
  if (s.gridFull) { gridArr = s.gridFull; for (let i = 0; i < gridArr.length; i++) if (gridArr[i] !== -2) { seen[i] = 1; mem[i] = gridArr[i]; } }
  else if (s.gridDiff) { const d = s.gridDiff; for (let k = 0; k < d.length; k += 2) { const i = d[k], v = d[k + 1]; gridArr[i] = v; if (v !== -2) { seen[i] = 1; mem[i] = v; } } }
  const alive = new Set(s.units.map(u => u.i));
  for (const id in renderU) { if (!alive.has(+id)) { const u = renderU[id]; const ci = Math.round(u.y) * W + Math.round(u.x); if (!u.s && (u.o === me.index || gridArr[ci] !== -2)) { effects.push({ x: u.x, y: u.y, t: 0, c: COL[IDX[u.o]] }); sfx('boom'); } delete renderU[id]; } }
  for (const u of s.units) { let r = renderU[u.i]; if (!r) { r = { x: u.x, y: u.y, ang: Math.PI / 2, swing: 0, healT: 0 }; renderU[u.i] = r; } r.tx = u.x; r.ty = u.y; r.o = u.o; r.t = u.t; r.h = u.h; r.m = u.m; r.s = u.s; r.nc = u.nc; r.prop = u.prop; r.carry = u.carry; if (u.ak) r.swing = 0.28; if (u.he) r.healT = 0.4; }
  for (const id of [...sel.units]) if (!alive.has(id)) sel.units.delete(id);
  if (sel.scout && !s.units.some(u => u.o === me.index && u.s)) sel.scout = false;
  if (sel.building != null && !s.buildings.some(b => b.i === sel.building)) sel.building = null;
  if (s.shots) for (const sh of s.shots) { projectiles.push({ x: sh.x, y: sh.y, tx: sh.tx, ty: sh.ty, k: sh.k, t: 0, dur: sh.k === 'ball' ? 0.35 : 0.2 }); sfxShoot(); }
  if (!camInit) { centerOnGuild(); camInit = true; }
  updateRes(); updateArmyBtn(); updateScoutBtn(); updatePeace(); refreshCtx(); renderMarket(); renderArsenal();
  updateHudInfo();
  if (isOpen(el.unitMenu)) refreshUnitMenu(); if (isOpen(el.buildMenu)) refreshBuildMenu(); syncDock();
  updateMusic();
  updateTruce(); renderKillfeed(); pruneGroups(); updatePause();
  { const inc = st.units.find(u => u.o !== me.index && u.nc && u.prop && u.prop.to === me.index); const key = inc ? (inc.i + ':' + inc.prop.k) : null; if (key && key !== lastIncoming) { lastIncoming = key; banner('📜 Вам пропонують ' + (inc.prop.k === 'truce' ? 'мир' : 'обмін') + ' — тапніть по ' + (inc.prop.k === 'truce' ? 'прокламентерці' : 'торговцю') + ' ворога'); } if (!key) lastIncoming = null; }
  if (el.techPanel && !el.techPanel.classList.contains('hidden')) renderTech();
}
function centerOnGuild() { const g = st && st.buildings.find(b => b.o === me.index && b.t === 'guild'); if (!g) return; camX = innerWidth / 2 - (g.x * CELL + CELL / 2); camY = innerHeight / 2 - (g.y * CELL + CELL / 2); }
let resSig = '';
function buildResHud() {
  const it = [['wood', '🌲'], ['stone', '⛏'], ['food', '🍞'], ['gold', '💰'], ['tokens', '🔧']];
  el.res.innerHTML = it.map(([k, e]) => `<span class="chip">${curIcon(k, e)}<b id="res_${k}">0</b></span>`).join('')
    + `<span class="chip gbar" title="Рівень гільдії"><span class="gfill" id="res_gfill"></span>${curIcon('guild', '🏛')}<b id="res_guild">1</b></span>`;
}
function updateRes() {
  if (!st || !st.me) return; const r = st.me.res;
  const sig = ['wood', 'stone', 'food', 'gold', 'tokens', 'guild'].map(k => { const im = CUR[k]; return (im && im.complete && im.naturalWidth) ? '1' : '0'; }).join('');
  if (sig !== resSig) { buildResHud(); resSig = sig; }   // перебудова лише коли іконки догрузились (раз), не щокадру
  const set = (k, v) => { const e = document.getElementById('res_' + k); if (e && e.textContent !== String(v)) e.textContent = v; };
  set('wood', r.wood); set('stone', r.stone); set('food', r.food); set('gold', r.gold); set('tokens', r.tokens); set('guild', st.me.guildLevel);
  const gf = document.getElementById('res_gfill'); if (gf) gf.style.width = Math.round(st.me.guildProg * 100) + '%';
  if (st.me.alive === false && (st.winner === null || st.winner === undefined)) banner('Вашу гільдію знищено');
}

function updateScoutBtn() { const b = document.getElementById('scoutBtn'); if (!b) return; b.disabled = false; b.style.opacity = '1'; }




function myUnits() { return st ? st.units.filter(u => u.o === me.index && !u.s) : []; }
function selectAll() { sel.units = new Set(myUnits().map(u => u.i)); sel.building = null; sel.scout = false; sel.diplo = null; refreshCtx(); }
function selectScout() { const sc = st && st.units.find(u => u.o === me.index && u.s); if (sc) { sel.units = new Set([sc.i]); sel.scout = true; sel.diplo = null; sel.building = null; banner('Розвідник обрано — тапни, куди йти' + (st.me && st.me.flags > 0 ? ' або постав прапор' : '')); flash(document.getElementById('scoutBtn')); } else if (st.me && st.me.tech.scouting < 1) banner('Спершу відкрий «Розвідку» в дереві розвитку'); else banner('Розвідник у відродженні (~2 хв)'); refreshCtx(); }
function nearestBarracks() { const bs = st ? st.buildings.filter(b => b.o === me.index && b.t === 'barracks') : []; return bs[0] || null; }
function produce(type) {
  if (!st || !st.me) return;
  if (st.me.tech.army < UNLOCK[type]) { banner('Потрібна «Армія ' + UNLOCK[type] + '»'); return; }
  if (SIEGE[type] && st.me.workshops === 0) { banner('Потрібна Майстерня'); return; }
  if (type === 'commander' && st.me.hasCommander) { banner('Командир може бути лише один'); return; }
  const bar = (sel.building != null) ? st.buildings.find(b => b.i === sel.building && b.t === 'barracks') : nearestBarracks(); if (!bar) { banner('Потрібна казарма'); return; }
  if (st.me.army >= st.me.cap) { banner('Ліміт армії — побудуй ще казарму'); return; }
  if (!canAfford(UCOST[type])) { banner('Недостатньо ресурсів'); return; }
  socket.emit('command', { type: 'produce', building: bar.i, unit: type }); sfx('build');
}
function buyFlag() { if (!st || !st.me) return; if (st.me.flagCap <= 0) { banner('Прапори — від Розвідки 3'); return; } if (st.me.flagsTotal >= st.me.flagCap) { banner('Максимум прапорів: ' + st.me.flagCap); return; } if (!canAfford(FLAG_COST)) { banner('Прапор дорогий: 🌲100 ⛏100 💰250'); return; } socket.emit('command', { type: 'buyFlag' }); banner('Прапор куплено — обери розвідника й постав його'); }
function sendMove(col, row) { if (!sel.units.size) return; if (st.peace > 0 && !sel.scout) { banner('🕊 Мир: армію ще не можна рухати'); return; } socket.emit('command', { type: 'move', ids: [...sel.units], x: col, y: row }); }



function closePanels() { if (marketPanel) marketPanel.classList.add('hidden'); if (arsenalPanel) arsenalPanel.classList.add('hidden'); if (heroMenu) heroMenu.classList.add('hidden'); if (trucePanel) trucePanel.classList.add('hidden'); if (tradePanel) tradePanel.classList.add('hidden'); if (orderMenu) orderMenu.classList.add('hidden'); if (groupMenu) groupMenu.classList.add('hidden'); }
function costStr(c) { const p = []; if (c.wood) p.push(curIcon('wood','🌲') + c.wood); if (c.stone) p.push(curIcon('stone','⛏') + c.stone); if (c.food) p.push(curIcon('food','🍞') + c.food); if (c.gold) p.push(curIcon('gold','💰') + c.gold); return p.join(' '); }
function canAfford(c) { const r = st && st.me ? st.me.res : {}; return (r.wood || 0) >= (c.wood || 0) && (r.stone || 0) >= (c.stone || 0) && (r.food || 0) >= (c.food || 0) && (r.gold || 0) >= (c.gold || 0); }



function computeBuildable() {
  buildable = new Set(); if (!st) return;
  const g = st.buildings.find(b => b.o === me.index && b.t === 'guild');
  const R = 6 + (st.me ? st.me.tech.influence : 0) * 2;
  if (g) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const c = g.x + dx, r = g.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.add(r * W + c); }
  // зона прапора (лише з вільним слотом) — не для стін
  if (buildMode !== 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag' && (b.fs === undefined || b.fu < b.fs)) for (let dy = -FLAG_RADIUS; dy <= FLAG_RADIUS; dy++) for (let dx = -FLAG_RADIUS; dx <= FLAG_RADIUS; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.add(r * W + c); }
  if (buildMode !== 'wall' && buildMode !== 'landmine') for (const b of st.buildings) { if (b.t === 'landmine') continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.delete(r * W + c); } }
  else for (const b of st.buildings) if (b.t !== 'landmine') buildable.delete(b.y * W + b.x);
  // стіни: заборонено біля прапора
  if (buildMode === 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag') for (let dy = -FLAG_RADIUS; dy <= FLAG_RADIUS; dy++) for (let dx = -FLAG_RADIUS; dx <= FLAG_RADIUS; dx++) { const c = b.x + dx, r = b.y + dy; if (c >= 0 && c < W && r >= 0 && r < H) buildable.delete(r * W + c); }
}
function inBuildZone(col, row, t) {
  const g = st.buildings.find(b => b.o === me.index && b.t === 'guild');
  const R = 6 + (st.me ? st.me.tech.influence : 0) * 2;
  if (g && cheb(g.x, g.y, col, row) <= R) return true;
  if (t !== 'wall') for (const b of st.buildings) if (b.o === me.index && b.t === 'flag' && (b.fs === undefined || b.fu < b.fs) && cheb(b.x, b.y, col, row) <= FLAG_RADIUS) return true;
  return false;
}
function costLackMsg(cst) { const need = [], r = st.me.res; if ((cst.wood || 0) > r.wood) need.push('дерева'); if ((cst.stone || 0) > r.stone) need.push('каменю'); if ((cst.food || 0) > r.food) need.push('їжі'); if ((cst.gold || 0) > r.gold) need.push('золота'); return 'Недостатньо ' + (need.join(', ') || 'ресурсів'); }
function buildBlockReason(col, row) {
  const t = buildMode;
  if (col < 0 || col >= W || row < 0 || row >= H) return 'Поза межами карти';
  if (st.buildings.some(b => b.x === col && b.y === row && b.t !== 'landmine')) return 'Тут вже є споруда';
  if (t === 'wall') { if (st.buildings.some(b => b.o === me.index && b.t === 'flag' && cheb(b.x, b.y, col, row) <= FLAG_RADIUS)) return 'Стіни не можна ставити біля прапора'; }
  else if (t !== 'landmine') { if (st.buildings.some(b => b.t !== 'landmine' && cheb(b.x, b.y, col, row) <= 1)) return 'Занадто близько до іншої споруди (потрібен проміжок)'; }
  if (!inBuildZone(col, row, t)) return 'Поза зоною гільдії/прапора';
  if (!canAfford(COST[t])) return costLackMsg(COST[t]);
  return null;
}
let bannerTimer = null;


function flash(b) { if (!b) return; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 150); }

let techSig = '';
function renderTech() {
  if (!st || !st.me) return;
  const sig = st.me.res.tokens + '|' + st.me.guildLevel + '|' + st.me.autoCollect + '|' + TECH.map(([k]) => st.me.tech[k]).join(',');
  if (sig === techSig) return; techSig = sig;
  const tk = st.me.res.tokens; el.tokens.textContent = tk;
  let html = TECH.map(([k, n, d]) => {
    const lvl = st.me.tech[k]; const stars = '★'.repeat(lvl) + '☆'.repeat(5 - lvl); const cost = TECH_COST[lvl];
    const dis = lvl >= 5 || tk < cost; const label = lvl >= 5 ? 'МАКС' : ('−' + cost + ' ' + curIcon('tokens','🔧'));
    return `<div class="techrow"><div class="ti"><b>${n}</b><small>${d}</small><span class="stars">${stars}</span></div><button class="btn tbuy" data-k="${k}" ${dis ? 'disabled' : ''}>${label}</button></div>`;
  }).join('');
  const autoDis = st.me.autoCollect || tk < 5;
  html += `<div class="techrow"><div class="ti"><b>Автозбір ресурсів</b><small>${st.me.autoCollect ? '✅ куплено — ресурси зараховуються самі' : 'збирає 100% ресурсу автоматично'}</small></div><button class="btn tbuy" data-auto="1" ${autoDis ? 'disabled' : ''}>${st.me.autoCollect ? 'КУПЛЕНО' : '−5 ' + curIcon('tokens','🔧')}</button></div>`;
  el.techList.innerHTML = html;
  el.techList.querySelectorAll('.tbuy').forEach(b => b.onclick = () => { if (b.dataset.auto) { socket.emit('command', { type: 'autoCollect' }); } else socket.emit('command', { type: 'tech', branch: b.dataset.k }); techSig = ''; });
}

let actx = null;
function sfxInit() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (actx && actx.state === 'suspended') actx.resume(); updateMusic(); }
// ===== Музика з /music, синхронізована з часом гри =====
// peace_music: 0:00–1:53 (затухає) · horn: 1:53–2:00 · war_music: 2:00+ циклічно
let musicOn = true, musicEls = null, musicPhase = null, warTracks = null, warIdx = 0;
const MUSIC_VOL = 0.55, MUS_PEACE_END = 113, MUS_WAR_START = 120;
function playWar() {
  if (!warTracks) return;
  if (musicEls) for (const k in musicEls) { try { musicEls[k].pause(); } catch (e) {} }
  warTracks.forEach((a, i) => { if (i !== warIdx) { try { a.pause(); } catch (e) {} } });
  const a = warTracks[warIdx]; try { a.volume = MUSIC_VOL; const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
}
function warNext() { if (musicPhase !== 'war' || !warTracks) return; warIdx = (warIdx + 1) % warTracks.length; playWar(); }

function musicStopAll() { if (musicEls) for (const k in musicEls) { try { musicEls[k].pause(); } catch (e) {} } if (warTracks) warTracks.forEach(a => { try { a.pause(); } catch (e) {} }); musicPhase = null; }
function musicPlay(k, at) { const a = musicEls[k]; try { if (typeof at === 'number' && isFinite(at) && Math.abs((a.currentTime || 0) - at) > 1.5) a.currentTime = Math.max(0, at); const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
function updateMusic() {
  if (!musicOn || !st || st.t == null) { musicStopAll(); return; }
  if (!musicEnsure()) return;
  const t = st.t;
  const phase = (st.me && st.me.truce) ? 'truce' : t < MUS_PEACE_END ? 'peace' : t < MUS_WAR_START ? 'horn' : 'war';
  if (phase !== musicPhase) {
    for (const k in musicEls) if (k !== phase) { try { musicEls[k].pause(); } catch (e) {} }
    if (phase !== 'war' && warTracks) warTracks.forEach(a => { try { a.pause(); } catch (e) {} });
    if (phase === 'peace') musicPlay('peace', t);
    else if (phase === 'horn') musicPlay('horn', t - MUS_PEACE_END);
    else if (phase === 'truce') musicPlay('truce');
    else playWar();
    musicPhase = phase;
  }
  if (phase === 'peace') { const ct = musicEls.peace.currentTime || 0; musicEls.peace.volume = ct < MUS_PEACE_END - 3 ? MUSIC_VOL : Math.max(0, MUSIC_VOL * (MUS_PEACE_END - ct) / 3); }
  else if (phase === 'war') { if (warTracks[warIdx]) warTracks[warIdx].volume = MUSIC_VOL; }
  else if (musicEls[phase]) musicEls[phase].volume = MUSIC_VOL;
}
function tone(type, f0, f1, dur, vol) { if (muted || !actx) return; try { const o = actx.createOscillator(), g = actx.createGain(); o.connect(g); g.connect(actx.destination); const t = actx.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur + 0.02); } catch (e) {} }
let lastShoot = 0;
function sfxShoot() { const n = performance.now(); if (n - lastShoot < 70) return; lastShoot = n; tone('square', 620, 240, 0.1, 0.05); }
function sfx(kind) { if (kind === 'boom') tone('sawtooth', 190, 45, 0.28, 0.09); else if (kind === 'build') tone('triangle', 300, 520, 0.12, 0.06); else if (kind === 'select') tone('sine', 480, 480, 0.06, 0.04); else if (kind === 'deny') tone('square', 170, 90, 0.16, 0.06); }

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
    if (ptrs.size === 0) { suppress = false; mode = null; box = null; panMid = null; }
  });
  canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (ptrs.size === 0) { suppress = false; mode = null; box = null; } });
}
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * DPR; canvas.height = innerHeight * DPR; }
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
  if (ids.length) { sel.units = new Set(ids); sel.building = null; sel.scout = false; sel.diplo = null; banner('Обрано воїнів: ' + ids.length); sfx('select'); refreshCtx(); }
}
function tap(px, py) {
  if (!st) return;
  const col = Math.floor((px - camX) / CELL), row = Math.floor((py - camY) / CELL);
  if (col < 0 || col >= W || row < 0 || row >= H) return;
  if (buildMode) { const reason = buildBlockReason(col, row); if (reason) { banner('🚫 ' + reason); sfx('deny'); return; } socket.emit('command', { type: 'build', build: buildMode, cx: col, cy: row }); sfx('build'); if (buildMode !== 'wall' && buildMode !== 'landmine') { buildMode = null; buildable = null; modes(); } return; }
  if (attackMode) { sendOrder(col, row); return; }   // режим наказу лишається активним — вимк. лише кліком по «Наказ»
  // свій воїн?
  const uids = st.units.filter(u => u.o === me.index && !u.s && Math.round(u.x) === col && Math.round(u.y) === row).map(u => u.i);
  if (uids.length) { sel.units = new Set(uids); sel.building = null; sel.scout = false; sfx('select'); refreshCtx(); return; }
  // розвідник?
  const sc = st.units.find(u => u.o === me.index && u.s && Math.round(u.x) === col && Math.round(u.y) === row);
  if (sc) { sel.units = new Set([sc.i]); sel.scout = true; sel.diplo = null; sel.building = null; sfx('select'); banner('Розвідник обрано'); refreshCtx(); return; }
  // тап по ворожому дипломату з пропозицією до мене — прийняти/відхилити
  const incU = st.units.find(u => u.o !== me.index && u.nc && u.prop && u.prop.to === me.index && Math.round(u.x) === col && Math.round(u.y) === row);
  if (incU) { openRespond(incU); return; }
  // свій дипломат?
  const dp = st.units.find(u => u.o === me.index && u.nc && Math.round(u.x) === col && Math.round(u.y) === row);
  if (dp) { sel.units = new Set([dp.i]); sel.diplo = dp.t; sel.scout = false; sel.building = null; sfx('select'); banner((dp.t === 'proclaimer' ? '🕊 Прокламентерку' : '💰 Торговця') + ' обрано — веди до ворожої гільдії'); refreshCtx(); return; }
  // споруда (своя ресурсна готова — забрати; інакше показати HP)?
  const b = st.buildings.find(bb => bb.t !== 'landmine' && bb.x === col && bb.y === row) || st.buildings.find(bb => bb.x === col && bb.y === row);
  if (b) {
    if (b.o === me.index && b.rd) { socket.emit('command', { type: 'collect', building: b.i }); sfx('build'); return; }
    if (b.o === me.index && b.t === 'market') { sel.building = b.i; sel.units.clear(); sel.scout = false; sfx('select'); openMarket(); refreshCtx(); return; }
    if (b.o === me.index && b.t === 'arsenal') { sel.building = b.i; sel.units.clear(); sel.scout = false; sfx('select'); openArsenal(); refreshCtx(); return; }
    if (b.o === me.index || !b.en) { sel.building = b.i; sel.units.clear(); sel.scout = false; banner(`${b.o === me.index ? '' : (CNAME[IDX[b.o]] + ' ')}${BNAME[b.t] || 'Споруда'} — HP ${b.h}/${b.m}`); sfx('select'); refreshCtx(); return; }
  }
  // інакше: якщо є вибрані воїни — рух; якщо ні — зняти вибір
  if (sel.units.size) { sendMove(col, row); }
  else {
    const wasSel = sel.building != null || sel.scout || [el.unitMenu, el.buildMenu, el.techPanel, heroMenu, orderMenu, marketPanel, arsenalPanel, el.gameMenu].some(isOpen);
    sel.building = null; sel.scout = false; refreshCtx(); closePanels(); closeMenus();
    if (!wasSel) { const i = row * W + col; if (gridArr[i] !== -2 || seen[i]) { const B = BIOMES[biomes[i]]; if (B) banner('🗺 ' + B.name + ' — ' + B.info); } else banner('🌫 Нерозвідана земля — відправ розвідника'); }
  }
}

let lastFrameT = 0;
function draw(ts) {
  requestAnimationFrame(draw); if (!canvas) return;
  const now = ts || performance.now(); const dt = Math.min(0.1, Math.max(0, (now - (lastFrameT || now)) / 1000)); lastFrameT = now;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!st || !biomes || !gridArr || !RV.map) { ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight); return; }
  // плавність не залежить від частоти екрана (60/90/120 Гц)
  const k = 1 - Math.exp(-dt * 14), ka = 1 - Math.exp(-dt * 9);
  for (const id in renderU) { const r = renderU[id]; const dx = r.tx - r.x, dy = r.ty - r.y; r.x += dx * k; r.y += dy * k; if (Math.hypot(dx, dy) > 0.04) r.ang = lerpAng(r.ang, Math.atan2(dy, dx), ka); if (r.swing > 0) r.swing -= dt; if (r.healT > 0) r.healT -= dt; }
  darkness += ((st.night ? 0.28 : 0) - darkness) * Math.min(1, dt * 1.8); rain += ((st.weather === 'rain' ? 1 : 0) - rain) * Math.min(1, dt * 1.8);
  updateWorldLayers();
  ctx.fillStyle = OUTSIDE; ctx.fillRect(0, 0, innerWidth, innerHeight);
  ctx.save(); ctx.translate(camX, camY);
  drawTerrain(); drawTerritory(); drawBuildGrid(); drawMines(); drawBuildings(); drawUnits(); drawLabels(); drawProjectiles(); drawEffects();
  ctx.restore();
  drawFog(now / 1000);
  drawNight(darkness);
  if (rain > 0.02) drawRain();
  if (selectMode && box && moved) { const x0 = Math.min(box.x0, box.x1), y0 = Math.min(box.y0, box.y1), w = Math.abs(box.x1 - box.x0), h = Math.abs(box.y1 - box.y0); ctx.fillStyle = 'rgba(245,197,66,.10)'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = '#ffdd7a'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.strokeRect(x0, y0, w, h); ctx.setLineDash([]); }
  for (const e of effects) e.t += dt; effects = effects.filter(e => e.t < 0.5);
  for (const p of projectiles) p.t += dt; projectiles = projectiles.filter(p => p.t < p.dur + 0.12);
  drawMinimap(now);
}
function drawBuildings() {
  const wm = wallConn(); labelQueue = [];
  for (const b of st.buildings) {
    const x = b.x * CELL + CELL / 2, y = b.y * CELL + CELL / 2, c = COL[IDX[b.o]], col = IDX[b.o];
    if (b.t === 'landmine') continue;
    if (offscreen(x + camX, y + camY)) continue;
    if ((b.t === 'tower' || b.t === 'cannon') && (b.o === me.index || sel.building === b.i)) { ctx.save(); ctx.translate(x, y); ring(c, BUILD_RANGE[b.t]); ctx.restore(); }
    const im = sprite(col, b.t); const sz = BSIZE[b.t] || 1.6;
    if (b.t !== 'wall') { ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.36, CELL * 0.3 * sz, CELL * 0.13 * sz, 0, 0, 7); ctx.fill(); }
    if (sel.building === b.i) { const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 220); ctx.strokeStyle = `rgba(255,236,160,${pulse})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.3, CELL * 0.38 * sz, CELL * 0.17 * sz, 0, 0, 7); ctx.stroke(); }
    if (b.t === 'wall') drawWall(b, x, y, c, wm);
    else if (im) drawSpr(im, x, y, CELL * sz); else drawBuildingShape(b, x, y, c);
    if (b.t === 'guild' && b.gl != null) labelQueue.push({ x: x, y: y - CELL * 1.25, text: '★' + b.gl, color: c, size: 0.5 });
    if (b.t === 'arsenal' && b.al != null) { labelQueue.push({ x: x, y: y - CELL * 1.05, text: 'Lv.' + b.al, color: '#ffcf6a', size: 0.42 }); if (b.aup != null && b.o === me.index) progBar(x, y + CELL * 0.55, CELL * 0.9, b.aup, '#ffcf6a'); }
    if (b.t === 'barracks' && b.q) { progBar(x, y + CELL * 0.55, CELL * 0.8, b.prog || 0, '#f5c542'); if (b.q > 1) labelQueue.push({ x: x + CELL * 0.5, y: y + CELL * 0.48, text: '×' + b.q, color: '#fff', size: 0.34 }); }
    if (b.rk && b.o === me.index) {
      if (b.rd) { const bob = Math.sin(performance.now() / 260) * CELL * 0.06; const yy = y - CELL * 0.95 + bob; ctx.fillStyle = '#ffdd5a'; ctx.strokeStyle = '#2a1c02'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, yy, CELL * 0.26, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a1c02'; ctx.font = 'bold ' + Math.round(CELL * 0.36) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, yy + 1); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
      else progBar(x, y + CELL * 0.62, CELL * 0.7, b.tp || 0, '#6fcf97');
    }
    hpBar(x, y - CELL * (im ? 0.78 : 0.5), b.h, b.m, CELL * 0.85);
  }
}
function progBar(cx, top, w, f, color) { const h = Math.max(3, CELL * 0.1); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(cx - w / 2 - 1, top - 1, w + 2, h + 2); ctx.fillStyle = color; ctx.fillRect(cx - w / 2, top, w * Math.max(0, Math.min(1, f)), h); }
function drawUnits() {
  const ringOK = CELL >= 13, tnow = performance.now();
  for (const id in renderU) {
    const u = renderU[id], x = u.x * CELL + CELL / 2, y = u.y * CELL + CELL / 2, c = COL[IDX[u.o]], col = IDX[u.o];
    if (offscreen(x + camX, y + camY)) continue;
    const type = u.s ? 'scout' : u.t;
    let rot = u.ang - Math.PI / 2;
    if (u.swing > 0 && MELEE[type]) { const ph = (0.28 - u.swing) / 0.28; rot += Math.sin(ph * Math.PI * 3) * 0.32 * (u.swing / 0.28); }
    if (u.t === 'commander') drawAura(x, y, 7, c, false);
    if (u.t === 'priest') drawAura(x, y, 5, '#7fe0a0', true, u.healT);
    const usz = USIZE[type] || 1.15;
    // тінь + кільце кольору імперії — одразу видно, чий воїн
    ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.2, CELL * 0.3 * usz, CELL * 0.13 * usz, 0, 0, 7); ctx.fill();
    const selected = u.o === me.index && sel.units.has(+id);
    if (selected) { const pulse = 0.65 + 0.35 * Math.sin(tnow / 180); ctx.strokeStyle = `rgba(255,255,255,${pulse})`; ctx.lineWidth = Math.max(2, CELL * 0.09); ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.14, CELL * 0.4 * usz, CELL * 0.22 * usz, 0, 0, 7); ctx.stroke(); }
    else if (ringOK && !u.nc) { ctx.strokeStyle = c; ctx.globalAlpha = u.o === me.index ? 0.75 : 0.95; ctx.lineWidth = Math.max(1.5, CELL * 0.06); ctx.beginPath(); ctx.ellipse(x, y + CELL * 0.14, CELL * 0.33 * usz, CELL * 0.18 * usz, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    const im = sprite(col, type);
    if (im) drawSpr(im, x, y, CELL * usz, rot); else drawUnitShape(u, x, y, c, rot);
    if (u.m && !u.s && !u.nc) hpBar(x, y - CELL * (im ? 0.55 : 0.36), u.h, u.m, CELL * 0.5);
    if (u.nc && u.carry) {
      const pulse = 0.6 + 0.4 * Math.sin(tnow / 250);
      ctx.fillStyle = 'rgba(255,210,90,' + pulse + ')'; ctx.beginPath(); ctx.arc(x, y - CELL * 0.9, CELL * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#0d1017'; ctx.font = 'bold ' + Math.round(CELL * 0.42) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('!', x, y - CELL * 0.76); ctx.textAlign = 'left';
    }
    if (u.nc && u.prop) {
      const mine = u.prop.to === me.index; const icon = u.prop.k === 'truce' ? '🕊' : '🤝';
      const pulse = 0.6 + 0.4 * Math.sin(tnow / 250);
      ctx.globalAlpha = mine ? 1 : 0.85; ctx.font = 'bold ' + Math.round(CELL * (mine ? 0.6 : 0.44)) + 'px system-ui'; ctx.textAlign = 'center';
      if (mine) { ctx.fillStyle = 'rgba(255,220,120,' + pulse + ')'; ctx.beginPath(); ctx.arc(x, y - CELL * 0.9, CELL * 0.4, 0, 7); ctx.fill(); }
      ctx.fillStyle = mine ? '#0d1017' : '#fff'; ctx.fillText(icon, x, y - CELL * 0.78); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    }
  }
}
function hpBar(cx, top, hp, max, w) {
  if (hp >= max) return; const ratio = Math.max(0, hp / max), h = Math.max(3, CELL * 0.11);
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(cx - w / 2 - 1, top - h - 1, w + 2, h + 2);
  ctx.fillStyle = ratio > .5 ? '#4ad07a' : ratio > .25 ? '#f5c542' : '#ff5a5a'; ctx.fillRect(cx - w / 2, top - h, w * ratio, h);
}
function drawSpr(im, cx, cy, targetH, rot) { const r = im.naturalWidth / im.naturalHeight, h = targetH, w = h * r; if (rot) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); } else ctx.drawImage(im, cx - w / 2, cy - h * 0.62, w, h); }
const BUILD_RANGE = { tower: 5.5, cannon: 7.0 };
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
  ctx.textAlign = 'center';
  for (const L of labelQueue) {
    if (offscreen(L.x + camX, L.y + camY)) continue;
    ctx.font = 'bold ' + Math.round(CELL * L.size) + 'px system-ui';
    ctx.lineWidth = 3; ctx.strokeStyle = '#0d1017'; ctx.strokeText(L.text, L.x, L.y);
    ctx.fillStyle = L.color; ctx.fillText(L.text, L.x, L.y);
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
  if (im) drawSpr(im, x, y, CELL * (BSIZE.landmine || 1.0));
  else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, CELL * 0.15, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(x, y, CELL * 0.24, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
  ctx.globalAlpha = 1;
  if (b.en) {                                             // виявлена ворожа міна — попередження
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 200);
    ctx.strokeStyle = `rgba(255,90,90,${0.5 + pulse * 0.4})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, CELL * 0.34, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ff8a8a'; ctx.font = Math.round(CELL * 0.42) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⚠', x, y - CELL * 0.46); ctx.textAlign = 'left';
  } else if (arming) {                                    // своя міна армується — маленький лічильник
    ctx.fillStyle = '#f5c542'; ctx.font = 'bold ' + Math.round(CELL * 0.3) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText(b.arm, x, y - CELL * 0.42); ctx.textAlign = 'left';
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
  else if (t === 'proclaimer') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(CELL * 0.26) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🕊', 0, 0); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  else if (t === 'trader') { ctx.beginPath(); ctx.arc(0, 0, CELL * 0.2, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(CELL * 0.24) + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💰', 0, 0); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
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
    ctx.fillStyle = '#8dffb0'; ctx.font = 'bold ' + Math.round(CELL * 0.5) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('+', x, y - CELL * 0.5); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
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
    const x = e.x * CELL + CELL / 2, y = e.y * CELL + CELL / 2, p = e.t / 0.5;
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (e.ping) {   // маркер наказу: два кільця, що сходяться
      ctx.strokeStyle = e.c; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(x, y, CELL * (0.9 - p * 0.6), CELL * (0.45 - p * 0.3), 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, y, CELL * (0.5 - p * 0.3), CELL * (0.25 - p * 0.15), 0, 0, 7); ctx.stroke();
    } else {
      ctx.strokeStyle = e.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, CELL * (0.2 + p * 0.5), 0, 7); ctx.stroke();
      ctx.fillStyle = e.c; for (let i = 0; i < 6; i++) { const a = i / 6 * 7, d = CELL * p * 0.7; ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.5 * (1 - p), 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
}
// музика вантажиться лише тоді, коли трек справді потрібен (раніше — всі 35 МБ одразу)
function musicEnsure() {
  if (musicEls) return true;
  try {
    const mk = (src) => { const a = new Audio(); a.preload = 'none'; a.src = src; a.volume = MUSIC_VOL; a.addEventListener('error', () => {}); return a; };
    musicEls = { peace: mk('music/peace_music.mp3'), horn: mk('music/horn.mp3'), truce: mk('music/truce.mp3') };
    musicEls.truce.loop = true;
    warTracks = ['music/war_music.mp3', 'music/war_music_2.mp3', 'music/war_music_3.mp3'].map(src => { const a = mk(src); a.addEventListener('ended', warNext); a.addEventListener('error', () => { setTimeout(warNext, 300); }); return a; });
  } catch (e) { musicEls = null; return false; }
  return true;
}
function showTutorial() {
  const ov = document.getElementById('tutOverlay'); if (!ov) return;
  const steps = [
    ['🎓 Мета гри', 'Знищ ворожу гільдію — серце імперії. Хто втратив гільдію, той вибув. Останній, хто вцілів, перемагає.'],
    ['🗺 Камера', 'Тягни пальцем — рухаєш карту. Двома пальцями — масштаб. Праворуч: ＋ / － і 🏛 (повернутись до гільдії). Ліворуч: 🗺 «Огляд» — уся карта. Мінімапа вгорі праворуч — тапни, щоб перейти.'],
    ['✋ Рух чи ⬚ Рамка', 'Кнопка ліворуч перемикає, що робить палець: ✋ «Рух» — рухає карту, ⬚ «Рамка» — обводиш воїнів, щоб обрати їх. Обрав — тапни карту, і вони підуть туди.'],
    ['🌍 Біоми', 'Карта складається з біомів: скелі (камінь), рівнина (їжа), ліс (дерево) і рідкісні — прадавній ліс, чорнозем, багата руда та золота жила в центрі. Тапни порожню клітинку — побачиш, що там добре будувати.'],
    ['🌫 Туман війни', 'Ти бачиш лише біля своїх військ і споруд. Розвідані, але зараз невидимі місця — у напівтемряві, нерозвідані — під хмарами. Розвідник бачить найдалі.'],
    ['📦 Ресурси', 'Угорі: 🌲 дерево, ⛏ камінь, 🍞 їжа, 💰 золото, 🔧 жетони і ★ рівень гільдії. Ферма, лісорубка й шахта наповнюються — коли над ними «!», тапни, щоб забрати.'],
    ['🏗 Будувати', 'Нижня панель → «Будувати» → обери споруду (видно ціну й що вона дає) → тапни зелену клітинку. Жовта плашка зверху показує режим, «✕ Скасувати» — вийти з нього.'],
    ['⚔ Найм', '«Найм» — воїни з казарми. Кожна казарма дає +7 місць в армії (лічильник на кнопці). Нові типи воїнів відкриваються в «Розвитку».'],
    ['🎯 Накази', '«Накази»: обери ⚔ Атакувати чи 🛡 Утримувати, хто (уся армія, обрані чи група 1–4) — і тапни точку. Там же записуєш обраних воїнів у групи.'],
    ['🦸 Герої', 'Розвідник ставить прапори (нові зони будівництва) і бачить міни. Прокламентерка пропонує мир, торговець — обмін. Герої не б’ються.'],
    ['📜 Розвиток', 'Жетони 🔧 приходять самі. Витрачай їх на гілки: будівництво, армія, економіка, захист, розвідка. Жовта крапка на кнопці — можна щось вивчити.'],
    ['🌙 День і ніч', 'Угорі видно ☀ день чи 🌙 ніч і скільки лишилось. Уночі видно менше, а базар зачинено. На початку — мир: армію не можна рухати, лише розвиватись.'],
    ['🏁 Уперед!', 'Розбудуйся, збери армію та знищ ворожу гільдію. Меню гри ☰ (вгорі праворуч) — пауза, чат, звук і ця довідка.'],
  ];
  let i = 0;
  function render() {
    const [t, b] = steps[i];
    ov.innerHTML = `<div class="tutcard"><div class="tutdots">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><h2>${t}</h2><p>${b}</p>`
      + `<div class="tutbtns">${i > 0 ? '<button class="btn line" data-prev>←</button>' : ''}<button class="btn primary big" data-next>${i < steps.length - 1 ? 'Далі →' : 'Грати!'}</button></div>`
      + `<button class="tutskip" data-skip>Пропустити</button></div>`;
    ov.querySelector('[data-next]').onclick = () => { if (i < steps.length - 1) { i++; render(); } else ov.classList.add('hidden'); };
    const pv = ov.querySelector('[data-prev]'); if (pv) pv.onclick = () => { i--; render(); };
    ov.querySelector('[data-skip]').onclick = () => ov.classList.add('hidden');
  }
  render(); ov.classList.remove('hidden');
}
// ---------- «Що нового» ----------
function renderNews() {
  const list = document.getElementById('newsList'); if (!list) return; const CL = window.CHANGELOG || [];
  list.innerHTML = CL.map((v, idx) => `<div class="newsver"><h3>v${v.v} ${idx === 0 ? '<em>ПОТОЧНА</em>' : ''}</h3><div class="nd">${v.date} · ${v.title}</div>`
    + v.sections.map(s => `<h4>${s.h}</h4><ul>${s.items.map(x => `<li>${x}</li>`).join('')}</ul>`).join('') + `</div>`).join('');
}
function openNews() { renderNews(); document.getElementById('newsOverlay').classList.remove('hidden'); try { localStorage.setItem('fe_seenVer', GAME_VERSION); } catch (e) {} updateNewsBadge(); }
function updateNewsBadge() { let seen = null; try { seen = localStorage.getItem('fe_seenVer'); } catch (e) {} const b = document.getElementById('newsBadge'); if (b) b.classList.toggle('hidden', seen === GAME_VERSION); }
// ---------- HUD: час, день/ніч, пінг ----------
let hudSig = '';
function updateHudInfo() {
  const hi = document.getElementById('hudinfo'); if (!hi || !st) return;
  const t = st.t || 0, ph = t % 110, day = ph < 70, left = day ? 70 - ph : 110 - ph;
  const h = `<span class="ph${day ? '' : ' n'}">${day ? '☀' : '🌙'} ${fmtTime(left)}</span> · ⏱ ${fmtTime(t)} · <span class="pg">${ping}мс</span>`;
  if (h !== hudSig) { hudSig = h; hi.innerHTML = h; }
}
// ---------- клавіатура й коліщатко (для комп'ютера) ----------
function setupHotkeys() {
  addEventListener('keydown', e => {
    if (!st || el.game.classList.contains('hidden')) return; if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase(); const click = id => { const b = document.getElementById(id); if (b) b.click(); };
    if (k === 'escape') { if (buildMode || attackMode) cancelMode(); else if ([el.unitMenu, el.buildMenu, el.techPanel, heroMenu, orderMenu, marketPanel, arsenalPanel, el.gameMenu].some(isOpen)) { closeMenus(); closePanels(); } else click('menuBtn'); }
    else if (k === 'b' || k === 'и') click('buildBtn');
    else if (k === 'u' || k === 'г') click('armyBtn');
    else if (k === 'o' || k === 'щ') click('attackBtn');
    else if (k === 'h' || k === 'р') click('scoutBtn');
    else if (k === 't' || k === 'е') click('techBtn');
    else if (k === 's' || k === 'і') click('selBtn');
    else if (k === 'm' || k === 'ь') fitWholeMap();
    else if (k === ' ') { e.preventDefault(); centerOnGuild(); }
    else if (k === '+' || k === '=') zoomAt(innerWidth / 2, innerHeight / 2, 1.25);
    else if (k === '-' || k === '_') zoomAt(innerWidth / 2, innerHeight / 2, 0.8);
    else if ('1234'.includes(k) && k.length === 1) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); assignGroup(+k); } else selectGroupUnits(+k); }
    else return;
    syncDock();
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
}
let rainSeed = []; for (let i = 0; i < 90; i++) rainSeed.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() });
function drawRain() { ctx.save(); ctx.globalAlpha = rain * 0.5; ctx.strokeStyle = '#9fb6d8'; ctx.lineWidth = 1; const tt = performance.now() / 1000; for (const d of rainSeed) { const x = ((d.x + tt * 0.02) % 1) * innerWidth, y = ((d.y + tt * d.s) % 1) * innerHeight; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke(); } ctx.restore(); ctx.fillStyle = `rgba(40,60,90,${rain * 0.10})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
function star(cx, cy, R, r, n) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const rad = i % 2 ? r : R, a = i * Math.PI / n - Math.PI / 2; const px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.fill(); }

function createDbgBar() {
  if (document.getElementById('dbgbar')) return;
  const bar = document.createElement('div'); bar.id = 'dbgbar';
  bar.style.cssText = 'position:fixed;top:130px;left:50%;transform:translateX(-50%);z-index:7;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;max-width:96%;';
  bar.innerHTML = '<button id="dbgSwitch" class="dbgbtn"></button><button id="dbgRes" class="dbgbtn">💰 +Ресурси</button><button id="dbgFog" class="dbgbtn">🌫 Туман: ВИМК</button><button id="dbgEnd" class="dbgbtn">🏁 Завершити</button>';
  document.getElementById('game').appendChild(bar);
  document.getElementById('dbgSwitch').onclick = () => socket.emit('switchEmpire');
  document.getElementById('dbgFog').onclick = () => socket.emit('toggleFog');
  document.getElementById('dbgRes').onclick = () => { socket.emit('debugGrant'); banner('Дебаг: +1000 ресурсів, +50 жетонів'); };
  document.getElementById('dbgEnd').onclick = () => socket.emit('debugEnd');
  updateDbg();
}
function updateDbg() { const b = document.getElementById('dbgSwitch'); if (!b) return; b.textContent = '🔧 За: ' + (CNAME[me.color] || '') + ' ▸'; b.style.background = COL[me.color] || '#f5c542'; b.style.color = '#0d1017'; }

function showEnd(d) {
  el.overlay.classList.remove('hidden');
  musicStopAll();
  if (gameKind === 'multi' && profile && !profile.guest && authToken) socket.emit('authToken', { token: authToken });   // сервер зберіг статистику — оновлюємо профіль/історію
  const rows = [...d.stats].sort((a, b) => (b.territory + b.kills * 6 + b.razed * 20 + b.built * 3 + (b.alive ? 300 : 0)) - (a.territory + a.kills * 6 + a.razed * 20 + a.built * 3 + (a.alive ? 300 : 0)));
  const winTxt = d.winner === -1 ? 'Нічия' : `Перемогла <span style="color:${COL[IDX[d.winner]]}">${CNAME[IDX[d.winner]]}</span> імперія`;
  let html = `<h2 class="endtitle">🏆 ${winTxt}</h2><div class="statwrap">`; let place = 0;
  for (const p of rows) { place++; html += `<div class="statcard" style="border-color:${COL[IDX[p.index]]}"><div class="sc-h"><span class="place">#${place}</span><span class="dot ${p.color}"></span><b>${CNAME[p.color]}</b>${p.index === d.winner ? ' 👑' : ''}${p.alive ? '' : ' <small class="mut">вибула</small>'}</div><div class="sc-g"><span>🗺 територія<b>${p.territory}</b></span><span>⚔ вбито<b>${p.kills}</b></span><span>💀 втрати<b>${p.lost}</b></span><span>🏚 знищено споруд<b>${p.razed}</b></span><span>🏗 збудовано<b>${p.built}</b></span><span>👥 створено військ<b>${p.made}</b></span><span>📦 ресурсів<b>${p.gathered}</b></span><span>🏛 гільдія<b>ур.${p.guildLevel}</b></span></div></div>`; }
  html += `</div><button id="againBtn2" class="btn big">Нова гра</button>`;
  el.overlay.querySelector('.panel').innerHTML = html; el.overlay.querySelector('.panel').classList.add('endpanel');
  document.getElementById('againBtn2').onclick = () => returnToMenu();
}
function pseudoFS() {
  document.body.classList.toggle('pseudo-fs');
  const on = document.body.classList.contains('pseudo-fs');
  if (on) { try { window.scrollTo(0, 1); } catch (e) {} banner('Для повного екрана без адресної стрічки: Поділитися → «На початковий екран», і запусти з іконки'); }
  setTimeout(resize, 80);
}

// ================= Базар / Арсенал =================
const RES_EMO = { wood: '🌲', stone: '⛏', food: '🍞', gold: '💰' };
const RESUA = { wood: 'Дерево', stone: 'Камінь', food: 'Їжа', gold: 'Золото' };
let marketPanel = null, arsenalPanel = null, marketAmt = [100, 100];
let heroMenu = null, trucePanel = null, tradePanel = null, respondPanel = null;
let killfeedEl = null, truceEl = null, lastIncoming = null;
let orderMenu = null, groupMenu = null, orderMode = 'attack', orderTarget = 'all';
const groups = { 1: new Set(), 2: new Set(), 3: new Set(), 4: new Set() };
let tradeState = { give: 'wood', gamt: 100, want: 'stone', wamt: 100 };

// ================= Дипломатія (герої / мир / обмін) =================

function pickHero(k) {
  if (k === 'scout') return selectScout();
  const u = st && st.units.find(x => x.o === me.index && x.t === k);
  if (!u) { banner(k === 'trader' ? '💰 Торговець зʼявляється разом із Базаром' : '🕊 Прокламентерки немає'); return; }
  sel.units = new Set([u.i]); sel.diplo = k; sel.scout = false; sel.building = null;
  banner((k === 'proclaimer' ? '🕊 Прокламентерку' : '💰 Торговця') + ' обрано — веди до ворожої гільдії (≤4), щоб запропонувати ' + (k === 'proclaimer' ? 'мир' : 'обмін'));
  sfx('select'); refreshCtx();
}
function diploUnit() { if (!sel.diplo || sel.units.size !== 1 || !st) return null; const id = [...sel.units][0]; return st.units.find(u => u.i === id && u.o === me.index && u.nc) || null; }
function nearEnemyGuild(u, r) { if (!u || !st) return null; for (const b of st.buildings) if (b.t === 'guild' && b.o !== me.index && Math.hypot(b.x - u.x, b.y - u.y) <= (r || 4)) return b; return null; }

function openTruceChooser() {
  ensurePanels(); closeMenus && closeMenus();
  trucePanel.innerHTML = `<div class="pnhead">🕊 Запропонувати мир<button class="pnx" data-x>✕</button></div>`
    + `<div class="arnext">На скільки хвилин?</div>`
    + `<div class="pnsteps">${[1, 3, 5, 10].map(m => `<button data-m="${m}">${m} хв</button>`).join('')}</div>`;
  trucePanel.querySelector('[data-x]').onclick = () => trucePanel.classList.add('hidden');
  trucePanel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { socket.emit('command', { type: 'proposeTruce', minutes: +b.dataset.m }); trucePanel.classList.add('hidden'); banner('🕊 Пропозицію миру надіслано — чекай відповіді'); refreshCtx(); });
  trucePanel.classList.remove('hidden');
}

function openTradePanel() { ensurePanels(); closeMenus && closeMenus(); renderTradePanel(); tradePanel.classList.remove('hidden'); }
function renderTradePanel() {
  const RES = ['wood', 'stone', 'food', 'gold'];
  const pen = (st.me && st.me.truce) ? '' : ' <span class="pnstatus">−15%</span>';
  const g = RES.map(r => `<button data-g="${r}" class="${tradeState.give === r ? 'on' : ''}">${curIcon(r, RES_EMO[r])}</button>`).join('');
  const w = RES.map(r => `<button data-w="${r}" class="${tradeState.want === r ? 'on' : ''}">${curIcon(r, RES_EMO[r])}</button>`).join('');
  tradePanel.innerHTML = `<div class="pnhead">🤝 Обмін${pen}<button class="pnx" data-x>✕</button></div>`
    + `<div class="pnrow">Ви даєте:</div><div class="pnsteps">${g}</div>`
    + `<div class="pnsteps"><button data-d="-100">−100</button><button data-d="-10">−10</button><span class="pnamt">${tradeState.gamt}</span><button data-d="10">+10</button><button data-d="100">+100</button></div>`
    + `<div class="pnrow">Ви хочете:</div><div class="pnsteps">${w}</div>`
    + `<div class="pnsteps"><button data-w2="-100">−100</button><button data-w2="-10">−10</button><span class="pnamt">${tradeState.wamt}</span><button data-w2="10">+10</button><button data-w2="100">+100</button></div>`
    + `<button class="pnbtn ok" data-send>Надіслати пропозицію</button>`;
  tradePanel.querySelector('[data-x]').onclick = () => tradePanel.classList.add('hidden');
  tradePanel.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { tradeState.give = b.dataset.g; renderTradePanel(); });
  tradePanel.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { tradeState.want = b.dataset.w; renderTradePanel(); });
  tradePanel.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { tradeState.gamt = Math.max(0, tradeState.gamt + (+b.dataset.d)); renderTradePanel(); });
  tradePanel.querySelectorAll('[data-w2]').forEach(b => b.onclick = () => { tradeState.wamt = Math.max(0, tradeState.wamt + (+b.dataset.w2)); renderTradePanel(); });
  tradePanel.querySelector('[data-send]').onclick = () => {
    if (tradeState.give === tradeState.want) { banner('Оберіть різні ресурси'); return; }
    if (tradeState.gamt <= 0 || tradeState.wamt <= 0) { banner('Вкажіть кількість'); return; }
    socket.emit('command', { type: 'proposeTrade', give: { res: tradeState.give, amt: tradeState.gamt }, want: { res: tradeState.want, amt: tradeState.wamt } });
    tradePanel.classList.add('hidden'); banner('🤝 Пропозицію обміну надіслано — чекай відповіді'); refreshCtx();
  };
}

function openRespond(u) {
  ensurePanels(); closeMenus && closeMenus();
  const p = u.prop, fromName = CNAME[IDX[p.from]] || 'Гравець';
  let body;
  if (p.k === 'truce') body = `<div class="pnrow">🕊 <b>${fromName}</b> команда пропонує мир на <b>${p.minutes} хв</b>.<br>Армії та будівлі не зможуть шкодити одна одній.</div>`;
  else { const noPen = st.me && st.me.truce; body = `<div class="pnrow">🤝 <b>${fromName}</b> дає ${p.give.amt} ${curIcon(p.give.res, RES_EMO[p.give.res])} за ваші ${p.want.amt} ${curIcon(p.want.res, RES_EMO[p.want.res])}.<br>${noPen ? 'Мир — без штрафу.' : 'Без миру ви отримаєте −15%.'}</div>`; }
  respondPanel.innerHTML = `<div class="pnhead">Вхідна пропозиція<button class="pnx" data-x>✕</button></div>${body}`
    + `<div class="pnsteps"><button class="pnbtn ok" data-ok>✅ Прийняти</button><button class="pnbtn no" data-no>❌ Відхилити</button></div>`;
  const cmd = p.k === 'truce' ? 'respondTruce' : 'respondTrade';
  respondPanel.querySelector('[data-x]').onclick = () => respondPanel.classList.add('hidden');
  respondPanel.querySelector('[data-ok]').onclick = () => { socket.emit('command', { type: cmd, accept: true }); respondPanel.classList.add('hidden'); banner('✅ Пропозицію прийнято'); };
  respondPanel.querySelector('[data-no]').onclick = () => { socket.emit('command', { type: cmd, accept: false }); respondPanel.classList.add('hidden'); banner('❌ Пропозицію відхилено'); };
  respondPanel.classList.remove('hidden');
}

// ================= Групи та накази =================
function pruneGroups() { if (!st) return; const alive = new Set(st.units.map(u => u.i)); for (const n of [1, 2, 3, 4]) for (const id of [...groups[n]]) if (!alive.has(id)) groups[n].delete(id); }
function armyIds() { return myUnits().filter(u => !u.nc).map(u => u.i); }   // вся армія (без дипломатів/розвідки)
function assignGroup(n) { if (!sel.units.size) { banner('Спершу виділи воїнів'); return; } for (const id of sel.units) { for (const g of [1, 2, 3, 4]) groups[g].delete(id); groups[n].add(id); } banner('Група ' + n + ': ' + groups[n].size + ' юнітів'); sfx('select'); }
function selectGroupUnits(n) { pruneGroups(); if (!groups[n].size) { banner('Група ' + n + ' порожня'); return; } sel.units = new Set(groups[n]); sel.building = null; sel.scout = false; sel.diplo = null; sfx('select'); refreshCtx(); banner('Обрано групу ' + n + ' (' + groups[n].size + ')'); }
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
  if (orderSelIds.filter(id => army.has(id)).length) tg.push(['sel', 'Обрані', orderSelIds.filter(id => army.has(id)).length]);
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
    + `<div class="omgrid omg4">` + [1, 2, 3, 4].map(n => `<button class="omb" data-asg="${n}"${selIds.length ? '' : ' disabled'}>→ ${n}<small>${groups[n].size} зараз</small></button>`).join('') + `</div>`
    + `<div class="omttl">Розпустити групу</div><div class="omgrid omg4">` + [1, 2, 3, 4].map(n => `<button class="omb no" data-clr="${n}"${groups[n].size ? '' : ' disabled'}>🗑 ${n}</button>`).join('') + `</div>`;
  orderMenu.querySelector('[data-close]').onclick = () => { orderMenu.classList.add('hidden'); syncDock(); };
  orderMenu.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { orderMode = b.dataset.m; renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; orderTarget = t === 'all' || t === 'sel' ? t : +t; selectOrderUnits(); renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-asg]').forEach(b => b.onclick = () => { assignGroup(+b.dataset.asg); renderOrderMenu(); });
  orderMenu.querySelectorAll('[data-clr]').forEach(b => b.onclick = () => { clearGroup(+b.dataset.clr); renderOrderMenu(); });
  orderMenu.querySelector('[data-go]').onclick = () => {
    const ids = orderIds();
    if (!ids.length) { banner(orderTarget === 'all' ? 'Армії ще немає — найми воїнів' : 'У цій групі нікого немає'); sfx('deny'); return; }
    if (st.peace > 0) { banner('🕊 Мирний час: армію ще не можна рухати'); sfx('deny'); return; }
    selectOrderUnits(); orderMenu.classList.add('hidden'); attackMode = true; modes(); refreshCtx();
  };
}
function selectOrderUnits() { const ids = orderIds(); sel.units = new Set(ids); sel.building = null; sel.scout = false; sel.diplo = null; sfx('select'); refreshCtx(); }
function sendOrder(col, row) {
  const ids = orderIds();
  if (!ids.length) { banner('Немає воїнів для наказу'); attackMode = false; modes(); return; }
  if (st.peace > 0) { banner('🕊 Мирний час: армію ще не можна рухати'); return; }
  socket.emit('command', { type: 'move', ids, x: col, y: row, hold: orderMode === 'defense' });
  pingMark(col, row, orderMode === 'defense' ? '#7aa2ff' : '#ffdd7a');
  banner(orderMode === 'defense' ? '🛡 Тримаємо точку' : '⚔ В атаку!');
}
// маркер точки наказу на карті
function pingMark(col, row, color) { effects.push({ x: col, y: row, t: 0, c: color || '#ffdd7a', ping: 1 }); }

function selectHeroes() {
  ensurePanels();
  const wasOpen = isOpen(heroMenu);
  closeMenus(); closePanels();
  if (wasOpen) { syncDock(); return; }
  const cfg = (st && st.cfg) || { proclaimer: true, trader: true };
  const scOk = st && st.me && st.me.tech.scouting >= 1;
  const hasScout = st && st.units.some(u => u.o === me.index && u.s);
  const hasProc = st && st.units.some(u => u.o === me.index && u.t === 'proclaimer');
  const hasTrad = st && st.units.some(u => u.o === me.index && u.t === 'trader');
  const opts = [
    ['scout', 'Розвідник', 'бачить далеко, ставить прапори, знаходить міни', !scOk ? '🔒 Розвідка 1 («Розвиток»)' : !hasScout ? '⏳ відроджується' : ''],
    ['proclaimer', 'Прокламентерка', 'пропонує ворогу мир', cfg.proclaimer === false ? 'вимкнено в цій грі' : !hasProc ? 'немає' : ''],
    ['trader', 'Торговець', 'обмін ресурсами з іншим гравцем', cfg.trader === false ? 'вимкнено в цій грі' : !hasTrad ? '🔒 зʼявиться з Базаром' : ''],
  ];
  heroMenu.innerHTML = `<div class="sheethead"><b>🦸 Герої</b><button class="x" data-close aria-label="Закрити">✕</button></div>`
    + `<div class="sheethint">Герої не б'ються. Обери героя й тапни на карті, куди йому йти.</div><div class="cards">`
    + opts.map(([k, n, d, lock]) => `<button class="ccard${lock ? ' locked' : ''}" data-h="${k}">${cardImg(k)}<span class="cn">${n}</span><span class="cr">${d}</span>${lock ? `<span class="lock">${lock}</span>` : ''}</button>`).join('') + '</div>';
  heroMenu.querySelector('[data-close]').onclick = () => { heroMenu.classList.add('hidden'); syncDock(); };
  heroMenu.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { heroMenu.classList.add('hidden'); pickHero(b.dataset.h); syncDock(); });
  heroMenu.classList.remove('hidden'); syncDock();
}
function ensurePanels() {
  const G = document.getElementById('game');
  const mk = (id, cls) => { const e = document.createElement('div'); e.id = id; e.className = cls + ' hidden'; G.appendChild(e); return e; };
  if (!marketPanel) marketPanel = mk('marketPanel', 'sidepanel');
  if (!arsenalPanel) arsenalPanel = mk('arsenalPanel', 'sidepanel');
  if (!heroMenu) heroMenu = mk('heroMenu', 'sheet');
  if (!trucePanel) trucePanel = mk('trucePanel', 'sidepanel');
  if (!tradePanel) tradePanel = mk('tradePanel', 'sidepanel');
  if (!respondPanel) respondPanel = mk('respondPanel', 'sidepanel');
  if (!orderMenu) orderMenu = mk('orderMenu', 'sheet');
  if (!groupMenu) groupMenu = mk('groupMenu', 'sheet');
}







function openMarket() { closeMenus(); if (arsenalPanel) arsenalPanel.classList.add('hidden'); marketPanel.classList.remove('hidden'); renderMarket(); }
function closeMarket() { if (marketPanel) marketPanel.classList.add('hidden'); }
function openArsenal() { closeMenus(); if (marketPanel) marketPanel.classList.add('hidden'); arsenalPanel.classList.remove('hidden'); renderArsenal(); }
function closeArsenal() { if (arsenalPanel) arsenalPanel.classList.add('hidden'); }
function tradeCalc(from, to, amt) { if (from === 'gold') return Math.floor(amt / 20 * 70); if (to === 'gold') return Math.floor(amt / 100 * 20); return Math.floor(amt / 100 * 70); }
function renderMarket() {
  if (!marketPanel || marketPanel.classList.contains('hidden') || !st || !st.me) return;
  const day = !st.night, cd = st.me.marketCd || 0, offers = st.offers || [];
  let h = `<div class="pnhead">🏪 БАЗАР <span class="pnstatus">${day ? '☀️ ВІДКРИТО' : '🌙 НІЧ'}</span><button class="pnx" data-x>✕</button></div>`;
  if (!day) { h += `<div class="mknight">🌙 Ніч — базар зачинено.<br>Обмінів немає. Нові пропозиції зʼявляться зранку.</div>`; }
  else offers.forEach((o, i) => {
    const avail = st.me.res[o.from] || 0;
    if (marketAmt[i] === undefined) marketAmt[i] = Math.min(100, avail);
    let amt = Math.max(0, Math.min(marketAmt[i], avail)); marketAmt[i] = amt;
    const get = tradeCalc(o.from, o.to, amt);
    const base = o.from === 'gold' ? 20 : 100, brate = tradeCalc(o.from, o.to, base);
    const dis = !day || cd > 0 || amt <= 0 || amt > avail;
    h += `<div class="pnoffer"><div class="pnrow">${curIcon(o.from, RES_EMO[o.from])} ${RESUA[o.from]} → ${curIcon(o.to, RES_EMO[o.to])} ${RESUA[o.to]}</div>` +
      `<div class="pnsub">${base} = ${brate}</div>` +
      `<div class="pnsteps" data-i="${i}"><button data-d="-100">-100</button><button data-d="-10">-10</button><span class="pnamt">${amt}</span><button data-d="10">+10</button><button data-d="100">+100</button><button data-d="max">MAX</button></div>` +
      `<div class="pnprev">Віддаєте ${amt} ${curIcon(o.from, RES_EMO[o.from])} → Отримуєте ${get} ${curIcon(o.to, RES_EMO[o.to])}</div>` +
      `<button class="pnbtn" data-t="${i}" ${dis ? 'disabled' : ''}>${cd > 0 ? ('⏳ ' + cd + 'с') : '🔄 ОБМІНЯТИ'}</button></div>`;
  });
  if (marketPanel._h === h) return; marketPanel._h = h; marketPanel.innerHTML = h;
  marketPanel.querySelector('[data-x]').onclick = closeMarket;
  marketPanel.querySelectorAll('.pnsteps').forEach(row => { const i = +row.dataset.i; row.querySelectorAll('button').forEach(bt => bt.onclick = () => { const av = st.me.res[st.offers[i].from] || 0, d = bt.dataset.d; if (d === 'max') marketAmt[i] = av; else marketAmt[i] = Math.max(0, Math.min(av, (marketAmt[i] || 0) + parseInt(d))); renderMarket(); }); });
  marketPanel.querySelectorAll('.pnbtn').forEach(bt => bt.onclick = () => { const i = +bt.dataset.t; socket.emit('command', { type: 'trade', offer: i, amount: marketAmt[i] }); });
}
function arsenalCostC(L) { return { wood: 60 + 15 * L, stone: 60 + 15 * L, food: 40 + 10 * L, gold: 40 + 10 * L }; }
function arsenalTokC(L) { return L >= 25 ? 5 : L >= 20 ? 4 : L >= 15 ? 3 : L >= 10 ? 2 : L >= 5 ? 1 : 0; }
function renderArsenal() {
  if (!arsenalPanel || arsenalPanel.classList.contains('hidden') || !st || !st.me) return;
  const L = st.me.arsenalLevel || 0, up = st.me.arsenalUp;
  const hp = Math.round((0.03 * L + (L >= 10 ? 0.10 : 0) + (L >= 20 ? 0.10 : 0)) * 100);
  const dmg = Math.round(0.02 * L * 100);
  const beff = 35 + (L >= 5 ? 5 : 0) + (L >= 15 ? 5 : 0) + (L >= 25 ? 5 : 0);
  let h = `<div class="pnhead">🏛 АРСЕНАЛ<button class="pnx" data-x>✕</button></div>` +
    `<div class="arlvl">Рівень: <b>${L}</b> / 25</div>` +
    `<div class="arbon">❤️ HP: +${hp}%&nbsp;&nbsp;⚔️ Шкода: +${dmg}%&nbsp;&nbsp;🏰 По спорудах: ${beff}%</div>`;
  if (up) { const prog = Math.round((1 - up.time / up.total) * 100); h += `<div class="arnext">Покращення до рівня ${up.target}… ${up.time}с</div><div class="arbar"><span style="width:${prog}%"></span></div>`; }
  else if (L >= 25) { h += `<div class="arnext">МАКСИМАЛЬНИЙ РІВЕНЬ</div>`; }
  else {
    const nl = L + 1, cc = arsenalCostC(nl), tok = arsenalTokC(nl), tm = 15 + 3 * nl;
    const afford = st.me.res.wood >= cc.wood && st.me.res.stone >= cc.stone && st.me.res.food >= cc.food && st.me.res.gold >= cc.gold && st.me.res.tokens >= tok;
    h += `<div class="arnext">Рівень ${nl}: ${costStr({ wood: cc.wood, stone: cc.stone, food: cc.food, gold: cc.gold })}${tok > 0 ? (' + ' + tok + ' ' + curIcon('tokens', '🔧')) : ''} · ⏱ ${tm}с</div>` +
      `<button class="pnbtn" data-up ${afford ? '' : 'disabled'}>ПОКРАЩИТИ ДО РІВНЯ ${nl}</button>`;
  }
  if (arsenalPanel._h === h) return; arsenalPanel._h = h; arsenalPanel.innerHTML = h;
  arsenalPanel.querySelector('[data-x]').onclick = closeArsenal;
  const b = arsenalPanel.querySelector('[data-up]'); if (b) b.onclick = () => socket.emit('command', { type: 'arsenalUpgrade' });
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
function savePrefs() { try { localStorage.setItem('fe_prefs', JSON.stringify({ muted, musicOn, mini: RV.miniOn })); } catch (e) {} }
function loadPrefs() { try { const p = JSON.parse(localStorage.getItem('fe_prefs') || 'null'); if (p) { muted = !!p.muted; musicOn = p.musicOn !== false; RV.miniOn = p.mini !== false; } } catch (e) {} document.body.classList.toggle('nomini', !RV.miniOn); syncGameMenu(); }
function syncGameMenu() {
  const set = (id, ico, label, on) => { const b = document.getElementById(id); if (!b) return; b.innerHTML = `<b>${ico}</b>${label}`; b.classList.toggle('off', !on); };
  set('audioBtn', muted ? '🔇' : '🔊', 'Звуки: ' + (muted ? 'вимк' : 'увімк'), !muted);
  set('musicBtn', '🎵', 'Музика: ' + (musicOn ? 'увімк' : 'вимк'), musicOn);
  set('miniBtn', '🧭', 'Мінімапа: ' + (RV.miniOn ? 'увімк' : 'вимк'), RV.miniOn);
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
  if (navigator.share) navigator.share({ title: 'Чотири Імперії', text, url: location.origin }).catch(() => {}); else copyRoomCode();
}
