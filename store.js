// 資料層：全部存在這台裝置的 localStorage
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const ym = d => ymd(d).slice(0, 7);
const today = () => ymd(new Date());
const addMonths = (m, n) => { const [y, mo] = m.split('-').map(Number); return ym(new Date(y, mo - 1 + n, 1)); };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const dueDate = (m, day) => { const [y, mo] = m.split('-').map(Number); return `${m}-${pad(Math.min(day, new Date(y, mo, 0).getDate()))}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const Store = (() => {
  const KEY = 'mochi-money-v1';
  const IDLE_DAYS = 45;
  let s;
  const blank = () => ({ v:1, name:'', cur:'TWD', rate:2, fee:0, budget:0, goal:null, caps:{}, backup:'', opening:0, tx:[], subs:[], plans:[], demo:false });
  function demo() {
    const d = Object.assign(blank(), { demo:true, name:'', opening:18000 });
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const now = ym(new Date()), t = today();
    const put = (date, amt, cat, note) => { if (date <= t) d.tx.push({ id:uid(), date, amt, cat, note }); };
    const pick = a => a[Math.floor(rnd() * a.length)];
    for (let i = 11; i >= 0; i--) {
      const m = addMonths(now, -i);
      put(dueDate(m, 5), 36000, 'income', '薪水'); put(dueDate(m, 6), -14500, 'home', '房租');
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
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
  function sync() { // 把已到扣款日的訂閱自動入帳
    const t = today();
    for (const b of s.subs) while (!b.end && dueDate(b.next, b.day) <= t) {
      s.tx.push({ id:uid(), date:dueDate(b.next, b.day), amt:-toBase(b.price, b.cur), cat:'sub', note:b.name, sub:b.id, ...(b.cur !== s.cur && { org:{ cur:b.cur, amt:b.price } }) });
      b.next = addMonths(b.next, b.every); b.trial = false; }
  }
  const valid = o => o && Array.isArray(o.tx) && Array.isArray(o.subs) && o.tx.every(x => typeof x.amt === 'number' && isFinite(x.amt) && /^\d{4}-\d\d-\d\d$/.test(x.date) && CATS[x.cat])
    && o.subs.every(b => typeof b.price === 'number' && b.price >= 0 && b.day >= 1 && b.day <= 31 && /^\d{4}-\d\d$/.test(b.next) && /^\d{4}-\d\d$/.test(b.start) && /^#[0-9a-f]{6}$/i.test(b.color));
  const toBase = (a, c) => c === s.cur ? a : fix(Rates.conv(a, c, s.cur) * (1 + (s.fee || 0) / 100), s.cur);
  const OLD = { 'NT$':'TWD', '$':'USD', '¥':'JPY', '€':'EUR', 'HK$':'HKD' };
  function upgrade(o) { // 補齊舊版資料沒有的欄位
    o = Object.assign(blank(), o); if (!CUR[o.cur]) o.cur = OLD[o.cur] || 'TWD';
    for (const b of o.subs) { if (!CUR[b.cur]) b.cur = o.cur; if (![1, 3, 6, 12].includes(b.every)) b.every = 1; b.trial = !!b.trial; }
    for (const x of o.tx) if (x.org && !(CUR[x.org.cur] && x.org.amt > 0)) delete x.org;
    for (const k of ['fee', 'budget', 'rate', 'opening']) if (typeof o[k] !== 'number' || !isFinite(o[k])) o[k] = blank()[k];
    if (!(typeof o.goal === 'number' && isFinite(o.goal) && o.goal >= 0)) o.goal = null;
    o.caps = Object.fromEntries(Object.entries(o.caps && typeof o.caps === 'object' ? o.caps : {}).filter(([k, v]) => Object.hasOwn(ITEMS, k) && typeof v === 'number' && isFinite(v) && v > 0));
    if (!Array.isArray(o.plans)) o.plans = [];
    const safe = v => String(v ?? '').replace(/[^\w-]/g, '') || uid(); // 備份檔可能被改過，這些值會放進畫面
    for (const x of [...o.tx, ...o.subs, ...o.plans]) x.id = safe(x.id);
    for (const x of o.tx) if (x.item != null && !Object.hasOwn(ITEMS, x.item)) delete x.item;
    for (const x of o.tx) if (x.sub != null) x.sub = safe(x.sub);
    for (const b of o.subs) { if (!/^#[0-9a-f]{3,8}$/i.test(b.color)) b.color = '#7c7df2'; if (b.icon != null && !GEN.some(q => q.k === b.icon)) delete b.icon; }
    return o;
  }
  let raw = null; try { raw = localStorage.getItem(KEY); s = JSON.parse(raw); } catch {}
  if (raw && !valid(s)) try { localStorage.setItem(KEY + '-unreadable', raw); } catch {} // 讀不懂也不要丟掉
  s = upgrade(valid(s) ? s : demo());
  sync(); save();
  const mon = b => b.trial ? 0 : toBase(b.price, b.cur) / b.every;
  const active = () => s.subs.filter(b => !b.end);
  const api = {
    get s() { return s; }, save, sync, active,
    idle: () => active().filter(b => !b.trial && b.lastUsed && dayDiff(b.lastUsed, today()) >= IDLE_DAYS),
    toBase, mon, sumMon: L => fix(L.reduce((a, b) => a + mon(b), 0), s.cur),
    subMonth: m => fix(s.subs.reduce((a, b) => a + (b.start <= m && (!b.end || m < b.end) ? mon(b) : 0), 0), s.cur),
    subNow: () => fix(active().reduce((a, b) => a + mon(b), 0), s.cur),
    balance: () => s.opening + s.tx.reduce((a, x) => a + (x.date <= today() ? x.amt : 0), 0),
    pending: () => active().filter(b => b.next === ym(new Date())),
    reserved: () => s.plans.reduce((a, p) => { let n = 0, m = p.start; const now = ym(new Date()); while (m <= now && n < p.months) { n++; m = addMonths(m, 1); } return a + n * p.monthly; }, 0),
    pendingSum() { return this.pending().reduce((a, b) => a + toBase(b.price, b.cur), 0); },
    spendable() { return fix(this.balance() - this.pendingSum() - this.reserved(), s.cur); },
    spent: (from, to, cat) => s.tx.reduce((a, x) => a + (x.amt < 0 && x.date >= from && x.date <= to && (!cat || x.cat === cat) ? -x.amt : 0), 0),
    income: m => s.tx.reduce((a, x) => a + (x.amt > 0 && x.date.startsWith(m) ? x.amt : 0), 0),
    addTx(x) { x = { id:uid(), date:today(), ...x }; s.tx.push(x); save(); return x; },
    setCur(c, convert) {
      const old = s.cur, v = n => fix(Rates.conv(n, old, c), c);
      if (convert) { for (const x of s.tx) { if (x.org?.cur === c) { x.amt = Math.sign(x.amt) * x.org.amt; delete x.org; } else { x.org ||= { cur:old, amt:Math.abs(x.amt) }; x.amt = v(x.amt); } }
        s.opening = v(s.opening); s.budget = v(s.budget); if (s.goal !== null) s.goal = v(s.goal); for (const k in s.caps) s.caps[k] = v(s.caps[k]); for (const p of s.plans) p.monthly = v(p.monthly); }
      else for (const b of s.subs) if (b.cur === old) b.cur = c;
      s.cur = c; save();
    },
    delTx(id) { s.tx = s.tx.filter(x => x.id !== id); save(); },
    cancel(ids) { for (const b of s.subs) if (ids.includes(b.id)) { b.end = ym(new Date()); b.todo = true; } save(); },
    reset(kind) { const keep = { cur:s.cur, name:s.name, rate:s.rate, fee:s.fee }; s = kind === 'demo' ? upgrade(demo()) : Object.assign(blank(), keep); sync(); save(); },
    load(o) { if (!valid(o)) return false; s = upgrade(o); sync(); save(); return true; },
  };
  return api;
})();
const money = (n, c = Store.s.cur) => { const a = Math.abs(n), r = Math.round(a * 100) / 100; return (n < -.004 ? '−' : '') + CUR[c][0] + r.toLocaleString('en-US', { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
const fv = (m, months, rate) => { const r = rate / 1200; return r ? m * ((1 + r) ** months - 1) / r * (1 + r) : m * months; };
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// 聊天語意解析（規則式，不連網）
const CN = { 一:1, 二:2, 兩:2, 三:3, 四:4, 五:5, 六:6, 七:7, 八:8, 九:9, 十:10 };
function parse(raw) {
  let t = raw.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/(\d),(?=\d{3})/g, '$1').trim();
  const o = { raw, date: today() }; let m;
  if (m = t.match(/(\d+|[一二兩三四五六七八九十])\s*個?人/)) { o.people = CN[m[1]] || +m[1]; t = t.replace(m[0], ' '); }
  for (const [c, re] of CUR_WORDS) if (re.test(t)) { o.cur = c; t = t.replace(re, ' '); break; }
  o.svc = findSvc(raw);
  const rel = { 大前天:3, 前天:2, 昨天:1, 昨晚:1, 今天:0 };
  for (const k in rel) if (t.includes(k)) { o.date = daysAgo(rel[k]); o.day = k; t = t.replace(k, ' '); break; }
  // 有單位的數字優先，否則取最後一個（「iPhone 15 手機殼 300」記 300）
  const nums = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(萬|千|k(?![a-z]))?\s*(元|塊錢|塊|圓)?/gi)];
  if (m = nums.find(x => x[2] || x[3]) || nums.at(-1)) { o.amt = +m[1] * ({ 萬:1e4, 千:1e3, k:1e3, K:1e3 }[m[2]] || 1); t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); }
  o.note = t.replace(/NT\$|\$|花了|花費|支出|記一筆|記帳|幫我記|幫我|，|,|。/gi, ' ').replace(/\s+/g, ' ').trim();
  o.cat = Object.keys(CATS).reverse().find(k => CATS[k].k.test(raw)) || 'other';
  // 具體關鍵字優先於「買」
  if (o.cat === 'shop') o.cat = ['food','move','home','fun','health'].find(k => CATS[k].k.test(raw)) || 'shop';
  if (o.cat === 'income' && /包.*紅包|給.*(紅包|零用錢)|紅包給|付.*薪/.test(raw)) o.cat = 'other'; // 給出去的不是收入
  if (o.cat === 'other') o.item = matchItem(raw, 'other');
  o.item ||= matchItem(raw, o.cat) || o.cat;
  const q = raw;
  o.intent = o.cur && o.amt && /多少|等於|換算|匯率|換成/.test(q) ? 'conv'
    : /預算/.test(q) ? 'budget'
    : o.svc && /取消|退訂|不用了/.test(q) ? 'cancelsub'
    : (o.svc && /訂閱|訂了|新增|加入|開通/.test(q)) || /(新增|加入|加)\S*訂閱/.test(q) ? 'addsub'
    : /分帳|平分|均分|分攤|\bAA\b|怎麼分/i.test(q) || (o.people && o.amt) ? 'split'
    : /沒在用|檢查.*訂閱|取消.*訂閱|訂閱.*(哪|多少|取消|清|\?|？)|^我?的?訂閱$/.test(q) ? 'subs'
    : /存錢|存起來|(每|個)月.*存|^存\s*\d|儲蓄|基金|存多少/.test(q) ? 'save'
    : o.amt && /(可以|能不能|能|夠|買得起|該不該).*(嗎|\?|？|不)/.test(q) ? 'afford'
    : /怎麼省|省錢|省下|少花|省比較/.test(q) ? 'cuts'
    : /接下來|要付什麼|(會|要|快)扣|帳單/.test(q) ? 'coming'
    : /餘額|剩多少|剩下|可花|可以花|還有多少|還能花/.test(q) ? 'balance'
    : /財務|體檢|健檢|儲蓄率|分析/.test(q) ? 'insight'
    : /去哪|花.*哪|最多|花太多/.test(q) ? 'where'
    : /多少|總共|統計/.test(q) ? 'sum'
    : o.amt ? 'log' : /你好|嗨|哈囉|hi|hello|早安|晚安/i.test(q) ? 'hi' : /謝/.test(q) ? 'thanks' : 'help';
  return o;
}
