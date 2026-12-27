// 產生 lang-*.js。用法：node --expose-internals tools/i18n/build.js [keys]
// 程式裡的中文原文（$t`…`、資料表、index.html）→ 到 text.txt 找翻譯 → 寫成每種語言一個檔。少翻、多餘或 {0} 對不上都會停下來。
// text.txt 每行：中文¦英¦日¦韓¦西；⏎ 換行、␣ 句尾空格。簡體由 macOS 自動轉換，再套 HANS 的用詞。聊天認字規則在 lex-*.js。
const acorn = require('internal/deps/acorn/acorn/dist/acorn'), fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const SAFE = new Set(), bad = [], RE = []; // 認字規則裡的字：簡體要能換回來
const root = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), HAN = /[\u3400-\u9fff]/, keys = new Map(), put = (k, w) => { if (!keys.has(k)) keys.set(k, w); };
for (const f of ['i18n', 'sky', 'fx', 'currency', 'catalog', 'art', 'debt', 'game', 'store', 'stats', 'brain', 'debtui', 'incui', 'itemui', 'lendui', 'walui', 'calui', 'gameui', 'mascot', 'share', 'app', 'rcui', 'voice']) { const src = read(f + '.js');
  (function walk(n) { if (!n || typeof n !== 'object') return; if (n.regex) RE.push(n.regex.pattern); if (f === 'brain' && (n.type === 'TemplateElement' || n.type === 'Literal' && typeof n.value === 'string')) RE.push(n.value.cooked ?? n.value); if (Array.isArray(n)) return n.forEach(walk); if (n.type === 'TaggedTemplateExpression' && n.tag.name === '$t') put(n.quasi.quasis.map(q => q.value.cooked).reduce((a, q, i) => a + `{${i - 1}}` + q), f);
    if (n.type === 'TaggedTemplateExpression') { walk(n.quasi.expressions); return; } if (['app', 'stats', 'debtui', 'incui', 'itemui', 'lendui', 'walui', 'calui', 'sky', 'mascot', 'share'].includes(f) && (n.type === 'TemplateLiteral' && n.quasis.some(q => HAN.test(q.value.raw)) || n.type === 'Literal' && typeof n.value === 'string' && HAN.test(n.value)) && !SAFE.has(n) && !/precision highp/.test(src.slice(n.start, n.start + 40))) bad.push(`沒包 $t（${f}）：` + src.slice(n.start, n.end).slice(0, 80));
    if (n.type === 'VariableDeclarator' && n.id.name === 'SKIES') (function mark(q) { if (q && typeof q === 'object') { SAFE.add(q); Object.values(q).forEach(mark); } })(n.init); if (n.type === 'CallExpression' && n.callee.name === 'tr' && n.arguments[0]?.type === 'Literal') put(n.arguments[0].value, f); for (const k in n) if (k !== 'type') walk(n[k]); })(acorn.parse(src, { ecmaVersion: 'latest' })); }
{ const mem = {}, c = vm.createContext({ localStorage: { getItem: k => mem[k] ?? null, setItem: (k, v) => mem[k] = v }, navigator: {}, console, Intl, URL });
  const T = vm.runInContext(['i18n', 'currency', 'catalog', 'art', 'debt', 'looks', 'game', 'store'].map(f => read(f + '.js')).join('\n') + ';[Object.values(CUR).map(q=>q[1]),SVC_CATS,SERVICES.map(q=>q.id),RAW.flatMap(q=>(q[4]||[]).map(p=>p[0])),Object.values(PRICES).flatMap(q=>Object.values(q).flat().map(p=>p[0])),GEN.map(q=>q.n),Object.values(CATS).map(q=>q.n),Object.values(INCOME).map(q=>q.n),Object.values(CATS).map(q=>q.n+"@@短"),Object.values(ITEMS).map(q=>q.n),[LOOKS,YARD].flatMap(Z=>Object.values(Z).flatMap(L=>Object.values(L).map(q=>q.n))),Store.words]', c);
  T.flat().forEach(k => (HAN.test(k) || k === '3C') && put(k, '資料表')); }
for (const m of read('index.html').matchAll(/(?:aria-label|placeholder|content)="([^"]*)"|>([^<>]*)</g)) { const k = (m[1] ?? m[2]).trim(); if (HAN.test(k)) put(k, 'index.html'); }
const nl = s => s.replace(/\n/g, '⏎'), un = s => s.replace(/⏎/g, '\n').replace(/␣/g, ' ');
if (process.argv[2] === 'keys') { for (const [k, w] of keys) console.log(nl(k)); process.exit(); }
const NAMES = ['en', 'ja', 'ko', 'es'], D = { 'zh-Hans': {}, en: {}, ja: {}, ko: {}, es: {} }, used = new Set(), slots = s => [...new Set([...s.matchAll(/\{(\d+)/g)].map(m => m[1]))].sort().join();
for (const l of read('tools/i18n/text.txt').split('\n')) { if (!l || l.startsWith('#')) continue; const [zh, ...v] = l.split('¦'), k = un(zh); if (used.has(k)) bad.push('重複：' + zh); used.add(k); if (!keys.has(k)) { bad.push('多餘：' + zh); continue; }
  if (v.length !== 4 || v.some(x => !x)) { bad.push('欄位不對：' + l); continue; } v.forEach((x, i) => { if (slots(x) !== slots(zh)) bad.push(`{} 對不上 ${NAMES[i]}：${zh} → ${x}`); if (NAMES[i] !== 'ja' && HAN.test(x)) bad.push(`混到中文 ${NAMES[i]}：${x}`); D[NAMES[i]][k] = un(x); }); }
for (const [k, w] of keys) if (!used.has(k)) bad.push(`缺翻譯（${w}）：${nl(k)}`);
if (bad.length) { console.error(bad.slice(0, 200).join('\n') + `\n共 ${bad.length} 個問題`); process.exit(1); }
const HANS = JSON.parse(read('tools/i18n/hans.json')), K = [...keys.keys()].map(k => HANS.before.reduce((a, [x, y]) => a.replaceAll(x, y), k));
RE.push(read('tools/i18n/lex-zh-Hans.js').replace(/^\/\/.*$/gm, ''));
const conv = JSON.parse(execFileSync('osascript', ['-l', 'JavaScript', '-e', 'ObjC.import("Foundation");function run(a){return JSON.stringify(JSON.parse(a[0]).map(s=>ObjC.unwrap($(s).stringByApplyingTransformReverse("Hant-Hans",false))))}', JSON.stringify([...K, ZHCHARS()])], { encoding: 'utf8' }));
function ZHCHARS() { return [...new Set([...RE.join('')].filter(c => HAN.test(c)))].join(''); }
const from = ZHCHARS(), to = conv.pop(), S2T = {}; [...from].forEach((c, i) => { const s = [...to][i]; if (s !== c && !from.includes(s)) S2T[s] = c; }); Object.assign(S2T, { 账: '帳', 万: '萬', 块: '塊', 钱: '錢', 面: '麵' }); // 規則裡也直接寫了簡體的字，或繁簡同形的字
[...keys.keys()].forEach((k, i) => { const v = HANS.after.reduce((a, [x, y]) => a.replaceAll(x, y), conv[i]).replace(/@@.*$/, ''); D['zh-Hans'][k] = v; });
for (const l in D) { const file = path.join(root, `lang-${l}.js`), lex = fs.existsSync(path.join(__dirname, `lex-${l}.js`)) ? read(`tools/i18n/lex-${l}.js`) : ''; const o = Object.fromEntries(Object.entries(D[l]).filter(([k, v]) => k.replace(/@@.*$/, '') !== v));
  const s = `// 由 tools/i18n/build.js 產生，不要直接改\nDICT = ${JSON.stringify(o, null, 0).replace(/","/g, '",\n"')};\n${l === 'zh-Hans' ? `const S2T = ${JSON.stringify(S2T)};\n` : ''}${lex}`; if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== s) fs.writeFileSync(file, s); }
console.log(`i18n ok ${keys.size} 句 × ${Object.keys(D).length} 種語言`);
