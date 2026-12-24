// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.5 — екрани поза боєм:
//  підсумок бою, профіль, лідерборд, «Інформація» (числа приходять із game.js через /info.json)
// ============================================================
const esc = s => String(s == null ? '' : s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => (+n || 0).toLocaleString(LOCALE);
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return h > 10 && h < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
const aimg = (n, cls) => `<img class="${cls || ''}" src="assets/${n}.webp?v=${SPV}" alt="" loading="lazy">`;

// ---------- звання: за перемоги ----------
const RANKS = [[0, 'Новобранець'], [1, 'Воїн'], [5, 'Десятник'], [15, 'Сотник'], [30, 'Воєвода'], [60, 'Князь'], [100, 'Гетьман']];
function rankOf(w) { let i = 0; while (i + 1 < RANKS.length && w >= RANKS[i + 1][0]) i++; return { i, name: RANKS[i][1], next: RANKS[i + 1] || null, from: RANKS[i][0] }; }

// ---------- профіль ----------
function profileHTML(p, matches, own) {
  const wr = p.games ? Math.round(p.wins / p.games * 100) : 0, r = rankOf(p.wins || 0), nm = p.nickname || 'Гравець', left = r.next ? r.next[0] - p.wins : 0, per = v => p.games ? (v / p.games).toFixed(v / p.games < 10 ? 1 : 0).replace('.', LANG === 'en' ? '.' : ',') : '0';
  let h = `<div class="pf-top"><div class="crest r${r.i}"><b>${esc((nm[0] || '?').toUpperCase())}</b></div><div class="pf-id"><h2 data-raw>${esc(nm)}${own ? '<button class="mini" id="editNameBtn" aria-label="Змінити ім’я">✏</button>' : ''}</h2>`
    + `<div class="pf-rank">${r.name}${p.guest ? ' · гість' : p.username ? ' · @' + esc(p.username) : ''}</div>`
    + (r.next ? `<div class="pf-bar"><i style="width:${Math.round((p.wins - r.from) / (r.next[0] - r.from) * 100)}%"></i></div><small>Ще ${left} ${plural(left, 'перемога', 'перемоги', 'перемог')} до звання «${r.next[1]}»</small>` : '<small>Найвище звання</small>') + '</div></div>';
  if (p.guest) h += '<div class="pf-note">Гість не зберігає статистику. Створи акаунт, щоб потрапити в лідерборд.</div>';
  h += `<div class="pf-main"><div class="ring" style="--p:${wr}"><b>${wr}%</b><small>перемог</small></div><div class="pf-wl"><div><b>${nf(p.games)}</b><small>${plural(p.games, 'бій', 'бої', 'боїв')}</small></div><div class="w"><b>${nf(p.wins)}</b><small>${plural(p.wins, 'перемога', 'перемоги', 'перемог')}</small></div><div class="l"><b>${nf(p.losses)}</b><small>${plural(p.losses, 'поразка', 'поразки', 'поразок')}</small></div><div class="d"><b>${nf(p.draws)}</b><small>${plural(p.draws || 0, 'нічия', 'нічиї', 'нічиїх')}</small></div></div></div>`;
  h += '<div class="pf-tiles">' + [['⚔', 'Вбито ворогів', p.kills], ['🏚', 'Знищено споруд', p.razed], ['👥', 'Найнято воїнів', p.made], ['🏗', 'Збудовано', p.built], ['📦', 'Добуто ресурсів', p.gathered]].map(([i, l, v]) => `<div><span>${i}</span><b>${nf(v)}</b><small>${l}</small><em>${per(v)} за бій</em></div>`).join('') + `<div><span>🏛</span><b>${p.bestGuild || 0}</b><small>Найвища гільдія</small><em>з 20 рівнів</em></div></div>`;
  h += '<h3>Останні бої</h3>' + matchesHTML(matches); return h;
}
const RES3 = { win: 'w', loss: 'l', draw: 'd' };
function matchesHTML(ms) {
  if (!ms || !ms.length) return '<div class="roomsempty">Ще немає зіграних боїв.</div>';
  const day = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' }); };
  return `<div class="form">${ms.slice(0, 10).map(m => `<i class="${RES3[m.result] || 'l'}">${{ win: 'П', draw: 'Н' }[m.result] || 'Х'}</i>`).join('')}</div><div class="mlist">` + ms.map(m => { return `<div class="mrow ${RES3[m.result] || 'l'}">${aimg((m.color || 'red') + '_guild')}<div><b>${{ win: 'Перемога', draw: 'Нічия' }[m.result] || 'Поразка'}</b><small>${m.mode ? `<em class="mm">${modeName(m.mode, m.mod)}</em> · ` : ''}${day(m.at)}${day(m.at) ? ' · ' : ''}${m.players || 2} ${plural(m.players || 2, 'гравець', 'гравці', 'гравців')}</small></div><span>⚔ ${nf(m.kills)}</span><span>⏱ ${fmtTime(m.duration)}</span></div>`; }).join('') + '</div>';
}
function openProfile(tab) {
  if (!profile) return; const ov = $g('profileOverlay'); ov.classList.remove('hidden'); profileTab(tab === 'board' ? 'board' : 'me');
}
function profileTab(t) {
  $g('ptStats').classList.toggle('on', t === 'me'); $g('ptBoard').classList.toggle('on', t === 'board'); const b = $g('profBody'); b.scrollTop = 0; const lo = $g('logoutBtn'); if (lo) lo.style.display = t === 'me' && !profile.guest ? '' : 'none';
  if (t === 'me') { b.innerHTML = profileHTML(profile, myMatches, true); $g('editNameBtn').onclick = () => editName(); }
  else { b.innerHTML = '<div class="roomsempty">Завантаження…</div>'; socket.emit('getLeaderboard'); }
}
function renderView(d) { const ov = $g('viewOverlay'); if (!ov || !d.profile) return; $g('viewBody').innerHTML = profileHTML(d.profile, d.matches, false); $g('viewBody').scrollTop = 0; ov.classList.remove('hidden'); }

// ---------- лідерборд ----------
function renderBoard(d) {
  const b = $g('profBody'); if (!b || !$g('ptBoard').classList.contains('on')) return; const L = Array.isArray(d) ? d : (d && d.list) || [], mine = profile && !profile.guest ? profile.id : -1;
  if (!L.length) { b.innerHTML = '<div class="roomsempty">Поки порожньо. Зіграй перший бій!</div>'; return; }
  const wr = u => u.games ? Math.round(u.wins / u.games * 100) : 0, pod = [L[1], L[0], L[2]], cl = ['blue', 'yellow', 'red'], pl = [2, 1, 3];
  let h = `<div class="podium">${pod.map((u, i) => u ? `<button class="p${pl[i]}${u.id === mine ? ' me' : ''}" data-u="${u.id || ''}">${pl[i] === 1 ? '<i class="cr">👑</i>' : ''}${aimg(cl[i] + '_' + (pl[i] === 1 ? 'commander' : pl[i] === 2 ? 'sword' : 'spear'))}<b data-raw>${esc(u.nickname)}</b><small>${rankOf(u.wins).name}</small><span><em>${pl[i]}</em>${nf(u.wins)} ${plural(u.wins, 'перемога', 'перемоги', 'перемог')}</span></button>` : '<div></div>').join('')}</div>`;
  h += '<div class="lb"><div class="lbh"><span>№</span><span>Гравець</span><span>Перемоги</span><span>Бої</span><span>%</span></div>' + L.map((u, i) => `<button class="lbr${u.id === mine ? ' me' : ''}" data-u="${u.id || ''}"><span class="n n${i + 1}">${i + 1}</span><span class="nm"><b data-raw>${esc(u.nickname)}</b><small>${rankOf(u.wins).name}</small></span><span class="v">${nf(u.wins)}</span><span>${nf(u.games)}</span><span>${wr(u)}</span></button>`).join('');
  if (d.me && d.me > L.length) h += `<div class="lbr me"><span class="n">${d.me}</span><span class="nm"><b data-raw>${esc(profile.nickname)}</b><small>${rankOf(profile.wins).name}</small></span><span class="v">${nf(profile.wins)}</span><span>${nf(profile.games)}</span><span>${wr(profile)}</span></div>`;
  b.innerHTML = h + '</div><p class="hint">Місце — за кількістю перемог. Тапни гравця, щоб побачити його профіль.</p>';
  b.querySelectorAll('[data-u]').forEach(x => x.onclick = () => { if (x.dataset.u) socket.emit('getProfile', { id: x.dataset.u }); });
}

// ---------- підсумок бою ----------
const CNOM = { red: 'Багряні', blue: 'Сині', green: 'Зелені', yellow: 'Золоті' };
function showEnd(d) {
  closeMenus(); closePanels && closePanels(); el.overlay.classList.remove('hidden'); endMusic = d.winner === me.index ? 'win' : 'lose'; updateMusic();
  if (gameKind === 'multi' && profile && !profile.guest && authToken) socket.emit('authToken', { token: authToken });   // сервер зберіг статистику — оновлюємо профіль
  const TM = d.mode === 'tree', R = [...d.stats].sort((a, b) => TM ? b.score - a.score || b.kills - a.kills : (b.index === d.winner) - (a.index === d.winner) || (b.alive - a.alive) || (b.guildLevel - a.guildLevel) || (b.kills - a.kills));
  const won = d.winner === me.index, draw = d.winner === -1, W0 = R[0], wc = W0.color, nameOf = p => esc((d.names && d.names[p.index]) || CNOM[p.color]);
  const M = [['guildLevel', '🏛', 'Рівень гільдії'], ['territory', '🗺', 'Територія'], ['kills', '⚔', 'Вбито ворогів'], ['lost', '💀', 'Втрачено воїнів', 1], ['made', '👥', 'Найнято воїнів'], ['razed', '🏚', 'Знищено споруд'], ['built', '🏗', 'Збудовано'], ['gathered', '📦', 'Добуто ресурсів'], ['quests', '📜', 'Виконано завдань']];
  if (TM) M.unshift(['score', '🌳', 'Очки Дерева']);
  const best = (k, low) => { const v = R.map(p => p[k] || 0), b = low ? Math.min(...v) : Math.max(...v); return R.length > 1 && v.some(q => q !== b) ? b : null; };
  const aw = []; const top = (k, t, i) => { const b = best(k); if (b != null && b > 0) { const p = R.find(q => q[k] === b); aw.push(`<div style="--tc:${COL[p.color]}"><span>${i}</span><b>${t}</b><small>${nameOf(p)}</small></div>`); } };
  top('kills', 'Найгрізніший', '⚔'); top('razed', 'Руйнівник', '🏚'); top('built', 'Зодчий', '🏗'); top('gathered', 'Господар', '📦');
  let h = `<div class="en-hero ${draw ? 'd' : won ? 'w' : 'l'}" style="--tc:${COL[wc]}"><div class="rays"></div>${aimg(wc + '_guild', 'en-g')}<div><div class="endbig ${won ? 'w' : 'l'}">${draw ? 'Нічия' : won ? 'Перемога' : 'Поразка'}</div><p>${TM ? (draw ? 'Очок порівну' : won ? 'Дерево знань обрало тебе' : `Дерево знань обрало: <b>${nameOf(W0)}</b>`) : draw ? 'Жодна гільдія не вистояла' : won ? 'Твоя гільдія вистояла останньою' : `Долина тепер належить: <b>${nameOf(W0)}</b>`}</p><p class="mut">${d.time ? '⏱ ' + fmtTime(d.time) + ' · ' : ''}${R.length} ${plural(R.length, 'імперія', 'імперії', 'імперій')}${d.tutorial ? ' · навчання пройдено' : ''}</p></div></div>`;
  h += `<div class="en-body"><div class="en-tab" style="--n:${R.length}"><div class="eh"><span></span>${R.map((p, i) => `<span class="${p.index === me.index ? 'me' : ''}" style="--tc:${COL[p.color]}">${aimg(p.color + '_guild')}<b>${nameOf(p)}</b><small>${i + 1} місце${p.alive ? '' : ' · вибули'}</small></span>`).join('')}</div>`
    + M.map(([k, i, t, low]) => { const b = best(k, low); return `<div class="er"><span>${i}<i>${t}</i></span>${R.map(p => `<span class="${p.index === me.index ? 'me ' : ''}${b != null && (p[k] || 0) === b ? 'top' : ''}">${nf(p[k])}</span>`).join('')}</div>`; }).join('') + '</div>';
  h += '<div class="en-side">' + chartHTML(d.hist, R, d.time) + (aw.length ? `<div class="en-aw">${aw.join('')}</div>` : '') + '</div></div>';
  h += `<div class="en-btn">${gameKind === 'multi' ? '<button id="endAgain" class="btn primary big">Ще один бій</button>' : ''}<button id="againBtn2" class="btn ${gameKind === 'multi' ? 'second ' : 'primary '}big">У головне меню</button></div>`;
  const pn = el.overlay.querySelector('.panel'); pn.innerHTML = h; pn.classList.add('endpanel'); pn.scrollTop = 0;
  $g('againBtn2').onclick = () => returnToMenu(); const ea = $g('endAgain'); if (ea) ea.onclick = () => { returnToMenu(); setTimeout(quickMatch, 250); };
}
function chartHTML(H0, R, time) {
  if (!H0 || H0.length < 3) return ''; const w = 320, hh2 = 120, mx = Math.max(5, ...H0.map(q => Math.max(...q))), X = i => (i / (H0.length - 1) * w).toFixed(1), Y = v => (hh2 - 6 - v / mx * (hh2 - 14)).toFixed(1);
  return `<div class="en-ch"><h3>Військо протягом бою</h3><svg viewBox="0 0 ${w} ${hh2}" preserveAspectRatio="none" role="img" aria-label="Кількість воїнів протягом бою"><path d="M0 ${Y(0)}H${w}M0 ${Y(mx / 2)}H${w}M0 ${Y(mx)}H${w}" class="gr"/>${R.map(p => `<polyline points="${H0.map((q, i) => X(i) + ',' + Y(q[p.index] || 0)).join(' ')}" style="stroke:${COL[p.color]}"/>`).join('')}</svg><div class="ax"><span>0:00</span><span>найбільше: ${mx}</span><span>${fmtTime(time || 0)}</span></div></div>`;
}

// ---------- «Інформація» ----------
let INFO = null, infoTab = 'basics';
const TX = {
  sword: 'Основа війська. Дешевий, швидко наймається.', archer: 'Б’є здалеку, але крихка. Тримай за мечниками.', spear: 'Довший удар і більше здоров’я, ніж у мечника.', shield: 'Вежі, пушки й Застава стріляють спершу в нього, поки він поруч. Сам б’є слабко.', axeman: 'Ламає споруди краще за інших звичайних воїнів.', crossbow: 'Стріляє рідко, але дуже боляче. На імперію — не більше семи.', alchemist: 'Варить зілля, що діє 2 хвилини одразу на всю армію.', mage: 'Вражає всіх поруч із ціллю.', priest: 'Не б’ється. Лікує найпораненішого воїна поруч.', assassin: 'Найшвидший воїн. Зручно ловити магів і лучниць.', commander: 'Не б’ється. Воїни навколо завдають більше шкоди. Лише один на імперію.', ram: 'Шкода спорудам ×2,5. Слабкий проти людей.', catapult: 'Б’є по площі з найбільшої відстані. Повільна, потребує охорони.', scout: 'Не б’ється. Розвідує карту, підбирає дари й ставить прапори. Не займає місця в армії.',
  guild: 'Серце імперії. Впаде — ти програв. Поки стоїть Застава, гільдію не поранити.', outpost: 'Захищає гільдію і стріляє. У ній прокачують Дозор. Після руйнування не відбудувати.', farmstead: 'Потроху дає всі чотири ресурси.', drill: 'Відкриває нових воїнів і посилює армію.', craft: 'Відкриває нові споруди й розширює зону будівництва.', farm: 'Дає їжу. Найкраще — на рівнині та чорноземі.', lumber: 'Дає дерево. Найкраще — у лісі.', mine: 'Дає камінь. На Золотій косі — золото.', storage: 'Збільшує ліміт кожного ресурсу.', barracks: 'Наймає воїнів і дає місця в армії.', wall: 'Не пускає ворога. Сусідні стіни з’єднуються.', tower: 'Стріляє по ворогах сама.', market: 'Міняє ресурси 3:1. Уночі закритий.', workshop: 'Потрібна для тарана й катапульти.', cannon: 'Потужний постріл по площі.', landmine: 'Невидима пастка. Вибухає під ворогом.', flag: 'Дає власну землю далеко від гільдії. Ставить розвідник, відкриває Дозор 2.',
  wolf: 'Зграї по три біля імперій.', bandit: 'Табори по три.', troll: 'Стереже бічні мости.', guardian: 'Стереже Золоту косу. Б’є по площі.',
};
const CLN = { std: 'Стандартний', elite: 'Елітний', siege: 'Облоговий' };
function openInfo(tab) { if (tab) infoTab = tab; $g('infoOverlay').classList.remove('hidden'); const go = () => infoRender(infoTab); if (INFO) return go(); $g('infoBody').innerHTML = '<div class="roomsempty">Завантаження…</div>'; fetch('info.json').then(r => r.json()).then(j => { INFO = j; go(); }).catch(() => { $g('infoBody').innerHTML = '<div class="roomsempty">Не вдалося завантажити. Спробуй ще раз.</div>'; }); }
const dec = v => String(Math.round(v * 100) / 100).replace('.', LANG === 'en' ? '.' : ',');
function costTxt(c) { return ['wood', 'stone', 'food', 'gold'].filter(k => c && c[k]).map(k => `<i>${curIcon(k, RES_EMO[k])}${c[k]}</i>`).join('') || '<i>безкоштовно</i>'; }
function infoRender(t) {
  infoTab = t; document.querySelectorAll('#infoTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); const b = $g('infoBody'), I = INFO; b.scrollTop = 0; let h = '';
  const bar = (i, l, v, mx, txt) => `<div class="st"><span>${i} ${l}</span><div><i style="width:${Math.max(2, Math.min(100, v / mx * 100))}%"></i></div><b>${txt}</b></div>`;
  const row = (l, v) => `<div class="kv"><span>${l}</span><b>${v}</b></div>`;
  if (t === 'basics') {
    h = '<div class="bas">' + [
      ['🏛', 'Мета', 'Твоя гільдія має вистояти останньою. Поки стоїть Застава, гільдію не поранити.'],
      ['🕊', 'Мир', 'Перші 1,5 хвилини військо й розвідник стоять на місці. Будуйся й наймай.'],
      ['📦', 'Ресурси', 'Споруди добувають самі. Біом під спорудою змінює видобуток. Ліміт збільшує Склад.'],
      ['🏠', 'Своя база', 'У зоні будівництва своєї гільдії твоє військо має −20% HP і −15% шкоди. Базу мають тримати споруди.'],
      ['⚔', 'Військо', 'Обери воїнів і тапни карту: дійдуть і поб’ються самі. Щоб штурмувати, тапни ворожу споруду: військо спершу зніме вежі, пушки й Заставу поруч.'],
      ['👥', 'Мегагерой', 'Коли в тебе понад 50 воїнів, семеро однакових поруч стають одним великим. Б’ється він приблизно як семеро. Золоте кільце показує, скільки їх іще живі. Поранений добирає новачків сам.'],
      ['🔭', 'Розвідник', 'Відкриває туман, збирає дари ріки, ставить прапори. Базу ворога знайдено, коли видно споруду біля його гільдії.'],
      ['✨', 'Слава й перки', 'Слава піднімає рівень гільдії. На кожному парному рівні обираєш один перк із чотирьох.'],
      ['📜', 'Завдання', 'Кожні 4 хвилини всі отримують ті самі три завдання. Обери одне. Не встиг — згоріло.'],
      ['🏗', 'Відбудова', 'Знищені Хутір, Плац і Зодчівню можна відбудувати безкоштовно за 60 секунд. Заставу — ні.'],
      ['🌉', 'Ріка', 'Перейти можна лише трьома мостами. На Золотій косі шахта дає золото.'],
      ['🗼', 'Аванпости', 'По одному на кожному березі. Протримай воїна в колі хвилину без ворогів, і він твій.'],
      ['🌙', 'День і ніч', 'Уночі видно гірше, а Базар зачинений.'],
      ['❄', 'Зима', '20-та хвилина: видобуток −30%. 25-та: Застави слабшають. 30-та: Застави падають, гільдії мерзнуть.'],
      ['🖥', 'Клавіші', 'B будувати, U найм, H розвідник, T гільдія, Q вміння, A уся армія, 1–4 групи, 0 воїни поза групами, M карта, пробіл — додому.'],
    ].map(q => `<div><span>${q[0]}</span><b>${q[1]}</b><p>${q[2]}</p></div>`).join('') + '</div>';
  } else if (t === 'units') {
    h += '<p class="hint l">Числа без перків і прокачки. Шкода залежить від того, хто кого б’є — таблиця внизу.</p><div class="icards">';
    for (const [k, n, w, lv] of UNIT_INFO.concat([['scout', 'Розвідник', '', 0]])) {
      const u = I.unit[k]; h += `<div class="ic1"><div class="ih">${aimg('red_' + SPRITE_NAME[k])}<div><h3>${n}</h3><small>${k === 'scout' ? 'Безкоштовний, з’являється сам' : CLN[u.cls] + ' · ' + (w === 'plac' ? 'Плац ' : 'Зодчівня ') + lv + (u.workshop ? ' + Майстерня' : '')}</small>${k === 'scout' ? '' : `<div class="cst">${costTxt(u.cost)}</div>`}</div></div><p>${TX[k]}</p>`;
      h += bar('❤', 'Здоров’я', u.hp, 240, u.hp) + (u.dmg ? bar('⚔', 'Шкода', u.dmg, 20, u.dmg) + bar('🔥', 'За секунду', u.dmg / u.cd, 24, dec(u.dmg / u.cd)) + bar('🎯', 'Дальність', u.range, 6.5, dec(u.range)) : '') + bar('⚡', 'Швидкість', u.speed, 4, dec(u.speed));
      if (u.build) h += row('Час найму', u.build + ' с'); if (u.cd) h += row('Удар кожні', dec(u.cd) + ' с');
      if (u.vs && u.vs.bld) h += row('По спорудах', '×' + dec(u.vs.bld)); if (u.vs && u.vs.elite) h += row('По елітних', '×' + dec(u.vs.elite)); if (u.splash) h += row('По площі', `радіус ${dec(u.splash)}, ${Math.round(u.splashPct * 100)}% шкоди`); if (u.heal) h += row('Лікує', `${u.heal} HP кожні ${dec(u.healCd)} с, радіус ${dec(u.healRange)}`); if (u.aura) h += row('Аура', `+${Math.round(u.auraBonus * 100)}% шкоди, радіус ${dec(u.aura)}`); if (k === 'scout') h += row('Огляд', I.scout.vision.join(' → ') + ' (Дозор 1–5)') + row('Повертається через', I.scout.respawn / 60 + ' хв');
      h += '</div>';
    }
    const T = [['std', 'Стандартні'], ['elite', 'Елітні'], ['siege', 'Облога'], ['bld', 'Споруди']];
    h += '</div><h3>Хто кого б’є: множник шкоди</h3><div class="ctbl"><div><span>Б’є ↓ кого →</span>' + T.map(q => `<span>${q[1]}</span>`).join('') + '</div>' + T.map(([a, n]) => `<div><span>${n}</span>` + T.map(([c]) => { const v = I.cls[a][c]; return `<b class="${v > 1 ? 'g' : v < 1 ? 'r' : ''}">${v ? '×' + dec(v) : '—'}</b>`; }).join('') + '</div>').join('') + '</div>';
  } else if (t === 'builds') {
    h += '<p class="hint l">Споруди відкриває Зодчівня. Споруда, яку не чіпали хвилину, потроху ремонтується.</p><div class="icards">';
    for (const k of ['guild', 'outpost', 'drill', 'craft', 'farmstead', 'farm', 'lumber', 'mine', 'storage', 'barracks', 'wall', 'tower', 'market', 'workshop', 'alchemist', 'cannon', 'landmine', 'flag']) {
      const u = I.build[k], im = 'red_' + (SPRITE_NAME[k] || k); h += `<div class="ic1"><div class="ih">${aimg(im)}<div><h3>${BNAME[k]}</h3><small>${k === 'guild' || k === 'outpost' ? 'Є на старті' : k === 'flag' ? 'Дозор 2' : u.zod ? 'Зодчівня ' + u.zod : 'Є на старті. Відбудова безкоштовна, ' + u.time + ' с'}${u.max ? ' · не більше ' + u.max : k === 'landmine' ? ' · не більше ' + I.mineMax : ''}</small>${u.cost ? `<div class="cst">${costTxt(u.cost)}</div>` : ''}</div></div><p>${TX[k]}</p>` + bar('❤', 'Міцність', u.hp, 2400, u.hp);
      if (u.dmg) h += bar('⚔', 'Шкода', u.dmg, 28, u.dmg) + bar('🎯', 'Дальність', u.range, 7, dec(u.range)) + row('Постріл кожні', dec(u.cd) + ' с'); if (u.splash) h += row('По площі', `радіус ${dec(u.splash)}, ${Math.round(u.splashPct * 100)}% шкоди`);
      if (u.res) { h += row('Видобуток', dec(I.rate * 60) + ' за хвилину'); const m = I.biome.map((q, i) => [q[u.kind], BIOMES[i].name]).filter(q => q[0] !== 1 && q[1] !== BIOMES[6].name).sort((a, c) => c[0] - a[0]); h += m.map(q => row(q[1], '×' + dec(q[0]))).join(''); if (k === 'mine') h += row('На Золотій косі', dec(I.goldRate * 60) + ' золота за хвилину'); }
      if (k === 'farmstead') h += row('Кожного ресурсу', dec(I.farmstead * 60) + ' за хвилину'); if (k === 'storage') h += row('Ліміт', `+${I.capStorage} (на старті ${I.capBase})`); if (k === 'barracks') h += row('Місць в армії', '+' + I.army);
      if (k === 'landmine') h += row('Вибух', 'до ' + I.mineHeavy + ' шкоди'); const up = k === 'drill' ? 'plac' : k === 'craft' ? 'zod' : k === 'outpost' ? 'dozor' : null;
      if (up) h += `<h4>${UPG[up].name}: рівні</h4><ol class="lv">` + UPG[up].lv.map((x, i) => `<li><b>${i + 1}</b><span>${x}${i ? `<small>${costTxt(I.upg[up][i])} · гільдія ${2 * (i + 1) - 1}</small>` : ''}</span></li>`).join('') + '</ol>' + (UPG[up].extra ? `<p class="hint l">${UPG[up].extra}</p>` : ''); h += '</div>';
    }
    h += '</div>';
  } else if (t === 'modes') { h = infoModes();
  } else if (t === 'perks') {
    h += '<p class="hint l">На кожному парному рівні гільдії обираєш один перк із чотирьох гілок. Гілки можна змішувати. Перк 10-го рівня дає кнопку вміння.</p><div class="pgrid">';
    for (let T = 0; T < TIERS.length; T++) h += `<div class="pl">Рівень ${TIERS[T]}</div>` + BRS.map(br => `<div class="pk b-${br}"><small>${BR_NAME[br]}</small><b>${PERK_INFO[br][T][0]}</b><span>${PERK_INFO[br][T][1]}</span></div>`).join('');
    h += '</div>' + `<p class="hint l">Перезарядка вміння — ${I.abilityCd / 60} хв.</p>`;
  } else if (t === 'mobs') {
    h += '<div class="icards">'; for (const [k, c] of [['wolf', 'wolves'], ['bandit', 'bandits'], ['troll', 'troll'], ['guardian', 'guardian']]) { const u = I.mob[k], q = I.camp[c]; h += `<div class="ic1"><div class="ih">${aimg('mob_' + k)}<div><h3>${MOB_INFO[k][1]}</h3><small>${q.n > 1 ? 'У таборі ' + q.n : 'Один'}</small><div class="cst"><i>★ ${q.xp} слави</i>${costTxt(q.res)}</div></div></div><p>${TX[k]}</p>` + bar('❤', 'Здоров’я', u.hp, 1600, u.hp) + bar('⚔', 'Шкода', u.dmg, 32, u.dmg) + bar('🎯', 'Дальність', u.range, 6.5, dec(u.range)) + bar('⚡', 'Швидкість', u.speed, 4, dec(u.speed)) + row('Удар кожні', dec(u.cd) + ' с') + row('Повертається через', dec(q.respawn / 60) + ' хв') + '</div>'; } h += '</div>';
  } else {
    h = `<div class="lore"><p>Коли впала Стара Корона, її печатку розбили на чотири частини. Кожну взяв один із родів-спадкоємців — <b class="c-red">Багряні</b>, <b class="c-blue">Сині</b>, <b class="c-green">Зелені</b> та <b class="c-yellow">Золоті</b>. Вони заснували гільдії в долині Злати-ріки. Гільдія — серце роду: що більше слави вона здобуває, то сильніша її печатка.</p><p>Злата тече через усю долину й приносить на береги дари з верхів’їв: колоди, руду, зерно, а часом і золото. Посеред ріки лежить Золота коса. Її стереже Древній страж, а під двома бічними мостами тролі беруть мито кров’ю.</p><p>Кожна зима в долині довша за попередню. Хто не об’єднає печатку до великої стужі, той замерзне разом зі своєю гільдією. Тому роди не можуть чекати вічно.</p></div>`;
  }
  b.innerHTML = h;
}
