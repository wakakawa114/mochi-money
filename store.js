// 資料層：全部存在這台裝置的 localStorage
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const ym = d => ymd(d).slice(0, 7);
const today = () => ymd(new Date());
const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); return ym(new Date(y, mo - 1 + n, 1)); };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const dayAdd = (d, n) => { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() + n); return ymd(q); };
const dueDate = (m, day) => { const [y, mo] = m.split('-').map(Number); return `${m}-${pad(Math.min(day, new Date(y, mo, 0).getDate()))}`; };
// 一個月從哪天開始算：MD 是 1 就是平常的月份（網頁版和個人版都是）；上架版可以改成發薪日。16 號以後開始的算下個月：25 號領薪水，12/25–1/24 是 1 月。
// 統計、預算、今天還能花用的月份一律走下面這幾個；扣款日、訂閱和還款的月曆、打卡還是看日曆上的月份。W0 是一週的第一天（0 星期日、1 星期一）
let MD = 1, W0 = 0; const MOC = new Map();
const mDays = m => new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
const moFrom = m => MD === 1 ? m + '-01' : dueDate(MD > 15 ? addMonths(m, -1) : m, MD);
const moTo = m => MD === 1 ? m + '-31' : dayAdd(moFrom(addMonths(m, 1)), -1);
const moOf = d => { if (MD === 1) return d.slice(0, 7); const k = MD + d; let v = MOC.get(k); if (!v) { const m = d.slice(0, 7), late = d >= dueDate(m, MD); v = MD > 15 ? late ? addMonths(m, 1) : m : late ? m : addMonths(m, -1); MOC.set(k, v); } return v; };
const nowM = () => moOf(today()), pFrom = p => moFrom(p.length === 4 ? p + '-01' : p), pTo = p => moTo(p.length === 4 ? p + '-12' : p);
const inP = (d, p) => MD === 1 ? d.startsWith(p) : moOf(d).startsWith(p);
const dayNo = d => MD === 1 ? +d.slice(8) : dayDiff(moFrom(moOf(d)), d) + 1, dayOf = (m, i) => MD === 1 ? `${m}-${pad(i)}` : dayAdd(moFrom(m), i - 1);
const lead0 = d => (new Date(d + 'T12:00').getDay() - W0 + 7) % 7, weekRow = L => [0, 1, 2, 3, 4, 5, 6].map(i => L[(i + W0) % 7]); // 月曆第一列前面空幾格、從一週的第一天排起
// 每週固定幾天的（通勤）：wd 是星期幾（0 是星期日），從 d 那天起算，最近的一天
const wdFrom = (wd, d) => { const q = new Date(d + 'T12:00'); for (let i = 0; i < 7 && !wd.includes(q.getDay()); i++) q.setDate(q.getDate() + 1); return ymd(q); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const Store = (() => {
  const KEY = 'mochi-money-v1';
  const IDLE_DAYS = 45;
  let s;
  const blank = () => ({ v:1, name:'', cur:HOME, lang:'zh-Hant', rate:2, fee:0, budget:0, goal:null, caps:{}, backup:'', opening:0, tx:[], subs:[], plans:[], debts:[], incs:[], outs:[], wals:[], moves:[], main:'', mainT:'', cal:{}, calR:0, calA:false, items:[], lends:[], later:'', game:null, unit:'', demo:false, ...(MD > 1 && { mday:MD }) });
  // 帳戶（wals）是從全部的錢裡分出來的：{ id, name, t:圖示, open:開帳時有多少 }，剩下的都算主要帳戶（main 是它的名字，沒取就叫銀行存款；mainT 是哪一種，空的就是銀行）。
  // 儲蓄（save）是先放著的，不算進可花用。
  // 帳上的 wal 是從哪個帳戶進出；轉帳（moves）{ id, date, from, to, amt } 不是收支，from/to 空白是主要帳戶。有 card 的是繳卡費（debt.js）。舊資料沒有這些，全部算在主要帳戶
  function demo() {
    const d = Object.assign(blank(), { demo:true, name:'', opening:18000 });
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const now = ym(new Date()), t = today();
    const put = (date, amt, cat, note, more) => { if (date <= t) d.tx.push({ id:uid(), date, amt, cat, note, ...more }); };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const pay = { id:uid(), item:'salary', name:'薪水', amt:39500, cur:d.cur, day:5, every:1, next:dueDate(now, 5) <= t ? addMonths(now, 1) : now }; d.incs.push(pay); // 薪水每個月自動加
    const rent = { id:uid(), item:'rent', name:'房租', amt:14500, cur:d.cur, day:6, every:1, next:dueDate(now, 6) <= t ? addMonths(now, 1) : now }; d.outs.push(rent);
    for (let i = 11; i >= 0; i--) {
      const m = addMonths(now, -i);
      put(dueDate(m, 5), 39500, 'income', '薪水', { item:'salary', inc:pay.id }); put(dueDate(m, 6), -14500, 'home', '房租', { item:'rent', inc:rent.id });
      if (i % 3 === 0) put(dueDate(m, 15), 4200, 'income', '接案'); if (i % 4 === 0) put(dueDate(m, 20), 1350, 'income', '股利'); if (i % 5 === 0) put(dueDate(m, 10), 2600, 'income', '獎金'); if (i % 2 === 0) put(dueDate(m, 18), 480, 'income', '賣二手書');
      put(dueDate(m, 12), -(900 + Math.round(rnd() * 500)), 'home', '水電費');
      for (let day = 1; day <= 28; day++) {
        put(dueDate(m, day), -(90 + Math.round(rnd() * 26) * 10), 'food', pick(['午餐','晚餐','便當','咖啡','火鍋','早餐']));
        if (rnd() < .3) put(dueDate(m, day), -(30 + Math.round(rnd() * 20) * 10), 'move', pick(['捷運','計程車','加油','公車']));
        if (rnd() < .1) put(dueDate(m, day), -(300 + Math.round(rnd() * 160) * 10), 'shop', pick(['衣服','網購','耳機線','日用品']));
        if (rnd() < .07) put(dueDate(m, day), -(280 + Math.round(rnd() * 70) * 10), 'fun', pick(['電影','展覽','桌遊','買書']));
      }
    }
    const sub = (name, price, day, back, used, color) => d.subs.push({ id:uid(), name, price, day, start:addMonths(now, -back), next:addMonths(now, -Math.min(back, 11)), lastUsed:daysAgo(used), color, end:null, todo:false });
    sub('音樂串流', 149, 3, 14, 0, '#2bb3a3'); sub('雲端硬碟加大', 90, 18, 11, 168, '#19a7f5'); sub('AI 助理', 330, 21, 8, 1, '#30343c');
    sub('電影之夜', 390, 14, 6, 100, '#e0457b'); sub('居家健身', 490, 26, 3, 74, '#7c7df2');
    // 學貸、兩筆分期和一張卡；過去一年扣過的也記進去
    const debt = (kind, icon, name, c, total, n, rate, first, day) => { const q = { id:uid(), kind, t:icon, name, total, n, rate, pay:Debt.calc(total, n, rate, 'TWD'), first, day, paid:0, c, end:null }; for (const r of Debt.rows(q, 'TWD')) { const date = dueDate(r.m, day); if (date > t) break; if (r.m >= addMonths(now, -11)) d.tx.push({ id:uid(), date, amt:-r.v, cat:'debt', item:'debt', note:name, debt:q.id }); q.paid++; } d.debts.push(q); };
    debt('loan', 'school', '學貸', '#e8aa47', 160000, 96, 1.775, addMonths(now, -28), 28); debt('inst', 'gadget', '手機分期', '#ff8bb6', 24000, 24, 0, addMonths(now, -10), 15); debt('inst', 'sofa', '沙發分期', '#37bba2', 9000, 12, 0, addMonths(now, -5), 3);
    const card = { id:uid(), kind:'card', name:'日常刷的卡', close:5, day:22, auto:false, look:0, end:null }, cy = Debt.cyc(card, t); for (const x of d.tx) if (['shop', 'fun', 'move'].includes(x.cat) || x.cat === 'food' && ['晚餐', '火鍋'].includes(x.note)) x.card = card.id; card.paidTo = Debt.add(cy.from, -1); d.debts.push(card);
    const f = demoScale(d.cur); if (f !== 1) { d.opening *= f; for (const x of d.tx) x.amt = fix(x.amt * f, d.cur); for (const b of d.subs) b.price = fix(b.price * f, d.cur); for (const q of [pay, rent]) q.amt = fix(q.amt * f, d.cur); for (const q of Debt.loans(d)) { q.total = fix(q.total * f, d.cur); q.pay = Debt.calc(q.total, q.n, q.rate, d.cur); const R = Debt.rows(q, d.cur); for (const x of d.tx) if (x.debt === q.id) x.amt = -(R.find(r => r.m === x.date.slice(0, 7)) || R[0]).v; } } // 換成那種錢合理的數字
    // 現金和悠遊卡：不夠用就領錢、加值。id 用 demo- 開頭，離開示範時認得出來
    const W = (k, name, t, open, unit, own) => { const id = 'demo-' + k, w = { id, name, t, open:fix(open * f, d.cur) }, M = {}; let left = w.open; unit = fix(unit * f, d.cur); d.wals.push(w); for (const x of d.tx) if (own(x)) { delete x.card; x.wal = id; const m = x.date.slice(0, 7); M[m] = (M[m] || 0) - x.amt; }
      for (const m of Object.keys(M).sort()) { const n = Math.ceil((M[m] - left) / unit); if (n > 0) { d.moves.push({ id:`demo-${k}-${m}`, date:m + '-01', from:'', to:id, amt:fix(n * unit, d.cur) }); left += n * unit; } left -= M[m]; } };
    W('cash', '現金', 'cash', 300, 1000, x => ['早餐', '便當'].includes(x.note)); W('pass', '悠遊卡', 'pass', 100, 500, x => ['捷運', '公車'].includes(x.note));
    return d;
  }
  const demoScale = c => { if (c === 'TWD') return 1; const v = Rates.conv(3.5, 'TWD', c), p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map(q => q * p).reduce((a, b) => Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a); };
  // 自動填的名稱跟著語言走：換語言前先變回中文原文，載入時再翻成現在的語言。使用者自己打的字不動
  const WORDS = ['薪水', '房租', '接案', '股利', '獎金', '賣二手書', '水電費', '午餐', '晚餐', '便當', '咖啡', '火鍋', '早餐', '捷運', '計程車', '加油', '公車', '衣服', '網購', '耳機線', '日用品', '電影', '展覽', '桌遊', '買書', '音樂串流', '雲端硬碟加大', 'AI 助理', '電影之夜', '居家健身', '存錢計畫', '旅遊基金', '訂閱', '房貸', '車貸', '學貸', '信貸', '貸款', '手機分期', '沙發分期', '日常刷的卡', '信用卡', '現金', '悠遊卡', '銀行', '行動支付', '儲蓄'];
  const autoNames = () => [...new Set([...Object.values(ITEMS).filter(i => !i.my).map(i => i.zh), ...SERVICES.map(q => q.id), ...WORDS])];
  const rename = (o, M, mark) => { // own 記下使用者自己打的字，例如中文介面裡打的 Dinner，換回來時才不會變成晚餐
    for (const [L, k] of [[o.tx, 'note'], [o.subs, 'name'], [o.plans, 'name'], [o.debts, 'name'], [o.incs, 'name'], [o.outs, 'name'], [o.wals, 'name']]) for (const x of L) if (x[k] && x.own !== x[k]) { if (M.has(x[k])) x[k] = M.get(x[k]); else if (mark) x.own = x[k]; } };
  function localize(o) {
    if (o.lang === 'zh-Hant' && LANG !== 'zh-Hant') { for (const x of o.tx) x.item ||= ITEMS[ZH_ITEM(x.note || '', x.cat) || x.cat].k; rename(o, new Map(autoNames().map(w => [w, tr(w)])), true); }
    o.lang = LANG; return o;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  // 固定收入（incs）和固定支出（outs）到日子就記一筆；外幣照當天的匯率換
  const isOut = q => ITEMS[q.item].cat !== 'income', worth = q => isOut(q) ? toBase(q.amt, q.cur) : fix(Rates.conv(q.amt, q.cur, s.cur), s.cur);
  const isWal = id => !!id && s.wals.some(w => w.id === id), card = b => b.card && Debt.cards(s).some(c => c.id === b.card) ? { card:b.card } : isWal(b.wal) && { wal:b.wal }; // 從哪裡扣
  const incTx = (q, date) => ({ id:uid(), date, amt:isOut(q) ? -worth(q) : worth(q), cat:ITEMS[q.item].cat, item:q.item, note:q.name, inc:q.id, ...card(q), ...(q.cur !== s.cur && { org:{ cur:q.cur, amt:q.amt } }) });
  // 固定支出有 wd 的是每週那幾天各記一筆，像通勤。next 和 day 照樣是下一次的日子；記的帳用 wk 連回來，不用 inc，因為它算日常花費，不算固定支出：
  // 不預留、不進扣款清單和提醒，統計和平常自己記的一樣
  const hop = q => { if (q.gap) { const d = dayAdd(dueDate(q.next, q.day), q.gap); q.next = d.slice(0, 7); q.day = +d.slice(8); } else q.next = addMonths(q.next, q.every); return q; }; // 下一次：隔幾個月，或隔 gap 天（一週、兩週領一次薪水）
  const ahead = (q, date) => { const d = wdFrom(q.wd, date); q.next = d.slice(0, 7); q.day = +d.slice(8); }, after = d => { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() + 1); return ymd(q); };
  const wkTx = (q, date) => { const { inc, ...x } = incTx(q, date); return { ...x, wk:inc }; };
  function sync() { // 把已到日子的訂閱、貸款、分期和固定收支自動入帳
    const t = today(); for (const q of [...s.incs, ...s.outs]) if (q.wd) { let d = dueDate(q.next, q.day); if (!q.wd.includes(new Date(d + 'T12:00').getDay())) d = wdFrom(q.wd, d); for (; d <= t; d = wdFrom(q.wd, after(d))) if (!s.tx.some(x => x.wk === q.id && x.date === d)) s.tx.push(wkTx(q, d)); ahead(q, d); }
      else while (dueDate(q.next, q.day) <= t) { s.tx.push(incTx(q, dueDate(q.next, q.day))); hop(q); }
    for (const b of s.subs) while (!b.end && dueDate(b.next, b.day) <= t) {
      s.tx.push({ id:uid(), date:dueDate(b.next, b.day), amt:-toBase(b.price, b.cur), cat:'sub', note:b.name, sub:b.id, ...card(b), ...(b.cur !== s.cur && { org:{ cur:b.cur, amt:b.price } }) });
      b.next = addMonths(b.next, b.every); b.trial = false; }
    Debt.sync(s, t);
  }
  const valid = o => o && Array.isArray(o.tx) && Array.isArray(o.subs) && o.tx.every(x => typeof x.amt === 'number' && isFinite(x.amt) && /^\d{4}-\d\d-\d\d$/.test(x.date) && CATS[x.cat])
    && o.subs.every(b => typeof b.price === 'number' && b.price >= 0 && b.day >= 1 && b.day <= 31 && /^\d{4}-\d\d$/.test(b.next) && /^\d{4}-\d\d$/.test(b.start) && /^#[0-9a-f]{6}$/i.test(b.color));
  const toBase = (a, c) => c === s.cur ? a : fix(Rates.conv(a, c, s.cur) * (1 + (s.fee || 0) / 100), s.cur);
  const OLD = { 'NT$':'TWD', '$':'USD', '¥':'JPY', '€':'EUR', 'HK$':'HKD' };
  function tidy(o, safe = v => v) { // 帳戶和轉帳：不合理的拿掉，帳戶已經不在的算回主要帳戶
    const num_ = v => typeof v === 'number' && isFinite(v), L = v => (Array.isArray(v) ? v : []).filter(q => q && typeof q === 'object');
    for (const w of L(o.wals)) if (w.t === 'inv') { const g = L(w.up).reduce((a, u) => a + (num_(u.d) ? u.d : 0), 0); w.t = 'save'; if (num_(w.open)) { w.open += g; o.opening += g; } delete w.up; } // 投資帳戶只存在過一天（2026-12-25），改成儲蓄，金額不變
    o.wals = L(o.wals).filter(w => num_(w.open)).map(w => ({ id:safe(w.id), name:String(w.name || '現金').slice(0, 24), t:/^(cash|pass|bank|epay|save)$/.test(w.t) ? w.t : 'bank', open:w.open, ...(w.own && { own:String(w.own).slice(0, 24) }) }));
    const W = new Set(o.wals.map(w => w.id)); o.moves = L(o.moves).filter(m => num_(m.amt) && m.amt > 0 && /^\d{4}-\d\d-\d\d$/.test(m.date)).map(m => ({ id:safe(m.id), date:m.date, from:W.has(m.from) ? m.from : '', to:W.has(m.to) ? m.to : '', amt:m.amt, ...(!m.to && o.debts.some(d => d.kind === 'card' && d.id === m.card) && /^\d{4}-\d\d-\d\d$/.test(m.till) && { card:m.card, till:m.till }) })).filter(m => m.from !== m.to);
    o.lends = Lend.clean(o.lends, safe, o.cur); for (const x of [...o.tx, ...o.subs, ...o.incs, ...o.outs, ...o.debts, ...o.lends, ...o.lends.flatMap(l => l.back)]) if (x.wal != null && (x.card || !W.has(x.wal))) delete x.wal;
    o.main = typeof o.main === 'string' ? o.main.slice(0, 24) : ''; o.mainT = /^(cash|pass|epay)$/.test(o.mainT) ? o.mainT : ''; o.calR = [0, 1, 3].includes(o.calR) ? o.calR : 0; o.calA = !!o.calA; o.cal = Object.fromEntries(Object.entries(o.cal && typeof o.cal === 'object' ? o.cal : {}).filter(([k, v]) => /^[\w-]+$/.test(k) && v && typeof v.sig === 'string').map(([k, v]) => [k, { sig:v.sig.slice(0, 200), name:String(v.name || '').slice(0, 60) }])); return o;
  }
  function upgrade(o) { // 補齊舊版資料沒有的欄位
    o = Object.assign(blank(), { mday:0 }, o); if (!CUR[o.cur]) o.cur = OLD[o.cur] || 'TWD';
    for (const b of o.subs) { if (!CUR[b.cur]) b.cur = o.cur; if (![1, 3, 6, 12].includes(b.every)) b.every = 1; b.trial = !!b.trial; }
    for (const x of o.tx) if (x.org && !(CUR[x.org.cur] && x.org.amt > 0)) delete x.org;
    for (const k of ['fee', 'budget', 'rate', 'opening']) if (typeof o[k] !== 'number' || !isFinite(o[k])) o[k] = blank()[k];
    if (!(typeof o.goal === 'number' && isFinite(o.goal) && o.goal >= 0)) o.goal = null;
    o.items = Mine.clean(o.items); Mine.use(o.items); // 自訂項目要先登記，後面的檢查才認得
    o.caps = Object.fromEntries(Object.entries(o.caps && typeof o.caps === 'object' ? o.caps : {}).filter(([k, v]) => Object.hasOwn(ITEMS, k) && typeof v === 'number' && isFinite(v) && v > 0));
    if (!Array.isArray(o.plans)) o.plans = [];
    o.debts = Debt.clean(o.debts);
    const fixed = (L, ok, other) => (Array.isArray(L) ? L : []).filter(q => q && typeof q.amt === 'number' && isFinite(q.amt) && q.amt > 0 && Number.isInteger(q.day) && q.day >= 1 && q.day <= 31 && /^\d{4}-(0[1-9]|1[0-2])$/.test(q.next)).map(q => { const item = Object.hasOwn(ITEMS, q.item || '') && ok(ITEMS[q.item].cat) ? q.item : other; return { ...q, item, name:String(q.name || ITEMS[item].n).slice(0, 40), cur:CUR[q.cur] ? q.cur : o.cur, every:[1, 3, 6, 12].includes(q.every) ? q.every : 1 }; }).map(({ gap, ...q }) => [7, 14].includes(gap) && ITEMS[q.item].cat === 'income' ? { ...q, every:1, gap } : q).map(({ wd, ...q }) => { const W = Array.isArray(wd) && ITEMS[q.item].cat !== 'income' ? [0, 1, 2, 3, 4, 5, 6].filter(i => wd.includes(i)) : []; return W.length ? { ...q, every:1, wd:W } : q; });
    o.incs = fixed(o.incs, c => c === 'income', 'income'); o.outs = fixed(o.outs, c => !['income', 'sub', 'debt'].includes(c), 'other'); if (typeof o.later !== 'string') o.later = '';
    const safe = v => String(v ?? '').replace(/[^\w-]/g, '') || uid(); // 備份檔可能被改過，這些值會放進畫面
    for (const x of [...o.tx, ...o.subs, ...o.plans, ...o.incs, ...o.outs]) x.id = safe(x.id);
    for (const x of o.tx) if (x.item != null && !Object.hasOwn(ITEMS, x.item)) delete x.item;
    for (const x of o.tx) for (const k of ['sub', 'debt', 'card', 'inc', 'wk']) if (x[k] != null) x[k] = safe(x[k]);
    for (const b of [...o.subs, ...o.outs]) if (b.card != null) b.card = safe(b.card);
    tidy(o, safe);
    for (const b of o.subs) { if (!/^#[0-9a-f]{3,8}$/i.test(b.color)) b.color = '#7c7df2'; if (b.icon != null && !GEN.some(q => q.k === b.icon)) delete b.icon; }
    o.unit = o.unit === 'word' || o.unit === 'sym' && !ZH ? o.unit : ''; UNIT.m = o.unit;
    MD = Number.isInteger(o.mday) && o.mday > 1 && o.mday < 29 ? o.mday : 1; if (MD === 1) delete o.mday; else o.mday = MD;
    Game.clean(o); return localize(o);
  }
  let raw = null; try { raw = localStorage.getItem(KEY); s = JSON.parse(raw); } catch {}
  if (raw && !valid(s)) try { localStorage.setItem(KEY + '-unreadable', raw); } catch {} // 讀不懂也不要丟掉
  s = upgrade(valid(s) ? s : demo());
  sync(); save();
  const mon = b => b.trial ? 0 : toBase(b.price, b.cur) / b.every;
  const active = () => s.subs.filter(b => !b.end);
  const api = {
    get s() { return s; }, get words() { return autoNames(); }, save, sync, active,
    idle: () => active().filter(b => !b.trial && b.lastUsed && dayDiff(b.lastUsed, today()) >= IDLE_DAYS),
    // 固定收支：某段日子裡會進來（paydays）、會付出去（bills）的，還沒記的才算；和平均一個月有多少。金額都是正的
    paydays(to, Q = s.incs) { const L = []; for (const q of Q) if (!q.wd) for (const z = { ...q }; dueDate(z.next, z.day) <= to; hop(z)) L.push({ date:dueDate(z.next, z.day), q, v:worth(q) }); return L.sort((a, b) => a.date < b.date ? -1 : 1); },
    bills: to => api.paydays(to, s.outs), incMonth: (Q = s.incs) => fix(Q.reduce((a, q) => a + (q.wd ? worth(q) * q.wd.length * 365.25 / 84 : q.gap ? worth(q) * 365.25 / 12 / q.gap : worth(q) / q.every), 0), s.cur),
    toBase, mon, sumMon: L => fix(L.reduce((a, b) => a + mon(b), 0), s.cur),
    subMonth: m => fix(s.subs.reduce((a, b) => a + (b.start <= m && (!b.end || m < b.end) ? mon(b) : 0), 0), s.cur),
    subNow: () => fix(active().reduce((a, b) => a + mon(b), 0), s.cur),
    balance: () => s.opening + s.tx.reduce((a, x) => a + (x.date <= today() ? x.amt : 0), 0) - Lend.out(s),
    // 先放著的錢（儲蓄）；存錢計畫要留的，已經存進儲蓄帳戶的不重複扣
    aside: () => fix(s.wals.reduce((a, w) => a + (w.t === 'save' ? api.wal(w.id) : 0), 0), s.cur),
    free: () => fix(api.balance() - api.aside(), s.cur), hold: () => fix(Math.max(0, api.reserved() - Math.max(0, api.aside())), s.cur),
    pending: () => active().filter(b => dueDate(b.next, b.day) <= moTo(nowM())),
    reserved: () => s.plans.reduce((a, p) => { let n = 0, m = p.start; const now = ym(new Date()); while (m <= now && n < p.months) { n++; m = addMonths(m, 1); } return a + n * p.monthly; }, 0),
    pendingSubs() { return this.pending().reduce((a, b) => a + toBase(b.price, b.cur), 0); }, pendingDebts: () => fix(Debt.pending(s).reduce((a, q) => a + q.v, 0), s.cur),
    pendingOuts: () => fix(api.bills(moTo(nowM())).reduce((a, e) => a + e.v, 0), s.cur),
    pendingSum() { return this.pendingSubs() + this.pendingDebts() + this.pendingOuts(); },
    lent: () => Lend.out(s), // 別人還沒還我的
    // 每個帳戶現在有多少。主要帳戶是全部的錢扣掉別的帳戶，刷卡還沒繳的錢也還在裡面
    wal(id, t = today()) { const n = q => q === id; if (!id) return fix(api.balance() + Debt.owed(s) - s.wals.reduce((a, w) => a + api.wal(w.id), 0), s.cur);
      return fix((s.wals.find(w => w.id === id)?.open || 0) + s.tx.reduce((a, x) => a + (x.wal === id && x.date <= t ? x.amt : 0), 0) + s.moves.reduce((a, m) => a + (m.date <= t ? (n(m.to) ? m.amt : 0) - (n(m.from) ? m.amt : 0) : 0), 0) + Lend.wal(s, id, t), s.cur); },
    dropWal(id) { s.wals = s.wals.filter(w => w.id !== id); tidy(s); save(); }, delMove(id) { s.moves = s.moves.filter(m => m.id !== id); save(); },
    spendable() { return fix(this.free() - this.pendingSum() - this.hold(), s.cur); },
    spent: (from, to, cat) => s.tx.reduce((a, x) => a + (x.amt < 0 && x.date >= from && x.date <= to && (!cat || x.cat === cat) ? -x.amt : 0), 0),
    income: m => s.tx.reduce((a, x) => a + (x.amt > 0 && inP(x.date, m) ? x.amt : 0), 0),
    addTx(x) { x = { id:uid(), date:today(), ...x }; s.tx.push(x); save(); return x; },
    setCur(c, convert) {
      const old = s.cur, v = n => fix(Rates.conv(n, old, c), c);
      if (convert) { for (const x of s.tx) { if (x.org?.cur === c) { x.amt = Math.sign(x.amt) * x.org.amt; delete x.org; } else { x.org ||= { cur:old, amt:Math.abs(x.amt) }; x.amt = v(x.amt); } }
        s.opening = v(s.opening); s.budget = v(s.budget); if (s.goal !== null) s.goal = v(s.goal); for (const k in s.caps) s.caps[k] = v(s.caps[k]); for (const p of s.plans) p.monthly = v(p.monthly); for (const w of s.wals) w.open = v(w.open); for (const m of s.moves) m.amt = v(m.amt); for (const l of s.lends) { const done = !Lend.left(l, old); l.amt = v(l.amt); for (const b of l.back) b.amt = v(b.amt); if (done && l.back.length) l.back.at(-1).amt = fix(l.back.at(-1).amt + l.amt - Lend.got(l), c); } for (const d of Debt.loans(s)) { d.total = v(d.total); d.pay = v(d.pay); } }
      else for (const b of [...s.subs, ...s.incs, ...s.outs]) if (b.cur === old) b.cur = c;
      s.cur = c; save();
    },
    dropCard(id) { for (const L of [s.tx, s.subs, s.debts, s.outs, s.lends, s.moves]) for (const x of L) if (x.card === id) { delete x.card; delete x.till; } s.debts = s.debts.filter(d => d.id !== id); save(); },
    // 別人欠我的：記一筆、改一筆、還了多少（先還最早的）、不用還了就變成我的支出
    addLend(o) { const l = { id:uid(), who:'', note:'', date:today(), back:[], ...o }; s.lends.push(l); save(); return l; },
    delLend(id) { s.lends = s.lends.filter(l => l.id !== id); save(); },
    payBack(ids, v, wal, date = today()) { let got = 0; for (const l of s.lends.filter(l => ids.includes(l.id)).sort((a, b) => a.date < b.date ? -1 : 1)) { const n = fix(Math.min(Lend.left(l), v - got), s.cur); if (n > 0) { l.back.push({ id:uid(), date:date < l.date ? l.date : date, amt:n, ...(isWal(wal) && { wal }) }); got = fix(got + n, s.cur); } } save(); return got; },
    treat(id, note) { const l = s.lends.find(l => l.id === id), v = Lend.left(l); if (!(v > 0)) return null; const x = { id:uid(), date:l.date, amt:-v, cat:'other', item:'gift', note:note.slice(0, 40), ...(l.card ? { card:l.card } : l.wal && { wal:l.wal }) }; s.tx.push(x); l.amt = fix(l.amt - v, s.cur); if (!(l.amt > 0)) s.lends = s.lends.filter(q => q !== l); save(); return x; },
    // 自訂項目：加一個或改一個。改了名稱或類別，記過的帳跟著改；past 是以前就用這個名字記的，也放進來
    setItem(q, past) {
      const old = q.k && s.items.find(i => i.k === q.k), was = old?.n, k = old ? q.k : 'my-' + uid(), n = Mine.name(q.n), o = Mine.clean([{ ...q, k, n }])[0]; if (!o) return null; if (old) Object.assign(old, o); else s.items.push(o); Mine.use(s.items); const inc = o.cat === 'income';
      for (const x of s.tx) { if (x.item === k) { x.cat = o.cat; if (was && x.note === was) x.note = o.n; } else if (past && !x.sub && !x.debt && x.amt > 0 === inc && Mine.low(x.note || '') === Mine.low(o.n)) { x.item = k; x.cat = o.cat; } }
      for (const x of [...s.incs, ...s.outs]) if (x.item === k && was && x.name === was) x.name = o.n; save(); return k;
    },
    dropItem(k) { const q = ITEMS[k]; if (!q?.my) return; s.items = s.items.filter(i => i.k !== k); Mine.use(s.items); for (const x of s.tx) if (x.item === k) delete x.item; for (const x of [...s.incs, ...s.outs]) if (x.item === k) x.item = q.cat === 'income' ? 'income' : 'other'; delete s.caps[k]; save(); },
    delTx(id) { s.tx = s.tx.filter(x => x.id !== id); save(); },
    cancel(ids) { for (const b of s.subs) if (ids.includes(b.id)) { b.end = ym(new Date()); b.todo = true; } save(); },
    // 示範資料裡自己加的東西：示範的帳都在第一筆訂閱扣款之前，或是示範的訂閱、還款、固定收支自動記的
    mine() {
      if (!s.demo) return null; const has = (n, w) => n === w || n === tr(w), was = (q, a) => Object.keys(CUR).some(c => fix(a * demoScale(c), c) === q.amt), i = s.tx.findIndex(x => x.sub);
      const subs = s.subs.filter(b => b.svc || !['3#2bb3a3', '18#19a7f5', '21#30343c', '14#e0457b', '26#7c7df2'].includes(b.day + b.color) || !['音樂串流', '雲端硬碟加大', 'AI 助理', '電影之夜', '居家健身'].some(w => has(b.name, w)));
      const debts = s.debts.filter(d => !(d.kind === 'card' ? has(d.name, '日常刷的卡') && d.close === 5 && d.day === 22 : [['學貸', 96, 28], ['手機分期', 24, 15], ['沙發分期', 12, 3]].some(([w, n, day]) => has(d.name, w) && d.n === n && d.day === day)));
      const incs = s.incs.filter(q => !(q.item === 'salary' && q.day === 5 && was(q, 39500))), outs = s.outs.filter(q => !(q.item === 'rent' && q.day === 6 && was(q, 14500))), in_ = (L, id) => L.some(q => q.id === id), own = L => L.filter(q => !q.id.startsWith('demo-'));
      return { subs, debts, incs, outs, wals: own(s.wals), moves: own(s.moves).filter(m => !m.card || in_(debts, m.card)), lends: s.lends, tx: i < 0 ? [] : s.tx.filter((x, k) => k > i && (x.sub ? in_(subs, x.sub) : x.debt ? in_(debts, x.debt) : x.inc || x.wk ? in_([...incs, ...outs], x.inc || x.wk) : true)) };
    },
    // 離開示範，開始記自己的帳。have 是主要帳戶現在有多少（NaN 就是沒填），main、mainT 是它的名字和種類，wals 是其他帳戶 [{ t, name, have }]，keep 留下自己加的
    start({ have, cur, keep, main = '', mainT = '', wals = [] }) {
      const old = s, M = keep && api.mine(); s = Object.assign(blank(), { cur:old.cur, name:old.name, rate:old.rate, fee:old.fee, lang:LANG, game:old.game, items:old.items });
      if (M) { Object.assign(s, M, { budget:old.budget, goal:old.goal, caps:old.caps, plans:old.plans }); for (const x of [...s.tx, ...s.subs, ...s.outs, ...s.debts, ...s.lends]) if (x.card && !s.debts.some(d => d.id === x.card)) delete x.card; s.main = old.main; s.mainT = old.mainT; tidy(s); }
      if (cur !== s.cur) api.setCur(cur, true); sync(); if (main) s.main = main; if (mainT) s.mainT = mainT === 'bank' ? '' : mainT;
      for (const w of wals) { const q = s.wals.find(q => q.t === w.t && q.name === w.name), v = isFinite(w.have) ? w.have : 0; if (!q) { s.wals.push({ id:uid(), name:w.name, t:w.t, open:v }); s.opening = fix(s.opening + v, s.cur); } else if (isFinite(w.have)) { const d = fix(v - api.wal(q.id), s.cur); q.open = fix(q.open + d, s.cur); s.opening = fix(s.opening + d, s.cur); } } // 留下來的帳戶同名就用同一個
      if (isFinite(have)) s.opening = fix(s.opening + have - api.wal(''), s.cur); save();
    },
    reset(kind) { const keep = { cur:s.cur, name:s.name, rate:s.rate, fee:s.fee, unit:s.unit, lang:LANG }; s = kind === 'demo' ? upgrade(Object.assign(demo(), { game:s.game, items:s.items, unit:s.unit })) : upgrade(Object.assign(blank(), keep)); sync(); save(); },
    forLang() { if (LANG === 'zh-Hant') return; const M = new Map(autoNames().reverse().map(w => [tr(w), w])); for (const x of s.tx) { const i = itemOf(x); if (x.note === i.n && x.own !== x.note) x.note = i.zh; } rename(s, M); s.lang = 'zh-Hant'; save(); },
    load(o) { if (!valid(o)) return false; if (!o.game) o.game = s.game; s = upgrade(o); sync(); save(); return true; },
  };
  return api;
})();
// cash 永遠寫出真的數字：正在輸入的、要傳給別人的（分帳訊息、行事曆、分享圖）用它；其他都用 money，隱藏金額打開時會變成圓點
let veil = false;
const money = (n, c = Store.s.cur) => veil ? (n < -.004 ? '−' : '') + unit(c, '•••') : cash(n, c);
const cash = (n, c = Store.s.cur) => (n < -.004 ? '−' : '') + unit(c, numf(Math.abs(n)));
const fv = (m, months, rate) => { const r = rate / 1200; return r ? m * ((1 + r) ** months - 1) / r * (1 + r) : m * months; };
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// 聊天語意解析（規則式，不連網）。每種語言一組規則，格式都和 ZH_LEX 一樣，其他語言的在 lang-*.js
const ZH_LEX = {
  words: { 一:1, 二:2, 兩:2, 三:3, 四:4, 五:5, 六:6, 七:7, 八:8, 九:9, 十:10 }, people: /(\d+|[一二兩三四五六七八九十])\s*個?人(?!民)/, cur: CUR_WORDS,
  rel: [[/大前天/, 3], [/前天/, 2], [/昨天|昨晚/, 1], [/今天/, 0]], num: /(?<n>\d+(?:\.\d+)?)\s*(?<mul>萬|千|k(?![a-z]))?\s*(?<w>元|塊錢|塊|圓)?/gi,
  strip: /NT\$|\$|花了|花費|支出|記一筆|記帳|幫我記|幫我|，|,|。/gi, splitWords: /分帳|平分|均分|分攤|怎麼分|個|分$|AA/gi, give: /包.*紅包|給.*(紅包|零用錢)|紅包給|付.*薪/,
  conv: /多少|等於|換算|匯率|換成/, budget: /預算/, cancel: /取消|退訂|不用了/, sub: /訂閱|訂了|新增|加入|開通/, addsub: /(新增|加入|加)\S*訂閱/, split: /分帳|平分|均分|分攤|\bAA\b|怎麼分/i,
  trim: s => { const cut = re => { const m = norm(s).match(re); if (m) s = m.index ? s.slice(0, m.index) : s.slice(m[0].length); return m; }; while (cut(/^\s*(?:然後|接著|後來|順便|另外|而且|還有|剛剛|剛才|剛(?=[去買吃喝付繳])|又(?=[去買吃喝付加搭])|再(?=[去買吃喝付加搭])|還(?=[去買吃喝付加搭])|我(?=[去買吃喝付繳在\s])|和(?=\s)|跟(?=\s))\s*(?=\S)/)); cut(/\s*(?:又|還)?\s*(?:總共|一共|合計|共|刷卡|付現)?\s*$/); return s.replace(/\s的(?=\S)/g, '').trim(); },
  subs: /沒在用|檢查.*訂閱|取消.*訂閱|訂閱.*(哪|多少|取消|清|\?|？)|^我?的?訂閱$/, save: /存錢|存起來|(每|個)月.*存|^存\s*\d|儲蓄|基金|存多少/, afford: /(可以|能不能|能|夠|買得起|該不該).*(嗎|\?|？|不)/, cuts: /可以省的|能省的|哪裡.*省|怎麼省|省錢|省下|少花|省比較/,
  coming: /接下來|要[付繳]什麼|(?:明天|後天|下個?[週月]|下星期).*(?:繳|付|扣)|(會|要|快)扣|帳單/, balance: /餘額|剩多少|剩下|可花|可以花|還有多少|還能花/, insight: /總結|表現如何|狀況|財務|體檢|健檢|儲蓄率|分析/, where: /去哪|花.*哪|最多|花太多/, sum: /多少|總共|統計/, hi: /你好|嗨|哈囉|hi|hello|早安|晚安/i, thanks: /謝/,
  last: /上個?月/, year: /今年/, week: /七天|這週|本週|這周|一週/, earn: /收入|賺|薪水/, trip: /旅/,
};
const ISO = Object.keys(CUR).filter(c => c !== 'TRY' && c !== 'MOP').map(c => [c, new RegExp(`(?<![a-z])${c}(?![a-z])`, 'i')]);
// 「買了衛生紙跟牛奶總共 365」是在記帳，不是在問；有問號、「多少」才是在問
const SPENT_ALL = /^(?!.*(?:[?？]|嗎|多少|幾|how|what|いくら|どれ|얼마|몇|cu[aá]nt)).*(?:總共|一共|統計|\btotal\b|\bsum\b|合計|総額|총|합계|\bsuma\b)/i;
// 沒說早餐、午餐還是晚餐時，看「早上、中午、晚上」
const MEAL_AT = [[/早上|今早|早晨|\bthis morning\b|今朝|朝に|아침에|esta manana/, 'breakfast'], [/中午|\bnoon\b|昼|낮에|mediodia/, 'lunch'], [/晚上|今晚|昨晚|\btonight\b|\blast night\b|\bevening\b|夜|今晩|저녁에|밤에|\bnoche\b|anoche/, 'dinner']], MEAL_SAID = /[早午晚]餐|宵夜|breakfast|brunch|lunch|dinner|supper|[朝昼夕]食|[朝昼夜晩]ご|ランチ|ディナー|아침(?!에)|점심|저녁(?!에)|desayuno|almuerzo|comida|cena/;
// 句子裡的幣別：[金額的幣別, 想換成的幣別]。有兩種時看哪個貼著數字、哪個前面有「換成、多少」。$ 這種好幾國共用的，先當成使用者的幣別
const TO_CUR = /(?:[換轉兌成合折]|等於|多少|[幾何몇]|\b(?:to|in|into|how many|a|en|cu[aá]nt[oa]s))\s*$/, ONLY_CUR = /^(?:換成?|轉成?|兌|等於|to|in|into|a|en|[をはに]|으?로)?$/;
function Two(t, L, asks) {
  const wipe = (s, h) => s.slice(0, h.i) + ' '.repeat(h.n) + s.slice(h.i + h.n), find = s => { for (const [c, re] of L) { const m = s.match(re), many = Array.isArray(c); if (m) return { c: !many ? c : c.includes(Store.s.cur) ? Store.s.cur : c[0], many: many && c, i: m.index, n: m[0].length }; } };
  const a = find(t); if (!a) return; let u = wipe(t, a), b = find(u);
  const by = h => /\d\s*(?:[萬万千만천]|k|mil|thousand)?\s*$/.test(t.slice(0, h.i)) || /^\s*\d/.test(t.slice(h.i + h.n)), to = h => TO_CUR.test(t.slice(0, h.i)), rank = h => by(h) - to(h) * 3; asks ||= [a, b].some(h => h && /몇\s*$/.test(t.slice(0, h.i)));
  while (b && b.c === a.c) { const d = a.many && !b.many ? a : b.many && !a.many ? b : a.many && String(a.many) !== String(b.many) ? (by(a) ? a : b) : null; if (d && by(d) && !by(d === a ? b : a)) { d.c = d.many.find(c => c !== a.c); break; } u = wipe(u, b); b = find(u); } // 「$100 換港幣」的 $ 不會也是港幣
  if (!b && asks && to(a) && !by(a) && a.c !== Store.s.cur) return [{ c: Store.s.cur, i: -1, n: 0 }, a]; // 「500 是多少美金」：500 是自己的幣別
  if (!b || !asks && !ONLY_CUR.test(wipe(u, b).replace(/\d+(?:\.\d+)?\s*(?:[萬万千만천]|k\b)?/, '').replace(/[\s=→>,，。.]/g, ''))) return [a];
  return rank(b) > rank(a) || rank(b) === rank(a) && b.i < a.i ? [b, a] : [a, b];
}
function parse(raw) {
  const L = LEX?.people && !(LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw)) ? LEX : ZH_LEX; // 用別的語言時打中文也懂
  let src = raw.replace(/\u2060/g, '').replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/(\d),(?=\d{3})/g, '$1').trim(); if (L.tidy) src = L.tidy(src);
  src = src.replace(/(\d+(?:\.\d+)?)\s*[萬万만]\s*(\d+)\s*[千천]/g, (_, a, b) => a * 1e4 + b * 1e3);
  let t = norm(src); const q = norm(raw), o = { raw, date: today() }; let m, near = -1;
  const cut = (i, n) => { t = t.slice(0, i) + ' '.repeat(n) + t.slice(i + n); }; // 認過的字換成等長空白，最後照位置取回原文當備註
  if (m = t.match(L.people)) { const w = m.slice(1).find(Boolean); o.people = L.words[w] || +w; cut(m.index, m[0].length); }
  let gap = 0; const two = Two(t, L === ZH_LEX ? L.cur : [...L.cur, ...ISO], L.conv.test(q)); if (two) { const [a, b] = two; o.cur = a.c; near = a.i; gap = a.n; if (gap) cut(near, gap); if (b) { o.to = b.c; cut(b.i, b.n); } }
  o.svc = findSvc(q) || findSvc(raw);
  for (const [re, n] of L.rel) if (m = t.match(re)) { o.date = daysAgo(n); o.day = ZH ? src.substr(m.index, m[0].length) : [$t`今天`, $t`昨天`, $t`前天`][n] || md(daysAgo(n)); cut(m.index, m[0].length); break; }
  // 有單位的數字優先，再來是緊貼著幣別的，否則取最後一個（「iPhone 15 手機殼 300」記 300）
  const nums = [...t.matchAll(L.num)], by = near >= 0 && (nums.find(x => x.index === near + gap) || nums.find(x => (e => e <= near && !t.slice(e, near).trim())(x.index + x[0].trimEnd().length)) || nums.find(x => x.index > near && !t.slice(near, x.index).trim()));
  if (m = nums.find(x => x.groups.mul || x.groups.w || x.groups.sym) || by || nums.at(-1)) { o.amt = +m.groups.n * ({ 萬:1e4, 万:1e4, 만:1e4, 千:1e3, 천:1e3, k:1e3, mil:1e3, thousand:1e3 }[m.groups.mul?.toLowerCase()] || 1); cut(m.index, m[0].length); }
  t = t.replace(L.strip, x => ' '.repeat(x.length)); const note = () => { let n = [...src].length === src.length ? [...src].map((c, i) => t[i] === ' ' ? ' ' : c).join('') : t; n = n.replace(/\s+/g, ' ').trim(); return L.trim ? L.trim(n) : n; };
  o.note = note();
  o.cat = Object.keys(CATS).reverse().find(k => CATS[k].k.test(q)) || 'other';
  // 具體關鍵字優先於「買」
  if (o.cat === 'shop') o.cat = ['food','move','home','fun','health'].find(k => CATS[k].k.test(q)) || 'shop';
  // 寄東西的錢看「運費」，不看寄的是什麼（寄書運費、二手衣服運費）；退運費還是收入
  if (ITEMS.ship.re.test(q) && (!['income', 'debt'].includes(o.cat) || matchItem(raw, 'income') === 'sell')) o.cat = 'shop', o.item = 'ship';
  if (o.cat === 'income' && L.give.test(q)) o.cat = 'other'; // 給出去的不是收入
  if (o.cat === 'other') o.item = matchItem(raw, 'other');
  o.item ||= matchItem(raw, o.cat) || o.cat;
  // 整句只有項目或類別自己的名字：一定是它，不看別的規則
  { const all = Object.values(ITEMS).filter(i => !i.my && !['income', 'sub', 'debt'].includes(i.cat)), is = n => Mine.low(raw).includes(Mine.low(n)) && Mine.only(raw, n), own = all.find(i => is(i.n)) || (o.item === 'other' && ITEMS[Object.keys(CATS).find(k => !['income', 'sub', 'debt', 'other'].includes(k) && is(CATS[k].n))]); if (own) o.cat = own.cat, o.item = own.k; }
  // 只說了店名：照店家歸類，吃飯的店看現在是哪一餐（下午兩點到五點、或補記別天的，就記成餐飲）
  if ((o.item === 'other' || o.item === 'shop') && typeof Rcpt !== 'undefined') { const k = Rcpt.shop(raw), meal = k === 'meal' && o.date === today() ? MEAL() : ''; if (k) { o.item = k !== 'meal' ? k : meal && meal !== 'drink' ? meal : 'food'; o.cat = ITEMS[o.item].cat; } }
  if (['breakfast', 'lunch', 'dinner', 'food'].includes(o.item) && !MEAL_SAID.test(q)) { const M = MEAL_AT.filter(m => m[0].test(q)); if (M.length === 1) o.item = M[0][1]; }
  if (typeof Wit !== 'undefined' && o.amt > 0) { const k = Wit.known(o); if (k) { o.item = k; o.cat = ITEMS[k].cat; } } // 以前自己分過的
  // 使用者自己加的項目最優先；只有「保母退款」這種明明是收入的才不算進支出項目
  const my = Mine.find(raw); if (my && !(o.cat === 'income' && my.cat !== 'income' && !CATS.income.k.test(norm(my.n)))) { o.cat = my.cat; o.item = my.k; } const exact = my && o.item === my.k && o.amt > 0 && Mine.only(raw, my.n);
  o.span = L.last.test(q) ? 'last' : L.year.test(q) ? 'year' : L.week.test(q) ? 'week' : ''; o.earn = L.earn.test(q); o.trip = L.trip.test(q);
  o.intent = exact ? 'log' : o.cur && o.amt && (o.to || L.conv.test(q)) ? 'conv'
    : L.budget.test(q) ? 'budget'
    : o.svc && L.cancel.test(q) ? 'cancelsub'
    : (o.svc && L.sub.test(q)) || L.addsub.test(q) ? 'addsub'
    : L.split.test(q) || (o.people && o.amt) ? 'split'
    : L.subs.test(q) ? 'subs'
    : L.save.test(q) ? 'save'
    : o.amt && L.afford.test(q) ? 'afford'
    : L.cuts.test(q) ? 'cuts'
    : L.coming.test(q) ? 'coming'
    : L.balance.test(q) ? 'balance'
    : L.insight.test(q) ? 'insight'
    : L.where.test(q) ? 'where'
    : L.sum.test(q) && !(o.amt && SPENT_ALL.test(q)) ? 'sum'
    : o.amt ? 'log' : L.hi.test(q) ? 'hi' : L.thanks.test(q) ? 'thanks' : 'help';
  if (o.intent === 'split') { t = t.replace(L.splitWords, x => ' '.repeat(x.length)); o.note = note(); }
  return o;
}
