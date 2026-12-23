// 統計頁：上半是純計算（Stat，可以單獨測試），下半是四個分頁的畫面。期間用日期開頭表示：'2026-12' 是一個月，'2026' 是一年。
const FIXED = ['rent', 'water', 'power', 'stove', 'net', 'phone', 'insure', 'school', 'tax'];
const WANT = ['coffee', 'drink', 'snack', 'plane', 'sofa', 'gym', 'beauty', 'gift', 'hongout'];
const Stat = {
  tx: (p, f) => st().tx.filter(x => x.date.startsWith(p) && x.date <= today() && (!f || f(x))),
  add: L => fix(L.reduce((a, x) => a + Math.abs(x.amt), 0), st().cur),
  out: p => Stat.add(Stat.tx(p, x => x.amt < 0)), in: p => Stat.add(Stat.tx(p, x => x.amt > 0)),
  prev: p => p.length === 4 ? String(p - 1) : addMonths(p, -1),
  now: p => today().startsWith(p),
  // 還沒過完的期間，跟上一期的同一天比才公平
  prevOut(p) { const q = Stat.prev(p), d = today(), cut = Stat.now(p) ? q + d.slice(p.length) : q + '~'; return Stat.add(st().tx.filter(x => x.amt < 0 && x.date.startsWith(q) && x.date <= cut)); },
  first: () => st().tx.reduce((a, x) => x.date < a ? x.date : a, today()).slice(0, 7),
  // 之前最多 n 個完整月份（有開始記帳的）
  past(m, n) { const a = [], f = Stat.first(); for (let i = 1; i <= n; i++) { const q = addMonths(m, -i); if (q >= f) a.push(q); } return a; },
  avgOut(m, n = 3, f) { const L = Stat.past(m, n); return L.length ? L.reduce((a, q) => a + Stat.add(Stat.tx(q, x => x.amt < 0 && (!f || f(x)))), 0) / L.length : 0; },
  fixed: x => x.amt < 0 && (x.cat === 'sub' || FIXED.includes(itemOf(x).k)),
  want: x => x.amt < 0 && (['fun', 'shop', 'sub'].includes(x.cat) && !['book', 'daily'].includes(itemOf(x).k) || WANT.includes(itemOf(x).k) || x.cat === 'other' && !['pet', 'school', 'insure', 'tax', 'hair'].includes(itemOf(x).k)),
  balanceAt: d => fix(st().opening + st().tx.reduce((a, x) => a + (x.date <= d ? x.amt : 0), 0), st().cur),
  days(p) { const n = new Date(+p.slice(0, 4), +p.slice(5), 0).getDate(); return { n, past: Stat.now(p) ? +today().slice(8) : p > today() ? 0 : n }; },
  daily(p) { const D = {}; for (const x of Stat.tx(p, x => x.amt < 0)) D[x.date] = (D[x.date] || 0) - x.amt; return D; },
  // 月底預估：固定的算實際＋還沒扣的，其他照目前每天的平均往後推
  forecast(m) {
    if (!Stat.now(m)) return null; const { n, past } = Stat.days(m), L = Stat.tx(m, x => x.amt < 0), fx = Stat.add(L.filter(Stat.fixed)), va = Stat.add(L.filter(x => !Stat.fixed(x)));
    const due = Store.pendingSum(), usual = Stat.avgOut(m, 3, Stat.fixed), fixedAll = Math.max(fx + due, usual); return { out: fix(fixedAll + va / past * n, st().cur), day: fix(va / past, st().cur), left: n - past };
  },
  health(p) {
    const inc = Stat.in(p), out = Stat.out(p), fx = Stat.add(Stat.tx(p, Stat.fixed)), sub = Stat.add(Stat.tx(p, x => x.amt < 0 && x.cat === 'sub')), m = p.length === 4 ? (Stat.now(p) ? today().slice(0, 7) : p + '-12') : p, avg = Stat.avgOut(m) || out, bal = Stat.balanceAt(p > today() ? today() : Stat.now(p) ? today() : p + '~');
    return { inc, out, save: inc ? (inc - out) / inc * 100 : null, fixed: inc ? fx / inc * 100 : null, sub: out ? sub / out * 100 : null, fund: avg ? Math.max(0, bal) / avg : null, fx, avg, bal };
  },
  split(p) { const o = Stat.tx(p, x => x.amt < 0), want = Stat.add(o.filter(Stat.want)), need = fix(Stat.add(o) - want, st().cur), inc = Stat.in(p), base = Math.max(inc, need + want) || 1; return { need, want, save: Math.max(0, fix(inc - need - want, st().cur)), base, inc }; },
  top(p, n = 5) { const N = {}; for (const x of Stat.tx(p, x => x.amt < 0)) { const q = N[x.note] ||= { note: x.note, n: 0, v: 0, x }; q.n++; q.v -= x.amt; } return Object.values(N).filter(q => q.n > 1).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, n); },
  // 某個月的訂閱扣款：已經扣的看紀錄，還沒扣的照週期往後推
  charges(m) {
    const L = st().tx.filter(x => x.cat === 'sub' && x.amt < 0 && x.date.startsWith(m)).map(x => ({ date: x.date, name: x.note, v: -x.amt, b: st().subs.find(b => b.id === x.sub), x, paid: true }));
    for (const b of Store.active()) { let k = b.next, first = true; while (k < m) { k = addMonths(k, b.every); first = false; } if (k === m) L.push({ date: dueDate(m, b.day), name: b.name, v: Store.toBase(b.price, b.cur), b, trial: b.trial && first }); }
    return L.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v);
  },
  // 從紀錄裡挑出值得看的事，每一條都是算出來的事實。t、s 給聊天用；h 標題、b 大字、n 補充、c 兩條比較，給分析頁的小卡用
  finds(p) {
    const F = [], year = p.length === 4, c = st().cur, r = v => money(fix(v, c)), w = year ? (Stat.now(p) ? "今年" : p + " 年") : Stat.now(p) ? '這個月' : +p.slice(5) + ' 月', out = Stat.tx(p, x => x.amt < 0), total = Stat.add(out); if (!out.length) return F;
    if (!year) { // 跟前三個月的平均比；還在進行中的月份只比到同一天
      const L = Stat.past(p, 3), day = Stat.now(p) ? today().slice(8) : '31', D = L.length < 2 ? [] : Object.keys(CATS).filter(k => k !== 'income').map(k => { const a = L.reduce((s, q) => s + Stat.add(Stat.tx(q, x => x.amt < 0 && x.cat === k && x.date.slice(8) <= day)), 0) / L.length, v = Stat.add(out.filter(x => x.cat === k)); return { k, a, v, d: v - a }; }).sort((a, b) => b.d - a.d);
      const up = D[0], dn = D.at(-1), big = total * .04; if (up && up.d > big && up.a) F.push({ k: up.k, t: `${CATS[up.k].n}比平常多 ${r(up.d)}`, s: `前 ${L.length} 個月同期平均 ${r(up.a)}，${w} ${r(up.v)}`, cat: up.k, h: CATS[up.k].n + '比平常多', b: r(up.d), c: [['平常', up.a], [w, up.v, 1]] }); if (dn && -dn.d > big) F.push({ k: dn.k, t: `${CATS[dn.k].n}比平常少 ${r(-dn.d)}`, s: `前 ${L.length} 個月同期平均 ${r(dn.a)}，${w} ${r(dn.v)}`, cat: dn.k, h: CATS[dn.k].n + '比平常少', b: r(-dn.d), c: [['平常', dn.a], [w, dn.v, 1]] }); }
    const N = {}; for (const x of out) if (!Stat.fixed(x)) { const k = itemOf(x).k, q = N[k] ||= { k, n: 0, v: 0 }; q.n++; q.v -= x.amt; }
    const small = Object.values(N).filter(q => q.n >= 5 && ITEMS[q.k].n && WANT.includes(q.k)).sort((a, b) => b.v - a.v)[0]; if (small) F.push({ k: small.k, t: `${ITEMS[small.k].n}買了 ${small.n} 次，共 ${r(small.v)}`, s: `平均一次 ${r(small.v / small.n)}${year ? '' : `，照這樣一年約 ${r(small.v / Stat.days(p).past * 365)}`}`, cat: ITEMS[small.k].cat, h: `${ITEMS[small.k].n}買了 ${small.n} 次`, b: r(small.v), n: `平均一次 ${r(small.v / small.n)}` });
    const one = out.filter(x => !Stat.fixed(x)).sort((a, b) => a.amt - b.amt)[0]; if (one && out.length > 3) F.push({ k: itemOf(one).k, t: `最大一筆是「${esc(one.note)}」${r(-one.amt)}`, s: `${md(one.date)}，占${w}支出 ${Math.max(1, Math.round(-one.amt / total * 100))}%（不含固定支出）`, tx: one.id, h: '最大一筆', b: r(-one.amt), n: `${esc(one.note)}，${md(one.date)}` });
    const day = Stat.daily(p), wk = [[0, new Set()], [0, new Set()]]; { const f = Stat.first() + '-01', a = new Date((year ? p + '-01-01' : p + '-01') + 'T12:00'); for (let d = a; ymd(d).startsWith(p) && ymd(d) <= today(); d.setDate(d.getDate() + 1)) if (ymd(d) >= f) wk[d.getDay() % 6 ? 0 : 1][1].add(ymd(d)); }
    for (const x of out) if (!Stat.fixed(x)) wk[new Date(x.date + 'T12:00').getDay() % 6 ? 0 : 1][0] -= x.amt; const [a, b] = wk.map(q => q[1].size ? q[0] / q[1].size : 0); if (wk[1][1].size > 1 && a && b && Math.max(a, b) / Math.min(a, b) > 1.25) F.push({ k: b > a ? 'party' : 'lunch', t: b > a ? `週末一天花 ${r(b)}，平日 ${r(a)}` : `平日一天花 ${r(a)}，週末 ${r(b)}`, s: `${b > a ? '週末' : '平日'}多了 ${Math.round((Math.max(a, b) / Math.min(a, b) - 1) * 100)}%（不含固定支出）`, h: b > a ? '週末一天花' : '平日一天花', b: r(Math.max(a, b)), c: [['平日', a, a > b], ['週末', b, b > a]] });
    if (Store.subNow() > 0) F.push({ k: 'sub', t: `訂閱一年要 ${r(Store.subNow() * 12)}`, s: `現在有 ${Store.active().length} 個，平均每月 ${r(Store.subNow())}`, subs: 1, h: '訂閱一年要', b: r(Store.subNow() * 12), n: `${Store.active().length} 個，平均每月 ${r(Store.subNow())}` });
    if (!year) { const { past } = Stat.days(p), no = past - Object.keys(day).length; if (no > 0) F.push({ k: 'pocket', t: `${w}有 ${no} 天沒花錢`, s: `${past} 天裡的 ${Math.round(no / past * 100)}%`, h: '沒花錢的日子', b: no + ' 天', n: `${past} 天裡的 ${Math.round(no / past * 100)}%` }); }
    return F;
  },
};

/* ---------- 圖表共用 ---------- */
const DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image href="grain.webp?v=39baed" width="128" height="128"/></pattern><pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M1 0v4" stroke="#33406b" stroke-width=".8" opacity=".55"/></pattern></defs></svg>';
document.body.insertAdjacentHTML?.('afterbegin', DEFS);
const IN = '#1f9e8f', OUT = '#f0653f', REST = '#9a96aa';
// 色塊撒一層細顆粒
const slab = (x, y, w, h, c, o = 1) => { const b = `x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(3, w / 2, h / 2)}"`; return `<g opacity="${o}"><rect ${b} fill="${c}"/><rect ${b} fill="url(#grain)"/></g>`; };
const short = v => { const a = Math.abs(v), z = st().cur === 'TWD' || st().cur === 'JPY' || st().cur === 'KRW'; return (v < 0 ? '−' : '') + (z && a >= 1e4 ? +(a / 1e4).toFixed(a < 1e5 ? 1 : 0) + ' 萬' : !z && a >= 1e6 ? +(a / 1e6).toFixed(1) + 'M' : !z && a >= 1e4 ? +(a / 1e3).toFixed(0) + 'k' : Math.round(a).toLocaleString('en-US')); };
const niceMax = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 3, 4, 5, 7.5, 10].find(k => k * p >= v) * p; };
const T = (x, y, t, a = '', o = '') => `<text x="${x}" y="${y}" ${a ? `text-anchor="${a}"` : ''} ${o}>${t}</text>`;

// 支出照類別分、收入照項目分；選了一類就看裡面的項目
function groups(p, income, cat) {
  const n = {}; for (const x of Stat.tx(p)) if (x.amt > 0 === income && (!cat || x.cat === cat)) { const k = income || cat ? itemOf(x).k : x.cat; n[k] = (n[k] || 0) + Math.abs(x.amt); }
  const sum = Object.values(n).reduce((a, b) => a + b, 0) || 1; return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ k, v: fix(v, st().cur), pct: v / sum * 100, n: !income && !cat ? CATS[k].n : ITEMS[k].n, c: ITEMS[k].c }));
}
const barRow = (g, max, i, on) => `<button type="button" class="bar" data-g="${g.k}" aria-pressed="${on}" style="--k:${g.c};--w:${Math.max(2, g.v / max * 100)}%;--i:${i}">${tile(g.k)}<span><b>${g.n}<small>${g.pct < 1 ? '<1' : Math.round(g.pct)}%</small></b><strong>${money(g.v)}</strong><u></u></span></button>`;
function catBars(m) { const L = groups(m, false); return L.length ? `<div class="bars2 anim">${L.map((g, i) => barRow(g, L[0].v, i, false)).join('')}</div>` : '<p class="sub">這個月還沒有支出。</p>'; }

/* ---------- 三種看法：流向、圓環、方塊 ---------- */
function flowChart(p) {
  const I = groups(p, true), O = groups(p, false), inc = Stat.in(p), out = Stat.out(p), left = fix(inc - out, st().cur), total = Math.max(inc, out); if (!total) return '';
  const L = [...I.slice(0, 5), ...(I.length > 5 ? [{ k: '', n: '其他收入', v: I.slice(5).reduce((a, g) => a + g.v, 0), c: REST }] : []), ...(left < 0 ? [{ k: '', n: '動用原有餘額', v: -left, c: REST }] : [])], R = [...O.map(g => ({ ...g, go: g.k })), ...(left > 0 ? [{ k: '', n: '留下來', v: left, c: IN }] : [])];
  const S = 190 / total, H0 = a => a.reduce((h, g) => h + Math.max(g.v * S, 18) + 6, -6), H = Math.max(H0(L), H0(R), 190) + 12, mid = (H - total * S) / 2;
  const col = (a, x0, x1, side) => { let y = (H - H0(a)) / 2, m = mid; return a.map(g => { const h = Math.max(1.5, g.v * S), slot = Math.max(h, 18), t = y + (slot - h) / 2, b = m; y += slot + 6; m += g.v * S; const c = (x0 + x1) / 2, h2 = g.v * S;
    const d = side ? `M${x0} ${b}C${c} ${b} ${c} ${t} ${x1} ${t}V${t + h}C${c} ${t + h} ${c} ${b + h2} ${x0} ${b + h2}Z` : `M${x0} ${t}C${c} ${t} ${c} ${b} ${x1} ${b}V${b + h2}C${c} ${b + h2} ${c} ${t + h} ${x0} ${t + h}Z`;
    return `<g ${g.go ? `data-g="${g.go}"` : ''}><path d="${d}" fill="${g.c}" opacity=".34"/><path d="${d}" fill="url(#grain)" opacity=".7"/>${slab(side ? x1 : x0 - 7, t, 7, h, g.c)}${T(side ? x1 - 6 : x0 + 6, t + h / 2 + 4, `${g.n}<tspan dx="5" class="n">${short(g.v)}</tspan>`, side ? 'end' : '')}</g>`; }).join(''); };
  return `<svg class="flow" viewBox="0 0 320 ${H.toFixed(0)}" role="img" aria-label="收入 ${money(inc)} 流向各類支出 ${money(out)}">${col(L, 8, 146, 0)}${col(R, 153, 312, 1)}${slab(146, mid, 7, total * S, '#4a5685')}</svg>`;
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
  return `<div class="tm">${out.map(b => `<button type="button" data-g="${b.g.k}" aria-label="${b.g.n} ${money(b.g.v)}" aria-pressed="${sel === b.g.k}" style="left:${b.x / W * 100}%;top:${b.y / H * 100}%;width:${b.w / W * 100}%;height:${b.h / H * 100}%"><i style="--k:${b.g.c}">${b.w > 56 && b.h > 66 ? art(b.g.k) : ''}${b.w > 44 && b.h > 34 ? `<b>${b.g.n}</b>` : ''}${b.w > 56 && b.h > 48 ? `<small>${Math.round(b.g.pct)}%</small>` : ''}</i></button>`).join('')}</div>`;
}

/* ---------- 走勢 ---------- */
// 收入往上、支出往下，墨點是結餘
function monthBars(M, sel) {
  const D = M.map(m => ({ m, i: Stat.in(m), o: Stat.out(m) })), mx = niceMax(Math.max(1, ...D.map(d => Math.max(d.i, d.o)))), w = 292 / D.length, y0 = 92, k = 78 / mx, X = i => 28 + i * w;
  return `<svg class="ch" viewBox="0 0 320 200" role="img" aria-label="每月收入與支出">${[1, .5, -.5, -1].map(v => `<path class="gr" d="M28 ${y0 - v * 78}H320"/>${T(24, y0 - v * 78 + 4, short(Math.abs(v) * mx), 'end')}`).join('')}
  ${D.map((d, i) => { const o = d.m === sel ? 1 : .5, x = X(i) + w * .19, b = w * .62; return `<g>${d.i ? slab(x, y0 - d.i * k, b, d.i * k - 1, IN, o) : ''}${d.o ? slab(x, y0 + 1, b, d.o * k - 1, OUT, o) : ''}${T(X(i) + w / 2, 194, +d.m.slice(5), 'middle', d.m === sel ? 'class="on"' : '')}</g>`; }).join('')}
  <path d="M28 ${y0}H320" stroke="#33406b" stroke-width="1"/><path d="M${D.map((d, i) => `${X(i) + w / 2} ${y0 - (d.i - d.o) * k}`).join('L')}" fill="none" stroke="#33406b" stroke-width="1.200"/>${D.map((d, i) => `<circle cx="${X(i) + w / 2}" cy="${y0 - (d.i - d.o) * k}" r="${d.m === sel ? 4 : 2.6}" fill="${d.m === sel ? '#33406b' : '#fff'}" stroke="#33406b" stroke-width="1.200"/>`).join('')}</svg>`;
}
// 折線：這一期（磚紅）對上一期（灰），可以拖著看
function lines(A, B, { max, ref, refName, xs, c = OUT, min = 0 }) {
  const n = Math.max(A.length, B?.length || 0, xs.length), hi = niceMax(Math.max(1, max ?? 0, ref || 0, ...A, ...(B || []))), lo = min < 0 ? -niceMax(-min) : 0, X = i => 32 + i * 284 / Math.max(1, n - 1), Y = v => 14 + (hi - v) / (hi - lo) * 132, P = L => L.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'), e = A.length - 1;
  return `<svg class="ch" viewBox="0 0 320 168" data-n="${n}" aria-hidden="true">${[hi, (hi + lo) / 2, lo].map(v => `<path class="gr" d="M32 ${Y(v)}H316"/>${T(28, Y(v) + 4, short(v), 'end')}`).join('')}
  ${A.length ? `<path d="M${X(0)} ${Y(Math.max(lo, 0))}L${P(A)}L${X(e)} ${Y(Math.max(lo, 0))}Z" fill="${c}" opacity=".13"/><path d="M${X(0)} ${Y(Math.max(lo, 0))}L${P(A)}L${X(e)} ${Y(Math.max(lo, 0))}Z" fill="url(#hatch)" opacity=".22"/>` : ''}
  ${ref ? `<path d="M32 ${Y(ref)}H316" stroke="#33406b" stroke-width="1"/>${T(314, Y(ref) - 5, refName, 'end')}` : ''}${B?.length ? `<path d="M${P(B)}" fill="none" stroke="${REST}" stroke-width="1.800" stroke-linejoin="round"/>` : ''}${A.length ? `<path d="M${P(A)}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(e)}" cy="${Y(A[e])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>` : ''}
  <g class="xh"><path stroke="#33406b" stroke-width="1" d="M0 8V148"/></g>${xs.map(([i, t]) => T(X(i), 163, t, i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle')).join('')}</svg>`;
}
// 拖曳或滑過時顯示那一點的數字
function scrub(box, n, x0, x1, show, rest) {
  const s = box?.querySelector('svg'), h = s?.querySelector('.xh'); if (!s) return; const at = e => { const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width * 320 - x0) / (x1 - x0) * (n - 1)))); show(i); if (h) { h.style.opacity = .6; h.setAttribute('transform', `translate(${x0 + i * (x1 - x0) / Math.max(1, n - 1)})`); } };
  const off = () => { if (h) h.style.opacity = 0; rest?.(); }; s.onpointerdown = e => { s.setPointerCapture(e.pointerId); at(e); }; s.onpointermove = e => (e.pointerType === 'mouse' || e.buttons) && at(e); s.onpointerup = e => e.pointerType !== 'mouse' && off(); s.onpointerleave = s.onpointercancel = off;
}

/* ---------- 畫面 ---------- */
let statM = ym(new Date()), statP = 'm', statTab = 'sum', statIn = false, statSel = '', statWay = 'flow', statDay = '', statPick = '', drawT;
const TABS = [['sum', '總覽'], ['trend', '走勢'], ['cal', '日曆'], ['health', '分析']];
const pkey = () => statP === 'y' ? statM.slice(0, 4) : statM;
const pname = () => { const p = pkey(); return statP === 'y' ? (Stat.now(p) ? '今年' : p + ' 年') : Stat.now(p) ? '這個月' : +p.slice(5) + ' 月'; };
const pickRow = (name, v, L) => `<div class="pk" role="group">${L.map(([k, n]) => `<button type="button" data-${name}="${k}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>`;
const signed = v => (v > 0 ? '+' : '') + money(v);
function renderStats(anim) {
  const r = $('#statBody'), top = r.scrollTop, now = ym(new Date()), p = pkey(), end = statP === 'y' ? p >= now.slice(0, 4) : p >= now;
  r.innerHTML = `<div class="mon"><button class="round" aria-label="${statP === 'y' ? '上一年' : '上個月'}">${I.prev}</button><b>${p.slice(0, 4)} 年${statP === 'y' ? '' : ` ${+p.slice(5)} 月`}</b><button class="round" aria-label="${statP === 'y' ? '下一年' : '下個月'}" ${end ? 'disabled' : ''}>${I.next}</button>${pickRow('p', statP, [['m', '月'], ['y', '年']])}</div>
  <div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${statTab === k}">${n}</button>`).join('')}</div><div class="pane ${anim ? 'anim' : ''}">${({ sum: paneSum, trend: paneTrend, cal: paneCal, health: paneHealth })[statTab](p)}</div>`;
  r.scrollTop = anim === 2 ? 0 : top;
  const [a, b] = r.querySelectorAll('.mon .round'), step = n => { statM = addMonths(statM, statP === 'y' ? n * 12 : n); if (statM > now) statM = now; statDay = statPick = ''; renderStats(true); }; a.onclick = () => step(-1); b.onclick = () => step(1);
  const set = (q, f) => r.querySelectorAll(`[data-${q}]`).forEach(e => e.onclick = () => f(e.dataset[q], e));
  set('p', v => { if (v === statP) return; statP = v; statDay = statPick = statSel = ''; renderStats(true); }); set('t', v => { if (v === statTab) return; statTab = v; Mascot.poke(); renderStats(2); });
  set('way', v => { statWay = v; statSel = ''; renderStats(true); }); set('go', v => { statM = v; statP = 'm'; statTab = 'sum'; statSel = ''; renderStats(2); });
  ({ sum: wireSum, trend: wireTrend, cal: wireCal, health: wireHealth })[statTab](r, p, anim); wireTx(r);
}
const legend = L => `<div class="lg">${L.map(([c, n]) => `<span><i style="--k:${c}"></i>${n}</span>`).join('')}</div>`;

function paneSum(p) {
  const out = Stat.out(p), inc = Stat.in(p), left = fix(inc - out, st().cur), prev = Stat.prevOut(p), diff = prev ? Math.round((out / prev - 1) * 100) : null, mx = Math.max(inc, out, 1), g = statP === 'm' && budget(p);
  const flow = statWay === 'flow', G = groups(p, statIn); if (!G.some(q => q.k === statSel)) statSel = ''; const sel = G.find(q => q.k === statSel), sub = sel && !statIn && statSel !== 'sub' ? groups(p, false, statSel) : [];
  const L = Stat.tx(p, x => !sel || (x.amt > 0 === statIn && (statIn ? itemOf(x).k : x.cat) === statSel)).sort(byDate), v = money(sel ? sel.v : statIn ? inc : out);
  const months = statP === 'y' ? Array.from({ length: 12 }, (_, i) => `${p}-${pad(12 - i)}`).filter(m => m <= ym(new Date()) && (Stat.in(m) || Stat.out(m))) : [];
  return `<div class="card net"><small>${pname()}${left < 0 ? '透支' : '結餘'}</small><strong class="${left < 0 ? 'neg' : ''}">${money(left)}</strong>
   <div class="io" style="--k:${IN};--w:${inc / mx * 100}%"><span>收入</span><u></u><b>${money(inc)}</b></div><div class="io" style="--k:${OUT};--w:${out / mx * 100}%"><span>支出</span><u></u><b>${money(out)}</b></div>
   ${diff === null ? '' : `<p>支出比${statP === 'y' ? '前一年' : '上個月'}${Stat.now(p) ? '同期' : ''}${diff === 0 ? '差不多' : `${diff > 0 ? '多' : '少'} ${Math.abs(diff)}%`}</p>`}
   ${g ? `<div class="cat bud" style="--k:${g.left < 0 ? OUT : IN};--w:${Math.min(100, g.pct)}%"><span>預算 ${money(g.b)}</span><strong>${g.left < 0 ? `超出 ${money(-g.left)}` : `還剩 ${money(g.left)}`}</strong><u></u></div>` : ''}</div>
  ${inc + out ? `<div class="card"><div class="hd"><h3>錢怎麼流動</h3>${pickRow('way', statWay, [['flow', '流向'], ['ring', '圓環'], ['map', '方塊']])}</div>
   ${flow ? flowChart(p) : `<div class="seg wide" role="group" aria-label="看支出或收入"><button type="button" data-i="" aria-pressed="${!statIn}">支出</button><button type="button" data-i="1" aria-pressed="${statIn}">收入</button></div>${!G.length ? `<p class="sub">${pname()}還沒有${statIn ? '收入' : '支出'}。</p>` : statWay === 'ring' ? `<div class="ring"><div class="pie">${donut(G, statSel, 1)}</div><div class="mid"><small>${sel ? sel.n : pname() + (statIn ? '收入' : '支出')}</small><strong style="font-size:${v.length > 9 ? 19 : 24}px">${v}</strong><small>${sel ? Math.round(sel.pct) + '%' : `${G.length} ${statIn ? '種來源' : '個類別'}`}</small></div></div>` : blocks(G, statSel)}`}</div>
  <div class="card"><div class="hd"><h3>${statIn ? '收入來源' : '支出排行'}</h3>${flow ? pickRow('i', statIn ? '1' : '', [['', '支出'], ['1', '收入']]) : ''}</div><div class="bars2">${G.map((q, i) => barRow(q, G[0].v, i, q.k === statSel) + (q === sel && sub.length ? `<div class="kids">${sub.map(z => `<span>${tile(z.k)}${z.n}<strong>${money(z.v)}</strong></span>`).join('')}</div>` : '')).join('') || `<p class="sub">${pname()}還沒有${statIn ? '收入' : '支出'}。</p>`}</div></div>` : `<div class="card none">${art('pay')}<p class="sub">${pname()}還沒有紀錄。</p></div>`}
  ${st().plans.length ? `<div class="card" style="--c:var(--blue)"><h3>存錢計畫</h3>${st().plans.map(q => `<div class="row"><div><b>${esc(q.name)}</b><small>每月 ${money(q.monthly)}，共 ${q.months / 12} 年</small></div><button class="pill lite" data-stop="${q.id}">停止</button></div>`).join('')}</div>` : ''}
  ${statP === 'y' && !sel ? (months.length ? `<div class="card"><h3>每個月</h3>${monthTable(months)}</div>` : '') : L.length ? `<div class="card"><h3>${sel ? sel.n + '明細' : '明細'}</h3>${byDay(L.slice(0, 200))}${L.length > 200 ? '<p class="sub">只列出最近 200 筆，其他請用搜尋。</p>' : ''}</div>` : ''}`;
}
const monthTable = M => `<table><thead><tr><th>月份</th><th>收入</th><th>支出</th><th>結餘</th></tr></thead><tbody>${M.map(m => { const a = Stat.in(m), b = Stat.out(m); return `<tr><td><button type="button" data-go="${m}">${statP === 'y' ? '' : m.slice(0, 4) + '/'}${+m.slice(5)}${statP === 'y' ? ' 月' : ''}</button></td><td>${money(a)}</td><td>${money(b)}</td><td class="${a < b ? 'neg' : ''}">${money(fix(a - b, st().cur))}</td></tr>`; }).join('')}</tbody></table>`;
function wireSum(r, p, anim) {
  r.querySelectorAll('[data-i]').forEach(q => q.onclick = () => { if (!!q.dataset.i === statIn) return; statIn = !statIn; statSel = ''; renderStats(true); });
  const pick = e => { const k = e.target.closest('[data-g]')?.dataset.g; if (!k) return; if (statWay === 'flow') statIn = statIn && !!e.target.closest('.bars2'); statSel = statSel === k ? '' : k; renderStats(); }; for (const q of ['.bars2', '.pie', '.tm', '.flow']) if (r.querySelector(q)) r.querySelector(q).onclick = pick;
  const pie = r.querySelector('.pie'), G = groups(p, statIn); cancelAnimationFrame(drawT);
  if (pie && anim && !calm) { const t0 = performance.now() + 60, step = t => { const q = Math.min(1, Math.max(.02, (t - t0) / 650)), k = 1 - (1 - q) ** 3; pie.innerHTML = donut(G, statSel, q >= 1 ? 1 : k * .999); if (q < 1) drawT = requestAnimationFrame(step); }; pie.innerHTML = donut(G, statSel, .02); drawT = requestAnimationFrame(step); }
  r.querySelectorAll('[data-stop]').forEach(q => q.onclick = () => { const undo = snapshot(); st().plans = st().plans.filter(z => z.id !== q.dataset.stop); Store.save(); renderStats(); toast('已停止，預留的錢回到可花用', undo); });
}

const trendMonths = () => statP === 'y' ? Array.from({ length: 12 }, (_, i) => `${statM.slice(0, 4)}-${pad(i + 1)}`) : Array.from({ length: 12 }, (_, i) => addMonths(statM, i - 11));
function cumul(p) { // 累計支出：月看每天，年看每月
  const D = Stat.daily(p), a = []; let s = 0; if (p.length === 4) { for (let i = 1; i <= 12; i++) { const m = `${p}-${pad(i)}`; if (m > ym(new Date())) break; a.push(s += Stat.out(m)); } } else { const { past } = Stat.days(p); for (let i = 1; i <= past; i++) a.push(s += D[`${p}-${pad(i)}`] || 0); } return a.map(v => fix(v, st().cur));
}
function paneTrend(p) {
  const M = trendMonths(), sel = statPick || (M.includes(statM) ? statM : M[11]), A = cumul(p), B = Stat.first() <= Stat.prev(p) + (statP === 'y' ? '-12' : '') ? cumul(Stat.prev(p)) : [], N = statP === 'y' ? 12 : Stat.days(p).n, f = statP === 'm' && Stat.forecast(p), g = st().budget, bal = M.filter(m => m >= Stat.first() && m <= ym(new Date())).map(m => Stat.balanceAt(m === ym(new Date()) ? today() : m + '-31'));
  const C = Object.keys(CATS).filter(k => k !== 'income').map(k => ({ k, v: M.map(m => Stat.add(Stat.tx(m, x => x.amt < 0 && x.cat === k))) })).filter(c => c.v.some(Boolean)).sort((a, b) => b.v.reduce((x, y) => x + y) - a.v.reduce((x, y) => x + y)), full = m => m >= Stat.first() && m < ym(new Date());
  return `<div class="card" id="tb"><h3>每月收支</h3><div class="rd"></div>${monthBars(M, sel)}${legend([[IN, '收入'], [OUT, '支出'], ['#33406b', '結餘']])}</div>
  <div class="card" id="tc"><h3>${pname()}累計支出</h3><div class="rd"></div>${lines(A, B, { ref: statP === 'm' && g > 0 ? g : 0, refName: '預算', xs: statP === 'y' ? [[0, '1 月'], [5, '6 月'], [11, '12 月']] : [[0, '1 日'], [14, '15 日'], [N - 1, N + ' 日']] })}${legend([[OUT, pname()], ...(B.length ? [[REST, statP === 'y' ? '前一年' : '上個月']] : [])])}${f && f.left ? `<p class="nt">照目前的速度，月底大約花 <b>${money(f.out)}</b>${g > 0 ? (f.out > g ? `，會超出預算 ${money(fix(f.out - g, st().cur))}` : `，在預算內`) : ''}。</p>` : ''}</div>
  ${bal.length > 1 ? `<div class="card" id="tw"><h3>帳戶餘額</h3><div class="rd"></div>${lines(bal, null, { c: IN, min: Math.min(...bal), xs: [[0, +M.find(m => m >= Stat.first()).slice(5) + ' 月'], [bal.length - 1, +M.filter(m => m <= ym(new Date())).at(-1).slice(5) + ' 月']] })}</div>` : ''}
  <div class="card"><h3>各類別 12 個月</h3><div class="sm">${C.map(({ k, v }) => { const mx = Math.max(...v), i = M.indexOf(statM), j = i < 0 ? 11 : i, past = v.filter((_, q) => q !== j && full(M[q])), avg = past.length ? past.reduce((a, b) => a + b, 0) / past.length : 0; return `<div>${tile(k)}<span><b>${CATS[k].n}</b><small>平均 ${short(avg)}</small></span><svg viewBox="0 0 120 34" aria-hidden="true">${v.map((q, n) => q ? slab(n * 10 + 1.5, 33 - q / mx * 31, 7, q / mx * 31, CATS[k].c, n === j ? 1 : .45) : '').join('')}</svg><strong>${money(v[j])}</strong></div>`; }).join('') || '<p class="sub">還沒有支出紀錄。</p>'}</div></div>
  <details class="card"><summary>看數字表</summary>${monthTable([...M].reverse().filter(m => m <= ym(new Date())))}</details>`;
}
function wireTrend(r, p) {
  const M = trendMonths(), rb = $('#tb .rd'), sel = statPick || (M.includes(statM) ? statM : M[11]), show = m => { const a = Stat.in(m), b = Stat.out(m); rb.innerHTML = `<b>${m.slice(0, 4)}/${+m.slice(5)}</b><span>收入 ${money(a)}</span><span>支出 ${money(b)}</span><span>結餘 ${money(fix(a - b, st().cur))}</span>`; }; show(sel);
  { const s = $('#tb svg'); const at = e => { const b = s.getBoundingClientRect(), i = Math.max(0, Math.min(11, Math.floor(((e.clientX - b.left) / b.width * 320 - 28) / (292 / 12)))); return M[i]; }; s.onpointermove = e => e.pointerType === 'mouse' && show(at(e)); s.onpointerleave = () => show(sel); s.onclick = e => { const m = at(e); if (m > ym(new Date())) return; statPick = m; renderStats(); }; }
  const A = cumul(p), B = cumul(Stat.prev(p)), rc = $('#tc .rd'), y = statP === 'y', N = y ? 12 : Math.max(Stat.days(p).n, B.length), old = B.length && Stat.first() <= Stat.prev(p) + (y ? '-12' : ''), sc = i => rc.innerHTML = `<b>${i + 1} ${y ? '月' : '日'}</b>${i < A.length ? `<span>${pname()} ${money(A[i])}</span>` : ''}${old && i < B.length ? `<span>${y ? '前一年' : '上個月'} ${money(B[i])}</span>` : ''}`; if (A.length) sc(A.length - 1);
  scrub($('#tc'), N, 32, 316, sc, () => A.length && sc(A.length - 1));
  const T0 = M.filter(m => m >= Stat.first() && m <= ym(new Date())), sw = i => $('#tw .rd').innerHTML = `<b>${T0[i].slice(0, 4)}/${+T0[i].slice(5)}</b><span>${money(Stat.balanceAt(T0[i] === ym(new Date()) ? today() : T0[i] + '-31'))}</span>`; if ($('#tw')) { sw(T0.length - 1); scrub($('#tw'), T0.length, 32, 316, sw, () => sw(T0.length - 1)); }
}

const heat = (v, mx) => v ? `color-mix(in srgb,${OUT} ${Math.round(14 + 72 * Math.min(1, v / mx) ** .7)}%,#fffaf5)` : '';
const capOf = D => { const a = Object.values(D).sort((x, y) => x - y); return a[Math.floor(a.length * .92)] || 1; }; // 房租那種大數字不要把其他天壓成白色
function paneCal(p) {
  const D = Stat.daily(p), mx = capOf(D), W = '日一二三四五六', max = Object.entries(D).sort((a, b) => b[1] - a[1])[0], out = Stat.out(p);
  if (statP === 'y') { const M = Array.from({ length: 12 }, (_, i) => `${p}-${pad(i + 1)}`), n = Object.keys(D).length;
    return `<div class="card"><h3>一整年的花費</h3><div class="yr">${M.map(m => `<button type="button" data-go="${m}" ${m > ym(new Date()) ? 'disabled' : ''}><span>${+m.slice(5)} 月</span>${Array.from({ length: 31 }, (_, i) => { const d = `${m}-${pad(i + 1)}`; return i < Stat.days(m).n ? `<i style="background:${heat(D[d], mx)}"></i>` : '<s></s>'; }).join('')}</button>`).join('')}</div><div class="hl"><span>少</span>${[.05, .3, .6, 1].map(v => `<i style="background:${heat(v, 1)}"></i>`).join('')}<span>多</span></div><p class="nt">點一個月份，看那個月的日曆。</p></div>${facts([[max ? `${md(max[0])}` : '—', '花最多的一天', max ? money(max[1]) : ''], [n + ' 天', '有花錢的日子', n ? `平均一天 ${money(fix(out / n, st().cur))}` : '']])}${weekCard(p)}`; }
  const { n, past } = Stat.days(p), lead = new Date(p + '-01T12:00').getDay(), inc = new Set(Stat.tx(p, x => x.amt > 0).map(x => x.date)), L = statDay ? st().tx.filter(x => x.date === statDay) : [];
  return `<div class="card"><h3>每天花多少</h3><div class="cal">${[...W].map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: n }, (_, i) => { const d = `${p}-${pad(i + 1)}`, v = D[d]; return `<button type="button" data-d="${d}" class="${d === today() ? 'now' : ''} ${v / mx > .55 ? 'hot' : ''}" aria-pressed="${d === statDay}" aria-label="${md(d)} 花了 ${money(v || 0)}" ${i >= past ? 'disabled' : ''} style="background-color:${heat(v, mx)}"><em>${i + 1}</em>${v ? `<small>${short(v)}</small>` : ''}${inc.has(d) ? '<i></i>' : ''}</button>`; }).join('')}</div>${legend([[OUT, '顏色越深，花越多'], [IN, '有收入']])}</div>
  ${statDay ? `<div class="card">${L.length ? byDay(L) : `<h3>${md(statDay)}</h3><p class="sub">這天沒有紀錄。</p>`}</div>` : ''}
  ${facts([[max ? md(max[0]) : '—', '花最多的一天', max ? money(max[1]) : ''], [`${past - Object.keys(D).length} 天`, '沒花錢', `共 ${past} 天`], [past ? money(fix(out / past, st().cur)) : '—', '平均一天', '含固定支出']])}${weekCard(p)}`;
}
const facts = L => `<div class="fc">${L.map(([a, b, c]) => `<div class="card"><small>${b}</small><strong>${a}</strong><small>${c}</small></div>`).join('')}</div>`;
function weekCard(p) { // 星期幾的平均，不含房租這類固定支出
  const s = Array(7).fill(0), n = Array(7).fill(0), f = Stat.first() + '-01'; for (let d = new Date((p.length === 4 ? p + '-01-01' : p + '-01') + 'T12:00'); ymd(d).startsWith(p) && ymd(d) <= today(); d.setDate(d.getDate() + 1)) if (ymd(d) >= f) n[d.getDay()]++; for (const x of Stat.tx(p, x => x.amt < 0 && !Stat.fixed(x))) s[new Date(x.date + 'T12:00').getDay()] -= x.amt;
  const v = [1, 2, 3, 4, 5, 6, 0].map(i => ({ i, v: n[i] ? s[i] / n[i] : 0 })), mx = Math.max(...v.map(q => q.v)); if (!mx) return ''; const hi = v.reduce((a, b) => b.v > a.v ? b : a);
  return `<div class="card"><h3>星期${'日一二三四五六'[hi.i]}最會花</h3><svg class="ch" viewBox="0 0 320 128" role="img" aria-label="${v.map(q => `星期${'日一二三四五六'[q.i]} ${money(fix(q.v, st().cur))}`).join('，')}">${v.map((q, k) => { const h = q.v / mx * 84, x = 8 + k * 44; return `${q.v ? slab(x + 8, 106 - h, 26, h, OUT, q === hi ? 1 : .5) : ''}${T(x + 21, 100 - h, short(q.v), 'middle')}${T(x + 21, 123, '日一二三四五六'[q.i], 'middle', q === hi ? 'class="on"' : '')}`; }).join('')}<path d="M8 106H312" stroke="#33406b" stroke-width="1"/></svg><p class="nt">平均一天的花費，不含房租、水電和訂閱等固定支出。</p></div>`;
}
function wireCal(r) { r.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { statDay = statDay === b.dataset.d ? '' : b.dataset.d; renderStats(); }); if (statP === 'y') r.querySelectorAll('.yr [data-go]').forEach(b => b.onclick = () => { statM = b.dataset.go; statP = 'm'; renderStats(2); }); }

/* ---------- 分析 ---------- */
const NEED = '#57a8ee';
// 日出儀表：太陽沿著弧線走，位置就是存下的比例；山丘是 0
function sunrise(v, ref) {
  const q = v === null ? 0 : Math.max(0, Math.min(100, v)), a = ref * 1.8 * Math.PI / 180, at = r => `${(160 - r * Math.cos(a)).toFixed(1)} ${(164 - r * Math.sin(a)).toFixed(1)}`, arc = 'M42 164a118 118 0 0 1 236 0';
  return `<svg class="sun" viewBox="0 0 320 196" role="img" aria-label="${v === null ? '還沒有收入' : `存下 ${Math.round(v)}%`}，常見目標 ${ref}%"><defs><linearGradient id="sg"><stop stop-color="#ffd35e"/><stop offset="1" stop-color="#ff7f57"/></linearGradient></defs>
  <path d="${arc}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="13" stroke-linecap="round"/><path class="go" d="${arc}" pathLength="100" fill="none" stroke="url(#sg)" stroke-width="13" stroke-linecap="round" stroke-dasharray="${q} 200" ${q ? '' : 'opacity="0"'}/>
  <path d="M${at(109)}L${at(127)}" stroke="#33406b" stroke-width="2.500" stroke-linecap="round"/><text x="${160 - 136 * Math.cos(a)}" y="${164 - 136 * Math.sin(a)}" text-anchor="end">${ref}%</text>
  <g class="orb" style="--a:${q * 1.8}deg"><circle cx="42" cy="164" r="19" fill="#fff" opacity=".45"/><circle cx="42" cy="164" r="14.500" fill="#ffb648"/><circle cx="42" cy="164" r="14.500" fill="url(#grain)"/></g>
  <text class="pc" x="160" y="132" text-anchor="middle">${v === null ? '—' : Math.round(v) + '%'}</text><text class="cp" x="160" y="82" text-anchor="middle">存下</text>
  <path d="M0 166C50 144 104 148 160 164S268 176 320 150V196H0z" style="fill:var(--h1)"/><path d="M0 184C70 162 130 172 190 182S282 182 320 170V196H0z" style="fill:var(--h2)"/><path d="M0 184C70 162 130 172 190 182S282 182 320 170V196H0z" fill="url(#grain)"/></svg>`;
}
// 圓環：中間放圖示，深色短線是常見的參考值
function ring3(k, name, v, unit, max, ref, refT, good, c) {
  const q = v === null ? 0 : Math.max(0, Math.min(100, v / max * 100)), a = ref / max * 2 * Math.PI, P = r => `${(40 + r * Math.sin(a)).toFixed(1)} ${(40 - r * Math.cos(a)).toFixed(1)}`;
  return `<div class="card rg"><span class="rr"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33" fill="none" stroke="#f7ebe2" stroke-width="8"/>${q ? `<circle class="go" cx="40" cy="40" r="33" pathLength="100" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${q} 200" transform="rotate(-90 40 40)"/>` : ''}<path d="M${P(27.5)}L${P(38.5)}" stroke="#33406b" stroke-width="2.200" stroke-linecap="round"/></svg>${art(k)}</span>
  <b>${name}</b><strong>${v === null ? '—' : unit === '%' ? Math.round(v) + '%' : `${v > 99 ? '99+' : v.toFixed(1)}<em>${unit}</em>`}</strong>${v === null ? '<small>資料還不夠</small>' : `<i class="${good ? 'ok' : 'no'}">${good ? '✓' : '!'} ${refT}</i>`}</div>`;
}
// 一百個點，一點是 1 元；從左邊一欄一欄排
function dots100(L) {
  let i = 0; return `<svg class="ch" viewBox="0 0 320 80" role="img" aria-label="${L.map(([n, v]) => `${n} ${v}%`).join('，')}">${L.map(([, v, c]) => { let d = ''; for (let k = 0; k < v; k++, i++) d += `M${Math.floor(i / 5) * 16 + 1.5} ${i % 5 * 16 + 8}a6.500 6.500 0 1 0 13 0a6.500 6.500 0 1 0-13 0`; return d ? `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#grain)"/>` : ''; }).join('')}</svg>`;
}
function findCard(q, i) {
  const c = CATS[q.cat || ITEMS[q.k].cat]?.c || REST, mx = q.c && Math.max(...q.c.map(z => z[1]), 1);
  return `<button type="button" class="fd" data-f="${i}" style="--k:${c}">${art(q.k)}<small>${q.h}</small><strong>${q.b}</strong>${q.c ? `<span class="vs">${q.c.map(([n, v, on]) => `<span>${n}</span><u ${on ? 'class="on"' : ''} style="--w:${Math.max(2, v / mx * 100)}%"></u>`).join('')}</span>` : `<span class="n">${q.n}</span>`}</button>`;
}
function paneHealth(p) {
  const h = Stat.health(p), s = Stat.split(p), f = statP === 'm' && Stat.forecast(p), F = Stat.finds(p), top = Stat.top(p), c = st().cur, g = st().budget; if (!h.inc && !h.out) return `<div class="card none">${art('invest')}<p class="sub">${pname()}還沒有紀錄，記幾筆之後就能分析。</p></div>`;
  const pc = v => Math.round(v / s.base * 100), a = pc(s.need), b = Math.min(100 - a, pc(s.want)), d = 100 - a - b, over = s.inc < s.need + s.want, k = h.save === null ? 0 : Math.round(h.save);
  const say = h.save === null ? ['', '記下收入，就能算出存了多少'] : k < 0 ? ['no', `每賺 100 元，花了 ${100 - k} 元`] : [k >= 20 ? 'ok' : 'no', `每賺 100 元，留下 ${k} 元`];
  const mx = f && Math.max(f.out, h.inc, g, 1), nTop = top[0]?.n;
  return `<div class="card hero">${sunrise(h.save, 20)}<div><h3>${say[1]}</h3><p>${h.save === null ? '' : `<i class="${say[0]}">${k < 0 ? '! 花的比賺的多' : k >= 20 ? '✓ 存得不錯' : '! 存得偏少'}</i>`}常見目標是 20% 以上${Stat.now(p) ? `<br>算到今天為止，${statP === 'y' ? '今年' : '這個月'}還沒過完` : ''}</p></div></div>
  <div class="rgs">${ring3('home', '固定支出', h.fixed, '%', 100, 50, '上限 50%', h.fixed <= 50, '#37bba2')}${ring3('insure', '預備金', h.fund, '個月', 6, 3, '至少 3 個月', h.fund >= 3, NEED)}${ring3('sub', '訂閱', h.sub, '%', 30, 10, '上限 10%', h.sub <= 10, '#ff715f')}</div>
  <p class="nt ex">固定支出是房租、水電、保險這些占收入多少；預備金是餘額能撐幾個月；訂閱是占支出多少。</p>
  <div class="card"><h3>每${over ? '花' : '賺'} 100 元怎麼用</h3><p class="nt">一個點是 1 元。${over ? `${pname()}花的比收入多，所以用支出來算。` : ''}</p><div class="dt">${dots100([['需要', a, NEED], ['想要', b, OUT], ['留下來', d, IN]])}</div>
   <div class="nw">${[[NEED, '需要', a, s.need, '吃飯、房租、交通、醫療', 50], [OUT, '想要', b, s.want, '娛樂、購物、訂閱、點心', 30], [IN, '留下來', d, s.save, '還沒花掉的收入', 20]].map(([q, n, v, m, t, z]) => `<div style="--k:${q}"><b>${n}</b><strong>${v}<em>元</em></strong><span>${money(m)}</span><small>${t}</small><small>常見 ${z} 元</small></div>`).join('')}</div></div>
  ${f && f.left ? `<div class="card"><div class="hd fch"><div><h3>月底大約花</h3><div class="big">${money(f.out)}</div></div><span class="lf"><b>${f.left}</b>天後</span></div>
   <div class="fb" role="img" aria-label="已花 ${money(h.out)}，月底約 ${money(f.out)}"><u style="--w:${f.out / mx * 100}%"></u><u class="a" style="--w:${h.out / mx * 100}%"></u>${g > 0 ? `<s style="--r:${g / mx * 100}%"></s>` : ''}</div>
   ${legend([[OUT, `已花 ${money(h.out)}`], ['#f9b7a2', '預估還會花'], ...(g > 0 ? [['#33406b', `預算 ${money(g)}`]] : [])])}
   <p class="nt">固定支出以外，目前平均一天花 <b>${money(f.day)}</b>。${g > 0 ? (h.out >= g ? `已經超出預算 ${money(fix(h.out - g, c))}。` : f.out > g ? `想守住預算，接下來一天要在 ${money(Math.max(0, Math.floor((g - h.out - Store.pendingSum()) / f.left)))} 以內。` : '照這樣會在預算內。') : h.inc ? `照這樣，收入會${f.out <= h.inc ? `剩下 ${money(fix(h.inc - f.out, c))}` : `不夠 ${money(fix(f.out - h.inc, c))}`}。` : ''}</p></div>` : ''}
  ${F.length ? `<h3 class="st">值得看一眼</h3><div class="fds">${F.map(findCard).join('')}</div>` : ''}
  ${top.length ? `<div class="card"><h3>最常花在</h3><div class="tp">${top.map(q => `<div style="--k:${CATS[q.x.cat].c};--w:${q.n / nTop * 100}%"><b>${q.n} 次</b><u></u>${txIcon(q.x)}<span>${esc(q.note)}</span><small>${money(fix(q.v, c))}</small></div>`).join('')}</div></div>` : ''}
  <p class="sub">都是照你記的帳算出來的。參考值是常見的理財經驗法則，每個人情況不同，不是投資建議。</p>`;
}
function wireHealth(r, p) { const F = Stat.finds(p); r.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const q = F[b.dataset.f]; if (q.tx) return txSheet(st().tx.find(x => x.id === q.tx)); if (q.subs) return subsSheet(); if (q.cat) { statTab = 'sum'; statIn = false; statSel = q.cat; statWay = 'ring'; } else statTab = 'cal'; renderStats(2); }); }
