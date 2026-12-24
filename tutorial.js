// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.5 — навчання «за руку»
//  Один крок — одна дія й одне-два речення. Світле кільце показує, куди тиснути зараз
//  (кнопка, картка, клітинка на карті), камера сама під'їжджає до цілі.
//  Крок: { t: назва, d: текст, go(): ціль зараз, ok(): виконано, on(): на початку }
//  Ціль: 'css-селектор' · { x, y } — клітинка · null. Без ok() крок гортає кнопка «Далі».
// ============================================================
const TU = { i: -1, on: false, tm: null, ring: null, base: {}, seenAt: 0 };
const tSend = (k, n) => socket.emit('command', { type: 'tut', k, n });
const tMine = t => st.buildings.find(b => b.o === me.index && b.t === t && !b.con);
const tCell = b => b ? { x: b.x, y: b.y } : null;
const tOpen = e => !!e && !e.classList.contains('hidden');
const tArmy = () => st.units.filter(u => u.o === me.index && !u.s);
// де поставити споруду: найкраща зелена клітинка поруч із гільдією
function tSpot(kind) {
  if (!buildable || !buildable.size) return null; const g = tMine('guild'); let best = null, bs = 1e9; const good = { farm: [1, 4], lumber: [2, 3], mine: [0, 5] }[kind] || [];
  for (const i of buildable) { const x = i % W, y = (i / W) | 0, d = Math.hypot(x - g.x, y - g.y) - (good.includes(biomes[i]) ? 2.5 : 0); if (d < bs) { bs = d; best = { x, y }; } } return best;
}
const tBuild = k => buildMode === k ? tSpot(k) : tOpen(el.buildMenu) ? `#buildMenu [data-b="${k}"]` : '#buildBtn';
const tHire = k => tOpen(el.unitMenu) ? `#unitMenu [data-u="${k}"]` : '#armyBtn';
const tUpg = (w, b) => tOpen(upgPanel) && upgWhat === w ? '[data-up]' : tCell(tMine(b));
// на телефоні панель гільдії має вкладки: спершу показуємо потрібну
const tTab = k => { const b = el.techPanel.querySelector('.gtabs'); return b && b.offsetParent && el.techPanel.dataset.tab !== k ? `.gtabs [data-gt="${k}"]` : null; };
const tMove = (sel0, to) => sel.units.size && !sel.scout ? to : sel0;

const TUT = [
  { t: 'Мета', d: 'Це твоя гільдія. Вистоїть останньою — переможеш.', go: () => tCell(tMine('guild')) },
  { t: 'Застава', d: 'Вона захищає гільдію. Поки Застава стоїть, гільдію не поранити.', go: () => tCell(tMine('outpost')) },
  { t: 'Карта', d: 'Потягни карту. Масштаб — двома пальцями або коліщатком.', on: () => { TU.base.cam = [camX, camY, CELL]; }, ok: () => TU.base.cam && (Math.abs(camX - TU.base.cam[0]) + Math.abs(camY - TU.base.cam[1]) > 140 || CELL !== TU.base.cam[2]) },
  { t: 'Ресурси', d: 'Дерево, камінь, їжа й золото. Споруди добувають їх самі, місця — 150 на кожен.', go: () => '#res' },
  { t: 'Ферма', d: 'Постав ферму на зелену клітинку. На рівнині вона дає більше.', on: () => tSend('grant'), go: () => tBuild('farm'), ok: () => tMine('farm') },
  { t: 'Казарма', d: 'Вона наймає воїнів і дає 7 місць в армії.', on: () => tSend('grant'), go: () => tBuild('barracks'), ok: () => tMine('barracks') },
  { t: 'Найм', d: 'Найми 4 мечників. Просто тапни картку кілька разів.', on: () => tSend('grant'), go: () => st.me.army >= 4 ? tCell(tMine('barracks')) : tHire('sword'), ok: () => tArmy().length >= 4 },
  { t: 'Мир', d: 'У справжньому бою перші 1,5 хвилини — мир: військо стоїть, усі будуються.', on: () => closeMenus() },
  { t: 'Військо', d: 'Тапни «Усі» — обереш усіх воїнів.', go: () => '.sq.all', ok: () => sel.units.size > 0 && !sel.scout },
  { t: 'Група', d: 'Кнопка з плюсом запам’ятає обраних як групу 1.', go: () => sel.units.size && !sel.scout ? '.sq.add' : '.sq.all', ok: () => groups[1].size > 0 },
  { t: 'Перший бій', d: 'Тапни біля вовків. Воїни дійдуть і поб’ються самі.', go: () => tMove('.sq.all', st.me.hint && st.me.hint.w), ok: () => st.me.camps >= 1 },
  { t: 'Розвідник', d: 'Він швидкий і далеко бачить. Обери його й тапни дар на березі ріки.', go: () => sel.scout ? st.me.hint && st.me.hint.g : '#scoutBtn', ok: () => st.me.giftsTaken >= 1 },
  { t: 'Слава й перки', d: 'Бої, дари й завдання дають славу. На парних рівнях обираєш один перк із чотирьох.', on: () => { closePanels(); tSend('lvl', 2); }, go: () => tOpen(el.techPanel) ? tTab('perks') || '.perk' : '#guildChip', ok: () => st.me.picks.length >= 1 },
  { t: 'Завдання', d: 'Кожні 4 хвилини всім гравцям пропонують ті самі три. Обери одне.', go: () => tOpen(el.techPanel) ? tTab('quests') || '.qcards .quest' : '#techBtn', ok: () => st.me.quests.active || st.me.quests.done },
  { t: 'Плац', d: 'Плац відкриває нових воїнів і посилює армію. Покращ його.', on: () => { closeMenus(); tSend('lvl', 3); tSend('grant'); }, go: () => tUpg('plac', 'drill'), ok: () => st.me.plac >= 2 },
  { t: 'Зодчівня', d: 'Зодчівня відкриває споруди й розширює землю для них. Підніми її до 3-го рівня.', on: () => { closePanels(); tSend('lvl', 5); tSend('grant'); }, go: () => tUpg('zod', 'craft'), ok: () => st.me.zod >= 3 },
  { t: 'Дозор', d: 'Його прокачує Застава. На 2-му рівні з’являються прапори.', on: () => { closePanels(); tSend('grant'); }, go: () => tUpg('dozor', 'outpost'), ok: () => st.me.dozor >= 2 },
  { t: 'Прапор', d: 'Прапор дає нову землю далеко від гільдії. Купи його, відведи розвідника вбік і постав.', on: () => { closePanels(); tSend('grant'); }, go: () => st.me.flags > 0 ? sel.scout ? tFlagSpot() : '#scoutBtn' : tOpen(el.buildMenu) ? '#buildMenu [data-flag]' : '#buildBtn', ok: () => tMine('flag') },
  { t: 'Базар', d: 'Міняє ресурси 3 до 1. Уночі зачинений, а вночі ще й гірше видно.', on: () => { sel.scout = false; sel.units.clear(); refreshCtx(); tSend('grant'); }, go: () => tBuild('market'), ok: () => tMine('market') },
  { t: 'Аванпост', d: 'Протримай тут воїна хвилину без ворогів, і він твій. Бачить дуже далеко.', on: () => { closeMenus(); tSend('reveal'); }, go: () => st.me.hint && st.me.hint.p },
  { t: 'Ріка', d: 'Через неї ведуть лише три мости. На Золотій косі є золото, але її стереже Древній страж.', go: () => st.me.hint && st.me.hint.i },
  { t: 'Зима', d: 'Приходить на 20-й хвилині: видобуток падає, лікування немає. На 30-й Застави впадуть.', on: () => tSend('winter'), go: () => '#hudinfo' },
  { t: 'Майстерня', d: 'Без облоги споруди не зламати. Збудуй Майстерню.', on: () => { centerOnGuild(); tSend('grant'); }, go: () => tBuild('workshop'), ok: () => tMine('workshop') },
  { t: 'Таран', d: 'Б’є споруди у 2,5 раза сильніше, але беззахисний проти людей. Найми один.', on: () => tSend('grant'), go: () => st.units.some(u => u.o === me.index && u.t === 'ram') || (tMine('barracks') || {}).q ? tCell(tMine('barracks')) : tHire('ram'), ok: () => tArmy().some(u => u.t === 'ram') },
  { t: 'Облога', d: 'Прийшло підкріплення. Обери всіх і веди до ворожої Застави.', on: () => { closeMenus(); tSend('army'); }, go: () => tMove('.sq.all', st.me.hint && st.me.hint.e), ok: () => st.me.hint && !st.me.hint.op },
  { t: 'Перемога', d: 'Застава впала. Знищ гільдію!', go: () => tMove('.sq.all', st.me.hint && st.me.hint.e), ok: () => false },
];
// прапор ставиться там, де стоїть розвідник: показуємо вільне місце на краю землі, а коли він уже там — кнопку
function tFlagSpot() {
  const s = st.units.find(u => u.o === me.index && u.s), g = tMine('guild'); if (!s) return '#scoutBtn';
  const free = (x, y) => x > 2 && y > 2 && x < W - 3 && y < H - 3 && !nobuildC[y * W + x] && gridArr[y * W + x] === -1 && !st.buildings.some(b => Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) <= 1);
  if (free(Math.round(s.x), Math.round(s.y)) && Math.hypot(s.x - g.x, s.y - g.y) > 4) return '[data-a="placeFlag"]';
  if (!TU.base.flag) for (let r = 6; r < 14 && !TU.base.flag; r++) for (let a = 0; a < 16; a++) { const x = Math.round(g.x + r * Math.cos(a * 0.3927)), y = Math.round(g.y + r * Math.sin(a * 0.3927)); if (free(x, y)) { TU.base.flag = { x, y }; break; } }
  return TU.base.flag;
}

function tutorialStart() { tutorialStop(); TU.on = true; TU.base = {}; TU.tm = setInterval(tutorialPoint, 100); }
function tutorialStop() { TU.on = false; TU.i = -1; clearInterval(TU.tm); document.body.classList.remove('tut'); for (const id of ['tutGuide', 'tutRing']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); } }
function tutorialGo(i) {
  TU.i = i; TU.cam = null; const S = TUT[i]; if (S.on) S.on(); TU.at = performance.now(); if (i) sfx('build');
  const g = document.getElementById('tutGuide'), last = i === TUT.length - 1;
  g.innerHTML = `<img src="assets/red_commander.webp?v=${SPV}" alt=""><div><b>${S.t}</b><p>${S.d}</p><div class="tg-b">${S.ok ? '' : '<button class="tg-next">Далі</button>'}${S.ok && !last ? '<button class="tg-skip">Пропустити крок</button>' : ''}<span>${i + 1} / ${TUT.length}</span></div></div><i class="tg-p" style="width:${(i + 1) / TUT.length * 100}%"></i>`;
  g.classList.remove('hidden'); document.body.classList.add('tut'); const n = g.querySelector('.tg-next') || g.querySelector('.tg-skip'); if (n) n.onclick = () => tutorialGo(i + 1);
  document.documentElement.style.setProperty('--tutH', g.offsetHeight + 'px');
}
function tutorialTick() {
  if (!TU.on || !st || !st.me || !camInit) return; if (TU.i < 0) return tutorialGo(0);
  if (TU.i >= TUT.length - 2 && tArmy().length < 4 && performance.now() - TU.at > 3000 && performance.now() - (TU.army || 0) > 3000) { TU.army = performance.now(); tSend('army'); }
  const S = TUT[TU.i]; if (S.ok && performance.now() - TU.at > 700 && S.ok()) tutorialGo(TU.i + 1);
}
// кільце й стрілка на цілі
function tutorialPoint() {
  let r = TU.ring || (TU.ring = document.getElementById('tutRing')); if (!TU.on || TU.i < 0 || !st || !st.me) { r.classList.add('hidden'); return; }
  let T = null; try { T = TUT[TU.i].go ? TUT[TU.i].go() : null; } catch (e) {} let x, y, w, h, off = 0, map = false;
  if (typeof T === 'string') {
    const e = document.querySelector(T); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') { r.classList.add('hidden'); return; }
    if (TU.elt !== e) { TU.elt = e; if (e.closest('.sheet,.sidepanel')) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } const b = e.getBoundingClientRect(); x = b.left - 5; y = b.top - 5; w = b.width + 10; h = b.height + 10;
  } else if (T) {
    map = true; TU.elt = null; const m = 90, sx = T.x * CELL + CELL / 2 + camX, sy = T.y * CELL + CELL / 2 + camY, out = sx < m || sy < m + 60 || sx > innerWidth - m || sy > innerHeight - m - 40;
    if (out && TU.cam !== TU.i + ':' + T.x + ':' + T.y && !mapOverview) { TU.cam = TU.i + ':' + T.x + ':' + T.y; tutorialPan(T); }      // під'їжджаємо один раз; далі камера вільна
    w = h = CELL * 1.9; x = sx - w / 2; y = sy - h / 2;
    if (out) { const cx = innerWidth / 2, cy = innerHeight / 2, a = Math.atan2(sy - cy, sx - cx), k = Math.min((cx - 60) / Math.abs(Math.cos(a) || 1e-6), (cy - 150) / Math.abs(Math.sin(a) || 1e-6)); w = h = 46; x = cx + Math.cos(a) * k - 23; y = cy + Math.sin(a) * k - 23; off = a * 57.3 + 90; }
  } else { r.classList.add('hidden'); return; }
  r.className = (map ? 'map' : '') + (off ? ' off' : '') + (!map && x + w > innerWidth - 24 && h > 60 && w < 90 ? ' side' : y < 70 ? ' below' : ''); r.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--a:${off}deg`;
}
function tutorialPan(T) {
  const x0 = camX, y0 = camY, t0 = performance.now(), x1 = innerWidth / 2 - (T.x + 0.5) * CELL, y1 = innerHeight / 2 - (T.y + 0.5) * CELL, id = TU.pan = (TU.pan || 0) + 1;
  const f = () => { if (TU.pan !== id || !st) return; const k = Math.min(1, (performance.now() - t0) / 700), e = k * k * (3 - 2 * k); camX = x0 + (x1 - x0) * e; camY = y0 + (y1 - y0) * e; if (k < 1) requestAnimationFrame(f); }; f();
}
