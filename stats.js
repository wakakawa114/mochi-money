// 統計頁：上半是純計算（Stat，可以單獨測試），下半是四個分頁的畫面。期間用日期開頭表示：'2026-12' 是一個月，'2026' 是一年。
const FIXED = ['rent', 'water', 'power', 'stove', 'net', 'phone', 'insure', 'school', 'tax'];
const WANT = ['coffee', 'drink', 'snack', 'night', 'liquor', 'plane', 'sofa', 'gym', 'beauty', 'gift', 'hongout'];
const repList = out => out ? st().outs : st().incs; // 固定支出、固定收入
const dayAdd = (d, n) => { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() + n); return ymd(q); };
const Stat = {
  tx: (p, f) => st().tx.filter(x => x.date.startsWith(p) && x.date <= today() && (!f || f(x))),
  add: L => fix(L.reduce((a, x) => a + Math.abs(x.amt), 0), st().cur),
  out: p => Stat.add(Stat.tx(p, x => x.amt < 0)), in: p => Stat.add(Stat.tx(p, x => x.amt > 0)),
  prev: p => p.length === 4 ? String(p - 1) : addMonths(p, -1),
  now: p => today().startsWith(p),
  // 還沒過完的期間，跟上一期的同一天比才公平
  prevOut(p) { const q = Stat.prev(p), d = today(), cut = Stat.now(p) ? q + d.slice(p.length) : q + '~'; return Stat.add(st().tx.filter(x => x.amt < 0 && x.date.startsWith(q) && x.date <= cut)); },
  first: () => st().tx.reduce((a, x) => x.date < a ? x.date : a, today()).slice(0, 7),
  // 從哪天開始記的。begin 是最早一筆；start 是最早一筆日常花費，補記的薪水、房租不算，平均都從這天起算，不然前面空白的日子會把平均拉低
  begin: () => st().tx.reduce((a, x) => x.date < a ? x.date : a, today()),
  start: () => st().tx.reduce((a, x) => x.amt < 0 && x.date <= today() && (!a || x.date < a) && !Stat.fixed(x) ? x.date : a, '') || Stat.begin(),
  WEEK: 7, enough: () => dayDiff(Stat.start(), today()) + 1 >= Stat.WEEK, // 記滿一週才估，記一兩天就往後推會差很多
  whole: m => m < today().slice(0, 7) && Stat.start() <= m + '-07', // 從頭記到尾的月份；月初晚幾天才開始的也算
  ran(p, from) { const { past } = Stat.days(p), skip = !past || from > p + '-31' ? past : from.startsWith(p) ? +from.slice(8) - 1 : 0; return { skip, n: past - skip }; }, // 這個月有在記的天數
  // 之前最多 n 個月份（有開始記帳的）
  past(m, n) { const a = [], f = Stat.first(); for (let i = 1; i <= n; i++) { const q = addMonths(m, -i); if (q >= f) a.push(q); } return a; },
  full: (m, n) => Stat.past(m, n).filter(Stat.whole),
  avgOut(m, n = 3, f) { const L = Stat.full(m, n); return L.length ? L.reduce((a, q) => a + Stat.add(Stat.tx(q, x => x.amt < 0 && (!f || f(x)))), 0) / L.length : 0; },
  fixed: x => x.amt < 0 && (x.inc || x.cat === 'sub' || x.cat === 'debt' || FIXED.includes(itemOf(x).k)),
  want: x => x.amt < 0 && (['fun', 'shop', 'sub'].includes(x.cat) && !['book', 'daily'].includes(itemOf(x).k) || WANT.includes(itemOf(x).k) || x.cat === 'other' && !itemOf(x).my && !['pet', 'school', 'insure', 'tax', 'hair', 'elder', 'baby', 'donate', 'fee'].includes(itemOf(x).k)),
  balanceAt: d => fix(st().opening + st().tx.reduce((a, x) => a + (x.date <= d ? x.amt : 0), 0) - Lend.out(st(), d), st().cur),
  days(p) { const n = new Date(+p.slice(0, 4), +p.slice(5), 0).getDate(); return { n, past: Stat.now(p) ? +today().slice(8) : p > today() ? 0 : n }; },
  daily(p) { const D = {}; for (const x of Stat.tx(p, x => x.amt < 0)) D[x.date] = (D[x.date] || 0) - x.amt; return D; },
  // 月底預估：固定的算實際＋還沒扣的，其他照每天的平均往後推。這個月記不到一週就看最近 30 天的，剛開始記的先不估
  forecast(m) {
    if (!Stat.now(m) || !Stat.enough()) return null; const { n, past } = Stat.days(m), L = Stat.tx(m, x => x.amt < 0), fx = Stat.add(L.filter(Stat.fixed)), va = Stat.add(L.filter(x => !Stat.fixed(x)));
    const due = Store.pendingSum(), usual = Stat.avgOut(m, 3, Stat.fixed), fixedAll = Math.max(fx + due, usual); const a = Stat.ran(m, Stat.start()).n, day = a >= Stat.WEEK ? va / a : Stat.usual(30); return { out: fix(fixedAll + va + day * (n - past), st().cur), day: fix(day, st().cur), left: n - past };
  },
  // 最近 n 天平均一天花多少，不含固定支出
  usual(n) { const t = today(), from = [dayAdd(t, 1 - n), Stat.start()].sort()[1]; return Stat.add(st().tx.filter(x => x.amt < 0 && x.date >= from && x.date <= t && !Stat.fixed(x))) / (dayDiff(from, t) + 1); },
  health(p) {
    const inc = Stat.in(p), out = Stat.out(p), fx = Stat.add(Stat.tx(p, Stat.fixed)), sub = Stat.add(Stat.tx(p, x => x.amt < 0 && x.cat === 'sub')), m = p.length === 4 ? (Stat.now(p) ? today().slice(0, 7) : p + '-12') : p, avg = Stat.avgOut(m) || (Stat.whole(m) ? Stat.out(m) : 0), bal = Stat.balanceAt(p > today() ? today() : Stat.now(p) ? today() : p + '~');
    return { inc, out, save: inc ? (inc - out) / inc * 100 : null, fixed: inc ? fx / inc * 100 : null, sub: out && Stat.enough() ? sub / out * 100 : null, fund: avg ? Math.max(0, bal) / avg : null, fx, avg, bal };
  },
  split(p) { const o = Stat.tx(p, x => x.amt < 0), want = Stat.add(o.filter(Stat.want)), need = fix(Stat.add(o) - want, st().cur), inc = Stat.in(p), base = Math.max(inc, need + want) || 1; return { need, want, save: Math.max(0, fix(inc - need - want, st().cur)), base, inc }; },
  top(p, n = 5) { const N = {}; for (const x of Stat.tx(p, x => x.amt < 0)) { const k = thing(x), q = N[k] ||= { k, name: k.startsWith('note:') ? k.slice(5) : itemOf(x).n, n: 0, v: 0, x }; q.n++; q.v -= x.amt; } return Object.values(N).filter(q => q.n > 1).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, n); },
  // 某個月的訂閱扣款：已經扣的看紀錄，還沒扣的照週期往後推
  charges(m) {
    const L = st().tx.filter(x => x.cat === 'sub' && x.amt < 0 && x.date.startsWith(m)).map(x => ({ date: x.date, name: x.note, v: -x.amt, b: st().subs.find(b => b.id === x.sub), x, paid: true }));
    for (const b of Store.active()) { let k = b.next, first = true; while (k < m) { k = addMonths(k, b.every); first = false; } if (k === m) L.push({ date: dueDate(m, b.day), name: b.name, v: Store.toBase(b.price, b.cur), b, trial: b.trial && first }); }
    return L.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v);
  },
  // 今天還能花多少：收入扣掉想存的、固定支出和已經花的，剩下的平均分給剩下的日子
  plan() {
    const c = st().cur, m = today().slice(0, 7), { n, past } = Stat.days(m), L = Stat.tx(m, x => x.amt < 0), fx = Stat.add(L.filter(Stat.fixed)), va = Stat.add(L.filter(x => !Stat.fixed(x))), vt = Stat.add(L.filter(x => !Stat.fixed(x) && x.date === today()));
    const got = Stat.in(m), soon = fix(Store.paydays(m + '-31').reduce((a, e) => a + e.v, 0), c), P = Stat.past(m, 3).map(Stat.in).filter(Boolean), inc = Math.max(got + soon, P.length ? Math.min(...P) : 0), b = st().budget; if (!inc && !(b > 0)) return null;
    const due = fix(Math.max(Store.pendingSum(), Stat.avgOut(m, 3, Stat.fixed) - fx, 0), c), top = Math.max(0, inc - fx - due), own = st().goal !== null, goal = Math.min(top, own ? st().goal : b > 0 ? Math.max(0, inc - b) : inc * .2);
    const save = inc - goal, limit = !inc ? b : own && b > 0 ? Math.min(b, save) : b > 0 ? b : save, pool = limit - fx - due, free = pool - va, left = n - past + 1, per = (free + vt) / left;
    return { inc, guess: inc > got, goal: fix(goal, c), top, limit, byBudget: b > 0 && limit === b, fx, due, pool: fix(pool, c), va, vt, free: fix(free, c), left, per: fix(Math.max(0, per), c), now: fix(per - vt, c), used: pool > 0 ? va / pool * 100 : 100, time: past / n * 100 };
  },
  // 每個月固定出現一次的帳（房租、水電、薪水）：最近連續兩個月都有才算
  regular() {
    const m = today().slice(0, 7), Q = [m, ...Stat.past(m, 2)], N = {}, own = x => x.inc || repList(x.amt < 0).some(q => q.item === itemOf(x).k && (q.name === x.note || q.amt === (x.org?.amt || Math.abs(x.amt)))); // 固定收支有自己的日期，不用猜
    for (const x of st().tx) { const i = Q.indexOf(x.date.slice(0, 7)); if (i < 0 || x.date > today() || x.sub || x.debt || own(x) || x.cat === 'sub' || !(x.amt > 0 ? itemOf(x).k === 'salary' : Stat.fixed(x))) continue; const q = N[(x.amt > 0 ? '+' : '-') + thing(x)] ||= []; (q[i] ||= []).push(x); }
    // 備註每個月不同（6 月房租、7 月房租）還是同一件事；同一個月有兩筆以上才用備註分開
    const S = Object.values(N).flatMap(q => { if (!q.some(L => L.length > 1)) return [q]; const P = {}; q.forEach((L, i) => L.forEach(x => ((P[x.note] ||= [])[i] ||= []).push(x))); return Object.values(P); });
    return S.filter(q => (q[1]?.length === 1) && (q[0]?.length === 1 || q[2]?.length === 1)).map(q => ({ x: (q[0] || q[1])[0], paid: !!q[0], day: +(q[1] || q[0])[0].date.slice(8) }));
  },
  // 接下來 n 天：會扣的、會進來的，加上平常每天的花費，算出每一天的餘額
  coming(n = 30) {
    const t = today(), m = t.slice(0, 7), end = dayAdd(t, n), E = [], c = st().cur;
    for (const q of Debt.due(st(), dayAdd(t, 1), end)) if (!q.card) E.push({ date: q.date, name: q.d.name, v: -q.v, d: q.d }); for (const e of Store.paydays(end)) if (e.date > t) E.push({ date: e.date, name: nameText(repTx(e.q)), v: e.v, q: e.q }); for (const e of Store.bills(end)) if (e.date > t) E.push({ date: e.date, name: nameText(repTx(e.q)), v: -e.v, q: e.q });
    for (let i = 0; i < 3; i++) { const q = addMonths(m, i); for (const b of Stat.charges(q)) if (!b.paid && b.date > t && b.date <= end) E.push({ date: b.date, name: b.name, v: -b.v, b: b.b });
      for (const r of Stat.regular()) { let d = dueDate(q, r.day), late = false; if (!i) { if (r.paid || dayDiff(d, t) > 10) continue; if (d <= t) { d = dayAdd(t, 1); late = true; } } if (d <= end) E.push({ date: d, name: nameText(r.x), v: r.x.amt, x: r.x, late }); } }
    E.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v);
    const few = !Stat.enough(), day = few ? 0 : Stat.usual(60);
    let v = Store.free(); const line = [v]; for (let i = 1; i <= n; i++) { const d = dayAdd(t, i); v -= day; for (const e of E) if (e.date === d) v += e.v; line.push(v); }
    const i = line.indexOf(Math.min(...line)); return { few, E, line: line.map(q => fix(q, c)), day: fix(day, c), low: fix(line[i], c), at: dayAdd(t, i), lowI: i, out: fix(E.reduce((a, e) => a + (e.v < 0 ? -e.v : 0), 0), c), pay: E.find(e => e.v > 0) };
  },
  // 每一類跟前三個月的平均比；還沒過完的月份只比到同一天
  diff(m) {
    const L = Stat.full(m, 3); if (!L.length) return null; const day = Stat.now(m) ? today().slice(8) : '31', c = st().cur, out = Stat.tx(m, x => x.amt < 0);
    const D = Object.keys(CATS).filter(k => k !== 'income').map(k => { const X = out.filter(x => x.cat === k), v = Stat.add(X), a = fix(L.reduce((s, q) => s + Stat.add(Stat.tx(q, x => x.amt < 0 && x.cat === k && x.date.slice(8) <= day)), 0) / L.length, c); return { k, v, a, d: fix(v - a, c), big: X.sort((p, q) => p.amt - q.amt)[0] }; }).filter(q => q.d);
    return { D: D.sort((a, b) => Math.abs(b.d) - Math.abs(a.d)), sum: fix(D.reduce((a, q) => a + q.d, 0), c), n: L.length };
  },
  // 可以少花的項目：最近 90 天常買的「想要」，換算成一個月
  cuts() {
    const t = today(), from = [dayAdd(t, -89), Stat.start()].sort()[1], span = dayDiff(from, t) + 1, N = {}; if (span < 14) return [];
    for (const x of st().tx) if (x.date >= from && x.date <= t && x.cat !== 'sub' && !Stat.fixed(x) && (Stat.want(x) || itemOf(x).k === 'taxi')) { const k = itemOf(x).k, q = N[k] ||= { k, n: 0, v: 0 }; q.n++; q.v -= x.amt; }
    return Object.values(N).filter(q => q.n >= 3 && !st().caps[q.k]).map(q => ({ k: q.k, n: q.n / span * 30.4, v: q.v / span * 30.4 })).sort((a, b) => b.v - a.v).slice(0, 3);
  },
  caps(m) { return Object.entries(st().caps).map(([k, cap]) => { const used = Stat.add(Stat.tx(m, x => x.amt < 0 && itemOf(x).k === k)); return { k, cap, used, left: fix(cap - used, st().cur) }; }).sort((a, b) => b.used / b.cap - a.used / a.cap); },
  // 從紀錄裡挑出值得看的事，每一條都是算出來的事實。t、s 給聊天用；h 標題、b 大字、n 補充、c 兩條比較，給分析頁的小卡用
  finds(p) {
    const F = [], year = p.length === 4, c = st().cur, r = v => money(fix(v, c)), w = pname(p), out = Stat.tx(p, x => x.amt < 0), total = Stat.add(out); if (!out.length) return F;
    if (!year) { // 跟前三個月的平均比；還在進行中的月份只比到同一天
      const L = Stat.full(p, 3), day = Stat.now(p) ? today().slice(8) : '31', D = L.length < 2 ? [] : Object.keys(CATS).filter(k => k !== 'income').map(k => { const a = L.reduce((s, q) => s + Stat.add(Stat.tx(q, x => x.amt < 0 && x.cat === k && x.date.slice(8) <= day)), 0) / L.length, v = Stat.add(out.filter(x => x.cat === k)); return { k, a, v, d: v - a }; }).sort((a, b) => b.d - a.d);
      const up = D[0], dn = D.at(-1), big = total * .04; if (up && up.d > big && up.a) F.push({ k: up.k, t: $t`${CATS[up.k].n}比平常多 ${r(up.d)}`, s: $t`前 ${L.length} 個月同期平均 ${r(up.a)}，${w} ${r(up.v)}`, cat: up.k, h: $t`${CATS[up.k].n}比平常多`, b: r(up.d), c: [[$t`平常`, up.a], [w, up.v, 1]] }); if (dn && -dn.d > big) F.push({ k: dn.k, t: $t`${CATS[dn.k].n}比平常少 ${r(-dn.d)}`, s: $t`前 ${L.length} 個月同期平均 ${r(dn.a)}，${w} ${r(dn.v)}`, cat: dn.k, h: $t`${CATS[dn.k].n}比平常少`, b: r(-dn.d), c: [[$t`平常`, dn.a], [w, dn.v, 1]] }); }
    const N = {}; for (const x of out) if (!Stat.fixed(x)) { const k = itemOf(x).k, q = N[k] ||= { k, n: 0, v: 0 }; q.n++; q.v -= x.amt; }
    const small = Object.values(N).filter(q => q.n >= 5 && ITEMS[q.k].n && WANT.includes(q.k)).sort((a, b) => b.v - a.v)[0]; if (small) F.push({ k: small.k, t: $t`${ITEMS[small.k].n}買了 ${small.n} 次，共 ${r(small.v)}`, s: year ? $t`平均一次 ${r(small.v / small.n)}` : $t`平均一次 ${r(small.v / small.n)}，照這樣一年約 ${r(small.v / Math.max(Stat.WEEK, Stat.ran(p, Stat.start()).n) * 365)}`, cat: ITEMS[small.k].cat, h: $t`${ITEMS[small.k].n}買了 ${small.n} 次`, b: r(small.v), n: $t`平均一次 ${r(small.v / small.n)}` });
    const one = out.filter(x => !Stat.fixed(x)).sort((a, b) => a.amt - b.amt)[0]; if (one && out.length > 3) F.push({ k: itemOf(one).k, t: $t`最大一筆是「${esc(nameText(one))}」${r(-one.amt)}`, s: $t`${md(one.date)}，占${w}支出 ${Math.max(1, Math.round(-one.amt / total * 100))}%（不含固定支出）`, tx: one.id, h: $t`最大一筆`, b: r(-one.amt), n: esc(nameText(one)) + COMMA + md(one.date) });
    const day = Stat.daily(p), wk = [[0, new Set()], [0, new Set()]]; { const f = Stat.start(), a = new Date((year ? p + '-01-01' : p + '-01') + 'T12:00'); for (let d = a; ymd(d).startsWith(p) && ymd(d) <= today(); d.setDate(d.getDate() + 1)) if (ymd(d) >= f) wk[d.getDay() % 6 ? 0 : 1][1].add(ymd(d)); }
    for (const x of out) if (!Stat.fixed(x)) wk[new Date(x.date + 'T12:00').getDay() % 6 ? 0 : 1][0] -= x.amt; const [a, b] = wk.map(q => q[1].size ? q[0] / q[1].size : 0); if (wk[1][1].size > 1 && a && b && Math.max(a, b) / Math.min(a, b) > 1.25) F.push({ k: b > a ? 'party' : 'lunch', t: b > a ? $t`週末一天花 ${r(b)}，平日 ${r(a)}` : $t`平日一天花 ${r(a)}，週末 ${r(b)}`, s: b > a ? $t`週末多了 ${Math.round((b / a - 1) * 100)}%（不含固定支出）` : $t`平日多了 ${Math.round((a / b - 1) * 100)}%（不含固定支出）`, h: b > a ? $t`週末一天花` : $t`平日一天花`, b: r(Math.max(a, b)), c: [[$t`平日`, a, a > b], [$t`週末`, b, b > a]] });
    if (Store.subNow() > 0) F.push({ k: 'sub', t: $t`訂閱一年要 ${r(Store.subNow() * 12)}`, s: $t`現在有 ${Store.active().length} 個，平均每月 ${r(Store.subNow())}`, subs: 1, h: $t`訂閱一年要`, b: r(Store.subNow() * 12), n: $t`${Store.active().length} 個，平均每月 ${r(Store.subNow())}` });
    if (!year) { const s = Stat.start(), past = Stat.ran(p, s).n, no = past - Object.keys(day).filter(d => d >= s).length; if (no > 0) F.push({ k: 'pocket', t: $t`${w}有 ${no} 天沒花錢`, s: $t`${past} 天裡的 ${Math.round(no / past * 100)}%`, h: $t`沒花錢的日子`, b: $t`${no} 天`, n: $t`${past} 天裡的 ${Math.round(no / past * 100)}%` }); }
    return F;
  },
};

/* ---------- 圖表共用 ---------- */
const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image href="grain.webp?v=4229e8" width="128" height="128"/></pattern><pattern id="g-dk" width="128" height="128" patternUnits="userSpaceOnUse"><image href="cg.webp?v=4229e8" width="128" height="128"/></pattern><pattern id="g-wm" width="128" height="128" patternUnits="userSpaceOnUse"><image href="cgw.webp?v=4229e8" width="128" height="128"/></pattern><pattern id="g-br" width="128" height="128" patternUnits="userSpaceOnUse"><image href="dry.webp?v=4229e8" width="128" height="128"/></pattern><linearGradient id="g-lrg" x1=".2" y1=".1" x2=".9" y2=".9"><stop offset=".2" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="g-lr" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#g-lrg)"/></mask></defs></svg>';
document.body.insertAdjacentHTML?.('afterbegin', DEFS);
// ---------- 手繪風景：和記帳圖示同一支筆。不會動的（山丘、樹、雲）先畫好存成 hl-*.webp，原稿在 tools/scene.html；跟著數字變的就用下面幾個補上粗顆粒、刷痕和小草
const landSrc = () => `hl-${skyNow()}.webp?v=4229e8`, landImg = (w, top) => `<image class="hl" href="${landSrc()}" y="${(-top * w / 362).toFixed(1)}" width="${w}" height="${(w * 1809 / 960).toFixed(1)}"/>`; // 一張圖裡由上往下：標題卡 0、半圓儀表 150、還款的山 372
const sunDot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffc24d" stroke="#fffaf5" stroke-width="2.4"/><g mask="url(#g-lr)"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-wm)"/></g>`;
let clipN = 0; // area 是山的形狀，line 是稜線，P 是稜線上的點，base 是山腳
function hillInk(area, line, P, base, end = 320) {
  const id = 'hc' + ++clipN % 40, at = x => { const i = Math.max(1, P.findIndex(q => q[0] >= x)), a = P[i - 1], b = P[i] || a; return a[1] + (b[1] - a[1]) * (b[0] - a[0] ? (x - a[0]) / (b[0] - a[0]) : 0); };
  const G = [[.12, .5], [.3, .75], [.47, .35], [.66, .7], [.85, .45]].map(([f, k]) => { const x = P[0][0] + (end - P[0][0]) * f, y = at(x), h = base - y; return h > 26 ? `M${x.toFixed(1)} ${(y + 14 + (h - 20) * k).toFixed(1)}l-2-5m5 5v-6.500m3 6.500l2-5` : ''; }).join('');
  return `<clipPath id="${id}"><path d="${area}"/></clipPath><g mask="url(#g-lr)"><path d="${area}" fill="url(#g-dk)" opacity=".42"/></g><g clip-path="url(#${id})" fill="none" stroke="url(#g-br)" stroke-linecap="round"><path d="${line}" stroke-width="7" transform="translate(-4 9)" stroke-dasharray="92 50 66 38 80 60"/><path d="${line}" stroke-width="5" transform="translate(4 21)" stroke-dasharray="54 88 48 70" stroke-dashoffset="-34"/></g><path d="${line}" fill="none" stroke="#fffaf5" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="${G}" fill="none" stroke="#33406b" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`;
}
const IN = '#1f9e8f', OUT = '#f0653f', REST = '#9a96aa';
// 色塊撒一層細顆粒
const slab = (x, y, w, h, c, o = 1) => { const b = `x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(5, w / 2.6, h / 2)}"`; return `<g class="sl" opacity="${o}"><rect ${b} fill="${c}"/><rect ${b} fill="url(#grain)"/></g>`; };
// 同色的長條合成一筆畫：一根一根各套半透明和顆粒，iPhone 一次畫幾十根會頓一下
const slabs = (L, c, o = 1) => { const d = L.map(([x, y, w, h]) => { const r = Math.min(5, w / 2.6, h / 2), f = v => +v.toFixed(2); return `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(2 * r - w)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(2 * r - h)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}z`; }).join(''); return d && `<g class="sl" opacity="${o}"><path d="${d}" fill="${c}"/><path d="${d}" fill="url(#grain)"/></g>`; };
const short = (v, real) => { if (veil && !real) return ''; const a = Math.abs(v); if (!ZH && !(WAN && ['TWD', 'JPY', 'KRW'].includes(st().cur)) && a >= 1e3) return (v < 0 ? '−' : '') + (a >= 1e6 ? dec(+(a / 1e6).toFixed(1)) + 'M' : dec(+(a / 1e3).toFixed(a < 1e4 ? 1 : 0)) + 'k'); const z = WAN && ['TWD', 'JPY', 'KRW'].includes(st().cur); return (v < 0 ? '−' : '') + (z && a >= 1e4 ? dec(+(a / 1e4).toFixed(a < 1e5 ? 1 : 0)) + WAN : !z && a >= 1e6 ? dec(+(a / 1e6).toFixed(1)) + 'M' : !z && a >= 1e4 ? dec(+(a / 1e3).toFixed(0)) + 'k' : numf(Math.round(a))); };
const niceMax = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 3, 4, 5, 7.5, 10].find(k => k * p >= v) * p; };
const T = (x, y, t, a = '', o = '') => `<text x="${x}" y="${y}" ${a ? `text-anchor="${a}"` : ''} ${o}>${t}</text>`;

// 支出照類別分、收入照項目分；選了一類就看裡面的項目
function groups(p, income, cat) {
  const n = {}; for (const x of Stat.tx(p)) if (x.amt > 0 === income && (!cat || x.cat === cat)) { const k = income || cat ? itemOf(x).k : x.cat; n[k] = (n[k] || 0) + Math.abs(x.amt); }
  const sum = Object.values(n).reduce((a, b) => a + b, 0) || 1; return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v: fix(v, st().cur), pct: v / sum * 100, n: !income && !cat ? CATS[k].n : ITEMS[k].n, c: ITEMS[k].c }));
}
const barRow = (g, max, i, on) => `<button type="button" class="bar" data-g="${g.k}" aria-pressed="${on}" style="--k:${g.c};--w:${Math.max(2, g.v / max * 100)}%;--i:${i}">${tile(g.k)}<span><b>${g.n}<small>${g.pct < 1 ? '<1' : Math.round(g.pct)}%</small></b><strong>${big(g.v)}</strong><u></u></span></button>`;
function catBars(m) { const L = groups(m, false); return L.length ? `<div class="bars2 anim">${L.map((g, i) => barRow(g, L[0].v, i, false)).join('')}</div>` : `<p class="sub">${$t`這個月還沒有支出。`}</p>`; }

/* ---------- 三種看法：流向、圓環、方塊 ---------- */
function flowChart(p) {
  const I = groups(p, true), O = groups(p, false), inc = Stat.in(p), out = Stat.out(p), left = fix(inc - out, st().cur), total = Math.max(inc, out); if (!total) return '';
  const L = [...I.slice(0, 5), ...(I.length > 5 ? [{ k: '', n: $t`其他收入`, v: I.slice(5).reduce((a, g) => a + g.v, 0), c: REST }] : []), ...(left < 0 ? [{ k: '', n: $t`動用原有餘額`, v: -left, c: REST }] : [])], R = [...O.map(g => ({ ...g, go: g.k })), ...(left > 0 ? [{ k: '', n: $t`留下來`, v: left, c: IN }] : [])];
  const S = 190 / total, H0 = a => a.reduce((h, g) => h + Math.max(g.v * S, 18) + 6, -6), H = Math.max(H0(L), H0(R), 190) + 12, mid = (H - total * S) / 2;
  const col = (a, x0, x1, side) => { let y = (H - H0(a)) / 2, m = mid; return a.map(g => { const h = Math.max(1.5, g.v * S), slot = Math.max(h, 18), t = y + (slot - h) / 2, b = m; y += slot + 6; m += g.v * S; const c = (x0 + x1) / 2, h2 = g.v * S;
    const d = side ? `M${x0} ${b}C${c} ${b} ${c} ${t} ${x1} ${t}V${t + h}C${c} ${t + h} ${c} ${b + h2} ${x0} ${b + h2}Z` : `M${x0} ${t}C${c} ${t} ${c} ${b} ${x1} ${b}V${b + h2}C${c} ${b + h2} ${c} ${t + h} ${x0} ${t + h}Z`;
    return `<g ${g.go ? `data-g="${g.go}"` : ''}><path d="${d}" fill="${g.c}" opacity=".34"/><path d="${d}" fill="url(#grain)" opacity=".7"/>${slab(side ? x1 : x0 - 7, t, 7, h, g.c)}${T(side ? x1 - 6 : x0 + 6, t + h / 2 + 4, `${g.n}<tspan dx="5" class="n">${short(g.v)}</tspan>`, side ? 'end' : '')}</g>`; }).join(''); };
  return `<svg class="flow" viewBox="0 0 320 ${H.toFixed(0)}" role="img" aria-label="${$t`收入 ${money(inc)} 流向各類支出 ${money(out)}`}">${col(L, 8, 146, 0)}${col(R, 153, 312, 1)}${slab(146, mid, 7, total * S, '#4a5685')}</svg>`;
}
function donut(L, sel, sweep = 1) {
  const P = (a, r) => `${(110 + Math.sin(a) * r).toFixed(1)} ${(110 - Math.cos(a) * r).toFixed(1)}`, T2 = Math.PI * 2 * sweep; let at = 0;
  const S = L.map(g => { const a = at / 100 * T2; at += g.pct; return { g, a, b: at / 100 * T2 }; });
  const seg = s => { const on = sel === s.g.k, R = on ? 104 : 100, r = 74, gap = L.length > 1 ? Math.min(.02, (s.b - s.a) / 4) : 0, a = s.a + gap, b = s.b - gap, n = Math.max(2, Math.ceil((b - a) * 14)), o = [], q = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; o.push(P(t, R)); q.unshift(P(t, r)); } return `M${o.join('L')}L${q.join('L')}Z`; };
  return `<svg viewBox="0 0 220 220" aria-hidden="true">${S.map(s => { const d = seg(s); return `<g data-g="${s.g.k}" opacity="${sel && sel !== s.g.k ? .35 : 1}"><path d="${d}" fill="${s.g.c}"/><path d="${d}" fill="url(#grain)" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></g>`; }).join('')}</svg>` +
    (sweep === 1 ? S.filter(s => s.g.pct >= 7).map((s, i) => { const m = (s.a + s.b) / 2; return `<span class="pin" style="left:${(110 + Math.sin(m) * 87) / 2.2}%;top:${(110 - Math.cos(m) * 87) / 2.2}%;--i:${i}">${art(s.g.k)}</span>`; }).join('') : '');
}
function blocks(L, sel) { // 面積等於金額
  const W = 320, H = 236, tot = L.reduce((a, g) => a + g.v, 0), out = []; let R = { x: 0, y: 0, w: W, h: H }, Q = L.map(g => ({ g, a: g.v / tot * W * H }));
  const worst = (r, s) => { const t = r.reduce((a, q) => a + q.a, 0); return Math.max(...r.map(q => Math.max(s * s * q.a / t / t, t * t / s / s / q.a))); };
  while (Q.length) { const s = Math.min(R.w, R.h); let r = [Q[0]], i = 1; while (i < Q.length && worst([...r, Q[i]], s) <= worst(r, s)) r.push(Q[i++]); const t = r.reduce((a, q) => a + q.a, 0) / s; let o = 0;
    for (const q of r) { const len = q.a / t; out.push({ g: q.g, ...(R.w >= R.h ? { x: R.x, y: R.y + o, w: t, h: len } : { x: R.x + o, y: R.y, w: len, h: t }) }); o += len; }
    R = R.w >= R.h ? { x: R.x + t, y: R.y, w: R.w - t, h: R.h } : { x: R.x, y: R.y + t, w: R.w, h: R.h - t }; Q = Q.slice(r.length); }
  return `<div class="tm">${out.map(b => `<button type="button" data-g="${b.g.k}" aria-label="${b.g.n} ${money(b.g.v)}" aria-pressed="${sel === b.g.k}" style="left:${b.x / W * 100}%;top:${b.y / H * 100}%;width:${b.w / W * 100}%;height:${b.h / H * 100}%"><i style="--k:${b.g.c}">${b.w > 56 && b.h > 66 ? art(b.g.k) : ''}${b.w > Math.max(44, ZH ? 0 : b.g.n.length * 9 + 6) && b.h > 34 ? `<b>${(!statIn && CATS[b.g.k]?.s) || b.g.n}</b>` : ''}${b.w > 56 && b.h > 48 ? `<small>${Math.round(b.g.pct)}%</small>` : ''}</i></button>`).join('')}</div>`;
}

/* ---------- 走勢 ---------- */
// 收入往上、支出往下，墨點是結餘
function monthBars(M, sel) {
  const D = M.map(m => ({ m, i: Stat.in(m), o: Stat.out(m) })), mx = niceMax(Math.max(1, ...D.map(d => Math.max(d.i, d.o)))), w = 292 / D.length, y0 = 92, k = 78 / mx, X = i => 28 + i * w, on = ([d]) => d.m >= Stat.first() && d.m <= ym(new Date());
  return `<svg class="ch" viewBox="0 0 320 200" role="img" aria-label="${$t`每月收入與支出`}">${[1, .5, -.5, -1].map(v => `<path class="gr" d="M28 ${y0 - v * 78}H320"/>${T(24, y0 - v * 78 + 4, D.some(d => d.i || d.o) ? short(Math.abs(v) * mx) : '', 'end')}`).join('')}\n  ${D.map((d, i) => { const o = d.m === sel ? 1 : .5, x = X(i) + w * .19, b = w * .62; return `<g>${d.i ? slab(x, y0 - d.i * k, b, d.i * k - 1, IN, o) : ''}${d.o ? slab(x, y0 + 1, b, d.o * k - 1, OUT, o) : ''}${T(X(i) + w / 2, 194, +d.m.slice(5), 'middle', d.m === sel ? 'class="on"' : '')}</g>`; }).join('')}\n  <path d="M28 ${y0}H320" stroke="#33406b" stroke-width="1"/>${(L => L.length ? `<path d="M${L.map(([d, i]) => `${X(i) + w / 2} ${y0 - (d.i - d.o) * k}`).join('L')}" fill="none" stroke="#33406b" stroke-width="1.200"/>` : '')(D.map((d, i) => [d, i]).filter(on))}${D.map((d, i) => !on([d]) ? '' : `<circle cx="${X(i) + w / 2}" cy="${y0 - (d.i - d.o) * k}" r="${d.m === sel ? 4 : 2.6}" fill="${d.m === sel ? '#33406b' : '#fff'}" stroke="#33406b" stroke-width="1.200"/>`).join('')}</svg>`;
}
// 折線：這一期（磚紅）對上一期（灰），可以拖著看
function lines(A, B, { max, ref, refName, xs, c = OUT, min = 0, unit = '' }) {
  const n = Math.max(A.length, B?.length || 0, xs.at(-1)[0] + 1), hi = niceMax(Math.max(1, max ?? 0, ref || 0, ...A, ...(B || []))), lo = min < 0 ? -niceMax(-min) : 0, X = i => 32 + i * 284 / Math.max(1, n - 1), Y = v => 14 + (hi - v) / (hi - lo) * 132, P = L => L.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), e = A.length - 1;
  return `<svg class="ch" viewBox="0 0 320 168" data-n="${n}" aria-hidden="true">${[hi, (hi + lo) / 2, lo].map(v => `<path class="gr" d="M32 ${Y(v)}H316"/>${T(28, Y(v) + 4, v && hi === 1 ? '' : short(v) + unit, 'end')}`).join('')}\n  ${A.length ? `<path d="M${X(0)} ${Y(Math.max(lo, 0))}L${P(A)}L${X(e)} ${Y(Math.max(lo, 0))}Z" fill="${c}" opacity=".18"/><path d="M${X(0)} ${Y(Math.max(lo, 0))}L${P(A)}L${X(e)} ${Y(Math.max(lo, 0))}Z" fill="url(#grain)"/>` : ''}\n  ${ref ? `<path d="M32 ${Y(ref)}H316" stroke="#33406b" stroke-width="1"/>${T(314, Y(ref) - 5, refName, 'end')}` : ''}${B?.length ? `<path d="M${P(B)}" fill="none" stroke="${REST}" stroke-width="1.800" stroke-linejoin="round"/>` : ''}${A.length ? `<path d="M${P(A)}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(e)}" cy="${Y(A[e])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>` : ''}\n  <g class="xh"><path stroke="#33406b" stroke-width="1" d="M0 8V148"/></g>${xs.map(([i, t]) => T(X(i), 163, t, i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle')).join('')}</svg>`;
}
// 拖曳或滑過時顯示那一點的數字
function scrub(box, n, x0, x1, show, rest) {
  const s = box?.querySelector('svg'), h = s?.querySelector('.xh'); if (!s) return; const at = e => { const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * 320 - x0) / (x1 - x0) * (n - 1)))); show(i); if (h) { h.style.opacity = .6; h.setAttribute('transform', `translate(${x0 + i * (x1 - x0) / Math.max(1, n - 1)})`); } };
  const off = () => { if (h) h.style.opacity = 0; rest?.(); }; s.onpointerdown = e => { s.setPointerCapture(e.pointerId); at(e); }; s.onpointermove = e => (e.pointerType === 'mouse' || e.buttons) && at(e); s.onpointerup = e => e.pointerType !== 'mouse' && off(); s.onpointerleave = s.onpointercancel = off;
}

/* ---------- 圖表進場 ---------- */
// 折線由左畫到右、柱子從底線長上來、格子一格一格亮起來。滑到那張圖才播；本來就有的長條動畫也一起等。
// 只有資料會動：格線、日期、長條底下的淺色軌道一開始就在
// 一張圖裡的東西每一格都要整張重畫，iPad 的圖大就會卡。所以播的時候把會動的部分疊成幾張小圖（.reel），只搬動小圖，播完拿掉、露出原來的圖
function reel(e, hide, build) {
  const was = hide.map(q => q.style.opacity), show = () => hide.forEach((q, i) => q.style.opacity = was[i]); hide.forEach(q => q.style.opacity = 0); let box, own, A = [];
  const end = () => { show(); box?.remove(); if (own) own.style.position = ''; box = own = null; };
  return { pause() {}, finish: end, play() {
    const b = e.getBoundingClientRect(); if (!b.width || !e.isConnected) return end(); const up = e.parentElement; if (getComputedStyle(up).position === 'static') { own = up; up.style.position = 'relative'; }
    box = el('div', 'reel'); box.setAttribute('aria-hidden', 'true'); e.after(box); const c = box.getBoundingClientRect(), z = c.width / 100 || 1, W = b.width / z, H = b.height / z; box.style.cssText = `left:${(b.x - c.x) / z}px;top:${(b.y - c.y) / z}px;width:${W}px;height:${H}px`; // 放大文字時 z 不是 1
    const copy = q => { const n = q.cloneNode(true); if (hide.includes(q)) n.style.opacity = was[hide.indexOf(q)]; return n; }, V = e.viewBox?.baseVal, s = V?.width ? W / V.width : 1;
    const go = (q, K, duration, delay = 0, easing = 'cubic-bezier(.22,.8,.3,1)') => { q.style.willChange = 'transform'; A.push(q.animate(K, { duration, delay, easing, fill: 'both' })); };
    const piece = (L, [x, y, w, h] = [V.x, V.y, V.width, V.height]) => { const d = el('div'), g = e.cloneNode(false); for (const a of ['id', 'role', 'aria-label', 'data-n', 'data-x', 'style']) g.removeAttribute(a); g.setAttribute('viewBox', [x, y, w, h].join(' ')); g.append(...L); d.style.cssText = `left:${(x - V.x) * s}px;top:${(y - V.y) * s}px;width:${w * s}px;height:${h * s}px`; d.append(g); box.append(d); return d; };
    const wipe = (d, ms, delay = 0, easing = 'cubic-bezier(.45,.1,.3,1)') => { d.style.overflow = 'hidden'; go(d, [{ transform: 'translateX(-100%)' }, { transform: 'none' }], ms, delay, easing); go(d.firstChild, [{ transform: 'translateX(100%)' }, { transform: 'none' }], ms, delay, easing); };
    build({ copy, piece, wipe, go, whole() { const d = el('div'), g = copy(e), i = el('div'); g.style.cssText += `;width:${W}px;height:${H}px;margin:0`; d.style.cssText = `left:-12px;top:-12px;width:${W + 24}px;height:${H + 24}px`; i.style.cssText = 'padding:12px;width:100%;height:100%;box-sizing:border-box'; i.append(g); d.append(i); box.append(d); return d; } });
    if (!A.length) return end(); Promise.all(A.map(a => a.finished)).then(end, end);
  } };
}
let chartIO, chartWait = new Map(), chartAt = 0; // chartAt：換頁的動畫演完（這個時間）圖表才開始長，不要擠在一起
function chartIn(r, now) {
  if (!now) { chartIO?.disconnect(); chartWait.forEach(A => A.forEach(a => a.finish())); chartWait = new Map(); }
  if (calm || document.hidden || !r.getAnimations) return;
  const out = 'cubic-bezier(.22,.8,.3,1)', N = new Map(), put = (box, a) => { a.pause(); N.has(box) ? N.get(box).push(a) : N.set(box, [a]); }, all = (q, f) => r.querySelectorAll(q).forEach(f);
  const run = (box, e, K, duration, delay = 0, easing = out) => put(box, e.animate(K, { duration, delay, easing, fill: 'backwards' }));
  const add = (e, hide, build) => hide.length && put(e, reel(e, hide, build)), wipe = (e, ms) => add(e, [e], k => k.wipe(k.whole(), ms));
  const flat = c => /^M\S+ \S+H\S+$/.test(c.getAttribute('d') || ''); // 一條水平線
  const draw = (e, ms) => { // 折線圖和山：資料的部分一起刷出來，水平線和下面的日期不動
    const L = []; for (const c of e.children) { if (c.matches('.xh')) break; if (c.matches('defs')) continue; const p = c.previousElementSibling; if (!(c.matches('.gr') || flat(c) || c.matches('text:not(.on)') && p && (p.matches('.gr') || flat(p)))) L.push(c); }
    add(e, L, k => k.wipe(k.piece(L.map(k.copy)), ms)); };
  const UP = [{ transform: 'scaleY(0)' }, { transform: 'none' }], stand = (k, d, delay, at = '50% 100%') => { d.style.transformOrigin = at; k.go(d, UP, 560, delay); };
  const pop = (box, e, delay, z = .5) => run(box, e, [{ transform: `scale(${z})`, opacity: 0 }, { transform: 'none', opacity: 1 }], 380, delay, 'cubic-bezier(.3,1.4,.5,1)');
  for (const a of r.getAnimations({ subtree: true })) { const e = a.effect.target; if (a.animationName && !['rise', 'slip'].includes(a.animationName)) put(e.closest('.bars2,.tp,.sz,.wf,.vs,.cp,.df,.fds,.rgs,.prs,.asb,.lg2,svg') || e, a); }
  all('svg.rdg,svg.ch[data-n]', e => draw(e, 1100)); all('.flow', e => wipe(e, 900)); all('.dt svg', e => wipe(e, 800)); all('.spk', e => [...e.children].forEach((q, i) => { q.style.transformOrigin = '50% 100%'; run(e, q, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 460, i * 40); }));
  all('svg.stk', e => { // 每個月一根，從底線長上來；平均線和星星疊在最上面
    const C = [...e.querySelectorAll('[data-bar],[data-m]')], S = C.map(g => [...g.querySelectorAll('.sl')]), O = [...e.querySelectorAll('circle')], over = []; for (let q = C.at(-1)?.nextElementSibling; q && !q.matches('.xh'); q = q.nextElementSibling) over.push(q);
    add(e, [...S.flat(), ...O], k => { C.forEach((g, i) => { if (!S[i].length) return; const r = g.querySelector('rect'), n = g.cloneNode(false); n.append(...S[i].map(k.copy)); stand(k, k.piece([n], [+r.getAttribute('x'), 8, +r.getAttribute('width'), 120]), i * 340 / C.length); }); if (over.length) k.piece(over.map(k.copy)); if (O.length) k.go(k.piece(O.map(k.copy)), [{ opacity: 0 }, { opacity: 1 }], 380, 500); }); });
  all('#tb svg', e => { // 收入往上長、支出往下長，結餘的線最後才畫
    const C = [...e.querySelectorAll('g:not(.sl)')], S = C.map(g => [...g.querySelectorAll('.sl')]), l = [...e.querySelectorAll('path[fill=none]')].at(-1), O = [...(l ? [l] : []), ...e.querySelectorAll('circle')];
    add(e, [...S.flat(), ...O], k => { S.forEach((L, i) => L.forEach(q => { const r = q.querySelector('rect'), a = n => +r.getAttribute(n), up = a('y') < 92; stand(k, k.piece([k.copy(q)], [a('x'), up ? 0 : 92, a('width'), 92]), i * 30, up ? '50% 100%' : '50% 0'); })); if (O.length) k.wipe(k.piece(O.map(k.copy)), 760, 380, 'ease-in-out'); }); });
  all('.sm svg', e => { if (!e.querySelector('.sl')) return; e.style.transformOrigin = '50% 100%'; run(e, e, UP, 560); });
  all('.fp', e => { if (!e.querySelector('rect')) return wipe(e, 700); e.style.transformOrigin = '50% 100%'; run(e, e, UP, 560); });
  all('.ln svg', e => { const O = [...e.querySelectorAll('circle')]; add(e, O, k => k.wipe(k.piece(O.map(k.copy)), 800)); });
  all('.tm', e => [...e.children].forEach((b, i) => pop(e, b.firstChild, i * 45, .7))); all('.cal', e => e.querySelectorAll('button').forEach((b, i) => pop(e, b, i * 11, .7))); all('.yr', e => [...e.children].forEach((b, i) => pop(e, b, i * 40, .9)));
  const side = (q, e, y, i) => { q.style.transformOrigin = y ? '50% 100%' : '0 50%'; run(e, q, [{ transform: y ? 'scaleY(0)' : 'scaleX(0)' }, { transform: 'none' }], 520, i * 50); };
  for (const [q, k, y] of [['.tp', ':scope>*>u', 1], ['.sz', 'u'], ['.vs', 'u'], ['.cp', 'u']]) all(q, e => e.querySelectorAll(k).forEach((u, i) => u.getAnimations().length || side(u, e, y, i)));
  all('.wf', e => [...e.children].forEach((b, i, A) => { // 收入先長上來，花掉的一格一格往下扣，最後是剩下的
    const u = b.querySelector('u'); u.style.transformOrigin = i && i < A.length - 1 ? '50% 0' : '50% 100%'; run(e, u, [{ transform: 'scaleY(0)' }, { transform: 'none' }], 420, i * 90); b.querySelectorAll('em,.wa s:not(.z)').forEach(q => run(e, q, [{ opacity: 0 }, { opacity: 1 }], 260, i * 90 + 200)); }));
  all('.df u', (u, i) => put(u.closest('.df'), u.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 560, delay: (i % 8) * 60, easing: out, fill: 'backwards', pseudoElement: '::before' }))); all('.bcut', e => wipe(e, 700));
  all('.d-sg', e => { const U = [...e.children]; run(e, e, [{ backgroundColor: '#f7ebe2' }, { backgroundColor: '#f7ebe2' }], 760); U.forEach((u, i) => u.style.getPropertyValue('--k') === '#f7ebe2' || side(u, e, 0, i * 2)); });
  all('#bc>.lg2', (q, i) => run(q.closest('.card'), q, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 320, 120 + [...q.parentElement.children].indexOf(q) * 60)); // 只有一個帳戶時沒有長條，至少一列一列出現
  if (now) return N.forEach(A => A.forEach(a => a.play()));
  chartWait = N; chartIO = new IntersectionObserver(L => L.forEach(q => { if (!q.isIntersecting) return; chartIO.unobserve(q.target); const A = chartWait.get(q.target), ms = chartAt - performance.now(), run = () => { if (chartWait.get(q.target) !== A) return; A?.forEach(a => a.play()); chartWait.delete(q.target); }; ms > 0 ? setTimeout(run, ms) : run(); }), { root: r, rootMargin: '0px 0px -8% 0px' });
  N.forEach((_, e) => chartIO.observe(e));
}

/* ---------- 畫面 ---------- */
let statWal = null, statMix = 'cat', statPay = null; // 走勢看哪個帳戶（null 是全部）、看類別還是項目；總覽展開了哪個付款來源
let statM = ym(new Date()), statP = 'm', statTab = 'sum', statIn = false, statSel = '', statWay = 'flow', statDay = '', statPick = '', statCal = 'amt', drawT;
const TABS = [['sum', $t`總覽`], ['trend', $t`走勢`], ['cal', $t`日曆`], ['health', $t`分析`]];
const pkey = () => statP === 'y' ? statM.slice(0, 4) : statM;
const pname = () => { const p = pkey(); return statP === 'y' ? (Stat.now(p) ? $t`今年` : yName(p)) : Stat.now(p) ? $t`這個月` : moName(+p.slice(5)); };
const slid = {}; // 每組切換按鈕上次停在第幾格，重畫時從那裡滑過來
const slideFrom = (name, i) => { const a = slid[name] ?? i; slid[name] = i; return a === i ? '' : ` style="--a:${a}"`; };
const pickRow = (name, v, L) => `<div class="pk" role="group"${slideFrom(name, L.findIndex(q => q[0] === v))}>${L.map(([k, n]) => `<button type="button" data-${name}="${k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
const signed = v => (v > 0 ? '+' : '') + money(v);
function renderStats(anim) {
  const r = $('#statBody'), top = r.scrollTop, now = ym(new Date()), p = pkey(), end = statP === 'y' ? p >= now.slice(0, 4) : p >= now;
  const ez = easy() && !statAll; r.innerHTML = `<div class="mon"><button class="round" aria-label="${statP === 'y' ? $t`上一年` : $t`上個月`}">${I.prev}</button><b>${statP === 'y' ? yName(p) : ymName(p)}</b><button class="round" aria-label="${statP === 'y' ? $t`下一年` : $t`下個月`}" ${end ? 'disabled' : ''}>${I.next}</button>${pickRow('p', statP, [['m', $t`月`], ['y', $t`年`]])}</div>\n  ${ez ? `<div class="pane ${anim ? 'anim' : ''}">${easyPane(p)}</div>` : `<div class="tabs" role="tablist"${slideFrom('t', TABS.findIndex(q => q[0] === statTab))}>${TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${statTab === k}">${tabArt[k](p)}<span>${n}</span></button>`).join('')}</div><div class="pane ${anim ? 'anim' : ''}">${({ sum: paneSum, trend: paneTrend, cal: paneCal, health: paneHealth })[statTab](p)}</div>`}`;
  r.scrollTop = anim === 2 ? 0 : top;
  const [a, b] = r.querySelectorAll('.mon .round'), step = n => { statM = addMonths(statM, statP === 'y' ? n * 12 : n); if (statM > now) statM = now; pickC = {}; statDay = statPick = ''; renderStats(true); }; a.onclick = () => step(-1); b.onclick = () => step(1);
  const set = (q, f) => r.querySelectorAll(`[data-${q}]`).forEach(e => e.onclick = () => f(e.dataset[q], e));
  set('p', v => { if (v === statP) return; statP = v; statDay = statPick = statSel = ''; pickC = {}; renderStats(true); }); set('t', v => { if (v === statTab) return; statTab = v; Mascot.poke(); renderStats(2); });
  set('yb', v => { statM = v + '-12'; renderStats(true); }); set('pay', v => { statPay = statPay === v ? null : v; renderStats(); }); set('mix', v => { if (v === statMix) return; const t = r.scrollTop, h = r.querySelector('.pane').offsetHeight; statMix = v; renderStats(); r.querySelector('.pane').style.cssText = `min-height:${h}px;align-content:start`; r.scrollTop = t; }); /* 清單變短時留住高度，畫面才不會往上跳 */ set('tr', v => { const i = v.indexOf(':'); trendSheet(v.slice(0, i), v.slice(i + 1)); }); set('cv', v => { statCal = v; renderStats(); }); set('way', v => { statWay = v; statSel = ''; renderStats(true); }); set('go', v => { statM = v; statP = 'm'; statTab = 'sum'; statSel = ''; renderStats(2); });
  if (ez) { wireEasy(r, p, anim); return pair(); } ({ sum: wireSum, trend: wireTrend, cal: wireCal, health: wireHealth })[statTab](r, p, anim); wireTx(r); pair(); if (anim) chartIn(r);
}
// 分頁標籤上的小圖：用目前選的月或年即時畫，所以每個人、每個月看到的都不一樣
const tabSvg = s => `<svg viewBox="0 0 56 34" aria-hidden="true">${s}</svg>`;
const tabArt = {
  sum(p) { const G = groups(p, false), t = G.reduce((a, q) => a + q.v, 0); let at = 0; return tabSvg(`<circle cx="28" cy="17" r="12" fill="none" stroke="#f3e2d6" stroke-width="7"/>${t ? G.map(q => { const w = q.v / t * 100, c = `<circle cx="28" cy="17" r="12" fill="none" pathLength="100" stroke="${ITEMS[q.k].c}" stroke-width="7" stroke-dasharray="${Math.max(.5, w - (G.length > 1 ? 1.6 : 0)).toFixed(1)} 200" stroke-dashoffset="${(-at).toFixed(1)}" transform="rotate(-90 28 17)"/>`; at += w; return c; }).join('') : ''}`); },
  trend() { const now = ym(new Date()), M = trendMonths().filter(m => m >= Stat.first() && m <= now).slice(-7), V = M.map(m => Stat.balanceAt(m === now ? today() : m + '-31')); if (V.length < 2) V.unshift(V[0] ?? 0, V[0] ?? 0); const a = Math.min(...V), g = Math.max(...V) - a, e = V.length - 1, X = i => 5 + i / e * 42, Y = v => g ? 26 - (v - a) / g * 17 : 18, P = V.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L');
    return tabSvg(`<path d="M${P}V32H5Z" fill="#c9c6f6" stroke="#c9c6f6" stroke-width="2" stroke-linejoin="round"/><path d="M${P}" fill="none" stroke="#33406b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(e)}" cy="${Y(V[e]).toFixed(1)}" r="5" fill="#ffb648" stroke="#fff" stroke-width="1.6"/>`); },
  cal(p) { const box = (x, y, w, h, c) => `<rect x="${x.toFixed(1)}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c || '#f3e2d6'}"/>`;
    if (p.length === 4) { const V = Array.from({ length: 12 }, (_, i) => Stat.out(`${p}-${pad(i + 1)}`)), mx = Math.max(...V, 1), lo = Math.min(...V.filter(Boolean), mx) * .85; return tabSvg(V.map((v, i) => box(6 + i % 4 * 11.3, 2 + Math.floor(i / 4) * 10.5, 9.5, 9, heat(v && Math.max(1e-6, v - lo), mx - lo))).join('')); }
    const D = Stat.daily(p), mx = capOf(D), end = p === ym(new Date()) ? today() : endDay(p), sat = dayAdd(end, 6 - new Date(end + 'T12:00').getDay()); return tabSvg(Array.from({ length: 28 }, (_, i) => { const d = dayAdd(sat, i - 27); return box(5 + i % 7 * 6.7, 2 + Math.floor(i / 7) * 7.8, 5.5, 6.6, d.startsWith(p) && d <= end ? heat(D[d], mx) : '#f9efe7'); }).join('')); },
  health(p) { const g = Stat.now(p) && p.length === 7 && Stat.plan(), v = g ? g.used : Stat.health(p).save, q = Math.max(0, Math.min(100, v || 0)), a = q * 1.8 * Math.PI / 180, x = 28 - 18 * Math.cos(a), y = 27 - 18 * Math.sin(a), arc = 'M10 27a18 18 0 0 1 36 0'; return tabSvg(`<path d="${arc}" fill="none" stroke="#f3e2d6" stroke-width="6" stroke-linecap="round"/>${q ? `<path d="${arc}" pathLength="100" fill="none" stroke="#f0853f" stroke-width="6" stroke-linecap="round" stroke-dasharray="${q} 200"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#ffb648" stroke="#fff" stroke-width="1.6"/>`); },
};
const endDay = m => `${m}-${pad(Stat.days(m).n)}`;
const legend = L => `<div class="lg">${L.map(([c, n]) => `<span><i style="--k:${c}"></i>${n}</span>`).join('')}</div>`;

// 總覽最上面的一句話：這個月現在順不順。過去的月份和整年沒有「現在」，回傳 null
function verdict(p) {
  if (!Stat.now(p) || p.length === 4) return null; const q = Stat.plan(), c = Stat.coming(); if (!q) return null;
  return q.free < 0 || q.pool <= 0 ? ['no', $t`! 能花的已經用完了，先緩一緩`] : !c.few && c.low < 0 ? ['no', $t`! ${md(c.at)} 可能會不夠付，先留一點`] : q.used > q.time + 8 ? ['no', $t`! 花得有點快，後面省一點`] : ['ok', $t`✓ 很穩，照這樣花就好`];
}
// 四格重點：[點了去哪, 圖, 名稱, 數字, 補一句, 顏色]
const statTo = q => { const r = $('#statBody'), e = r.querySelector(q); if (e) r.scrollTop += (e.getBoundingClientRect().top - r.getBoundingClientRect().top) / PHONE_SCALE - parseFloat(getComputedStyle(r).scrollPaddingTop); };
const glHtml = L => `<div class="gl">${L.map(([go, i, n, v, sub, c]) => `<button type="button" data-gl="${go}">${ITEMS[i] ? tile(i) : `<span class="tile">${art(i)}</span>`}<span><small>${n}</small><b class="${c || ''}">${v}</b><small>${sub}</small></span></button>`).join('')}</div>`;
function glGo(g) { const tab = t => { statTab = t; if (t === 'health') statView = 'do'; Mascot.poke(); renderStats(2); }; if (g === 'set') return menuSheet(); if (g.startsWith('tx:')) return txSheet(st().tx.find(x => x.id === g.slice(3))); if (g.startsWith('c:')) { statIn = false; statSel = g.slice(2); statWay = 'ring'; renderStats(); return statTo('#fw'); } tab({ today: 'health', bills: 'health', cal: 'cal', trend: 'trend' }[g]); if (g === 'bills') statTo('#cm'); }
function glance(p) {
  const out = Stat.out(p), live = Stat.now(p) && p.length === 7, G = groups(p, false), c = st().cur, A = [];
  if (live) { const q = Stat.plan(), over = q && (q.free < 0 || q.pool <= 0), end = endDay(p), E = Stat.coming(Math.max(0, dayDiff(today(), end))).E.filter(e => e.v < 0 && e.date <= end), v = fix(E.reduce((a, e) => a - e.v, 0), c);
    A.push(q ? ['today', 'income', $t`今天還能花`, money(over ? 0 : whole(Math.max(0, q.now))), over ? $t`這個月花超過了` : q.now < 0 ? $t`超出 ${money(whole(-q.now))}` : $t`每天 ${money(whole(q.per))}`, over || q.now < 0 ? 'no' : 'ok'] : ['set', 'income', $t`今天還能花`, '—', $t`設個預算就能算`]);
    if (E.length || out) A.push(E.length ? ['bills', 'cal', $t`月底前還會扣`, money(v), E.length > 1 ? $t`${E.length} 筆，先是${md(E[0].date)}` : md(E[0].date) + DOT + esc(E[0].name)] : ['bills', 'cal', $t`月底前還會扣`, money(0), $t`都付完了`, 'ok']); }
  if (!out) return live && A.length ? A : [];
  if (!live) { const n = p.length === 4 ? dayDiff([Stat.begin(), p + '-01-01'].sort()[1], Stat.now(p) ? today() : p + '-12-31') + 1 : Stat.ran(p, Stat.begin()).n, L = Stat.tx(p, x => x.amt < 0), x = L.reduce((a, b) => b.amt < a.amt ? b : a);
    A.push(['cal', 'cal', $t`平均一天花`, money(whole(out / Math.max(1, n))), $t`一共 ${L.length} 筆`], ['tx:' + x.id, itemOf(x).k, $t`最大的一筆`, money(-x.amt), esc(nameText(x))]); }
  if (G[0]) A.push(['c:' + G[0].k, G[0].k, $t`花最多在`, `${G[0].n} ${Math.round(G[0].pct)}%`, money(G[0].v)]);
  const prev = Stat.prevOut(p), d = prev ? Math.round((out / prev - 1) * 100) : null, now = Stat.now(p); A.push(['trend', 'invest', p.length === 4 ? now ? $t`跟前一年同期比` : $t`跟前一年比` : now ? $t`跟上個月同期比` : $t`跟上個月比`, d === null ? '—' : !d ? $t`差不多` : Math.abs(d) > 999 ? d > 0 ? $t`多很多` : $t`少很多` : d > 0 ? $t`多花 ${d}%` : $t`少花 ${-d}%`, d === null ? $t`還沒有可以比的` : $t`差 ${money(fix(Math.abs(out - prev), c))}`, d > 0 ? 'no' : d < 0 ? 'ok' : '']);
  return A;
}
// 總餘額：所有帳戶加起來、扣掉還沒繳的卡費，跟走勢頁的「帳戶餘額」是同一個數字。過去的月份和年份看那時候的月底
const balEnd = p => { const now = ym(new Date()), m = p.length === 4 ? p + '-12' : p; return m > now ? now : m; };
// 總餘額拆開看：哪些真的能花、哪些已經有用途（只有現在才算得出來），還有放在哪個帳戶
function balCut(p) {
  const e = balEnd(p), live = e === ym(new Date()), v = walAt(null, e), W = walIds().map(k => [k, walAt(k, e)]).filter(q => !q[0] || q[1]), ow = live ? Debt.owed(st()) : Debt.owedAt(st(), e + '-31'), c = st().cur; if (!v && W.every(q => !q[1])) return '';
  const S = live ? [[$t`可花用`, Store.spendable(), '#37bba2'], [$t`先留給帳單`, fix(Store.pendingSum(), c), '#ff985d'], [$t`存錢計畫`, Store.hold(), '#8982ec'], [$t`儲蓄`, Store.aside(), '#e8aa47']].filter((q, i) => !i || q[1]) : [], all = S.reduce((a, q) => a + Math.max(0, q[1]), 0), one = W.length < 2 && !ow, loan = live ? Debt.loans(st()).reduce((a, d) => a + Debt.see(d, c).left, 0) : 0;
  if (!live && one) return '';
  return `<div class="card" id="bc"><h3>${$t`總餘額怎麼分`}</h3>${all && S.length > 1 ? `<div class="bcut" aria-hidden="true">${S.filter(q => q[1] > 0).map(q => `<u style="flex:${q[1]};--k:${q[2]}"></u>`).join('')}</div>` : ''}${S.map(q => `<div class="lg2"><i style="--k:${q[2]}"></i><span>${q[0]}</span><b class="${q[1] < 0 ? 'no' : ''}">${money(q[1])}</b></div>`).join('')}
   ${one ? '' : `<h4>${$t`錢在哪裡`}</h4>${W.map(([k, q]) => live ? walRow(k, q) : `<div class="row">${walTile(k)}<div><b>${esc(walName(k))}</b></div><strong class="${q < 0 ? 'no' : ''}">${money(q)}</strong></div>`).join('')}${ow ? `<div class="row"><span class="tile">${art('card')}</span><div><b>${$t`刷卡還沒繳`}</b><small>${$t`已經算進支出`}</small></div><strong class="no">${money(-ow)}</strong></div>` : ''}`}${loan > 0 ? `<p class="sub">${$t`貸款和分期還有 ${money(fix(loan, c))} 沒還，沒算在裡面。`}</p>` : ''}</div>`;
}
function paneSum(p) {
  const out = Stat.out(p), inc = Stat.in(p), left = fix(inc - out, st().cur), prev = Stat.prevOut(p), diff = prev ? Math.round((out / prev - 1) * 100) : null, mx = Math.max(inc, out, 1), g = statP === 'm' && budget(p);
  const dot = statWay === 'dot', flow = statWay === 'flow' || dot, G = groups(p, statIn); if (!G.some(q => q.k === statSel)) statSel = ''; const sel = G.find(q => q.k === statSel), sub = sel && !statIn && statSel !== 'sub' ? groups(p, false, statSel) : [];
  const L = Stat.tx(p, x => !sel || (x.amt > 0 === statIn && (statIn ? itemOf(x).k : x.cat) === statSel)).sort(byDate), v = money(sel ? sel.v : statIn ? inc : out);
  const h = Stat.health(p), k = h.save === null ? null : Math.round(h.save);
  const say = verdict(p), T4 = glance(p);
  return `<div class="card hero net">${sunrise(h.save, 20).replace('0 0 320 196', '0 36 320 130')}<div><h3 class="${left < 0 ? 'neg' : ''}">${left < 0 ? $t`${pname()}多花了 ${money(-left)}` : $t`${pname()}留下 ${money(left)}`}</h3><p>${say ? `<i class="${say[0]}">${say[1]}</i>` : k === null ? $t`記下收入，就能算出存了多少` : `<i class="${k >= 20 ? 'ok' : 'no'}">${k < 0 ? $t`! 花的比賺的多` : k >= 20 ? $t`✓ 存得不錯` : $t`! 存得偏少`}</i>${$t`常見目標是 20% 以上`}`}</p>\n   <div class="io" style="--k:${IN};--w:${inc / mx * 100}%"><span>${$t`收入`}</span><u></u><b>${money(inc)}</b></div><div class="io" style="--k:${OUT};--w:${out / mx * 100}%"><span>${$t`支出`}</span><u></u><b>${money(out)}</b></div>\n   ${T4.length ? glHtml(T4) : ''}\n   ${g ? `<div class="cat bud" style="--k:${g.left < 0 ? OUT : IN};--w:${Math.min(100, g.pct)}%"><span>${$t`預算 ${money(g.b)}`}</span><strong>${g.left < 0 ? $t`超出 ${money(-g.left)}` : $t`還剩 ${money(g.left)}`}</strong><u></u></div>` : ''}</div></div>\n  ${sel ? '' : balCut(p)}\n  ${inc + out ? `<div class="card" id="fw"><div class="hd"><h3>${$t`錢怎麼流動`}</h3>${pickRow('way', statWay, [['flow', $t`流向`], ['ring', $t`圓環`], ['map', $t`方塊`], ['dot', $t`百元`]])}</div>\n   ${dot ? per100(p) : flow ? flowChart(p) : `<div class="seg wide" role="group" aria-label="${$t`看支出或收入`}"><button type="button" data-i="" aria-pressed="${!statIn}">${$t`支出`}</button><button type="button" data-i="1" aria-pressed="${statIn}">${$t`收入`}</button></div>${!G.length ? `<p class="sub">${statIn ? $t`${pname()}還沒有收入。` : $t`${pname()}還沒有支出。`}</p>` : statWay === 'ring' ? `<div class="ring"><div class="pie">${donut(G, statSel, 1)}</div><div class="mid"><small>${sel ? sel.n : statIn ? $t`${pname()}收入` : $t`${pname()}支出`}</small><strong style="font-size:${v.length > 9 ? 19 : 24}px">${v}</strong><small>${sel ? Math.round(sel.pct) + '%' : statIn ? $t`${G.length} 種來源` : $t`${G.length} 個類別`}</small></div></div>` : blocks(G, statSel)}`}</div>\n  <div class="card"><div class="hd"><h3>${statIn ? $t`收入來源` : $t`支出排行`}</h3>${flow ? pickRow('i', statIn ? '1' : '', [['', $t`支出`], ['1', $t`收入`]]) : ''}</div><div class="bars2">${G.map((q, i) => barRow(q, G[0].v, i, q.k === statSel) + (q === sel && sub.length ? `<div class="kids">${sub.map(z => `<button type="button" data-tr="item:${z.k}">${tile(z.k)}${z.n}<strong>${money(z.v)}</strong>${I.next}</button>`).join('')}</div>` : '')).join('') || `<p class="sub">${statIn ? $t`${pname()}還沒有收入。` : $t`${pname()}還沒有支出。`}</p>`}</div></div>` : `<div class="card none">${art('pay')}<p class="sub">${$t`${pname()}還沒有紀錄。`}</p></div>`}\n  ${sel ? '' : paidCard(p) + topCard(p)}\n  ${st().plans.length ? `<div class="card" style="--c:var(--blue)"><h3>${$t`存錢計畫`}</h3>${st().plans.map(q => `<div class="row"><div><b>${esc(q.name)}</b><small>${$t`每月 ${money(q.monthly)}，共 ${q.months / 12} 年`}</small></div><button class="pill lite" data-stop="${q.id}">${$t`停止`}</button></div>`).join('')}</div>` : ''}\n  ${statP === 'y' && !sel ? '' : L.length ? `<div class="card"><h3>${sel ? $t`${sel.n}明細` : $t`明細`}</h3>${byDay(L.slice(0, 200))}${L.length > 200 ? `<p class="sub">${$t`只列出最近 200 筆，其他請用搜尋。`}</p>` : ''}</div>` : ''}`;
}
const monthTable = M => `<table><thead><tr><th>${$t`月份`}</th><th>${$t`收入`}</th><th>${$t`支出`}</th><th>${$t`結餘`}</th></tr></thead><tbody>${M.map(m => { const a = Stat.in(m), b = Stat.out(m); return `<tr><td><button type="button" data-go="${m}">${statP === 'y' ? moName(+m.slice(5)) : ymShort(m)}</button></td><td>${money(a)}</td><td>${money(b)}</td><td class="${a < b ? 'neg' : ''}">${money(fix(a - b, st().cur))}</td></tr>`; }).join('')}</tbody></table>`;
function wireSum(r, p, anim) {
  r.querySelectorAll('[data-i]').forEach(q => q.onclick = () => { if (!!q.dataset.i === statIn) return; statIn = !statIn; statSel = ''; renderStats(true); });
   // 只捲這一頁；scrollIntoView 會連整個畫面一起推
  wireWal(r); r.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => glGo(b.dataset.gl));
  const pick = e => { const k = e.target.closest('[data-g]')?.dataset.g; if (!k) return; if (statWay === 'flow') statIn = statIn && !!e.target.closest('.bars2'); statSel = statSel === k ? '' : k; renderStats(); }; for (const q of ['.bars2', '.pie', '.tm', '.flow']) if (r.querySelector(q)) r.querySelector(q).onclick = pick;
  const pie = r.querySelector('.pie'), G = groups(p, statIn); cancelAnimationFrame(drawT);
  if (pie && anim && !calm) { const t0 = performance.now() + 60, step = t => { const q = Math.min(1, Math.max(.02, (t - t0) / 650)), k = 1 - (1 - q) ** 3; pie.innerHTML = donut(G, statSel, q >= 1 ? 1 : k * .999); if (q < 1) drawT = requestAnimationFrame(step); }; pie.innerHTML = donut(G, statSel, .02); drawT = requestAnimationFrame(step); }
  r.querySelectorAll('[data-stop]').forEach(q => q.onclick = () => { const undo = snapshot(); st().plans = st().plans.filter(z => z.id !== q.dataset.stop); Store.save(); renderStats(); toast($t`已停止，預留的錢回到可花用`, undo); });
}

const trendMonths = () => statP === 'y' ? Array.from({ length: 12 }, (_, i) => `${statM.slice(0, 4)}-${pad(i + 1)}`) : Array.from({ length: 12 }, (_, i) => addMonths(statM, i - 11));
function cumul(p) { // 累計支出：月看每天，年看每月
  const D = Stat.daily(p), a = []; let s = 0; if (p.length === 4) { for (let i = 1; i <= 12; i++) { const m = `${p}-${pad(i)}`; if (m > ym(new Date())) break; a.push(s += Stat.out(m)); } } else { const { past } = Stat.days(p); for (let i = 1; i <= past; i++) a.push(s += D[`${p}-${pad(i)}`] || 0); } return a.map(v => fix(v, st().cur));
}
/* ---------- 走勢頁的新圖 ---------- */
// 最近最多 3 個整月，總餘額平均一個月多多少
function pace() { const L = Stat.full(ym(new Date()), 3); return L.length ? (walAt(null, L[0]) - walAt(null, addMonths(L.at(-1), -1))) / L.length : null; }
// 里程碑：整數的金額當旗子，上一支、下一支、再下一支。step 跟著餘額的大小變
function goals(v) { const k = 10 ** Math.floor(Math.log10(Math.max(v, 1))), step = v / k < 2 ? k / 2 : v / k < 5 ? k : k * 2, a = Math.floor(v / step) * step; return { a, b: a + step, c: a + step * 2 }; }
// 順著點走的圓滑線，不會衝過頭
function flow(P) {
  const n = P.length, d = P.slice(1).map((q, i) => (q[1] - P[i][1]) / (q[0] - P[i][0])), m = P.map((_, i) => i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return P.slice(1).map((q, i) => { const h = (q[0] - P[i][0]) / 3; return `C${[P[i][0] + h, P[i][1] + m[i] * h, q[0] - h, q[1] - m[i + 1] * h, ...q].map(v => v.toFixed(1)).join(' ')}`; }).join('');
}
// 小旗子：a 是文字的對齊，靠右邊時旗子往左飄，才不會被切掉
const flagS = (x, y, c, t, m, a) => { const k = a === 'end' ? -1 : 1, tx = x + (k < 0 ? 10 : 0), low = k < 0 && t ? 6 : 0; /* 靠右的字在虛線下面，再低一點才不會被線劃過 */ return `<path d="M${x} ${y}v-28" stroke="#33406b" stroke-width="2" stroke-linecap="round"/><path d="M${x + k} ${y - 28}h${16 * k}l${-4.5 * k} 5.500 ${4.5 * k} 5.500h${-16 * k}z" fill="${c}" stroke="#fff" stroke-width="1.200" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3.400" fill="#33406b" stroke="#fff" stroke-width="1.500"/><text class="on fg" x="${tx}" y="${y + 19 + low}" text-anchor="${a}">${t}</text><text x="${tx}" y="${y + (t ? 33 : 19) + low}" text-anchor="${a}">${m}</text>`; };
// 每個月的支出分兩層：前面是日常花費，後面是房租、訂閱、還款這些固定支出（顏色 --fx 跟著天空的山，圖例也用同一個；清晨和黃昏的後山太像橘色，改用前山）。只算完整的月份
const freeMonths = M => M.filter(Stat.whole).map(m => { const L = Stat.tx(m, x => x.amt < 0), f = Stat.add(L.filter(Stat.fixed)); return { m, f, v: fix(Stat.add(L) - f, st().cur) }; });
function freeCard(M) {
  const D = freeMonths(M), n = D.length; if (n < 3) return ''; const av = D.reduce((a, d) => a + d.v, 0) / n, F = D.some(d => d.f); if (!av) return '';
  const hi = Math.max(...D.map(d => d.f + d.v)) * 1.02, X = i => 18 + i * 284 / (n - 1), Y = v => 22 + (1 - v / hi) * 150, top = D.reduce((a, d, i) => d.v > D[a].v ? i : a, 0), pts = f => D.map((d, i) => [X(i), Y(f(d))]), B = pts(d => d.v), area = P => `M0 172V${P[0][1]}L${P[0].join(' ')}${flow(P)}H320V172z`, hill = (P, c) => `<path d="${area(P)}" ${c}/>${hillInk(area(P), `M0 ${P[0][1]}L${P[0].join(' ')}${flow(P)}H320`, P, 172)}`, [px, py] = B[top], end = top > n - 3;
  return `<div class="card hero mt" id="tfr"><div class="mh"><small></small><strong></strong><p></p></div><svg class="ch rdg" viewBox="0 0 320 192" aria-hidden="true">${F ? hill(pts(d => d.f + d.v), 'style="fill:var(--fx)" opacity=".75"') : ''}${hill(B, 'fill="#ffb27d"')}<path d="M${B[0].join(' ')}${flow(B)}" fill="none" stroke="#f0653f" stroke-width="2.200" stroke-linecap="round"/><circle cx="${px}" cy="${py}" r="5.500" fill="#f0653f" stroke="#fff" stroke-width="2"/><text class="on fg" x="${px + (end ? 6 : 0)}" y="${py - 13}" text-anchor="${end ? 'end' : 'middle'}">${short(D[top].v)}</text><g class="xh"><path stroke="#33406b" stroke-width="1" d="M0 8V172"/></g>${D.map((d, i) => T(X(i), 187, +d.m.slice(5), 'middle', i === top ? 'class="on"' : '')).join('')}</svg><div class="mf">${F ? legend([['#ffb27d', $t`日常花費`], ['var(--fx)', $t`固定支出`]]) : ''}${D[top].v > av * 1.03 ? $t`${moName(+D[top].m.slice(5))}日常花費最多，比平均多 <b class="no">${money(whole(D[top].v - av))}</b>` : $t`每個月都差不多。`}</div></div>`;
}
const bigNum = (box, v) => { const q = box.querySelector('.mh strong'); q.textContent = money(v); q.classList.remove('lng'); q.classList.toggle('lng', q.scrollWidth > q.clientWidth); }; // 破億的數字縮小，窄手機才放得下
function wireFree(M) {
  const box = $('#tfr'); if (!box) return; const D = freeMonths(M), n = D.length, q = k => whole(D.reduce((a, d) => a + d[k], 0) / n), put = (a, v, f) => { box.querySelector('small').textContent = a; bigNum(box, v); box.querySelector('.mh p').textContent = D.some(d => d.f) ? $t`另外還有固定支出 ${money(f)}` : ''; }, rest = () => put($t`平均每個月日常花費`, q('v'), q('f')); rest(); scrub(box, n, 18, 302, i => put(ymName(D[i].m), D[i].v, D[i].f), rest);
}
// 每月收支的標題：完整月份的平均
function keepAvg(M) { const W = M.filter(Stat.whole); if (W.length < 2) return ''; const a = f => W.reduce((s, m) => s + f(m), 0) / W.length, i = a(Stat.in), o = a(Stat.out), d = i - o; return `<div class="big">${!i ? $t`平均花 ${money(whole(o))}` : d < 0 ? $t`平均透支 ${money(whole(-d))}` : $t`平均留下 ${money(whole(d))}`}</div>`; }
function paneTrend(p) {
  const M = trendMonths(), sel = statPick || (M.includes(statM) ? statM : M[11]), A = cumul(p), B = Stat.first() <= Stat.prev(p) + (statP === 'y' ? '-12' : '') ? cumul(Stat.prev(p)) : [], N = statP === 'y' ? 12 : Stat.days(p).n, f = statP === 'm' && Stat.forecast(p), g = st().budget;
  const C = Object.keys(CATS).filter(k => k !== 'income').map(k => ({ k, v: M.map(m => Stat.add(Stat.tx(m, x => x.amt < 0 && x.cat === k))) })).filter(c => c.v.some(Boolean)).sort((a, b) => b.v.reduce((x, y) => x + y) - a.v.reduce((x, y) => x + y)), full = Stat.whole, it = statMix === 'item' ? itemRows(M) : C;
  return `${balCard(M)}\n  <div class="card" id="tb"><h3>${$t`每月收支`}</h3>${keepAvg(M)}<div class="rd"></div>${monthBars(M, sel)}${legend([[IN, $t`收入`], [OUT, $t`支出`], ['#33406b', $t`結餘`]])}</div>\n  ${freeCard(M)}<div class="card" id="tc"><h3>${$t`${pname()}累計支出`}</h3><div class="rd"></div>${lines(A, B, { ref: statP === 'm' && g > 0 ? g : 0, refName: $t`預算`, xs: statP === 'y' ? [[0, moName(1)], [5, moName(6)], [11, moName(12)]] : [1, 15, N].map(d => [d - 1, $t`${d} 日`]) })}${legend([[OUT, pname()], ...(B.length ? [[REST, statP === 'y' ? $t`前一年` : $t`上個月`]] : [])])}${f && f.left ? `<p class="nt">${g > 0 ? (f.out > g ? $t`照目前的速度，月底大約花 <b>${money(f.out)}</b>，會超出預算 ${money(fix(f.out - g, st().cur))}。` : $t`照目前的速度，月底大約花 <b>${money(f.out)}</b>，在預算內。`) : $t`照目前的速度，月底大約花 <b>${money(f.out)}</b>。`}</p>` : ''}</div>\n  <div class="card"><div class="hd"><h3>${$t`各自 12 個月`}</h3>${pickRow('mix', statMix, [['cat', $t`類別`], ['item', $t`項目`]])}</div><div class="sm">${it.map(({ k, v }) => { const mx = Math.max(...v), i = M.indexOf(statM), j = i < 0 ? 11 : i, past = v.filter((_, q) => q !== j && full(M[q])), avg = past.length ? past.reduce((a, b) => a + b, 0) / past.length : 0; const o = statMix === 'item' ? ITEMS[k] : CATS[k]; return `<button type="button" data-tr="${statMix}:${k}">${tile(k)}<span><b>${o.n}</b>${past.length ? `<small>${$t`平均 ${short(avg)}`}</small>` : ''}</span><svg viewBox="0 0 120 34" aria-hidden="true">${[[n => n !== j, .45], [n => n === j, 1]].map(([on, z]) => slabs(v.map((q, n) => q && on(n) && [n * 10 + 1.5, 33 - q / mx * 31, 7, q / mx * 31]).filter(Boolean), o.c, z)).join('')}</svg><strong>${money(v[j])}</strong></button>`; }).join('') || `<p class="sub">${$t`還沒有支出紀錄。`}</p>`}</div>${it.length ? `<p class="nt">${$t`點一項，看它每個月花多少。`}</p>` : ''}</div>\n  <details class="card"><summary>${$t`看數字表`}</summary>${monthTable([...M].reverse().filter(m => m <= ym(new Date())))}</details>`;
}
function wireTrend(r, p) {
  const M = trendMonths(), rb = $('#tb .rd'), sel = statPick || (M.includes(statM) ? statM : M[11]), show = m => { if (rb.dataset.m === m) return; rb.dataset.m = m; const a = Stat.in(m), b = Stat.out(m); rb.innerHTML = `<b>${ymShort(m)}</b><span>${$t`收入 ${money(a)}`}</span><span>${$t`支出 ${money(b)}`}</span><span>${$t`結餘 ${money(fix(a - b, st().cur))}`}</span>${(a || b) && !(statP === 'm' && m === statM) ? `<button type="button" class="lnk">${$t`看這個月`}</button>` : ''}`; const go = rb.querySelector('.lnk'); if (go) go.onclick = () => { statM = m; statP = 'm'; statTab = 'sum'; statSel = statPick = ''; renderStats(2); }; }; show(sel);
  { const s = $('#tb svg'); const at = e => { const b = s.getBoundingClientRect(), i = Math.max(0, Math.min(11, Math.floor(((e.clientX - b.left) / b.width * 320 - 28) / (292 / 12)))); return M[i]; }; s.onpointermove = e => e.pointerType === 'mouse' && show(at(e)); s.onpointerleave = () => show(sel); s.onclick = e => { const m = at(e); if (m > ym(new Date())) return; statPick = m; renderStats(); }; }
  const A = cumul(p), B = cumul(Stat.prev(p)), rc = $('#tc .rd'), y = statP === 'y', N = y ? 12 : Math.max(Stat.days(p).n, B.length), old = B.length && Stat.first() <= Stat.prev(p) + (y ? '-12' : ''), sc = i => rc.innerHTML = `<b>${y ? moName(i + 1) : $t`${i + 1} 日`}</b>${i < A.length ? `<span>${pname()} ${money(A[i])}</span>` : ''}${old && i < B.length ? `<span>${y ? $t`前一年` : $t`上個月`} ${money(B[i])}</span>` : ''}`; if (A.length) sc(A.length - 1);
  scrub($('#tc'), N, 32, 316, sc, () => A.length && sc(A.length - 1));
  wireBal(r, M); wireFree(M);
}

/* ---------- 帳戶和單一項目 ---------- */
// 某個月底（這個月就是今天）帳戶裡有多少；id 是 null 看全部的錢
const walAt = (id, m) => { const t = m === ym(new Date()) ? today() : m + '-31'; if (id === null) return Stat.balanceAt(t); if (t === today()) return Store.wal(id);
  return id ? Store.wal(id, t) : fix(Stat.balanceAt(t) + Debt.owedAt(st(), t) - st().wals.reduce((a, w) => a + Store.wal(w.id, t), 0), st().cur); };
const balMonths = M => M.filter(m => m >= Stat.first() && m <= ym(new Date()));
function balCard(M) {
  const L = balMonths(M), W = st().wals, now = ym(new Date()); if (statWal !== null && !walIds().includes(statWal)) statWal = null; if (L.length < 2) return '';
  // 看全部、而且看到今天的時候，用最近 3 個整月的平均往後畫，最遠 8 個月，途中到了整數就插一支旗子
  const V = L.map(m => walAt(statWal, m)), e = V.length - 1, v = V[e], up = fix(v - V[0], st().cur), live = L[e] === now, g = live && statWal === null && v > 0 ? pace() : null, G = g > 0 ? goals(v) : null, F = G ? [G.b, G.c].map(t => [t, Math.ceil((t - v) / g)]).filter(q => q[1] <= 8) : [], more = G ? F.length ? F.at(-1)[1] : 6 : 0;
  const far = v + (g || 0) * more, hi = Math.max(1, ...V, far) * 1.2, lo = Math.min(0, ...V) * 1.12, X = i => 14 + i * 292 / (e + more), Y = z => 14 + (hi - z) / (hi - lo) * 150, P = V.map((z, i) => [X(i), Y(z)]), [sx, sy] = P[e], ex = X(e + more), ey = Y(far), base = Y(lo), line = `L${P[0].join(' ')}${flow(P)}`, area = `M0 ${P[0][1]}${line}V${base}H0z`, lab = m => m.slice(0, 4) === now.slice(0, 4) ? moName(+m.slice(5)) : ymShort(m);
  // 旗子下面有兩行字，兩支太近字會疊在一起，就只插近的那支
  const flags = F.map(([t, k]) => [X(e) + (t - v) / g * (X(1) - X(0)), Y(t), short(t), lab(addMonths(now, k)), k > 2 && k === more ? 'end' : k < 3 ? 'start' : 'middle']), span = ([x, , t, d, a]) => { const w = Math.max(t.length * 8, d.length * 6.8); return a === 'end' ? [x - w, x] : a === 'start' ? [x, x + w] : [x - w / 2, x + w / 2]; };
  if (flags[1] && Math.abs(flags[0][1] - flags[1][1]) < 34) { const [a, b] = flags.map(span); if (a[1] + 4 > b[0] && b[1] + 4 > a[0]) flags.pop(); }
  return `<div class="card hero mt" id="tw"><div class="mh"><small>${statWal === null ? $t`總餘額` : esc(walName(statWal))}</small><strong></strong><p></p></div><svg class="ch rdg" viewBox="0 0 320 190" data-x="${sx}" aria-hidden="true"><path d="${area}" style="fill:var(--h1)"/>${hillInk(area, `M0 ${P[0][1]}${line}`, P, base, sx)}${more ? `<path d="M${sx} ${sy}L${ex} ${ey}L320 ${ey + (320 - ex) * (ey - sy) / (ex - sx)}V${base}H${sx}z" style="fill:var(--h1)" opacity=".38"/><path d="M${sx} ${sy}L${ex} ${ey}" stroke="#33406b" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/>` : `<path d="M${sx} ${sy}H320V${base}H${sx}z" style="fill:var(--h1)" opacity=".85"/>`}${lo < 0 ? `<path d="M0 ${Y(0)}H320" stroke="#cf3f2a" stroke-width="1" stroke-dasharray="3 3"/>` : ''}<path d="M${line.slice(1)}" fill="none" stroke="#33406b" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>${flags.map(([x, y, t, d, a], i) => flagS(x, y, i ? '#8a83e8' : '#f0653f', t, d, a)).join('')}${sunDot(sx, sy, 9)}<g class="xh"><path stroke="#33406b" stroke-width="1" d="M0 8V${base}"/></g>${T(14, 185, lab(L[0]))}${T(more ? sx : 306, 185, live ? $t`今天` : lab(L[e]), more ? 'middle' : 'end')}</svg><div class="mf">${up < 0 ? $t`這 ${V.length} 個月少了 <b class="no">${money(-up)}</b>` : $t`這 ${V.length} 個月多了 <b class="ok">${money(up)}</b>`}${F.length ? `<br>${$t`照這個速度，${lab(addMonths(now, F[0][1]))} 到 <b>${money(F[0][0])}</b>`}` : ''}${W.length ? `<div class="wpk" role="group" aria-label="${$t`看哪個帳戶`}">${[null, ...walIds()].map(k => `<button type="button" data-bw="${k ?? 'all'}" aria-pressed="${k === statWal}">${k === null ? '' : `<i style="--k:${walColor(k)}"></i>`}${k === null ? $t`全部` : esc(walName(k))}</button>`).join('')}</div>` : ''}</div></div>`;
}
function wireBal(r, M) {
  const box = $('#tw'), L = balMonths(M); if (!box) return; const now = ym(new Date()), show = i => { bigNum(box, walAt(statWal, L[i])); box.querySelector('.mh p').textContent = L[i] === now ? $t`今天` : $t`${ymName(L[i])}底`; }, rest = () => show(L.length - 1); rest(); scrub(box, L.length, 14, +box.querySelector('svg').dataset.x, show, rest);
  const row = box.querySelector('.wpk'); if (!row) return; const x = wireBal.x || 0; row.scrollLeft = x; row.querySelectorAll('button').forEach(b => b.onclick = () => { wireBal.x = row.scrollLeft; statWal = b.dataset.bw === 'all' ? null : b.dataset.bw; renderStats(); });
}
// 支出從哪個帳戶、哪張卡付的
const paidFrom = p => { const N = {}; for (const x of Stat.tx(p, x => x.amt < 0)) { const k = x.card && findDebt(x.card) ? x.card : x.wal && findWal(x.wal) ? x.wal : ''; (N[k] ||= { k, v: 0, L: [] }).v -= x.amt; N[k].L.push(x); } return Object.values(N).sort((a, b) => b.v - a.v); };
function paidCard(p) {
  const L = paidFrom(p); if (!L.length || !st().wals.length && !Debt.cards(st()).length) return ''; const all = L.reduce((a, q) => a + q.v, 0);
  return `<div class="card" id="pd"><h3>${$t`從哪裡付的`}</h3><p class="nt">${$t`點一個，看它付了什麼。`}</p><div class="bars2">${L.map((q, i) => { const d = findDebt(q.k), pct = q.v / all * 100, on = statPay === q.k, C = {}; for (const x of q.L) C[x.cat] = (C[x.cat] || 0) - x.amt;
    return `<button type="button" class="bar" data-pay="${q.k}" aria-expanded="${on}" aria-pressed="${on}" style="--k:${d ? d.c || '#8982ec' : walColor(q.k)};--w:${Math.max(2, q.v / L[0].v * 100)}%;--i:${i}">${d ? evIcon({ d }) : walTile(q.k)}<span><b>${esc(d ? d.name : walName(q.k))}<small>${pct < 1 ? '<1' : Math.round(pct)}%</small></b><strong>${big(fix(q.v, st().cur))}</strong><u></u></span></button>${on ? `<div class="kids">${Object.entries(C).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${tile(k)}${CATS[k].n}<strong>${money(fix(v, st().cur))}</strong></span>`).join('')}</div>` : ''}`; }).join('')}</div></div>`;
}
// 這 12 個月花最多的項目
function itemRows(M) {
  const N = {}; M.forEach((m, i) => { for (const x of Stat.tx(m, x => x.amt < 0)) { const k = itemOf(x).k; (N[k] ||= { k, v: M.map(() => 0) }).v[i] -= x.amt; } });
  const sum = q => q.v.reduce((a, b) => a + b, 0); return Object.values(N).map(q => ({ k: q.k, v: q.v.map(v => fix(v, st().cur)) })).sort((a, b) => sum(b) - sum(a)).slice(0, 10);
}
// 一個類別、一個項目，或籠統的項目裡同一個備註，12 個月每個月花多少
function trendSheet(kind, key, at) {
  const M = trendMonths(), now = ym(new Date()), hit = { cat: x => x.cat === key, item: x => itemOf(x).k === key, note: x => thing(x) === 'note:' + key }[kind], c = st().cur, X = M.map(m => Stat.tx(m, x => x.amt < 0 && hit(x))), V = X.map(L => Stat.add(L)), all = X.flat(), last = [...all].sort(byDate)[0];
  if (!last) return shut(); let sel = M.includes(at) ? at : V[M.indexOf(statM)] ? statM : M[V.findLastIndex(Boolean)];
  const o = kind === 'cat' ? CATS[key] : kind === 'item' ? ITEMS[key] : itemOf(last), name = kind === 'note' ? key : o.n, sum = V.reduce((a, b) => a + b, 0), F = M.map((m, i) => Stat.whole(m) ? V[i] : null).filter(v => v !== null), avg = F.length ? F.reduce((a, b) => a + b, 0) / F.length : 0, hi = niceMax(Math.max(1, ...V)), Y = v => 128 - v / hi * 112, w = 286 / 12;
  const draw = () => `<svg class="ch stk" viewBox="0 0 320 148" role="img" aria-label="${esc(name)}: ${M.map((m, i) => `${ymShort(m)} ${money(V[i])}`).join(', ')}">${[0, .5, 1].map(q => `<path class="gr" d="M34 ${Y(hi * q)}H320"/>${T(30, Y(hi * q) + 4, short(hi * q), 'end')}`).join('')}${M.map((m, i) => `<g data-m="${m}"><rect x="${34 + i * w}" y="8" width="${w}" height="140" fill="#fff" fill-opacity="0"/>${V[i] ? slab(34 + i * w + w * .17, Y(V[i]), w * .66, 128 - Y(V[i]), o.c, m === sel ? 1 : .5) : ''}${T(34 + i * w + w / 2, 144, +m.slice(5), 'middle', m === sel ? 'class="on"' : '')}</g>`).join('')}${F.length > 1 ? `<path d="M34 ${Y(avg)}H320" stroke="#33406b" stroke-width="1.200" stroke-dasharray="4 3"/>` : ''}</svg>`;
  sheet(`<h2 class="trh" style="--c:${o.c}">${kind === 'note' ? txIcon(last) : tile(key)}<span>${esc(name)}</span><em>${money(fix(sum, c))}</em></h2><p class="sub">${$t`${ymShort(M[0])} 到 ${ymShort(M[11] > now ? now : M[11])} 一共花的`}</p><div id="trc"></div>${F.length > 1 ? `<div class="lg"><span class="dash">${$t`平均`}</span></div>` : ''}${three([[$t`平均一個月`, F.length ? money(whole(avg)) : '—'], [$t`次數`, $t`${all.length} 次`], [$t`平均一次`, money(fix(sum / all.length, c))]])}<div id="trl"></div>`, { init(b) {
    sheetAgain = () => trendSheet(kind, key, sel); const list = () => { const i = M.indexOf(sel), L = [...X[i]].sort(byDate); $('#trc').innerHTML = `<div class="rd"><b>${ymShort(sel)}</b><span>${money(V[i])}</span><span>${$t`${L.length} 次`}</span></div>${draw()}`; $('#trl').innerHTML = L.slice(0, 40).map(x => txRow(x)).join('') || `<p class="sub">${$t`這個月沒有花在這裡。`}</p>`; wireTx($('#trl')); b.querySelectorAll('[data-m]').forEach(g => g.onclick = () => { if (g.dataset.m > now) return; sel = g.dataset.m; list(); }); }; list(); chartIn($('#trc'), true);
  } });
}

const heat = (v, mx) => v ? `color-mix(in srgb,${OUT} ${Math.round(14 + 72 * Math.min(1, v / mx) ** .7)}%,#fffaf5)` : '';
const capOf = D => { const a = Object.values(D).sort((x, y) => x - y); return a[Math.floor(a.length * .92)] || 1; }; // 房租那種大數字不要把其他天壓成白色
function paneCal(p) {
  const D = Stat.daily(p), mx = capOf(D), max = Object.entries(D).sort((a, b) => b[1] - a[1])[0], out = Stat.out(p);
  if (statP === 'y') { const M = Array.from({ length: 12 }, (_, i) => `${p}-${pad(i + 1)}`), n = Object.keys(D).length;
    return `<div class="card hero cl">${band($t`平均一天`, n ? money(fix(out / n, st().cur)) : '—', $t`有花錢的日子`)}<div><div class="yr">${M.map(m => `<button type="button" data-go="${m}" ${m > ym(new Date()) ? 'disabled' : ''}><span>${moName(+m.slice(5))}</span>${Array.from({ length: 31 }, (_, i) => { const d = `${m}-${pad(i + 1)}`; return i < Stat.days(m).n ? `<i style="background:${heat(D[d], mx)}"></i>` : '<s></s>'; }).join('')}</button>`).join('')}</div><div class="hl"><span>${$t`少`}</span>${[.05, .3, .6, 1].map(v => `<i style="background:${heat(v, 1)}"></i>`).join('')}<span>${$t`多`}</span></div><p class="nt">${$t`點一個月份，看那個月的日曆。`}</p></div></div>${facts([[max ? `${md(max[0])}` : '—', $t`花最多的一天`, max ? money(max[1]) : $t`還沒有支出`, 'pay', OUT, max ? strip(M.map(m => Math.max(0, ...Object.keys(D).filter(d => d.startsWith(m)).map(d => D[d]))), OUT, +max[0].slice(5, 7) - 1) : ''], [$t`${n} 天`, $t`有花錢的日子`, $t`一共 ${money(out)}`, 'pocket', IN, strip(M.map(m => Object.keys(D).filter(d => d.startsWith(m)).length), IN)]])}${weekCard(p)}`; }
  const { n, past } = Stat.days(p), s0 = Stat.start(), ran = Stat.ran(p, s0), all = Stat.ran(p, Stat.begin()).n, no = ran.n - Object.keys(D).filter(d => d >= s0).length, lead = new Date(p + '-01T12:00').getDay(), T = Stat.tx(p), X = {}, L = statDay ? st().tx.filter(x => x.date === statDay).sort(byDate) : [];
  for (const x of T) (X[x.date] ||= []).push(x); const C = Object.keys(CATS).filter(k => k !== 'income' && T.some(x => x.amt < 0 && x.cat === k)), mi = max ? +max[0].slice(8) - 1 : -1;
  return `<div class="card hero cl">${band($t`平均一天`, all ? money(fix(out / all, st().cur)) : '—', $t`含房租這些固定支出`)}<div>${pickRow('cv', statCal, [['amt', $t`花多少`], ['top', $t`花在哪`], ['io', $t`收支`]])}<div class="cal">${WEEK.map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: n }, (_, i) => { const d = `${p}-${pad(i + 1)}`, v = D[d], c = calCell(d, v, mx, X[d] || []); return `<button type="button" data-d="${d}" class="${d === today() ? 'now' : ''} ${c.hot ? 'hot' : ''}" aria-pressed="${d === statDay}" aria-label="${$t`${md(d)} 花了 ${money(v || 0)}`}" ${i >= past ? 'disabled' : ''} style="background-color:${c.bg}"><em>${i + 1}</em>${c.in}</button>`; }).join('')}</div>${legend(statCal === 'amt' ? [[OUT, $t`顏色越深，花越多`], [IN, $t`有收入`]] : statCal === 'io' ? [[IN, $t`收入`], [OUT, $t`支出`]] : C.map(k => [CATS[k].c, CATS[k].n]))}${statCal === 'top' ? `<p class="nt">${$t`圖是那天最大的一筆，點日期看全部。`}</p>` : statCal === 'io' ? `<p class="nt">${$t`特別大的金額只畫到最高，點日期看數字。`}</p>` : ''}</div></div>\n  ${statDay ? `<div class="card">${L.length ? byDay(L) : `<h3>${md(statDay)}</h3><p class="sub">${$t`這天沒有紀錄。`}</p>`}</div>` : ''}\n  ${facts([[max ? md(max[0]) : '—', $t`花最多的一天`, max ? money(max[1]) : $t`還沒有支出`, 'pay', OUT, max ? strip(Array.from({ length: n }, (_, i) => D[`${p}-${pad(i + 1)}`] || 0), OUT, mi) : ''], [$t`${no} 天`, $t`沒花錢的日子`, $t`共 ${ran.n} 天`, 'pocket', IN, dayDots(n, past, i => !D[`${p}-${pad(i + 1)}`], IN, ran.skip)]])}${weekCard(p)}`;
}
const facts = L => `<div class="fds">${L.map(([a, b, c, k, col, pic = '']) => `<div class="fd" style="--k:${col}">${art(k)}<small>${b}</small><strong>${a}</strong><span class="n">${c}</span>${pic}</div>`).join('')}</div>`;
// 小卡片底下的圖：一排柱子（on 是要標出來的），或一天一個點
const strip = (V, c, on) => { const m = Math.max(...V, 1e-9), w = 120 / V.length; return `<svg class="fp" viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true">${V.map((v, i) => { const h = v ? Math.max(3, (v / m) ** .6 * 30) : 1.5; return `<rect x="${(i * w + w * .12).toFixed(2)}" y="${(30 - h).toFixed(1)}" width="${(w * .76).toFixed(2)}" height="${h.toFixed(1)}" rx="1" fill="${c}" opacity="${on === undefined || on === i ? 1 : .32}"/>`; }).join('')}</svg>`; };
const dayDots = (n, past, on, c, skip = 0) => `<svg class="fp" viewBox="0 0 128 30" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<circle cx="${i % 16 * 8 + 4}" cy="${i < 16 ? 8 : 20}" r="3.1" fill="${i >= past || i < skip ? '#fff' : c}" opacity="${i >= past || i < skip ? .6 : on(i) ? 1 : .24}"/>`).join('')}</svg>`;
// 日曆的三種看法：花多少（顏色）、花在哪（那天最大一筆的圖）、收支（兩根柱子）
function calCell(d, v, mx, X) {
  if (statCal === 'top') { const x = X.filter(x => x.amt < 0).sort((a, b) => a.amt - b.amt)[0]; return x ? { bg: `color-mix(in srgb,${CATS[x.cat].c} 22%,#fffaf5)`, in: art(itemOf(x).k) } : { bg: '', in: '' }; }
  if (statCal === 'io') { const a = Stat.add(X.filter(x => x.amt > 0)), h = q => q ? Math.max(3, Math.min(1, q / mx) ** .5 * 25).toFixed(1) : 0; return { bg: '', in: `<span class="ud">${[[a, IN], [v || 0, OUT]].map(([q, c]) => q ? `<u style="height:${h(q)}px;background:${c}"></u>` : '').join('')}</span>` }; }
  return { bg: heat(v, mx), in: `${v ? `<small>${short(v)}</small>` : ''}${X.some(x => x.amt > 0) ? '<i></i>' : ''}`, hot: v / mx > .55 };
}
// 卡片上方的天空：小標、大數字、補充
const band = (t, b, n) => `<div class="bd"><svg viewBox="0 0 362 150" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${landImg(362, 0)}</svg><small>${t}</small><strong>${b}</strong><p>${n}</p></div>`;
function weekCard(p) { // 星期幾的平均，不含房租這類固定支出；七天都記過才比
  const s = Array(7).fill(0), n = Array(7).fill(0), f = Stat.start(); for (let d = new Date((p.length === 4 ? p + '-01-01' : p + '-01') + 'T12:00'); ymd(d).startsWith(p) && ymd(d) <= today(); d.setDate(d.getDate() + 1)) if (ymd(d) >= f) n[d.getDay()]++; for (const x of Stat.tx(p, x => x.amt < 0 && !Stat.fixed(x))) s[new Date(x.date + 'T12:00').getDay()] -= x.amt;
  const v = [1, 2, 3, 4, 5, 6, 0].map(i => ({ i, v: n[i] ? s[i] / n[i] : 0 })), mx = Math.max(...v.map(q => q.v)); if (!mx || !n.every(Boolean)) return ''; const hi = v.reduce((a, b) => b.v > a.v ? b : a);
  return `<div class="card"><h3>${$t`星期${WEEKDAY[hi.i]}最會花`}</h3><div class="tp wk">${v.map(q => `<div style="--k:${OUT};--w:${q.v / mx * 100}%" class="${q === hi ? 'hi' : ''}"><b>${short(q.v)}</b><u></u><span>${WEEK[q.i]}</span></div>`).join('')}</div><p class="nt">${$t`平均一天的花費，不含房租、水電和訂閱等固定支出。`}</p></div>`;
}
function wireCal(r) { r.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { statDay = statDay === b.dataset.d ? '' : b.dataset.d; renderStats(); }); if (statP === 'y') r.querySelectorAll('.yr [data-go]').forEach(b => b.onclick = () => { statM = b.dataset.go; statP = 'm'; renderStats(2); }); }

/* ---------- 分析 ---------- */
const NEED = '#57a8ee';
// 日出儀表：太陽沿著弧線走，位置就是比例；短線是拿來比的位置
function sunrise(v, ref, { big = v === null ? '—' : Math.round(v) + '%', cap = $t`存下`, tick = ref + '%', say = v === null ? $t`還沒有收入` : $t`存下 ${Math.round(v)}%，常見目標 ${ref}%` } = {}) {
  const q = v === null ? 0 : Math.max(0, Math.min(100, v)), a = ref * 1.8 * Math.PI / 180, at = r => `${(160 - r * Math.cos(a)).toFixed(1)} ${(164 - r * Math.sin(a)).toFixed(1)}`, arc = 'M42 164a118 118 0 0 1 236 0', l = Math.max(8, Math.min(92, ref)) * 1.8 * Math.PI / 180, lx = 160 - 138 * Math.cos(l), edge = ref > 60 && lx + (/^[\x20-\xff]+$/.test(tick) ? 7.5 : 13) * tick.length > 318, n = big.length; // edge：字會超出右邊，改成靠右對齊
  return `<svg class="sun" viewBox="0 0 320 196" role="img" aria-label="${say}"><defs><linearGradient id="sg"><stop stop-color="#ffd35e"/><stop offset="1" stop-color="#ff7f57"/></linearGradient></defs>\n  <path d="${arc}" fill="none" stroke="#fffdf8" stroke-opacity=".88" stroke-width="14.5" stroke-linecap="round"/><path class="go" d="${arc}" pathLength="100" fill="none" stroke="url(#sg)" stroke-width="13" stroke-linecap="round" stroke-dasharray="${q} 200" ${q ? '' : 'opacity="0"'}/>${q ? `<path class="go" d="${arc}" pathLength="100" fill="none" stroke="url(#g-wm)" stroke-width="13" stroke-linecap="round" stroke-dasharray="${q} 200" opacity=".6"/><path class="go" d="${arc}" pathLength="100" fill="none" stroke="url(#g-br)" stroke-width="5" stroke-dasharray="${q} 200" transform="translate(-1 -2)" opacity=".75"/>` : ''}\n  <path d="M${at(109)}L${at(127)}" stroke="#33406b" stroke-width="2.500" stroke-linecap="round"/><text x="${edge ? 318 : lx.toFixed(1)}" y="${(166 - 138 * Math.sin(l)).toFixed(1)}" text-anchor="${ref < 40 || edge ? 'end' : ref > 60 ? 'start' : 'middle'}">${tick}</text>\n  <g class="orb" style="--a:${q * 1.8}deg">${sunDot(42, 164, 14.5)}</g>\n  <text class="pc" x="160" y="132" text-anchor="middle" style="font-size:${n > 10 ? 27 : n > 8 ? 32 : n > 6 ? 38 : 50}px">${big}</text><text class="cp" x="160" y="82" text-anchor="middle">${cap}</text>${landImg(320, 150)}</svg>`;
}
// 稜線圖：餘額的起伏畫成山，太陽停在最後一天；dots 是要標出來的日子
// zoom：只看起伏、不從 0 開始，山腳淡出表示下面還有
function ridge(V, { xs, dots = [], sun = true, zoom } = {}) {
  const n = V.length, gap = Math.max(...V) - Math.min(...V) || 1, near = zoom && Math.min(...V) - gap * .7 > 0, hi = near ? Math.max(...V) + gap * .15 : Math.max(1, ...V) * 1.12, lo = near ? Math.min(...V) - gap * .7 : Math.min(0, ...V) * 1.12, X = i => 14 + i * 292 / Math.max(1, n - 1), Y = v => 22 + (hi - v) / (hi - lo) * 118, P = V.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), e = n - 1, top = `M0 ${Y(V[0])}L${P}L320 ${Y(V[e])}`, area = `${top}V${Y(lo)}H0z`;
  return `<svg class="ch rdg" viewBox="0 0 320 162" aria-hidden="true"><defs><linearGradient id="rf" x2="0" y2="1"><stop style="stop-color:var(--h1)"/><stop offset="1" style="stop-color:var(--h1)" stop-opacity="0"/></linearGradient></defs><path d="${area}" ${near ? 'fill="url(#rf)"' : 'style="fill:var(--h1)" opacity=".8"'}/>${near ? '' : hillInk(area, top, V.map((v, i) => [X(i), Y(v)]), Y(lo))}${lo < 0 ? `<path d="M0 ${Y(0)}H320" stroke="#cf3f2a" stroke-width="1" stroke-dasharray="3 3"/>` : ''}<path d="M${P}" fill="none" stroke="#33406b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>\n  ${sun ? `${sunDot(X(e), Y(V[e]), 9)}` : ''}\n  ${dots.map(([i, c, t]) => `<circle cx="${X(i)}" cy="${Y(V[i])}" r="${t ? 6 : 4.500}" fill="${c}" stroke="#fff" stroke-width="2"/>${t ? `<text class="on" x="${Math.max(24, Math.min(296, X(i)))}" y="${Y(V[i]) > 116 ? Y(V[i]) - 12 : Y(V[i]) + 20}" text-anchor="middle">${t}</text>` : ''}`).join('')}\n  <g class="xh"><path stroke="#33406b" stroke-width="1" d="M0 8V${Y(lo)}"/></g>${xs.map(([i, t]) => T(X(i), 157, t, i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle')).join('')}</svg>`;
}
// 圓環：中間放圖示，深色短線是常見的參考值
function ring3(k, name, v, unit, max, ref, refT, good, c) {
  const q = v === null ? 0 : Math.max(0, Math.min(100, v / max * 100)), a = ref / max * 2 * Math.PI, P = r => `${(40 + r * Math.sin(a)).toFixed(1)} ${(40 - r * Math.cos(a)).toFixed(1)}`;
  return `<div class="card rg"><span class="rr"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33" fill="none" stroke="#f7ebe2" stroke-width="8"/>${q ? `<circle class="go" cx="40" cy="40" r="33" pathLength="100" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${q} 200" transform="rotate(-90 40 40)"/>` : ''}<path d="M${P(27.5)}L${P(38.5)}" stroke="#33406b" stroke-width="2.200" stroke-linecap="round"/></svg>${art(k)}</span>\n  <b>${name}</b><strong>${v === null ? '—' : unit === '%' ? Math.round(v) + '%' : `${v > 99 ? '99+' : v.toFixed(1)}<em>${unit}</em>`}</strong>${v === null ? `<small>${$t`資料還不夠`}</small>` : `<i class="${good ? 'ok' : 'no'}">${good ? '✓' : '!'} ${refT}</i>`}</div>`;
}
// 一百個點，一點是 1 元；從左邊一欄一欄排
function dots100(L) {
  let i = 0; return `<svg class="ch" viewBox="0 0 320 80" role="img" aria-label="${L.map(([n, v]) => `${n} ${v}%`).join('，')}">${L.map(([, v, c]) => { let d = ''; for (let k = 0; k < v; k++, i++) d += `M${Math.floor(i / 5) * 16 + 1.5} ${i % 5 * 16 + 8}a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0`; return d ? `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#grain)"/>` : ''; }).join('')}</svg>`;
}
function findCard(q, i) {
  const c = CATS[q.cat || ITEMS[q.k].cat]?.c || REST, mx = q.c && Math.max(...q.c.map(z => z[1]), 1);
  return `<button type="button" class="fd" data-f="${i}" style="--k:${c}">${art(q.k)}<small>${q.h}</small><strong>${q.b}</strong>${q.c ? `<span class="vs">${q.c.map(([n, v, on]) => `<span>${n}</span><u ${on ? 'class="on"' : ''} style="--w:${Math.max(2, v / mx * 100)}%"></u>`).join('')}</span>` : `<span class="n">${q.n}</span>`}</button>`;
}
function per100(p) {
  const s = Stat.split(p), pc = v => Math.round(v / s.base * 100), a = pc(s.need), b = Math.min(100 - a, pc(s.want)), d = 100 - a - b, over = s.inc < s.need + s.want;
  return `<p class="nt">${over ? $t`每花 100 元，一個點是 1 元。花的比收入多，所以用支出來算。` : $t`每賺 100 元，一個點是 1 元。`}</p><div class="dt">${dots100([[$t`需要`, a, NEED], [$t`想要`, b, OUT], [$t`留下來`, d, IN]])}</div>\n   <div class="nw">${[[NEED, $t`需要`, a, s.need, $t`吃飯、房租、交通、醫療`, 50], [OUT, $t`想要`, b, s.want, $t`娛樂、購物、訂閱、點心`, 30], [IN, $t`留下來`, d, s.save, $t`還沒花掉的收入`, 20]].map(([q, n, v, m, t, z]) => `<div style="--k:${q}"><b>${n}</b><strong>${v}<em>${$t`元`}</em></strong><span>${money(m)}</span><small>${t}</small><small>${$t`常見 ${z} 元`}</small></div>`).join('')}</div>`;
}
const topCard = p => { const L = Stat.top(p), n = L[0]?.n, tight = L.some(q => money(fix(q.v, st().cur)).length > 7), sm = v => tight ? short(v) : money(fix(v, st().cur)); return L.length ? `<div class="card"><h3>${$t`最常花在`}</h3><div class="tp">${L.map(q => `<button type="button" data-tr="${esc(q.k)}" style="--k:${CATS[q.x.cat].c};--w:${q.n / n * 100}%"><b>${$t`${q.n} 次`}</b><u></u>${txIcon(q.x)}<span>${esc(q.name)}</span><small>${sm(q.v)}</small></button>`).join('')}</div></div>` : ''; };

let cutPick = null; // 省錢試算選了什麼：{ sub:1, coffee:.3 }
const ymShort = m => ZH ? `${m.slice(0, 4)}/${+m.slice(5)}` : LANG === 'en' || LANG === 'es' ? ymName(m) : `${m.slice(0, 4)}/${+m.slice(5)}`;
const whole = v => ['TWD', 'JPY', 'KRW'].includes(st().cur) ? Math.floor(v) : fix(v, st().cur);
// 今天還能花
function todayTop(q) {
  const over = q.free + q.vt < 0 || q.pool <= 0, slow = q.used <= Math.min(100, q.time + 8); // 快一點點不算，跟總覽那句話（verdict）同一個標準
  return `${sunrise(q.used, q.time, { big: money(over ? 0 : whole(Math.max(0, q.now))), cap: $t`今天還能花`, tick: $t`今天`, say: $t`今天還能花 ${money(over ? 0 : whole(Math.max(0, q.now)))}，可以自由花的錢用了 ${Math.round(q.used)}%，這個月過了 ${Math.round(q.time)}%` })}\n  <div><h3>${over ? (q.pool <= 0 ? $t`扣掉固定支出和想存的，沒有剩了` : st().goal ? $t`想存這麼多，已經多花 ${money(-q.free)}` : $t`這個月已經多花 ${money(-q.free)}`) : q.now < 0 ? $t`今天多花了 ${money(whole(-q.now))}` : $t`到月底，一天可以花 ${money(whole(q.per))}`}</h3>\n  <p>${over ? $t`把想存的調低一點，或先緩一緩。` : `<i class="${slow ? 'ok' : 'no'}">${slow ? $t`✓ 花得剛好，撐得到月底` : $t`! 花太快了，可能撐不到月底`}</i><br>${q.used > 100 ? $t`能花的 ${money(q.pool)} 已經用完，這個月過了 ${Math.round(q.time)}%` : $t`能花的用了 ${Math.round(q.used)}%，這個月過了 ${Math.round(q.time)}%`}`}</p></div>`;
}
const todaySum = q => [[q.byBudget ? $t`每月預算` : q.guess ? $t`收入（照前幾個月估）` : $t`這個月收入`, q.byBudget ? q.limit : q.inc], ...(q.byBudget ? [] : [[$t`想存下`, -q.goal]]), [$t`已付的固定支出`, -q.fx], [$t`還沒付的固定支出`, -q.due], [$t`其他已經花的`, -q.va]].map(([n, v]) => `<span>${n}</span><b>${money(v)}</b>`).join('') + `<span>${$t`還可以花（${q.left} 天）`}</span><b>${money(q.free)}</b>`;
function todayCard(q) {
  if (!q) return `<div class="card none">${art('salary')}<h3>${$t`今天能花多少？`}</h3><p class="sub">${$t`記下收入，或設一個每月預算，我就能算給你。`}</p><button class="pill" id="tset">${$t`設定預算`}</button></div>`;
  const step = Math.max(st().cur === 'TWD' ? 100 : 1, 10 ** Math.max(0, Math.floor(Math.log10(q.top || 1)) - 2)), max = Math.floor(q.top / step) * step;
  return `<div class="card hero tdy"><div id="tt">${todayTop(q)}</div>${q.inc && max ? `<div class="sv2"><label for="tg">${$t`這個月想存下 <b id="tgv">${money(q.goal)}</b>`}</label><input type="range" id="tg" min="0" max="${max}" step="${step}" value="${q.goal}" style="--p:${q.goal / max * 100}%">${q.byBudget && st().goal !== null ? `<small>${$t`你設的預算 ${money(q.limit)} 比較少，先照預算算。`}</small>` : ''}</div>` : ''}\n  <details><summary>${$t`怎麼算的`}</summary><div class="how" id="th">${todaySum(q)}</div></details></div>`;
}
function comingCard(q) {
  if ((q.few || !st().tx.length) && !q.E.length) return ''; // 才剛記、也沒有要扣的，沒東西可以估
  const c = st().cur, t = today(), I = [...new Set(q.E.map(e => e.date))].map(d => { const L = q.E.filter(e => e.date === d); return [dayDiff(t, d), L.reduce((a, e) => a + e.v, 0) > 0 ? IN : OUT]; }).filter(z => z[0] !== q.lowI), after = q.E.find(e => e.date === q.at && e.v < 0);
  const row = (e, i) => `<button type="button" class="row" data-e="${i}">${evIcon(e)}<div><b>${evName(e)}</b><small>${e.late ? $t`還沒記到，應該就這幾天` : $t`${md(e.date)}，${dayDiff(t, e.date)} 天後`}</small></div><strong class="${e.v > 0 ? 'ok' : ''}">${e.v > 0 ? '+' : ''}${money(fix(e.v, c))}</strong></button>`;
  return `<div class="card" id="cm"><h3>${$t`接下來 30 天`}</h3><div class="big ${q.low < 0 ? 'neg' : ''}">${$t`最低剩 ${money(q.low)}`}</div><p class="nt">${q.lowI ? (after ? $t`在 ${md(q.at)}，付完${esc(after.name)}之後。` : $t`在 ${md(q.at)}。`) : $t`就是今天，之後會慢慢變多。`}${GAP}${q.low < 0 ? $t`到時候會不夠付，先留一點起來。` : q.pay ? q.pay.late ? $t`下一筆${esc(q.pay.name)}會進來。` : $t`${md(q.pay.date)} ${esc(q.pay.name)}會進來。` : ''}</p>\n   <div class="rd"></div>${ridge(q.line, { sun: false, zoom: true, dots: [...I, [q.lowI, '#33406b', $t`最低`]], xs: [[0, $t`今天`], [15, md(dayAdd(t, 15))], [30, md(dayAdd(t, 30))]] })}\n   ${q.E.length ? `<div class="day"><b>${$t`要付 ${money(q.out)}`}</b><span>${$t`${q.E.filter(e => e.v < 0).length} 筆`}</span></div>${q.E.slice(0, 4).map(row).join('')}${q.E.length > 4 ? `<details><summary>${$t`其他 ${q.E.length - 4} 筆`}</summary>${q.E.slice(4).map((e, i) => row(e, i + 4)).join('')}</details>` : ''}` : ''}\n   <p class="nt">${q.few ? $t`只算已經知道的收支。記滿 7 天後，平常花的也會算進來。` : $t`照每天平均花 ${money(q.day)}，加上已知的訂閱、還款、房租、水電和薪水估的。`}</p></div>`;
}
function diffCard(p, q) {
  if (!q?.D.length) return ''; const L = q.D.slice(0, 6), mx = Math.max(...L.map(z => Math.abs(z.d))), up = q.sum > 0;
  return `<div class="card"><h3>${$t`跟平常比`}</h3><div class="big">${q.sum ? up ? $t`多花 ${money(q.sum)}` : $t`少花 ${money(-q.sum)}` : $t`跟平常一樣`}</div><p class="nt">${Stat.now(p) ? $t`跟前 ${q.n} 個月同一天為止的平均比。` : $t`跟前 ${q.n} 個月的平均比。`}</p>\n  <div class="df">${L.map(z => `<button type="button" data-c="${z.k}" style="--w:${Math.max(3, Math.abs(z.d) / mx * 100)}%">${tile(z.k)}<span><b>${CATS[z.k].n}</b><strong class="${z.d > 0 ? 'no' : 'ok'}">${z.d > 0 ? $t`多 ${money(z.d)}` : $t`少 ${money(-z.d)}`}</strong><u class="${z.d > 0 ? 'up' : 'dn'}"></u><small>${z.d > 0 && z.big ? $t`最大一筆是${esc(nameText(z.big))} ${money(-z.big.amt)}` : $t`平常 ${money(z.a)}，這次 ${money(z.v)}`}</small></span></button>`).join('')}</div></div>`;
}
const cutSum = L => { const idle = Store.idle(), S = cutPick.sub && idle.length ? Store.sumMon(idle) : 0; return fix((S + L.reduce((a, q) => a + q.v * (cutPick[q.k] || 0), 0)) * 12, st().cur); };
function cutCard(L) {
  const idle = Store.idle(); if (!L.length && !idle.length) return ''; cutPick ||= { sub: 1, ...(L[0] && { [L[0].k]: .3 }) };
  const seg = (k, O) => `<div class="pk" role="group"${slideFrom('cut' + k, O.findIndex(q => q[0] === (cutPick[k] || 0)))}>${O.map(([v, n]) => `<button type="button" data-cut="${k}" data-v="${v}" aria-pressed="${(cutPick[k] || 0) === v}">${n}</button>`).join('')}</div>`;
  return `<div class="card" id="ct"><h3>${$t`省錢試算`}</h3><div class="big">${$t`一年多出`} <span id="cs">${money(cutSum(L))}</span></div><p class="nt">${$t`選選看哪些可以少花，選好就設成上限，我幫你盯著。`}</p>\n  <div class="cu">${idle.length ? `<div><span class="tile">${art('sub')}</span><span><b>${$t`${idle.length} 個沒在用的訂閱`}</b><small>${$t`一個月 ${money(Store.sumMon(idle))}`}</small></span>${spark(half(x => x.cat === 'sub'), ITEMS.sub.c)}${seg('sub', [[0, $t`留著`], [1, $t`停掉`]])}</div>` : ''}${L.map(q => `<div>${tile(q.k)}<span><b>${ITEMS[q.k].n}</b><small>${$t`一個月約 ${Math.max(1, Math.round(q.n))} 次，${money(whole(q.v))}`}</small></span>${spark(half(x => x.amt < 0 && itemOf(x).k === q.k), ITEMS[q.k].c)}${seg(q.k, [[0, $t`不變`], [.3, $t`少三成`], [.5, $t`少一半`]])}</div>`).join('')}</div><button class="cta" id="cgo">${$t`照這樣做`}</button></div>`;
}
const capCard = L => L.length ? `<div class="card"><h3>${$t`說好的上限`}</h3><div class="cu cp">${L.map(q => `<div>${tile(q.k)}<span><b>${ITEMS[q.k].n}</b><strong class="${q.left < 0 ? 'no' : ''}">${q.left < 0 ? $t`超過 ${money(-q.left)}` : $t`還有 ${money(q.left)}`}</strong><u style="--w:${Math.min(100, q.used / q.cap * 100)}%;--k:${q.left < 0 ? OUT : ITEMS[q.k].c}"></u><small>${$t`用了 ${money(q.used)}，一個月 ${money(q.cap)}`}</small></span><button type="button" class="xx" data-uncap="${q.k}" aria-label="${$t`取消${ITEMS[q.k].n}的上限`}">✕</button></div>`).join('')}</div></div>` : '';
function healthCards(p, h) {
  const c = st().cur, L = [h.fixed > 50 && ['home', $t`固定支出比一半多了 ${money(fix(h.fx - h.inc / 2, c))}`, $t`房租、水電、保險、訂閱加起來。換方案或退訂一項，每個月都會省。`], h.fund !== null && h.fund < 3 && ['insure', $t`再存 ${money(fix(h.avg * 3 - Math.max(0, h.bal), c))}，就有三個月預備金`, $t`你平常一個月花 ${money(fix(h.avg, c))}。`], h.sub > 10 && ['sub', $t`訂閱每個月少 ${money(fix((h.sub - 10) / 100 * h.out / (p.length === 4 ? 12 : 1), c))}，就回到一成以內`, $t`先從最久沒用的開始。`]].filter(Boolean);
  return `<h3 class="st">${$t`體質檢查`}</h3><div class="rgs">${ring3('home', $t`固定支出`, h.fixed, '%', 100, 50, $t`上限 50%`, h.fixed <= 50, '#37bba2')}${ring3('insure', $t`預備金`, h.fund, $t`個月`, 6, 3, $t`至少 3 個月`, h.fund >= 3, NEED)}${ring3('sub', $t`訂閱`, h.sub, '%', 30, 10, $t`上限 10%`, h.sub <= 10, '#ff715f')}</div>\n  ${L.length ? `<div class="card">${L.map(([k, t, s]) => `<div class="row">${tile(k)}<div><b class="wrap">${t}</b><small>${s}</small></div></div>`).join('')}</div>` : `<p class="nt ex">${$t`固定支出是占收入多少，預備金是餘額能撐幾個月，訂閱是占支出多少。`}</p>`}`;
}
/* ---------- 收支圖表 ---------- */
let statView = 'do', pickK = {}, pickC = {}, yoy = 'out'; // pickK：圖例選了哪一類，pickC：點了第幾根
const ORDER = ['home', 'food', 'move', 'shop', 'fun', 'health', 'sub', 'debt', ...Object.values(INCOME).flatMap(g => g.k)], sumOf = o => Object.values(o).reduce((a, b) => a + b, 0);
// 一整組柱子共用的類別：總額最大的幾類照固定順序疊，其他併成一類
function folded(C, max = 5) {
  const N = {}; for (const c of C) for (const k in c.v) N[k] = (N[k] || 0) + c.v[k];
  const named = Object.keys(N).filter(k => ORDER.includes(k)).sort((a, b) => N[b] - N[a]).slice(0, max), K = ORDER.filter(k => named.includes(k)), rest = Object.keys(N).some(k => !K.includes(k));
  const out = C.map(c => { const v = {}; for (const k in c.v) { const q = K.includes(k) ? k : '_'; v[q] = fix((v[q] || 0) + c.v[k], st().cur); } return { ...c, v }; }); return { K: rest ? [...K, '_'] : K, C: out };
}
const partOf = k => k === '_' ? { n: $t`其他`, c: REST } : CATS[k] && k !== 'income' ? CATS[k] : ITEMS[k];
const byKey = (p, income) => Object.fromEntries(groups(p, income).map(g => [g.k, g.v]));
// 疊起來的柱子；選了一類就只畫那一類，重新從 0 開始比
function stackSvg(id, K, C, avg, say) {
  const k0 = pickK[id], on = pickC[id], hi = niceMax(Math.max(1, ...C.map(c => k0 ? c.v[k0] || 0 : sumOf(c.v)))), w = 286 / C.length, b = Math.min(34, w * .7), Y = v => 128 - v / hi * 116;
  return `<svg class="ch stk" viewBox="0 0 320 148" role="img" aria-label="${say}">${[0, .5, 1].map(q => `<path class="gr" d="M34 ${Y(hi * q)}H320"/>${T(30, Y(hi * q) + 4, short(hi * q), 'end')}`).join('')}\n  ${C.map((c, i) => { let at = 0; const x = 34 + i * w + (w - b) / 2, dim = on != null && on !== i ? .4 : 1; return `<g data-bar="${id}:${i}" opacity="${dim}"><rect x="${34 + i * w}" y="8" width="${w}" height="140" fill="#fff" fill-opacity="0"/>${(k0 ? [k0] : K).filter(k => c.v[k] > 0).map(k => { const y1 = Y(at), y2 = Y(at += c.v[k]); return slab(x, y2, b, Math.max(1, y1 - y2 - 1.5), partOf(k).c); }).join('')}${T(x + b / 2, 144, c.t, 'middle', on === i || c.on ? 'class="on"' : '')}</g>`; }).join('')}\n  ${avg > 0 ? `<path d="M34 ${Y(avg)}H320" stroke="#33406b" stroke-width="1.200" stroke-dasharray="4 3" pointer-events="none"/>` : ''}</svg>`;
}
function stackCard(id, title, C0, { unit, live, note = '', go }) {
  const { K, C } = folded(C0); if (!K.length) return ''; if (!K.includes(pickK[id])) delete pickK[id]; if (!(C[pickC[id]] && sumOf(C[pickC[id]].v))) delete pickC[id];
  const k = pickK[id], val = c => k ? c.v[k] || 0 : sumOf(c.v), done = C.filter(c => c.full), avg = done.reduce((a, c) => a + val(c), 0) / (done.length || 1), mean = done.length ? $t`平均${unit} ${money(whole(avg))}` : $t`目前一共 ${money(fix(C.reduce((a, c) => a + val(c), 0), st().cur))}`, c = C[pickC[id]], cur = st().cur;
  const parts = c && !k ? K.filter(q => c.v[q]).sort((a, b) => c.v[b] - c.v[a]).slice(0, 3).map(q => `<span>${partOf(q).n} ${money(c.v[q])}</span>`).join('') : '';
  return `<div class="card"><h3>${title}</h3><div class="big">${c ? `${c.name} ${money(fix(val(c), cur))}` : mean}</div><div class="rd">${c ? parts + (k ? `<span>${partOf(k).n}</span>` : '') + (go ? `<button type="button" class="lnk" data-go="${c.m}">${$t`看這個月`}</button>` : '') : `<span>${k ? $t`只看${partOf(k).n}，再點一次看全部` : $t`點柱子看那一段，點下面的類別單獨看`}</span>`}</div>\n  ${stackSvg(id, K, C, avg, $t`${title}，${mean}。${C.map(q => `${q.name} ${money(fix(val(q), cur))}`).join('，')}`)}\n  <div class="lk">${K.map(q => `<button type="button" data-key="${id}:${q}" aria-pressed="${k === q}" style="--k:${partOf(q).c}"><i></i>${partOf(q).n}</button>`).join('')}${done.length ? `<span class="dash">${$t`平均`}</span>` : ''}</div>${(t => t ? `<p class="nt">${t}</p>` : '')(note + (note && !ZH && LANG !== 'ja' ? ' ' : '') + (done.length ? live || '' : go ? $t`記滿一個月後，這裡會顯示平均。` : $t`記滿一週後，這裡會顯示平均。`))}</div>`;
}
// 瀑布：從收入開始，一類一類扣，最後剩多少
function falls(p) {
  const inc = Stat.in(p), out = Stat.out(p), left = fix(inc - out, st().cur), G = groups(p, false), top = G.length > 6 ? G.filter(g => g.k !== 'other').slice(0, 5) : G, more = G.filter(g => !top.includes(g)).reduce((a, g) => a + g.v, 0), W = [{ n: $t`收入`, k: 'income', a: 0, b: inc, c: IN, v: inc }]; let at = inc;
  for (const g of [...top, ...(more ? [{ k: 'other', n: $t`其他`, v: more, c: REST }] : [])]) { W.push({ n: g.n, k: g.k, a: at - g.v, b: at, c: g.c, v: -g.v, go: g.k !== 'other' || !more }); at -= g.v; }
  W.push({ n: left < 0 ? $t`不夠` : $t`留下`, k: 'pocket', a: Math.min(0, left), b: Math.max(0, left), c: left < 0 ? '#cf3f2a' : IN, v: left }); return W;
}
function fallChart(p) {
  const W = falls(p), hi = Math.max(1, ...W.map(q => q.b)), lo = Math.min(0, ...W.map(q => q.a)), P = v => (v - lo) / (hi - lo) * 100;
  return `<div class="wf" style="--n:${W.length}" role="group" aria-label="${$t`收入一路扣到剩多少`}">${W.map((q, i) => `<${q.go ? `button type="button" data-c="${q.k}"` : 'div'} style="--k:${q.c};--i:${i}" aria-label="${q.n} ${money(fix(q.v, st().cur))}"><span class="wa"><em style="bottom:${P(q.b)}%">${short(Math.abs(q.v))}</em><u style="bottom:${P(q.a)}%;height:${Math.max(1.2, P(q.b) - P(q.a))}%"></u>${i < W.length - 1 ? `<s style="bottom:${P(i ? q.a : q.b)}%"></s>` : ''}${lo < 0 ? `<s class="z" style="bottom:${P(0)}%"></s>` : ''}</span>${art(q.k)}<b>${q.s || CATS[q.k]?.s || q.n}</b></${q.go ? 'button' : 'div'}>`).join('')}</div>`;
}
const big = v => money(Math.abs(v) >= 1e3 ? Math.round(v) : v); // 上千的不顯示小數，三個數字才排得下
const trio = (a, b) => `<div class="tri" style="${(n => `--f:${Math.min(18, 168 / n)}px;--q:calc(${44 / n}*var(--vw,1vw))`)(Math.max(big(a).length, big(b).length, big(Math.abs(a - b)).length))}">${[[$t`收入`, a, IN], [$t`支出`, b, OUT], [a < b ? $t`不夠` : $t`留下`, Math.abs(fix(a - b, st().cur)), '#ffb648']].map(([n, v, c]) => `<div style="--k:${c}"><small><i></i>${n}</small><strong class="${n === $t`不夠` ? 'neg' : ''}">${big(v)}</strong></div>`).join('')}</div>`;
// 每一類在哪幾天花的，圓越大花越多
function lanes(p) {
  const L = Stat.tx(p, x => x.amt < 0 && !Stat.fixed(x)), { n, past } = Stat.days(p), D = {}; for (const x of L) (D[x.cat] ||= {})[+x.date.slice(8)] = (D[x.cat][+x.date.slice(8)] || 0) - x.amt; const K = Object.keys(D).sort((a, b) => sumOf(D[b]) - sumOf(D[a])); if (!K.length) return '';
  const mx = Math.max(...K.flatMap(k => Object.values(D[k]))), X = d => 12 + (d - 1) * 256 / (n - 1), [k, d] = K.flatMap(k => Object.keys(D[k]).map(d => [k, d])).sort((a, b) => D[b[0]][b[1]] - D[a[0]][a[1]])[0];
  return `<div class="card"><h3>${$t`哪幾天花的`}</h3><div class="big">${md(`${p}-${pad(d)}`)} ${CATS[k].n} ${money(fix(D[k][d], st().cur))}</div><p class="nt">${$t`這是${pname()}單日花最多的一類。圓越大花越多，不含房租這些固定支出。`}</p><div class="ln">${K.map(k => `<button type="button" data-c="${k}">${tile(k)}<svg viewBox="0 0 280 34" role="img" aria-label="${CATS[k].n}：${Object.entries(D[k]).map(([d, v]) => $t`${d} 日 ${money(fix(v, st().cur))}`).join('，')}"><path class="gr" d="M0 17H280"/>${past < n ? `<path d="M${X(past)} 0V34" stroke="#33406b" stroke-width="1" stroke-dasharray="2 3"/>` : ''}${Object.entries(D[k]).map(([d, v]) => { const r = Math.max(2.2, Math.sqrt(v / mx) * 14); return `<circle cx="${X(d)}" cy="17" r="${r}" fill="${CATS[k].c}" fill-opacity=".85" stroke="#fff"/><circle cx="${X(d)}" cy="17" r="${r}" fill="url(#grain)"/>`; }).join('')}</svg></button>`).join('')}<div class="lx"><svg viewBox="0 0 280 14" class="ch" aria-hidden="true">${[1, 8, 15, 22, n].map((d, i) => T(X(d), 11, d === 1 ? $t`1 日` : d, 'middle')).join('')}</svg></div></div></div>`;
}
// 小錢還是大錢：照一筆的金額分成幾段，比次數和金額
function sizes(p) {
  const c = st().cur, E = [...new Set([100, 300, 1000, 3000].map(v => { const q = c === 'TWD' ? v : Rates.conv(v, 'TWD', c), d = 10 ** Math.floor(Math.log10(q)); return +(Math.round(q / d) * d).toPrecision(6); }))], X = Stat.tx(p, x => x.amt < 0), tot = Stat.add(X) || 1;
  const R = [0, ...E].map((a, i) => { const b = E[i] ?? Infinity, L = X.filter(x => -x.amt >= a && -x.amt < b); return { t: !a ? $t`不到 ${short(b)}` : b === Infinity ? $t`${short(a)} 以上` : `${short(a)}–${short(b)}`, n: L.length, v: Stat.add(L), pn: L.length / (X.length || 1) * 100, pv: Stat.add(L) / tot * 100 }; });
  const top = X.map(x => -x.amt).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / tot * 100; return { R, n: X.length, top };
}
function sizeCard(p) {
  const { R, n, top } = sizes(p); if (n < 5) return ''; const pct = v => v > 0 && v < 1 ? '<1%' : Math.round(v) + '%';
  return `<div class="card"><h3>${$t`小錢還是大錢`}</h3><div class="big">${$t`最大 3 筆占 ${pct(top)}`}</div><p class="nt">${$t`把 ${n} 筆支出照一筆的金額分組，看次數多的是不是也花得多。`}</p><div class="sz"><span></span><small>${$t`次數`}</small><small>${$t`金額`}</small>${R.map(q => `<b>${q.t}</b><span style="--k:${NEED};--w:${q.pn}%"><u></u><em>${$t`${q.n} 次`}</em></span><span style="--k:${OUT};--w:${q.pv}%"><u></u><em>${pct(q.pv)}</em></span>`).join('')}</div></div>`;
}
const fallSay = (inc, out) => `<p class="mf">${inc ? (inc >= out ? $t`從收入一路扣下來，每 100 元留下 ${Math.round((inc - out) / inc * 100)} 元。` : $t`花的比收入多，最後一根掉到線下面。`) : $t`還沒有收入，所以從 0 開始往下扣。`}</p>`;
function monthCharts(p) {
  const inc = Stat.in(p), out = Stat.out(p), { n, past } = Stat.days(p), lead = new Date(p + '-01T12:00').getDay(), W = Array.from({ length: Math.ceil((n + lead) / 7) }, (_, i) => { const a = Math.max(1, i * 7 + 1 - lead), b = Math.min(n, i * 7 + 7 - lead), v = {}; for (const x of Stat.tx(p, x => x.amt < 0 && !Stat.fixed(x))) { const d = +x.date.slice(8); if (d >= a && d <= b) v[x.cat] = (v[x.cat] || 0) - x.amt; } return { t: a === b ? a : `${a}–${b}`, name: a === b ? $t`${a} 日` : $t`${a}–${b} 日`, v, full: b <= past && b - a === 6 && `${p}-${pad(a)}` >= Stat.start() }; });
  return `<div class="card hero mc">${trio(inc, out)}${fallChart(p)}${fallSay(inc, out)}</div>\n  ${stackCard('wk', $t`每週花多少`, W, { unit: $t`一週`, note: $t`不含房租、水電和訂閱這些固定支出。`, live: W.some(w => !w.full) ? $t`不滿 7 天的那幾週沒算進平均。` : '' })}${lanes(p)}${sizeCard(p)}`;
}
// 每個月收入對支出，太陽標出留下最多的月份
function pairs(M, A, B, { ca, cb, on, best = -1, id }) {
  const hi = niceMax(Math.max(1, ...A, ...B)), w = 286 / M.length, b = w * .36, Y = v => 128 - v / hi * 104;
  return `<svg class="ch stk" viewBox="0 0 320 148" aria-hidden="true">${[0, .5, 1].map(q => `<path class="gr" d="M34 ${Y(hi * q)}H320"/>${T(30, Y(hi * q) + 4, short(hi * q), 'end')}`).join('')}${M.map((m, i) => { const x = 34 + i * w; return `<g data-bar="${id}:${i}" opacity="${on != null && on !== i ? .4 : 1}"><rect x="${x}" y="8" width="${w}" height="140" fill="#fff" fill-opacity="0"/>${A[i] ? slab(x + w * .12, Y(A[i]), b, 128 - Y(A[i]), ca) : ''}${B[i] ? slab(x + w * .52, Y(B[i]), b, 128 - Y(B[i]), cb) : ''}${i === best ? `<circle cx="${x + w / 2}" cy="${Math.max(9, Y(Math.max(A[i], B[i])) - 11)}" r="6.500" fill="#ffb648" stroke="#fff" stroke-width="1.500"/>` : ''}${T(x + w / 2, 144, +m.slice(5), 'middle', on === i ? 'class="on"' : '')}</g>`; }).join('')}</svg>`;
}
const yearMonths = p => Array.from({ length: 12 }, (_, i) => `${p}-${pad(i + 1)}`);
function saveRates(p) { const now = ym(new Date()); return yearMonths(p).filter(m => m <= now).map(m => ({ m, i: Stat.in(m), o: Stat.out(m) })).filter(q => q.i > 0).map(q => { const real = Math.round((q.i - q.o) / q.i * 100); return { m: q.m, real, v: Math.max(-100, real) }; }); }
function yearCharts(p) {
  const M = yearMonths(p), now = ym(new Date()), c = st().cur, inc = Stat.in(p), out = Stat.out(p), A = M.map(Stat.in), B = M.map(Stat.out), full = M.map((m, i) => Stat.whole(m) && !!(A[i] || B[i])), net = M.map((m, i) => full[i] ? A[i] - B[i] : -Infinity), best = Math.max(...net) > 0 ? net.indexOf(Math.max(...net)) : -1, high = out ? B.indexOf(Math.max(...B)) : -1;
  const R = saveRates(p), last = String(p - 1), old = Stat.out(last) || Stat.in(last), name = m => moName(+m.slice(5)), live = Stat.now(p) ? $t`${name(now)}還沒過完，沒算進平均。` : '';
  const cols = income => M.map((m, i) => ({ t: +m.slice(5), name: name(m), m, v: byKey(m, income), full: full[i] })), C = yearMonths(last).map(yoy === 'in' ? Stat.in : Stat.out), N = yoy === 'in' ? A : B, cut = today().slice(5), same = yoy === 'in' ? Stat.add(st().tx.filter(x => x.amt > 0 && x.date.startsWith(last) && (!Stat.now(p) || x.date.slice(5) <= cut))) : Stat.prevOut(p), d = same ? Math.round(((yoy === 'in' ? inc : out) / same - 1) * 100) : null;
  return `<div class="card hero mc">${trio(inc, out)}${fallChart(p)}${fallSay(inc, out)}</div>\n  ${high >= 0 ? facts([...(best >= 0 ? [[name(M[best]), $t`留下最多`, money(fix(net[best], c)), 'pocket', IN]] : []), [name(M[high]), $t`花最多`, money(B[high]), 'pay', OUT]]) : ''}\n  ${stackCard('yo', $t`每個月花在哪`, cols(false), { unit: $t`一個月`, live, go: 1 })}${stackCard('yi', $t`每個月從哪裡賺`, cols(true), { unit: $t`一個月`, live, go: 1 })}\n  ${R.length > 1 ? `<div class="card" id="srt"><h3>${$t`每個月存下幾成`}</h3><div class="big"></div><p class="nt">${$t`存下的錢占收入多少，橫線是常見目標 20%。${R.some(q => q.real < -100) ? $t`低於 −100% 的只畫到 −100%。` : ''}`}</p>${lines(R.map(q => q.v), null, { ref: 20, refName: '', c: IN, min: Math.min(0, ...R.map(q => q.v)), xs: [[0, name(R[0].m)], [R.length - 1, name(R.at(-1).m)]], unit: '%' })}</div>` : ''}\n  ${old ? `<div class="card"><div class="hd"><h3>${$t`跟前一年比`}</h3>${pickRow('yoy', yoy, [['out', $t`支出`], ['in', $t`收入`]])}</div><div class="big">${d === null ? $t`前一年沒有紀錄` : d === 0 ? $t`跟前一年差不多` : d > 0 ? $t`比前一年多 ${d}%` : $t`比前一年少 ${-d}%`}</div><p class="nt">${Stat.now(p) ? $t`只比到去年的同一天。` : ''}</p>${pairs(M, C, N, { ca: REST, cb: yoy === 'in' ? IN : OUT, id: '' })}${legend([[REST, yName(last)], [yoy === 'in' ? IN : OUT, yName(p)]])}</div>` : ''}`;
}
function wireCharts(r, p) {
  const all = (q, f) => r.querySelectorAll(q).forEach(b => b.onclick = () => f(b));
  all('[data-bar]', b => { const [id, i] = b.dataset.bar.split(':'); if (!id) return; pickC[id] = pickC[id] === +i ? null : +i; renderStats(); }); all('[data-key]', b => { const [id, k] = b.dataset.key.split(':'); pickK[id] = pickK[id] === k ? '' : k; renderStats(); }); all('[data-yoy]', b => { yoy = b.dataset.yoy; renderStats(); });
  if ($('#srt')) { const R = saveRates(p), show = i => $('#srt .big').textContent = `${moName(+R[i].m.slice(5))} ${R[i].real}%`; i = Stat.in(p), all12 = () => $('#srt .big').textContent = $t`${pname()}存下 ${Math.round((i - Stat.out(p)) / i * 100)}%`; all12(); scrub($('#srt'), R.length, 32, 316, show, all12); }
}

const viewBar = () => pickRow('view', statView, [['do', $t`重點`], ['chart', $t`收支圖表`]]).replace('class="pk"', 'class="pk vw"');
// 這段時間還沒有帳。年初打開「年」常常是空的，去年有帳就給一個按鈕過去
function noneCard(p) { const q = statP === 'y' && Stat.prev(p), had = q && (Stat.in(q) || Stat.out(q)); return `<div class="card none">${art('invest')}<p class="sub">${$t`${pname()}還沒有紀錄。`}</p>${had ? `<button type="button" class="cta lite" data-yb="${q}">${$t`看${(ZH ? ' ' : '') + yName(q)}`}</button>` : ''}</div>`; }
function paneHealth(p) {
  if (statView === 'chart') return viewBar() + (Stat.in(p) || Stat.out(p) ? (statP === 'y' ? yearCharts(p) : monthCharts(p)) : noneCard(p));
  const h = Stat.health(p), now = Stat.now(p), F = now && statP === 'm' ? [] : Stat.finds(p); if (!h.inc && !h.out && (!now || statP === 'y')) return viewBar() + noneCard(p);
  const live = now && statP === 'm';
  return `${viewBar()}${live ? todayCard(Stat.plan()) + capCard(Stat.caps(p)) + comingCard(Stat.coming()) : ''}${statP === 'm' ? diffCard(p, Stat.diff(p)) : ''}${now ? cutCard(Stat.cuts()) : ''}${live ? loadCard() : ''}${h.inc || h.out ? healthCards(p, h) : ''}\n  ${F.length ? `<h3 class="st">${$t`值得看一眼`}</h3><div class="fds">${F.map(findCard).join('')}</div>` : ''}\n  <p class="sub">${$t`都是照你記的帳算出來的。參考值是常見的理財經驗法則，每個人情況不同，不是投資建議。`}</p>`;
}
function wireHealth(r, p) {
  const F = Stat.finds(p), cat = k => { statTab = 'sum'; statIn = false; statSel = k; statWay = 'ring'; renderStats(2); }, all = (q, f) => r.querySelectorAll(q).forEach(b => b.onclick = () => f(b));
  all('[data-view]', b => { if (b.dataset.view === statView) return; statView = b.dataset.view; renderStats(2); }); if (statView === 'chart') { all('[data-c]', b => cat(b.dataset.c)); return wireCharts(r, p); }
  all('[data-f]', b => { const q = F[b.dataset.f]; if (q.tx) return txSheet(st().tx.find(x => x.id === q.tx)); if (q.subs) return subsSheet(); if (q.cat) return cat(q.cat); statTab = 'cal'; renderStats(2); }); all('[data-c]', b => cat(b.dataset.c)); if ($('#tset')) $('#tset').onclick = menuSheet; all('[data-debts]', () => openDebt('all'));
  const g = $('#tg'); if (g) { g.oninput = () => { st().goal = +g.value; const q = Stat.plan(); g.style.setProperty('--p', g.value / g.max * 100 + '%'); $('#tgv').textContent = money(q.goal); $('#tt').innerHTML = todayTop(q); $('#th').innerHTML = todaySum(q); r.querySelector('.pane').classList.remove('anim'); }; g.onchange = () => { Store.save(); renderStats(); }; }
  if ($('#cm')) { const q = Stat.coming(), rd = $('#cm .rd'), show = i => rd.innerHTML = `<b>${i ? md(dayAdd(today(), i)) : $t`今天`}</b><span>${i ? $t`約剩 ${money(q.line[i])}` : $t`有 ${money(q.line[i])}`}</span>${q.E.filter(e => dayDiff(today(), e.date) === i).map(e => `<span>${evName(e)}</span>`).join('')}`; show(0); scrub($('#cm'), 31, 14, 306, show, () => show(0)); all('[data-e]', b => { const e = q.E[b.dataset.e]; e.b ? subEdit(e.b) : e.q ? incEdit(e.q) : e.d ? openDebt(e.d.id) : txSheet(e.x); }); }
  const L = Stat.cuts(); all('[data-cut]', b => { cutPick[b.dataset.cut] = +b.dataset.v; r.querySelectorAll(`[data-cut="${b.dataset.cut}"]`).forEach(z => z.setAttribute('aria-pressed', z === b)); roll($('#cs'), money(cutSum(L))); if (+b.dataset.v) Mascot.poke(); });
  if ($('#cgo')) { $('#cs').dataset.v = $('#cs').textContent; $('#cgo').onclick = () => { const S = L.filter(q => cutPick[q.k]), subs = cutPick.sub && Store.idle().length; if (!S.length && !subs) return toast($t`先選一項想少花的`); const undo = snapshot(); for (const q of S) { const v = q.v * (1 - cutPick[q.k]), d = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); st().caps[q.k] = Math.max(1, Math.round(v / d) * d); } cutPick = null; Store.save(); renderStats(true); if (S.length) { Mascot.setFace('happy', 2000); toast($t`設好了：${S.map(q => ITEMS[q.k].n + ' ' + money(st().caps[q.k])).join(LIST)}`, undo); } if (subs) setTimeout(review, S.length ? 900 : 0); }; }
  all('[data-uncap]', b => { const undo = snapshot(); delete st().caps[b.dataset.uncap]; Store.save(); renderStats(); toast($t`已取消上限`, undo); });
}
