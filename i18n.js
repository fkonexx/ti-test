// ============================================================
//  ЧОТИРИ ІМПЕРІЇ 9.5 — мови: українська (основна), англійська, німецька
//  Тексти в коді лишаються українською. Коли обрано іншу мову, кожен напис перекладається
//  за словником lang.js у мить, коли потрапляє в інтерфейс (зокрема повідомлення сервера).
//  Новий текст: додай рядок «українська|english|deutsch» у lang.js. {} — число чи слово, що змінюється.
// ============================================================
const LANGS = { uk: 'Українська', en: 'English', de: 'Deutsch' };
const LANG = (() => { let l = null; try { l = localStorage.getItem('fe_lang'); } catch (e) {} if (LANGS[l]) return l; const n = (navigator.languages || [navigator.language || 'uk']).map(x => String(x).slice(0, 2).toLowerCase()); return n.includes('uk') ? 'uk' : n.find(x => LANGS[x]) || 'en'; })();
const LOCALE = { uk: 'uk-UA', en: 'en-GB', de: 'de-DE' }[LANG]; document.documentElement.lang = LANG;
const TRD = { x: new Map(), p: [], memo: new Map() }, CYR = /[а-яіїєґ]/i, PRE = /^[^\p{L}\p{N}+−×★«({→.]+/u, SUF = /[\s▸:·✕]+$/u;
if (LANG !== 'uk') {
  const c = LANG === 'en' ? 1 : 2;
  for (const row of LANG_TABLE.split('\n')) {
    const r = row.split('|'); if (r.length < 3) continue; const k = r[0].replace(SUF, ''), v = r[c].replace(SUF, '');
    if (k.includes('{}')) TRD.p.push([new RegExp('^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{\\\}/g, '(.+?)') + '$', 'su'), v, k.replace(/\{\}/g, '').length]); else TRD.x.set(k, v);
  }
  TRD.p.sort((a, b) => b[2] - a[2]);
}
function trCore(s, deep) {
  const q = TRD.x.get(s); if (q !== undefined) return q;
  for (const [re, v] of TRD.p) { const m = re.exec(s); if (!m) continue; const g = m.slice(1).map(x => trAny(x, deep + 1)); if (g.includes(null)) continue; let i = 0; return v.replace(/\{\}/g, () => g[i++]); }
  return null;
}
function trAny(t, deep) {                                              // null — перекладу немає
  if (!CYR.test(t)) return t; if (deep > 6) return null; const pre = (PRE.exec(t) || [''])[0], rest = t.slice(pre.length), suf = (SUF.exec(rest) || [''])[0], s = rest.slice(0, rest.length - suf.length).replace(/\s+/g, ' ');
  let r = trCore(s, deep); if (r !== null) return pre + r + suf;
  for (const sep of [' · ', ' — ', '. ', '! ', ' / ', ', ']) if (s.includes(sep)) { const e = sep === '. ' || sep === '! ' ? sep.trim() : '', a = s.split(sep), p = a.map((x, i) => trAny(i < a.length - 1 ? x + e : x, deep + 1)); if (!p.includes(null)) return pre + p.join(e ? ' ' : sep) + suf; }
  const w = s.split(' '); if (w.length > 1 && w.length < 7) { for (let k = w.length - 1; k > 0; k--) { const a = trCore(w.slice(0, k).join(' '), deep) || (CYR.test(w.slice(0, k).join(' ')) ? null : w.slice(0, k).join(' ')); if (a === null) continue; const b = trAny(w.slice(k).join(' '), deep + 1); if (b !== null) return pre + a + ' ' + b + suf; } }
  return null;
}
/** переклад рядка мовою гравця; невідоме лишається як є */
function tr(t) {
  if (LANG === 'uk' || !t || !CYR.test(t)) return t; const m = TRD.memo.get(t); if (m !== undefined) return m;
  const r = trAny(t, 0), v = r === null ? t : r; if (r === null && window.TR_MISS) TR_MISS.add(t); if (TRD.memo.size > 3000) TRD.memo.clear(); TRD.memo.set(t, v); return v;
}
if (LANG !== 'uk') {
  const skip = n => { const p = n.parentElement; return !p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName) || p.closest('[data-raw]'); };
  const text = n => { if (!CYR.test(n.data) || skip(n)) return; const v = tr(n.data); if (v !== n.data) n.data = v; };
  const attrs = e => { for (const a of ['title', 'aria-label', 'placeholder']) { const v = e.getAttribute && e.getAttribute(a); if (v && CYR.test(v)) e.setAttribute(a, tr(v)); } };
  const walk = r => { if (r.nodeType === 3) return text(r); if (r.nodeType !== 1) return; attrs(r); const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : attrs(w.currentNode); };
  document.title = tr(document.title); walk(document.body);
  // стоїть перед іконками: спершу перекладаємо цілий напис, потім значки в ньому стають SVG
  new MutationObserver(ms => { for (const m of ms) if (m.type === 'characterData') text(m.target); else if (m.type === 'attributes') attrs(m.target); else for (const n of m.addedNodes) if (n.isConnected) walk(n); }).observe(document.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder'] });
  for (const f of ['confirm', 'prompt', 'alert']) { const o = window[f].bind(window); window[f] = (a, ...b) => o(tr(a), ...b.map(tr)); }
}
function setLang(l) { try { localStorage.setItem('fe_lang', l); if (typeof profile !== 'undefined' && profile && profile.guest) sessionStorage.setItem('fe_guest', profile.nickname); } catch (e) {} location.reload(); }
