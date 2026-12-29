// 聊天的「查帳」腦袋：把一句話拆成 期間 + 對象 + 想知道什麼，直接用紀錄算出答案。這裡不連網；使用者打開 AI 時，聽不懂的才交給 ai.js。
// 每種語言一組規則（LEX.ask），格式和 ZH_ASK 一樣；聽不懂的才交給 store.js 的 parse()。
const ZN = '一二兩三四五六七八九', ZD = '[一二三四五六日天]', ZW = '(?:週|周|星期|禮拜)';
const ZH_ASK = {
  when: [[/大前天/, 'd3'], [/前天/, 'd2'], [/昨天|昨晚|昨日/, 'd1'], [/今天|今日|今晚|今早/, 'd0'], [/上上個?月/, 'm2'], [/上個?月/, 'm1'], [/這個?月|本月|當月/, 'm0'],
    [new RegExp(`上上個?${ZW}(?!${ZD})`), 'w2'], [new RegExp(`上個?${ZW}(?!${ZD})`), 'w1'], [new RegExp(`[這本]個?${ZW}(?!${ZD})`), 'w0'], [/前年/, 'y2'], [/去年/, 'y1'], [/今年|本年/, 'y0'],
    [/(?:最近|過去|近|這)?\s*半年/, 'M6'], [/(?:最近|過去|近|這)?\s*一年(?!前|後|級|份)/, 'M12'], [/(?:最近|過去|近|這)?\s*(?<n>\d+|[一二兩三四五六七八九十]+)\s*天(?!前|後)/, 'D'], [new RegExp(`(?:最近|過去|近|這)?\\s*(?<n>\\d+|[一二兩三四五六七八九十]+)\\s*個?${ZW}(?!${ZD})`), 'W'], [/(?:最近|過去|近|這)\s*(?<n>\d+|[一二兩三四五六七八九十]+)\s*個月/, 'M'], [/(?:最近|過去|這)幾個月/, 'M6'],
    [/(?<n>\d{1,2}|[一二三四五六七八九十]{1,2})\s*月(?:份)?(?!\s*\d)/, 'mo'], [/以前|至今|到現在|有史以來|一直以來|開始記帳/, 'all']],
  date: [/(?<!\d)(?<m>\d{1,2})\s*月\s*(?<d>\d{1,2})\s*[日號]?/, /(?<![\d/])(?<m>\d{1,2})\/(?<d>\d{1,2})(?![\d/])/, /(?<!\d)(?<!(?:最近|過去|近)\s*)(?<d>\d{1,2})\s*[號日](?!圓|幣|元)/], week: new RegExp(`(?<last>上個?)?這?個?${ZW}(?<w>${ZD})`),
  kind: [['why', /為什麼|為何|怎麼會?(?:這麼|那麼|變)|原因|怎麼回事/], ['fore', /照這樣|月底.*(?:會|大概|大約|剩|花)|預估|預測|估計/], ['left', /[存留]了多少|[存留]下(?:了|來)?多少|結餘|淨收入/], ['last', /上次|上一次|最近一次|多久沒|什麼時候/], ['day', /哪一?天|星期幾|禮拜幾|週幾|哪幾天/], ['cmp', /比(?!較|例)|差多少|差別|相比|變多|變少|增加|減少|多還是少|哪個.*多/],
    ['big', /最貴|最大|最高|單筆|哪一?筆/], ['rank', /哪一?[類項種]|排行|排名|前[幾三五十]|最多|最常|占比|比例|分布|去哪|花在哪/], ['cnt', /幾次|幾筆|幾杯|多少次|次數|多常|頻率|多久.*一次/], ['avg', /平均|[日月]均/], ['list', /明細|列出|哪些|紀錄|列表|給我看|了什麼|什麼$/], ['trend', /趨勢|走勢|變化|每個月|這幾個月/], ['sum', /多少|總共|一共|統計|合計|花了|支出|幾塊/]],
  perDay: /每天|一天|每日|日均/, perMon: /每個?月|一個月|月均/, then: /^(?:那|那麼|然後|還有|還是)|呢\s*[?？]?$/, all: /總共|全部|所有|整體/,
  stop: /吃飯|到底|究竟|大概|有沒有|時候|進來|這個|花了|花費|花掉|花在|花|多少|幾次|幾筆|錢|總共|一共|全部|所有|支出|消費|平均|每次|一次|每天|一天|每個?月|明細|紀錄|列出|哪些|什麼時候|什麼|為什麼|怎麼|這麼|那麼|上次|最近一次|最近|最貴|最大|最多|最高|哪一?天|哪一?[類項種筆次]?|多久|買了?|吃了?|喝了?|請問|幫我|給我|看|查|一下|想知道|可以|告訴|統計|趨勢|走勢|變化|比較|相比|多還是少|增加|減少|結餘|我|你|在|的|了|呢|嗎|啊|吧|那|有|是|跟|和|與|比|都|把|會|要|去|筆|次|杯|上|過|個|就|還|真|呀|喔|用|能|到|沒|做/g,
  cats: { food: /吃|餐|伙食|食物|喝/, move: /交通|通勤|車錢|車費/, shop: /購物|買東西|逛街/, home: /居家|家裡|家用/, fun: /娛樂|玩/, health: /健康|醫療|看病/, sub: /訂閱/ },
  del: /刪掉|刪除|刪了|移除|(?:取消|不要).*(?:剛|上一筆|那筆|這筆)/, fix: /改成|改為|改到|應該是|其實是|更正(?:為|成)?|不是.*?[,，、\s]?是/, recent: /剛剛|剛才|上一筆|最後一筆|那筆|這筆|那一筆|這一筆/, goal: /存到|多久.*存|存.*(?:多久|幾個月)/, and: /[、，；;\n]|,(?!\d)|還有|和(?=\D*\d)|跟(?=\D*\d)/,
};
const Brain = (() => {
  const A = raw => LEX?.ask && !(LANG !== 'ja' && LANG !== 'zh-Hans' && /[\u4e00-\u9fff]/.test(raw)) ? LEX.ask : ZH_ASK, W = () => ({ ...ZH_LEX.words, ...LEX?.words });
  const nx = s => norm(s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248))), blank = (s, i, n) => s.slice(0, i) + ' '.repeat(n) + s.slice(i + n), int = w => /^\d+$/.test(w) ? +w : w.length === 2 && w[0] === '十' ? 10 + (W()[w[1]] || 0) : W()[w] || 0;
  // 「一百二」「三千五」這種念法；「六十」「十五」「五塊錢」只在後面是單位、標點或句尾時才算金額（五十嵐、三十天不算）
  const tens = s => s.replace(new RegExp(`(?<![${ZN}十百千萬万第雙双初每])(?:[${ZN}两]?十[${ZN}]?(?=\\s*(?:[塊块元圓圆円，,、。]|$)|\\s)|[${ZN}两](?=[塊块]錢|[塊块]钱|元|[塊块](?:[\\s，,、。]|$)))`, 'g'), w => { const v = c => c === '两' ? 2 : ZH_LEX.words[c], i = w.indexOf('十'); return String(i < 0 ? v(w) : (i ? v(w[0]) : 1) * 10 + (w[i + 1] ? v(w[i + 1]) : 0)); });
  const spoken = s => tens(s.replace(new RegExp(`([${ZN}]?)十([${ZN}]?)(?=萬)`, 'g'), (_, a, b) => (a ? ZH_LEX.words[a] : 1) * 10 + (b ? ZH_LEX.words[b] : 0)).replace(new RegExp(`[${ZN}](?:[萬千百][零]?[${ZN}]?)+(?:十[${ZN}]?)?(?![個人月天])`, 'g'), w => { const v = { 零: 0 }; [...ZN].forEach(c => v[c] = ZH_LEX.words[c]); let t = 0, sec = 0, d = 0, u = 1; for (const c of w) { if (c in v) d = v[c]; else { const k = { 十: 10, 百: 100, 千: 1e3, 萬: 1e4 }[c]; if (k === 1e4) { t += (sec + d) * k; sec = 0; } else sec += (d || 1) * k; d = 0; u = k; } } return String(t + sec + (d ? /零.$/.test(w) || u === 10 ? d : d * u / 10 : 0)); }));
  const monday = d => dayAdd(d, -((new Date(d + 'T12:00').getDay() + 6) % 7)), endOf = m => m + '-' + pad(Stat.days(m).n), min = (a, b) => a < b ? a : b;
  const month = (m, k = 'm') => ({ k: 'm', m, from: m + '-01', to: min(endOf(m), today()), name: m === ym(new Date()) ? $t`這個月` : m === addMonths(ym(new Date()), -1) ? $t`上個月` : m.slice(0, 4) === today().slice(0, 4) ? moName(+m.slice(5)) : ymName(m) });
  const oneDay = d => ({ k: 'd', from: d, to: d, name: ({ 0: $t`今天`, 1: $t`昨天`, 2: $t`前天` })[dayDiff(d, today())] || md(d) });
  function period(k, n) {
    const t = today(), now = t.slice(0, 7), i = +k.slice(1) || 0;
    if (k[0] === 'd') return oneDay(daysAgo(i));
    if (k[0] === 'w') { const a = dayAdd(monday(t), -7 * i); return { k: 'w', from: a, to: min(dayAdd(a, 6), t), name: [$t`這週`, $t`上週`, $t`上上週`][i] }; }
    if (k === 'mo') { if (!(n >= 1 && n <= 12)) return null; let m = `${t.slice(0, 4)}-${pad(n)}`; if (m > now) m = addMonths(m, -12); return month(m); }
    if (k[0] === 'm') return month(addMonths(now, -i));
    if (k[0] === 'y') { const y = String(t.slice(0, 4) - i); return { k: 'y', y, from: y + '-01-01', to: min(y + '-12-31', t), name: i === 0 ? $t`今年` : i === 1 ? $t`去年` : yName(y) }; }
    if (k === 'all') return { k: 'all', from: Stat.first() + '-01', to: t, name: $t`開始記帳以來` };
    n = i || n; if (!(n > 0)) return null;
    if (k[0] === 'D') return { k: 'D', n, from: daysAgo(n - 1), to: t, name: $t`最近 ${n} 天` };
    if (k[0] === 'W') return { k: 'W', n, from: daysAgo(n * 7 - 1), to: t, name: $t`最近 ${n} 週` };
    return { k: 'M', n, from: addMonths(now, 1 - n) + '-01', to: t, name: $t`最近 ${n} 個月` };
  }
  // 句子裡的某一天：12/20、5 號、上週五。回傳認到的日期和拿掉日期後的句子
  const dayRe = () => LANG === 'zh-Hant' || LANG === 'zh-Hans' ? null : WEEKDAY.map(w => norm(w).replace(/曜日$/, '曜日?'));
  function dateIn(raw) {
    const L = A(raw), t = nx(raw), y = +today().slice(0, 4); let m;
    for (const re of L.date) if (m = t.match(re)) { const g = m.groups, mo = g.m ? +g.m : g.mn ? L.mon3.split(' ').indexOf(g.mn) + 1 : +today().slice(5, 7), d = +g.d; if (mo < 1 || mo > 12 || d < 1 || d > new Date(y, mo, 0).getDate()) continue; let q = `${y}-${pad(mo)}-${pad(d)}`; if (!g.m && !g.mn && q > today()) q = dueDate(addMonths(q.slice(0, 7), -1), d); else if (dayDiff(today(), q) > 60) q = (y - 1) + q.slice(4); return { date: q, rest: blank(raw, m.index, m[0].length) }; }
    let w = -1, last; if (L === ZH_ASK) { if (m = t.match(L.week)) { w = '日一二三四五六'.indexOf(m.groups.w === '天' ? '日' : m.groups.w); last = m.groups.last; } }
    else dayRe()?.some((n, i) => (m = t.match(new RegExp((L.lastw ? `(?<last>${L.lastw})?` : '') + n + (L.lastwAfter ? `(?<after>${L.lastwAfter})?` : '')))) && (w = i, last = m.groups?.last || m.groups?.after, true));
    if (w < 0) return null; const cur = new Date().getDay(), back = (cur - w + 7) % 7; let q = daysAgo(back); if (last) { q = dayAdd(dayAdd(monday(today()), -7), (w + 6) % 7); } return { date: q, rest: blank(raw, m.index, m[0].length) };
  }
  function when(raw) {
    const L = A(raw), t = nx(raw), D = dateIn(raw); let m;
    if (D) return { P: oneDay(D.date), rest: D.rest, num: true };
    for (const [re, k] of L.when) if (m = t.match(re)) { const P = period(k, (m.groups?.n || m.groups?.n2) && int(m.groups.n || m.groups.n2)); if (P) return { P, rest: blank(raw, m.index, m[0].length), num: /\d/.test(m[0]) }; }
    const M = L.months; if (M) for (let i = 0; i < 12; i++) if (m = t.match(new RegExp(M[i]))) return { P: period('mo', i + 1), rest: blank(raw, m.index, m[0].length) };
    return { P: null, rest: raw };
  }
  /* ---------- 對象：項目、類別、備註裡的字 ---------- */
  const label = T => !T ? '' : T.note ? T.note : T.item ? ITEMS[T.item].n : T.cat ? CATS[T.cat].n : '';
  const hit = T => T?.note ? (q => x => nx(x.note || '').includes(q))(nx(T.note)) : T?.item ? x => itemOf(x).k === T.item : T?.cat ? x => x.cat === T.cat : () => true;
  const iconOf = T => { if (!T) return 'pay'; if (T.item) return T.item; if (T.cat) return T.cat; const x = st().tx.findLast(hit(T)); return x ? itemOf(x).k : 'other'; };
  const name1 = s => nx(s).replace(/\s+/g, ' ').trim(), cjk = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/, has = (t, w) => w.length > (cjk.test(w) ? 1 : 2) && (cjk.test(w) ? t.includes(w) : new RegExp(`(?<![\\p{L}\\d])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?(?![\\p{L}\\d])`, 'u').test(t));
  function topics(rest) {
    const L = A(rest), t = name1(rest), seen = st().tx, out = []; let left = t.replace(L.stop, ' ').replace(/[?？!！。.,，、¿¡:：「」"'“”]/g, ' ').replace(/\d+/g, ' ').replace(/\s+/g, ' ').trim();
    const put = T => { if (!out.some(q => label(q) === label(T))) out.push(T); };
    let t0 = t; for (const i of Mine.all().sort((a, b) => b.n.length - a.n.length)) { const n = name1(i.n); if (has(t0, n)) { put({ item: i.k }); t0 = t0.replace(n, ' '); } } // 自訂的先認，認過的字不再當成內建項目
    for (const i of Object.values(ITEMS)) if (!i.my && (i.k !== i.cat || i.cat === 'sub')) { if (has(t0, name1(i.n))) put(i.cat === i.k ? { cat: i.k } : { item: i.k }); }
    for (const k in CATS) if (k !== 'other' && has(t0, name1(CATS[k].n))) put({ cat: k });
    if (out.length === 1) { const more = name1(rest).replace(name1(label(out[0])), ' ').replace(L.stop, ' ').trim(), k = more && Object.keys(CATS).map(k => matchItem(more, k)).find(i => i && ITEMS[i].k !== ITEMS[i].cat); if (k) put({ item: k }); }
    if (out.length) return { T: out[0], T2: out[1], left: '' };
    const names = [...new Set([...st().subs.map(b => b.name), ...seen.map(x => x.note || '')])].filter(n => has(t, name1(n))).sort((a, b) => b.length - a.length); if (names[0]) return { T: { note: names[0] }, left: '' };
    if (left.length > (cjk.test(left) ? 1 : 2) && seen.some(x => nx(x.note || '').includes(left))) { const i = nx(rest).indexOf(left); return { T: { note: i < 0 ? left : rest.slice(i, i + left.length) }, left: '' }; }
    if (left) for (const k of Object.keys(CATS)) { const i = matchItem(left, k); if (i && ITEMS[i].k !== k) return { T: { item: i }, left: '' }; }
    for (const k in L.cats) if (L.cats[k].test(t)) return { T: { cat: k }, left: '' };
    return { T: null, left };
  }
  let ctx = null; const fresh = () => ctx && Date.now() - ctx.at < 6e5 ? ctx : null, remember = o => { ctx = { ...fresh(), ...o, at: Date.now() }; };
  // 一句話 → 查什麼。沒說的部分從上一句補
  function look(raw) {
    const L = A(raw), t = nx(raw).trim(); let { P, rest, num } = when(raw), P2 = null; const k0 = P && L.kind.find(([, re]) => re.test(t))?.[0]; if (k0 === 'cmp' || k0 === 'why') { const w = when(rest); if (w.P) { P2 = w.P; rest = w.rest; if (P2.from > P.from) [P, P2] = [P2, P]; if (k0 === 'why') P2 = null; } else if (k0 === 'why') ; else if (/^[mwyd]$/.test(P.k) && P.to < today() && !/^d$/.test(P.k) && before(period(P.k + '0'))?.from === P.from) P = period(P.k + '0'); }
    const c = fresh()?.q, then = L.then.test(t), kind = L.kind.find(([, re]) => re.test(nx(rest)))?.[0], { T, T2, left } = topics(rest), earn = (LEX?.earn && L !== ZH_ASK ? LEX : ZH_LEX).earn.test(nx(rest));
    if (!kind && !P && !T && !(then && c)) return null;
    const q = { kind, P, P2, T, T2, earn: earn || T?.item && ITEMS[T.item].cat === 'income' || T?.cat === 'income', left: earn ? '' : left, num, rest, given: { kind: !!kind, P: !!P, T: !!T } };
    if (c && (then || !kind || !P && !T && !earn && !['sum', 'rank', 'fore', 'left'].includes(kind))) { q.follow = true; if (!kind || then && kind === 'sum') q.kind = c.kind; if (!P && kind !== 'last') q.P = c.back || c.P; if (!T && !L.all.test(t) && !left) { q.T = c.T; q.earn ||= c.earn; } if (T && !earn) q.earn = q.earn && ITEMS[T.item]?.cat === 'income'; }
    q.kind ||= 'sum'; if (q.kind === 'last' && !P && c) q.back = c.back || c.P; if (['cmp', 'why', 'fore'].includes(q.kind) && q.T2 && q.kind !== 'cmp') q.T2 = null;
    q.P ||= q.kind === 'last' ? period('all') : q.kind === 'trend' ? period('M6') : period('m0'); q.unit = L.perDay.test(t) ? 'day' : L.perMon.test(t) ? 'mon' : ''; return q;
  }
  /* ---------- 計算 ---------- */
  const pick = (q, P = q.P, T = q.T) => { const f = hit(T); return st().tx.filter(x => x.date >= P.from && x.date <= P.to && (q.earn ? x.amt > 0 : x.amt < 0) && f(x)); }, sum = L => Stat.add(L);
  // 同樣長度的前一段。還沒過完的，只比到同一天
  function before(P) {
    if (P.k === 'm') { const m = addMonths(P.m, -1), full = P.to < endOf(P.m); return { ...month(m), to: full ? min(m + P.to.slice(7), endOf(m)) : endOf(m), part: full }; }
    if (P.k === 'w') { const a = dayAdd(P.from, -7), n = dayDiff(P.from, P.to); return { k: 'w', from: a, to: dayAdd(a, n), part: n < 6, name: P.name === $t`這週` ? $t`上週` : $t`前一週` }; }
    if (P.k === 'y') { const y = String(P.y - 1), part = P.to < P.y + '-12-31'; return { k: 'y', y, from: y + '-01-01', to: part ? y + P.to.slice(4) : y + '-12-31', part, name: Stat.now(P.y) ? $t`去年` : yName(y) }; }
    if (P.k === 'all') return null; const n = dayDiff(P.from, P.to) + 1; return P.k === 'd' ? oneDay(dayAdd(P.from, -1)) : { k: P.k, from: dayAdd(P.from, -n), to: dayAdd(P.from, -1), name: $t`再往前 ${n} 天` };
  }
  // 圖上的一根根柱子：一天看前後 7 天、一週看 6 週、一個月看 6 個月；一段期間就切成小段
  function series(q, val = sum) {
    const P = q.P, B = [], add = (n, p, on = true) => B.push({ n, on, name: p.name, v: val(pick(q, p)), from: p.from, to: p.to }), wk = a => ({ from: a, to: min(dayAdd(a, 6), today()), name: `${md(a)}–${md(dayAdd(a, 6))}` });
    if (P.k === 'd') for (let i = 6; i >= 0; i--) { const d = dayAdd(P.from, -i); add(WEEKSHORT[new Date(d + 'T12:00').getDay()], { ...oneDay(d) }, !i); }
    else if (P.k === 'w') for (let i = 5; i >= 0; i--) { const a = dayAdd(P.from, -7 * i); add(md(a), wk(a), !i); }
    else if (P.k === 'm') for (let i = 5; i >= 0; i--) { const m = addMonths(P.m, -i); add(moName(+m.slice(5)), month(m), !i); }
    else if (P.k === 'D' && P.n <= 14) for (let d = P.from; d <= P.to; d = dayAdd(d, 1)) add(String(+d.slice(8)), oneDay(d));
    else if (P.k === 'W' || P.k === 'D' && P.n <= 70) for (let a = P.from; a <= P.to; a = dayAdd(a, 7)) add(md(a), wk(a));
    else { const a = P.from.slice(0, 7); let m = P.to.slice(0, 7); const M = []; while (m >= a && M.length < 12) { M.unshift(m); m = addMonths(m, -1); } for (const x of M) add(M.length > 7 ? String(+x.slice(5)) : moName(+x.slice(5)), { ...month(x), from: x + '-01' < P.from ? P.from : x + '-01' }); }
    return B;
  }
  const perWhat = (q, L) => { const f = Stat.begin(), a = q.P.from < f ? f : q.P.from, d = Math.max(1, dayDiff(a, q.P.to) + 1); return q.unit === 'mon' ? sum(L) / Math.max(1, new Set(Array.from({ length: d }, (_, i) => dayAdd(a, i).slice(0, 7))).size) : sum(L) / d; };
  const colorOf = q => q.earn ? IN : q.T ? ITEMS[iconOf(q.T)].c : OUT;
  return { A, look, when, dateIn, topics, period, before, series, pick, sum, label, hit, iconOf, colorOf, perWhat, spoken, remember, fresh, nx, get ctx() { return fresh(); }, set ctx(v) { ctx = v; } };
})();

/* ---------- 答案：文字、數字，加一張看得懂的小圖 ---------- */
const END = ZH || LANG === 'ja' ? '。' : '.', pctOf = (a, b) => Math.max(1, Math.round(a / b * 100));
function solve(q) {
  const { P, T, kind } = q, B = Brain, c = st().cur, L = B.pick(q), v = B.sum(L), w = T?.note ? $t`「${T.note}」` : B.label(T), w2 = w || (q.earn ? $t`收入` : $t`支出`), n = P.name, $ = x => money(fix(x, c)), whole_ = x => money(whole(x)), sorted = [...L].sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt)), pre = q.P2 || B.before(P), old = pre && pre.to >= Stat.first() + '-01' ? B.sum(B.pick(q, pre)) : 0;
  const head = { k: q.earn && !T ? 'income' : B.iconOf(T), title: (B.label(T) || (q.earn ? $t`收入` : $t`支出`)) + DOT + n, c: B.colorOf(q) }, bars = val => ({ type: 'bars', B: B.series(q, val), c: head.c });
  const same = pre?.part ? $t`${pre.name}同期` : pre?.name, vs = !old || !v ? null : Math.abs(v - old) < old * .02 ? { s: $t`跟${same}差不多` } : v > old ? { s: $t`比${same}多 ${$(v - old)}`, up: !q.earn } : { s: $t`比${same}少 ${$(old - v)}`, dn: !q.earn };
  const none = !L.length, miss = q.left && !T ? `${$t`沒找到「${q.left}」的紀錄，先給你看全部的。`}\n` : '';
  if (kind === 'fore') { const m = today().slice(0, 7), f = Stat.forecast(m); if (!f) return { v: Stat.out(m), t: $t`這個月花了 ${$(Stat.out(m))}。才剛開始記，記滿 7 天後我就能估月底會花多少。` }; const end = Stat.coming(Math.max(1, f.left)).line.at(-1), out = Stat.out(m), lm = Stat.out(addMonths(m, -1)), R = [[$t`已經花的`, out, OUT], [$t`照這樣到月底`, Math.max(out, f.out), '#ffb08f'], ...(lm ? [[$t`上個月`, lm, REST]] : [])]; return { v: Math.max(out, f.out), t: $t`照目前的速度，這個月大約會花 ${whole_(Math.max(out, f.out))}，月底帳戶大約剩 ${whole_(end)}。`, card: { k: 'pay', title: $t`支出` + DOT + $t`這個月`, c: OUT, big: whole_(Math.max(out, f.out)), fig: { type: 'pair', R } }, face: end < 0 && 'sad' }; }
  if (kind === 'left') { const a = B.sum(B.pick({ ...q, T: null, earn: true })), b = B.sum(B.pick({ ...q, T: null, earn: false })), d = fix(a - b, c); return { v: d, t: d >= 0 ? $t`${n}收入 ${$(a)}，支出 ${$(b)}，留下 ${$(d)}。` : $t`${n}收入 ${$(a)}，支出 ${$(b)}，超出 ${$(-d)}。`, card: { k: 'pocket', title: (d >= 0 ? $t`留下` : $t`不夠`) + DOT + n, c: '#e8aa47', big: $(Math.abs(d)), fig: { type: 'pair', R: [[$t`收入`, a, IN], [$t`支出`, b, OUT]] } }, face: d < 0 && 'sad' }; }
  if (kind === 'cmp' && q.T2) { const R = [T, q.T2].map(z => [B.label(z), B.sum(B.pick(q, P, z)), ITEMS[B.iconOf(z)].c, B.iconOf(z)]).sort((a, b) => b[1] - a[1]); return { v: R[0][1] - R[1][1], t: R[0][1] === R[1][1] ? $t`${n}${R[0][0]}和${R[1][0]}花得一樣多。` : $t`${n}${R[0][0]}花得比較多，多了 ${$(R[0][1] - R[1][1])}。`, card: { k: R[0][3], title: R[0][0] + DOT + n, c: R[0][2], big: $(R[0][1]), fig: { type: 'pair', R } } }; }
  if (kind === 'last') { const x = [...L].sort(byDate)[0]; if (!x) return { v: null, t: $t`還沒有${w2}的紀錄。` }; const d = dayDiff(x.date, today()), D = [...new Set(L.map(z => z.date))].sort(), gap = D.length > 2 ? Math.round(dayDiff(D[0], D.at(-1)) / (D.length - 1)) : 0; return { v: d, t: $t`上次${w2}是 ${dayName(x.date)}${d > 2 ? $t`（${d} 天前）` : ''}，${$(Math.abs(x.amt))}。${gap > 1 ? `\n${$t`平常大約 ${gap} 天一次。`}` : ''}`, card: { ...head, title: (B.label(T) || $t`支出`) + DOT + $t`上次`, big: d ? $t`${d} 天前` : $t`今天`, fig: { type: 'bars', B: B.series({ ...q, P: B.period('M6') }, z => z.length), c: head.c, f: z => $t`${z} 次` } }, x }; }
  if (none && kind !== 'trend' && !(kind === 'cmp' && old)) { const x = T && st().tx.filter(z => z.date <= today() && B.hit(T)(z)).sort(byDate)[0]; return { v: 0, t: miss + (w ? $t`${n}沒有${w}的紀錄。` : q.earn ? $t`${n}沒有收入。` : $t`${n}沒有支出。`) + (x ? `\n${$t`上次是 ${dayName(x.date)}，${$(Math.abs(x.amt))}。`}` : '') }; }
  if (kind === 'why') {
    if (T) return { v, t: vs ? `${$t`${n}在${w}上花了 ${$(v)}。`}\n${vs.s}${END}${GAP}${$t`最大的幾筆在這裡。`}` : `${$t`${n}在${w}上花了 ${$(v)}。`}\n${$t`最大的幾筆在這裡。`}`, card: { ...head, big: $(v), vs, fig: { type: 'share', L: sorted.slice(0, 3), v } } };
    const d = P.k === 'm' && Stat.diff(P.m), R = d ? d.D.map(z => [z.k, z.v, z.a]) : pre ? Object.keys(CATS).filter(k => k !== 'income').map(k => [k, B.sum(B.pick(q, P, { cat: k })), B.sum(B.pick(q, pre, { cat: k }))]) : [], sumD = R.reduce((a, r) => a + r[1] - r[2], 0), up = sumD > 0, R2 = R.map(r => [...r, r[1] - r[2]]).filter(r => r[3]).sort((a, b) => up ? b[3] - a[3] : a[3] - b[3]), top = R2[0]; if (!top || Math.abs(sumD) < v * .02) return { v: sumD, t: $t`${n}花了 ${$(v)}，跟平常差不多。`, card: { ...head, big: $(v), fig: bars() } };
    const big = B.pick(q, P, { cat: top[0] }).sort((a, b) => a.amt - b.amt)[0]; return { v: sumD, t: (up ? $t`${n}比平常多花 ${$(sumD)}，主要是${CATS[top[0]].n}多了 ${$(top[3])}。` : $t`${n}比平常少花 ${$(-sumD)}，主要是${CATS[top[0]].n}少了 ${$(-top[3])}。`) + (up && big ? `\n${$t`裡面最大的一筆是「${nameText(big)}」${$(-big.amt)}。`}` : ''), card: { ...head, title: $t`跟平常比` + DOT + n, big: (up ? '+' : '−') + $(Math.abs(sumD)), fig: { type: 'diff', R: R2.sort((a, b) => Math.abs(b[3]) - Math.abs(a[3])).slice(0, 4) } } }; }
  if (kind === 'cmp') { const t = !old ? $t`${n}花了 ${$(v)}，前面沒有紀錄可以比。` : v === old ? $t`${n}和${same}一樣，都是 ${$(v)}。` : v > old ? $t`${n}${w2} ${$(v)}，比${same}多 ${$(v - old)}（${pctOf(v - old, old)}%）。` : $t`${n}${w2} ${$(v)}，比${same}少 ${$(old - v)}（${pctOf(old - v, old)}%）。`; return { v: v - old, t, card: { ...head, big: $(v), vs, fig: old ? { type: 'pair', R: [[n, v, head.c], [same, old, REST]] } : bars() } }; }
  if (kind === 'big') { const x = sorted[0]; return { v: Math.abs(x.amt), t: $t`${n}${w2}最大一筆是「${nameText(x)}」${$(Math.abs(x.amt))}，${dayName(x.date)}。`, card: { ...head, big: $(Math.abs(x.amt)), fig: { type: 'share', L: sorted.slice(0, 3), v } } }; }
  if (kind === 'cnt') { const g = Math.max(1, dayDiff(P.from < Stat.begin() ? Stat.begin() : P.from, P.to) + 1) / L.length; return { v: L.length, t: $t`${n}${w2}一共 ${L.length} 次，${$(v)}。${g >= 1.5 ? `\n${$t`平均 ${Math.round(g)} 天一次。`}` : ''}`, card: { ...head, big: $t`${L.length} 次`, fig: { ...bars(z => z.length), f: z => $t`${z} 次` } } }; }
  if (kind === 'avg') { const a = q.unit ? B.perWhat(q, L) : T ? v / L.length : B.perWhat(q, L), t = q.unit === 'mon' ? $t`${n}${w2}平均一個月 ${whole_(a)}。` : q.unit === 'day' || !T ? $t`${n}${w2}平均一天 ${whole_(a)}。` : $t`${n}${w2}平均一次 ${whole_(a)}，共 ${L.length} 次。`; return { v: a, t, card: { ...head, title: $t`平均` + DOT + head.title, big: whole_(a), fig: q.unit || !T ? bars() : { type: 'bars', B: B.series(q, z => z.length ? B.sum(z) / z.length : 0), c: head.c } } }; }
  if (kind === 'day') { const D = {}; for (const x of L) if (!Stat.fixed(x) || T) D[x.date] = (D[x.date] || 0) + Math.abs(x.amt); const E = Object.entries(D).sort((a, b) => b[1] - a[1]); if (!E.length) return { v: 0, t: $t`${n}沒有支出。` }; const [d, m] = E[0], X = B.pick(q, B.period('m0') && { from: d, to: d }).sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt)).slice(0, 3); return { v: m, t: $t`${n}花最多的是 ${md(d)}（${WEEKSHORT[new Date(d + 'T12:00').getDay()]}），一共 ${$(m)}。${T ? '' : `\n${$t`不含房租這類固定支出。`}`}`, card: { ...head, title: md(d), big: $(m), fig: { type: 'share', L: X.filter(x => T || !Stat.fixed(x)), v: m } }, day: d }; }
  if (kind === 'list') return { v: L.length, t: miss + $t`${n}${w2}有 ${L.length} 筆，一共 ${$(v)}。`, card: { ...head, big: $(v), fig: { type: 'tx', L: [...L].sort(byDate).slice(0, 5), n: L.length } } };
  if (kind === 'rank') { const G = {}; for (const x of L) { const k = q.earn || T?.cat ? itemOf(x).k : x.cat; G[k] = (G[k] || 0) + Math.abs(x.amt); } const R = Object.entries(G).sort((a, b) => b[1] - a[1]), nm = k => q.earn || T?.cat ? ITEMS[k].n : CATS[k].n; return { v: R[0][1], t: q.earn ? $t`${n}收入最多的是${nm(R[0][0])}，${$(R[0][1])}，占 ${pctOf(R[0][1], v)}%。` : $t`${n}花最多的是${nm(R[0][0])}，${$(R[0][1])}，占 ${pctOf(R[0][1], v)}%。`, card: { ...head, big: $(v), fig: { type: 'rank', R: R.slice(0, 5).map(([k, z]) => [k, nm(k), z]), v } }, top: R[0][0] }; }
  if (kind === 'trend') { const S = B.series(q).filter(b => b.v || L.length), a = S.at(0)?.v || 0, z = S.at(-2)?.v || 0, mx = S.reduce((p, b) => b.v > p.v ? b : p, S[0] || { v: 0 }); return { v, t: $t`${n}${w2}一共 ${$(v)}，最高的是 ${mx.name}，${$(mx.v)}。`, card: { ...head, big: $(v), fig: { type: 'bars', B: S, c: head.c } } }; }
  return { v, t: miss + (q.earn ? w && T?.item !== 'income' && T?.cat !== 'income' ? $t`${n}${w}收入 ${$(v)}。` : $t`${n}收入 ${$(v)}。` : w ? $t`${n}在${w}上花了 ${$(v)}。` : $t`${n}一共花了 ${$(v)}。`), card: { ...head, big: $(v), vs, fig: bars() } };
}
// 一整排小柱子，放在文字旁邊：最後一根是現在
const spark = (V, c, label = '') => { const m = Math.max(...V, 1e-9); return `<span class="spk" style="--k:${c}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${V.map(v => `<i style="height:${v ? Math.max(12, v / m * 100) : 5}%"></i>`).join('')}</span>`; };
const half = (f, n = 6) => { const now = ym(new Date()); return Array.from({ length: n }, (_, i) => { const m = addMonths(now, i + 1 - n); return Stat.add(st().tx.filter(x => x.date.startsWith(m) && x.date <= today() && f(x))); }); };
const pairRows = R => { const m = Math.max(...R.map(r => r[1]), 1e-9); return `<div class="prs">${R.map(([n, v, c]) => `<div><span>${esc(n)}</span><u style="--w:${v ? Math.max(3, v / m * 100) : 0}%;--k:${c}"></u><b>${money(fix(v, st().cur))}</b></div>`).join('')}</div>`; };
// 用掉多少的長條，直線是今天在這個月的位置
const meter = (used, time, c = '#ffb648', name = '') => `<div class="mtr" role="img" aria-label="${name}"><u style="--w:${Math.max(2, Math.min(100, used))}%;--k:${used > 100 ? '#cf3f2a' : c}"></u>${time === undefined ? '' : `<s style="left:${Math.min(98, time)}%"></s>`}</div>`;
function figure(g) {
  if (g.type === 'bars') { const m = Math.max(...g.B.map(b => b.v), 1e-9), cur = g.B.some(b => !b.on), f = g.f || (v => short(fix(v, st().cur))); return `<div class="asb ${g.B.length > 8 ? 'thin' : ''}" style="--k:${g.c};--n:${g.B.length}">${g.B.map((b, i) => `<button type="button" data-i="${i}" class="${b.on ? 'on' : ''}" aria-label="${b.name} ${g.f ? g.f(b.v) : money(fix(b.v, st().cur))}"><em>${b.v && g.B.length <= 8 && (cur ? b.on : true) ? f(b.v) : ''}</em><u style="height:${b.v ? Math.max(4, b.v / m * 90).toFixed(1) : 2}px;--i:${i}"></u><b>${b.n}</b></button>`).join('')}</div>`; }
  if (g.type === 'pair') return pairRows(g.R);
  if (g.type === 'diff') { const m = Math.max(...g.R.map(r => Math.abs(r[3]))); return `<div class="df">${g.R.map(([k, v, a, d]) => `<button type="button" data-ask="${k}" style="--w:${Math.max(3, Math.abs(d) / m * 100)}%">${tile(k)}<span><b>${CATS[k].n}</b><strong class="${d > 0 ? 'no' : 'ok'}">${d > 0 ? $t`多 ${money(fix(d, st().cur))}` : $t`少 ${money(fix(-d, st().cur))}`}</strong><u class="${d > 0 ? 'up' : 'dn'}"></u></span></button>`).join('')}</div>`; }
  if (g.type === 'rank') return `<div class="bars2 anim">${g.R.map(([k, n, v], i) => `<button type="button" class="bar" data-ask="${k}" style="--k:${ITEMS[k].c};--w:${Math.max(2, v / g.R[0][2] * 100)}%;--i:${i}">${tile(k)}<span><b>${n}<small>${pctOf(v, g.v)}%</small></b><strong>${money(fix(v, st().cur))}</strong><u></u></span></button>`).join('')}</div>`;
  if (g.type === 'share') return `<div class="bars2 anim">${g.L.map((x, i) => `<button type="button" class="bar" data-tx="${x.id}" style="--k:${itemOf(x).c};--w:${Math.max(2, Math.abs(x.amt / g.L[0].amt) * 100)}%;--i:${i}">${txIcon(x)}<span><b>${nameHtml(x)}<small>${md(x.date)}</small></b><strong>${money(Math.abs(x.amt))}</strong><u></u></span></button>`).join('')}</div>`;
  return g.L.map(x => txRow(x)).join('') + (g.n > g.L.length ? `<button type="button" class="lnk" data-all>${$t`看全部 ${g.n} 筆`}</button>` : '');
}

/* ---------- 對話 ---------- */
const airy = t => ZH ? t.replace(/([\u4e00-\u9fff])(?=[A-Za-z\d])/g, '$1 ').replace(/([A-Za-z\d%])(?=[\u4e00-\u9fff])/g, '$1 ') : t; // 中文和英數字之間留一點空
const askCard = r => { const k = r.card, c = el('div', 'card ask', `<div class="ah"><span class="tile">${art(k.k)}</span><div><small>${esc(k.title)}</small><strong></strong></div>${k.vs ? `<em class="${k.vs.up ? 'no' : k.vs.dn ? 'ok' : ''}">${airy(k.vs.s)}</em>` : ''}</div>${k.fig ? figure(k.fig) : k.html || ''}`), big = c.querySelector('strong'), cap = c.querySelector('small'), g = k.fig;
  roll(big, k.big ?? ''); if (g?.type === 'bars') { const B = [...c.querySelectorAll('.asb button')]; B.forEach((b, i) => b.onclick = () => { const on = b.ariaPressed === 'true'; B.forEach(z => z.ariaPressed = false); if (on) { cap.textContent = k.title; return roll(big, k.big); } b.ariaPressed = true; cap.textContent = g.B[i].name; roll(big, g.f ? g.f(g.B[i].v) : money(fix(g.B[i].v, st().cur))); }); }
  wireTx(c); c.querySelectorAll('[data-ask]').forEach(b => b.onclick = () => { const k = b.dataset.ask, i = ITEMS[k] && !CATS[k]; ask($t`${(i ? ITEMS : CATS)[k].n}花了多少？`, { ...r.q, kind: 'sum', T: i ? { item: k } : { cat: k }, T2: null, P2: null, left: '', unit: '' }); }); const all = c.querySelector('[data-all]'); if (all) all.onclick = () => { findSheet(true); const i = $('#fq'); if (r.find) { i.value = r.find; i.oninput(); } }; return c; };
// 接著可以問的，跳過剛問過的
function nextAsk(q) {
  const T = !!q.T || q.earn, L = T ? [['m1', $t`那上個月呢？`], ['avg', $t`平均一次多少？`], ['cnt', $t`幾次？`], ['big', $t`最貴的是哪一筆？`], ['last', $t`上次是什麼時候？`], ['list', $t`列出明細`]] : [['why', $t`為什麼？`], ['cmp', $t`跟上個月比呢？`], ['rank', $t`哪類花最多？`], ['day', $t`哪天花最多？`], ['fore', $t`照這樣月底會剩多少？`], ['m1', $t`那上個月呢？`]];
  return L.filter(([k]) => k !== q.kind && !(k === 'm1' && (q.P.k !== 'm' || q.P.m !== ym(new Date()))) && !(k === 'cmp' && !Brain.before(q.P)) && !(k === 'fore' && !Stat.now(q.P.m || 'x'))).slice(0, 4).map(q => q[1]);
}
async function answer(q) {
  const r = solve(q); r.q = q; r.find = q.T ? Brain.label(q.T) : ''; if (r.face) Mascot.setFace(r.face, 2500); Brain.remember({ q }); await bot(airy(r.t)); if (r.card) add(askCard(r)); chips(nextAsk(q));
}
// 一句話記好幾筆
function many(raw) {
  const L = Brain.A(raw), s = raw.replace(/(\d),(?=\d{3}(?!\d))/g, '$1'), one = t => { const D = Brain.dateIn(t), o = parse(D ? D.rest : t); if (D) { o.date = D.date; o.day = dayName(D.date); } const N = !D && Brain.when(t); return o.intent === 'log' && o.amt > 0 && !(N.num && !parse(N.rest).amt) ? o : null; }, tryAll = P => { const O = P.map(p => p.trim()).filter(Boolean).map(one); return O.length > 1 && O.every(Boolean) ? O : null; };
  // 照「字＋數字」切；每一段都要認得是什麼才算，「iPhone 15 手機殼 300」不能切
  const byNum = s => { if (!cjkText(s)) return null; const M = [...s.matchAll(/[^\d\s]\D*?\d+(?:\.\d+)?\s*(?:元|塊錢?|塊|块钱?|块|圓|円|원)?/g)].map(m => m[0]); if (M.length < 2 || M.join('').replace(/\s/g, '') !== s.replace(/\s/g, '')) return null; const O = tryAll(M); return O && !O.some(o => o.item === o.cat) ? M : null; };
  // 先照標點切，切出來的每一段再看裡面是不是還有好幾筆（語音常常有的地方有逗號、有的沒有）
  const P = s.split(new RegExp(L.and.source.replace(/\((?!\?)/g, '(?:') + '|[。!！]|\\.(?=\\s|$)', 'gi')).flatMap(p => byNum(p) || [p]); let O = tryAll(P); if (!O) { const M = byNum(s); if (M) O = tryAll(M); }
  if (O) { let d; for (const o of O) { if (o.day) d = o; else if (d) { o.date = d.date; o.day = d.day; } } } return O;
}
const cjkText = s => /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(s);
// 拆出來的看起來怪怪的：備註裡還有數字、備註太長，或把「總共 500」也當成一筆
const oddMany = (O, raw) => O.some(o => /\d/.test(o.note || '') || (o.note || '').length > (cjkText(o.note || '') ? 12 : 36) || o.item === 'other' && !Brain.nx(o.note || '').replace(/總共|一共|合計|total|合計|全部で|총|en total/gi, '').trim() && /總共|一共|合計|total|全部で|총/i.test(Brain.nx(raw)));
async function logMany(O) {
  const undo = snapshot(), base = st().cur, X = O.map(o => { const sw = swiped(o), inc = o.cat === 'income', cur = CUR[o.cur] ? o.cur : base, v = inBase(o.amt, cur, inc); return Store.addTx({ org: cur !== base ? { cur, amt: o.amt } : undefined, amt: inc ? v : -v, cat: o.cat, item: o.item, date: o.date, ...sw, note: (o.note || ITEMS[o.item].n).slice(0, 40) }); });
  refresh(); Mascot.setFace('happy', 1500); FX.play(X.some(x => x.amt < 0) ? 'out' : 'in'); Brain.remember({ tx: X.at(-1).id }); const out = Stat.add(X.filter(x => x.amt < 0)); await bot(out ? $t`記好 ${X.length} 筆，支出一共 ${money(out)}。` : $t`記好 ${X.length} 筆了。`); const c = add(el('div', 'card', X.map(x => txRow(x)).join(''))); wireTx(c); chips([[$t`全部復原`, () => { undo(); c.style.opacity = .45; bot($t`好，都拿掉了。`); }], $t`今天花了多少？`, $t`今天還能花多少？`]);
}
// 改或刪一筆：「剛剛那筆改成 150」「刪掉昨天的午餐」
function amend(raw) {
  if (typeof Wit !== 'undefined' && !/\d/.test(raw) && Wit.way(raw)) return null; // 「怎麼刪除紀錄」是在問，不可以真的刪
  const L = Brain.A(raw), t = Brain.nx(raw), del = L.del.test(t), m = !del && t.match(L.fix), p = parse(raw); if (!del && !m || !L.recent.test(t) && (['budget', 'addsub', 'cancelsub', 'save', 'conv', 'split', 'afford'].includes(p.intent) || p.svc && del)) return null; const g = m?.groups || {}, val = g.v ?? g.v2 ?? g.v3, at = val && m.index + m[0].indexOf(val);
  const head = val ? raw.slice(0, at) : m ? raw.slice(0, m.index + m[0].length) : raw.replace(new RegExp(L.del.source, 'i'), ' '), tail = val ? raw.slice(at, at + val.length) : m ? raw.slice(m.index + m[0].length) : '', W = Brain.when(head), T = Brain.topics(W.rest).T, rec = L.recent.test(t), own = st().tx.filter(x => !x.sub && x.date <= today()), h = Brain.hit(T);
  if (m && !rec && !T && !W.P && !Brain.ctx?.tx) return null;
  let F = T || W.P ? own.filter(x => h(x) && (!W.P || x.date >= W.P.from && x.date <= W.P.to)).reverse().sort(byDate) : []; if (!F.length && (rec || !T && !W.P)) F = [own.find(x => x.id === Brain.ctx?.tx) || own.at(-1)].filter(Boolean); if (F.length > 1 && (rec || m && !W.P)) F = [F.find(x => x.id === Brain.ctx?.tx) || F[0]]; // 剛提到的那筆優先，不然就最近的一筆
  const o = tail && parse(tail), D = tail && Brain.when(tail).P, set = {}; if (o) { if (o.amt > 0 && !(D && !parse(Brain.when(tail).rest).amt)) set.amt = o; if (D?.k === 'd') set.date = D.from; const k = Mine.find(tail)?.k || Object.keys(CATS).map(c => matchItem(tail, c)).find(Boolean) || Object.values(ITEMS).find(i => Brain.nx(tail).includes(Brain.nx(i.n)))?.k; if (k) set.item = k; if (!Object.keys(set).length) return null; }
  return { del, F, set };
}
async function doAmend({ del, F, set }) {
  if (!F.length) return bot($t`找不到這筆紀錄。`); if (F.length > 1) { await bot($t`找到 ${F.length} 筆，點一下要改的那筆。`); return wireTx(add(el('div', 'card', F.slice(0, 5).map(x => txRow(x)).join('')))); }
  const x = F[0], undo = snapshot(), row = txRow(x); if (del) Store.delTx(x.id); else { if (set.amt) { const c = CUR[set.amt.cur] ? set.amt.cur : st().cur, v = inBase(set.amt.amt, c, x.amt > 0); x.amt = x.amt > 0 ? v : -v; if (c !== st().cur) x.org = { cur: c, amt: set.amt.amt }; else delete x.org; } if (set.date) x.date = set.date; if (set.item) { const old = itemOf(x).n; x.item = set.item; if (ITEMS[set.item].cat === 'income' !== x.amt > 0) x.amt = -x.amt; x.cat = ITEMS[set.item].cat; if (x.note === old || !x.note) x.note = ITEMS[set.item].n; } Store.save(); Brain.remember({ tx: x.id }); }
  refresh(); await bot(del ? $t`刪掉了。` : $t`改好了。`); const c = add(el('div', 'card', del ? row : txRow(x))); if (del) c.style.opacity = .5; else wireTx(c); chips([[$t`復原`, () => { undo(); c.style.opacity = .5; bot($t`好，改回來了。`); }], $t`今天花了多少？`]);
}
// 存到某個數字要多久：照最近三個完整月份的平均
async function goalReply(g) {
  const c = st().cur, M = Stat.full(ym(new Date()), 3), avg = M.length ? M.reduce((a, m) => a + Stat.in(m) - Stat.out(m), 0) / M.length : 0; if (!M.length) return bot($t`才剛開始記，記滿一個月後我就能算你每個月存多少。`); if (!(avg > 0)) { await bot($t`最近幾個月沒有存下錢，先看看哪裡可以少花。`); return chips([$t`怎麼省比較有感？`]); }
  const n = Math.ceil(g / avg), V = Array.from({ length: Math.min(12, n) }, (_, i) => ({ n: '', name: $t`${Math.round((i + 1) * n / Math.min(12, n))} 個月後`, v: Math.min(g, avg * Math.round((i + 1) * n / Math.min(12, n))), on: true })); await bot($t`你最近平均一個月存 ${money(whole(avg))}，存到 ${money(g)} 大約要 ${n} 個月。`); add(askCard({ card: { k: 'pocket', title: $t`存到 ${money(g)}`, c: '#e8aa47', big: $t`約 ${n} 個月`, fig: { type: 'bars', B: V, c: '#e8aa47' } } })); chips([$t`怎麼省比較有感？`]);
}
const sumText = raw => { if (LEX?.tidy) raw = LEX.tidy(raw); if (/\d\s+\d|^\s*\d+-\d+\s*$/.test(raw)) return null; const t = raw.replace(/\s/g, '').replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/[=?？]+$/, ''); if (!/^\d[\d.+\-*/()]*[+\-*/][\d.+\-*/()]*$/.test(t) || /^\d{1,2}\/\d{1,2}$/.test(t)) return null; let i = 0; const val = () => { if (t[i] === '(') { i++; const v = add_(); if (t[i++] !== ')') throw 0; return v; } const m = t.slice(i).match(/^\d+(?:\.\d+)?/); if (!m) throw 0; i += m[0].length; return +m[0]; }, mul = () => { let v = val(); while ('*/'.includes(t[i]) && t[i]) v = t[i++] === '*' ? v * val() : v / val(); return v; }, add_ = () => { let v = mul(); while ('+-'.includes(t[i]) && t[i]) v = t[i++] === '+' ? v + mul() : v - mul(); return v; }; try { const v = add_(); return i === t.length && isFinite(v) ? v : null; } catch { return null; } };
// 「捷運 30x2」是兩次 60。後面還有別的數字的（尿布 30x2 599）是在講規格，不算
const times = raw => raw.replace(/(\d+(?:\.\d+)?)\s*(元|塊|块|円|원|€)?\s*[x×✕＊*]\s*(\d{1,2})(?![\d.]|\s*\d)(?=\s*(元|塊|块|円|원|€)?)/gi, (m, a, u, b, u2) => +b && /\p{L}/u.test(raw.replace(/[x×]/gi, '')) ? Math.round(a * b * 100) / 100 + (u && !u2 ? u : '') : m);
// 決定一句話要怎麼處理。只看字，不改資料，可以單獨測試
function think(raw) {
  raw = times(raw.trim()); if (Brain.A(raw) === ZH_ASK || LANG === 'ja') raw = Brain.spoken(raw); raw = raw.replace(/(\d+(?:\.\d+)?(?:\s*[+＋]\s*\d+(?:\.\d+)?)+)/g, m => /[^\d\s+＋.]/.test(raw) ? String(Math.round(m.split(/[+＋]/).reduce((a, b) => a + +b, 0) * 100) / 100) : m);
  const sum = sumText(raw); if (sum !== null) return { do: 'calc', v: Math.round(sum * 100) / 100, raw }; const L = Brain.A(raw), t = Brain.nx(raw), O = many(raw); const S = typeof Wit !== 'undefined' && Wit.story(raw); if (S?.length > 1 && !(O?.length > S.length && !oddMany(O, raw))) return { do: 'many', O: S, sure: true }; if (O && !oddMany(O, raw)) return { do: 'many', O }; const a = O ? null : amend(raw); if (a) return { do: 'amend', a };
  if (S && !O) return { do: 'reply', o: { ...S[0], raw }, sure: true }; if (O) return { do: 'many', O };
  let o = parse(raw); if (L.goal.test(t) && o.amt && !Brain.when(raw).num) return { do: 'goal', g: o.cur && CUR[o.cur] ? inBase(o.amt, o.cur) : o.amt }; const q = Brain.look(raw), D = Brain.dateIn(raw);
  if (o.intent === 'log' && D) { const p = parse(D.rest); if (p.intent === 'log' && p.amt > 0) return { do: 'reply', o: { ...p, raw, date: D.date, day: dayName(D.date) } }; }
  if (q) { const own = o.intent === 'log' && (!o.amt || q.num && !parse(q.rest).amt) || o.intent === 'sum' || o.intent === 'help' || o.intent === 'where' && raw !== $t`錢都花去哪了？` && (q.kind !== 'sum' || q.given.T || q.given.P && q.P.name !== $t`這個月` || q.follow || q.kind === 'rank') || o.intent === 'where' && !Store.idle().length || q.kind === 'fore' || ['balance', 'insight', 'save', 'coming', 'conv'].includes(o.intent) && ['why', 'left', 'cmp', 'last', 'trend', 'day'].includes(q.kind) && !(['conv', 'save'].includes(o.intent) && o.amt) || ['subs', 'cuts'].includes(o.intent) && q.given.P && q.given.kind && !(typeof Wit !== 'undefined' && o.intent === 'cuts' && Wit.less(raw)); if (own) return { do: 'answer', q }; }
  return { do: 'reply', o };
}
async function talk(raw) {
  { const my = Mine.find(raw); if (my && /\d/.test(raw) && Mine.only(raw, my.n)) { const o = parse(raw); if (o.intent === 'log') return reply(o); } } // 「儲蓄險 3000」這種名字，不要被當成轉帳或還款
  const p = AI.live; if (p && AI_YES.test(Brain.nx(raw).trim())) return p.yes(); if (p && AI_NO.test(Brain.nx(raw).trim())) return p.no();
  const w0 = Wit.doubt(raw); if (w0) return Wit.doubtSay(w0, raw); const w1 = Wit.quick(raw); if (w1 && w1.k.startsWith('how')) return w1.run(); if (await gameTalk(raw)) return; if (w1) return w1.run(); const w3 = Wit.each(raw); if (w3) return Wit.eachSay(w3, raw); const w4 = Wit.borrow(raw); if (w4) return Wit.borrowSay(w4); const w2 = Wit.judge(raw); if (w2) return Wit.verdict(w2, raw);
  const ld = lendThink(raw); if (ld) return lendTalk(ld); const w = walThink(raw); if (w) return walTalk(w, raw); const g = debtThink(raw); if (g) return debtTalk(g); const i = incThink(times(raw)); if (i) return incTalk(i); const r = think(raw); if (AI.on && AI.want(raw, r) && await aiTalk(raw)) return; if (Wit.care(raw)) return Wit.careSay(); if (r.do === 'calc') { await bot(`${r.raw.replace(/[=?？\s]+$/, '')} = ${numf(r.v)}`); return chips([[$t`記成支出`, () => txSheet({ amt: -r.v })], $t`今天還能花多少？`]); }
  if (r.do === 'many') return logMany(r.O); if (r.do === 'amend') return doAmend(r.a); if (r.do === 'goal') return goalReply(r.g); if (r.do === 'answer') { await answer(r.q); if (Wit.size(raw) > 8) moreAI(raw); return; } await reply(r.o); if (['cuts', 'insight', 'save', 'where'].includes(r.o.intent)) moreAI(raw);
}
