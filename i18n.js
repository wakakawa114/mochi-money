// 語言：繁體中文直接寫在程式裡當原文，其他語言的對照表在 lang-*.js（由 tools/i18n 產生）。換語言會重新載入頁面。
const LANGS = { 'zh-Hant': '繁體中文', 'zh-Hans': '简体中文', en: 'English', ja: '日本語', ko: '한국어', es: 'Español' };
const LANG = (() => { // 沒選過就看裝置語言；語言功能出現前就在用的人維持繁體中文
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, own = v => v && Object.hasOwn(LANGS, v);
  if (typeof navigator === 'undefined' || typeof document === 'undefined' || !document.documentElement) return 'zh-Hant';
  let v = get('mochi-lang'); if (own(v)) return v;
  if (get('mochi-money-v1')) v = 'zh-Hant';
  else for (const q of navigator.languages || [navigator.language || '']) { const l = q.toLowerCase(); v = /^zh/.test(l) ? (/hans|cn|sg|my/.test(l) || l === 'zh' ? 'zh-Hans' : 'zh-Hant') : l.slice(0, 2); if (own(v)) break; }
  if (!own(v)) v = 'en'; try { localStorage.setItem('mochi-lang', v); } catch {} return v;
})();
let DICT = null, LEX = null; // lang-*.js 會填進來
const ZH = LANG.startsWith('zh');
if (LANG !== 'zh-Hant') document.write(`<script src="lang-${LANG}.js"></script>`);
if (typeof document !== 'undefined' && document.documentElement) { document.documentElement.lang = LANG; if (!ZH) document.documentElement.dataset.wide = ''; } // 字比中文長的語言，style.css 另外排
// 句子裡的 {0} 是第幾個值；{0:u}／{0:l} 開頭大寫或小寫，{0#day|days} 依數字選單複數；@@ 後面是給翻譯看的區別，不會顯示
const say_ = (s, v) => s.replace(/@@.*$/, '').replace(/\{(\d+)(?::([ul])|#([^|}]*)\|([^}]*))?\}/g, (_, i, c, one, many) => { const x = v[i]; if (many !== undefined) return Number(x) === 1 ? one : many; const z = String(x ?? ''); return c ? (c === 'u' ? z.charAt(0).toUpperCase() : z.charAt(0).toLowerCase()) + z.slice(1) : z; });
// iPad 的瀏覽器會自稱 Mac，用觸控點數分辨。說明裡寫的 iPhone 在 iPad 上改成 iPad（只改句子，不動使用者自己打的字）
const PAD = typeof navigator !== 'undefined' && (/iPad/.test(navigator.userAgent || '') || /Macintosh/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1);
const tr = (s, ...v) => { const q = DICT?.[s] ?? s; return say_(PAD ? q.replace(/iPhone/g, 'iPad') : q, v); };
const $t = (s, ...v) => tr(typeof s === 'string' ? s : s.reduce((a, q, i) => a + `{${i - 1}}` + q), ...v);
// 日期與標點
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1), dtf = (o, d) => new Intl.DateTimeFormat(LANG, o).format(d);
const moName = n => LANG === 'zh-Hant' || LANG === 'zh-Hans' ? n + ' 月' : cap1(dtf({ month: 'short' }, new Date(2026, n - 1, 15)));
const yName = y => ({ ja: y + '年', ko: y + '년' })[LANG] || (ZH ? y + ' 年' : String(y));
const ymName = m => ZH ? `${+m.slice(0, 4)} 年 ${+m.slice(5, 7)} 月` : cap1(dtf({ year: 'numeric', month: LANG === 'en' || LANG === 'es' ? 'short' : 'long' }, new Date(m.slice(0, 7) + '-15T12:00')));
const md = d => LANG === 'es' ? `${+d.slice(8)}/${+d.slice(5, 7)}` : `${+d.slice(5, 7)}/${+d.slice(8)}`;
const fullDate = d => LANG === 'es' ? `${md(d)}/${d.slice(0, 4)}` : LANG === 'en' ? `${md(d)}/${d.slice(0, 4)}` : `${d.slice(0, 4)}/${md(d)}`;
const sunday = i => new Date(2026, 1, 1 + i); // 2026-02-01 是星期日
const WEEK = [0, 1, 2, 3, 4, 5, 6].map(i => ZH ? '日一二三四五六'[i] : LANG === 'es' ? 'DLMXJVS'[i] : dtf({ weekday: LANG === 'en' ? 'narrow' : 'short' }, sunday(i)));
const WEEKDAY = WEEK.map((w, i) => ZH ? w : cap1(dtf({ weekday: 'long' }, sunday(i)))), WEEKSHORT = WEEK.map((w, i) => ZH ? w : dtf({ weekday: 'short' }, sunday(i)));
const dayTitle = (d, y) => { const w = new Date(d + 'T12:00'); return ZH ? `${y ? '' : +d.slice(0, 4) + ' 年 '}${+d.slice(5, 7)} 月 ${+d.slice(8)} 日（${WEEK[w.getDay()]}）` : cap1(dtf({ month: 'short', day: 'numeric', weekday: 'short', ...(y ? {} : { year: 'numeric' }) }, w)); }; // y：今年的不用寫年份
const [DOT, LIST, COMMA, SLASH] = ZH || LANG === 'ja' ? ['・', '、', LANG === 'ja' ? '、' : '，', '／'] : [' · ', ', ', ', ', '/'];
const GAP = ZH || LANG === 'ja' ? '' : ' '; // 兩句接在一起時中間要不要空格
const WAN = { 'zh-Hant': ' 萬', 'zh-Hans': ' 万', ja: '万', ko: '만' }[LANG];
// index.html 裡寫死的字
const localizePage = () => { if (LANG === 'zh-Hant') return; document.title = tr(document.title); const app = document.querySelector('meta[name=apple-mobile-web-app-title]'); if (app) app.content = tr(app.content);
  for (const e of document.body.querySelectorAll('[aria-label]')) e.ariaLabel = tr(e.getAttribute('aria-label')); for (const e of document.body.querySelectorAll('[placeholder]')) e.placeholder = tr(e.placeholder);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (/[\u4e00-\u9fff]/.test(n.data) && !n.parentElement.closest('script')) n.data = tr(n.data.trim()); } };
