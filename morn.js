/* ---------- 每天早安：每天第一次打開聊天，麻糬給一張小卡，一個畫面看得完 ----------
   版面、圖表、一句重點和提醒都是手機的模板（view() 算、draw() 畫、plain() 和 notes() 寫），不用連網。打開「讓 AI 找出你的習慣」會多一塊「麻糬的發現」，那是 Dig 的事。
   localStorage 的 mochi-morn：on 開著嗎、at 幾點跳通知（只有 iPhone App）、ai 要不要 AI 找發現、seen 最近看過哪天的、card 今天的那張（v 是畫面上的數字，t 是重點，p 是提醒 [小標, 內容]，idea 是今天的發現）、bank 驗證過還沒講的發現、told 講過的（d 是哪天講的）、asked 今天問了幾次
   App 會接手的三個地方：can（能不能跳通知）、tell（設定改了，重新排通知；回傳 false 是沒有允許）、alerts（要排的通知），點通知時叫 open */
// 麻糬的發現：AI 翻最近 35 天的帳（rows），一次提五個猜想；每個都由手機拿全部的帳驗證（test），過關的才留，數字也是手機算的，AI 只能寫代號。
// 猜想有兩種：happens 有（或沒有）A 的日子常常會買 B；costs_more 那種日子的 B 比較貴。w 有這些、l 沒有這些、d 星期幾、b 是 B
const Dig = (() => {
  const DAYS = 35, WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], norm = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(), dow = d => WD[new Date(d + 'T12:00').getDay()];
  // 名字和長串號碼（卡號、電話）不送
  const clean = t => { const me = String(st().name || '').trim(); t = String(t || ''); if (me.length > 1) t = t.split(me).join(''); return t.replace(/\d[\d\s-]{4,}\d/g, '').replace(/[()（）;；\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24); };
  // 一天一格。只算自己記的日常花費：房租、訂閱、還款、自動入帳的都不算；今天還沒過完，也不算
  function rows() {
    const t = today(), D = {}; for (const x of st().tx) { if (x.amt >= 0 || x.date >= t || x.date < dayAdd(t, -DAYS) || x.sub || x.debt || x.inc || Stat.fixed(x)) continue; const n = itemOf(x).n, note = clean(x.note); (D[x.date] ||= []).push({ n, note: note === n ? '' : note, v: -x.amt }); }
    return Object.keys(D).sort().map(d => ({ d, w: dow(d), L: D[d].slice(0, 25) }));
  }
  const lines = R => { const c = st().cur, L = R.map(q => `${q.d.slice(5)} ${q.w}: ` + q.L.map(x => `${x.n}${x.note ? ` (${x.note})` : ''} ${fix(x.v, c)}`).join('; ')), size = () => new TextEncoder().encode(L.join('')).length; while (L.length > 14 && size() > 1e4) L.shift(); return L; }; // 記很多的人從舊的開始省略
  const has = (x, W) => W.some(w => norm(x.n) === w || w.length > 1 && x.note && norm(x.note).includes(w)), sum = L => L.reduce((a, x) => a + x.v, 0);
  // 碰巧的機率：n 天裡有 k 天會發生，隨便挑 m 天就中 h 天以上
  const luck = (n, k, m, h) => { const f = [0]; for (let i = 1; i <= n; i++) f[i] = f[i - 1] + Math.log(i); const C = (a, b) => f[a] - f[b] - f[a - b]; let p = 0; for (let i = h; i <= Math.min(k, m); i++) if (m - i <= n - k) p += Math.exp(C(k, i) + C(n - k, m - i) - C(n, m)); return p; };
  // 兩組金額誰高：每一對比一次，換算成標準差
  const above = (A, B) => { let u = 0; for (const a of A) for (const b of B) u += a > b ? 1 : a === b ? .5 : 0; const n = A.length * B.length; return (u - n / 2) / Math.sqrt(n * (A.length + B.length + 1) / 12); };
  function test(q, R) {
    if (!q || !q.b.length || !(q.w.length || q.l.length || q.d.length) || q.b.some(b => [...q.w, ...q.l].some(a => a === b || a.includes(b) || b.includes(a)))) return null;
    const on = R.filter(r => (!q.w.length || r.L.some(x => has(x, q.w))) && !r.L.some(x => has(x, q.l)) && (!q.d.length || q.d.includes(r.w))), off = R.filter(r => !on.includes(r)), pick = Q => Q.map(r => sum(r.L.filter(x => has(x, q.b)))).filter(v => v > 0), a = pick(on), b = pick(off), M = v => money(fix(v, st().cur)), mean = L => L.reduce((x, y) => x + y, 0) / L.length; if (a.length < 4 || off.length < 4) return null;
    if (on.filter(r => r.L.some(x => has(x, q.b) && has(x, q.w))).length * 2 > a.length) return null; // 同一筆帳自己跟自己比：「吃火鍋的晚餐比較貴」不算發現
    if (q.k === 'costs_more') { if (b.length < 4 || mean(a) < mean(b) * 1.35 || above(a, b) < 2.6) return null; return { s: Math.min(1, mean(a) / mean(b) - 1), M: { hit: a.length, all: on.length, avg: M(mean(a)), other: M(mean(b)) } }; }
    const p = a.length / on.length, o = b.length / off.length; if (!q.w.length && !q.l.length || p < .7 || o > p * .45 || luck(R.length, a.length + b.length, on.length, a.length) > .01) return null; // 只說「星期天會買菜」自己早就知道了
    return { s: (p - o) * Math.min(1, a.length / 10) + (q.l.length ? .2 : 0), M: { hit: a.length, all: on.length, sum: M(sum(a.map(v => ({ v })))), avg: M(mean(a)) } };
  }
  // 代號換成數字；用了沒有的代號、自己寫了數字（名稱裡本來就有的不算），整條不要
  const say = (t, M, own) => { t = String(t || '').replace(/\*\*|\s*\n\s*/g, ' ').trim().slice(0, 260); if (!t || [...t.matchAll(/\{([^}]*)\}/g)].some(q => !(q[1] in M)) || (t.replace(/\{[^}]*\}/g, '').match(/\d+/g) || []).some(n => !own.includes(n)) || /[%％]/.test(t)) return ''; return t.replace(/\{([^}]*)\}/g, (_, k) => '\u0001' + M[k] + '\u0002'); };
  // 「{hit} 天裡有 {all} 天」寫反了，換回來
  const flip = t => /\{hit\}\s*(?:天|日|일)?[^{，。,.]{0,3}(?:裡|里|中|のうち|중)[^{]*\{all\}|\{all\}[^{,.]{0,8}\b(?:of|de)\b[^{]*\{hit\}/.test(t) ? t.replace(/\{(hit|all)\}/g, (_, k) => k === 'hit' ? '{all}' : '{hit}') : t;
  const words = L => [...new Set((Array.isArray(L) ? L : []).flatMap(t => String(t).split(/[()（）]/)).map(norm).filter(Boolean))].slice(0, 6);
  const tidy = a => ({ k: a?.kind === 'costs_more' ? 'costs_more' : 'happens', w: words(a?.when_has), l: words(a?.when_lacks), d: (Array.isArray(a?.when_weekday) ? a.when_weekday : []).map(q => String(q).slice(0, 3)).filter(q => WD.includes(q)), b: words(a?.then), t: String(a?.found || '').slice(0, 260), y: String(a?.try || '').slice(0, 200), lang: LANG }), key = q => [...new Set([...q.w, ...q.l, ...q.b])].sort().join('|') || q.t;
  // 過關才回傳 { q, t 發現, y 可以試的, s 分數 }；昨天剛好又發生的優先
  function look(q, R) { const r = q?.lang === LANG && test(q, R); if (!r) return null; const own = R.flatMap(d => d.L.map(x => x.n + ' ' + x.note)).join(' '), low = t => LANG === 'en' || LANG === 'es' ? [...new Set(R.flatMap(d => d.L.map(x => x.n)))].reduce((a, n) => /^\p{Lu}\p{Ll}/u.test(n) ? a.replaceAll(new RegExp('(?<=[\\p{L},] )' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'gu'), n[0].toLowerCase() + n.slice(1)) : a, t) : t, /* 句子中間的項目名稱用小寫 */ t = say(low(flip(q.t)), r.M, own), y = say(low(q.y), r.M, own), z = R.at(-1); return t ? { q, t, y, s: r.s + (z && z.L.some(x => has(x, q.b)) ? .25 : 0) } : null; }
  return { DAYS, rows, lines, test, look, tidy, key, enough: R => R.length > 13 };
})();
const Morn = (() => {
  const KEY = 'mochi-morn'; let c = {}, wait_ = null; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = o => { c = { ...c, ...o }; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const A = '\u0001', Z = '\u0002', mark = v => A + v + Z, bold = t => esc(t).replaceAll(A, '<em>').replaceAll(Z, '</em>'), join = L => { const t = L.filter(Boolean).join(ZH || LANG === 'ja' ? '' : ' '); return ZH ? t.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1').replaceAll('\u0003', ' ') : t; }, own_ = n => ZH ? n.replaceAll(' ', '\u0003') : n, // 中文字和中文字中間不空格；名字裡本來就有的（網路 中華電信）用 own_ 留著
     and = L => L.join(ZH || LANG === 'ja' ? '、' : ', ');
  const mon = d => dayAdd(d, -((new Date(d + 'T12:00').getDay() + 6) % 7)), auto = x => x.sub || x.debt || x.inc; // auto：自動入帳的，不算自己記的
  const when = d => ({ 0: $t`今天`, 1: $t`明天` })[dayDiff(today(), d)] || md(d);
  // 今天有什麼好說的，全部在這裡算
  function gather() {
    const s = st(), t = today(), y = dayAdd(t, -1), m = t.slice(0, 7), l = addMonths(m, -1), cut = l + t.slice(7), from = Stat.begin(), sum = f => Stat.add(s.tx.filter(x => x.amt < 0 && x.date <= t && f(x))), day = (a, b) => sum(x => !Stat.fixed(x) && x.date >= a && x.date <= b);
    const Y = s.tx.filter(x => x.date === y), mine = Y.filter(x => !auto(x)), big = mine.filter(x => x.amt < 0 && !Stat.fixed(x)).sort((a, b) => a.amt - b.amt)[0], w = mon(t), n = dayDiff(w, t), wk = n ? [w, y] : [dayAdd(w, -7), y], plan = Stat.plan();
    const due = [...s.tx.filter(x => x.date === t && x.amt < 0 && auto(x)).map(x => ({ date: t, name: nameOf_(x), v: -x.amt })), ...Stat.coming(3).E.filter(e => !e.x || !e.late).map(e => ({ date: e.date, name: e.name, v: -e.v })), ...Debt.due(s, t, dayAdd(t, 3)).filter(q => q.card).map(q => ({ date: q.late ? t : q.date, name: q.d.name, v: q.v }))].filter(e => e.name).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v);
    const cats = from <= l + '-07' && +t.slice(8) >= 5 ? Object.keys(CATS).filter(k => !['income', 'sub', 'debt'].includes(k)).map(k => { const f = x => x.cat === k && !Stat.fixed(x); return { k, a: sum(x => f(x) && x.date >= m), b: sum(x => f(x) && x.date.startsWith(l) && x.date <= cut) }; }).filter(q => q.a && q.b && Math.max(q.a, q.b) > Math.min(q.a, q.b) * 1.2).sort((a, b) => Math.abs(b.a - b.b) - Math.abs(a.a - a.b)).slice(0, 3) : [];
    const pays = due.filter(e => e.v > 0).slice(0, 4), gets = due.filter(e => e.v < 0).map(e => ({ ...e, v: -e.v })).slice(0, 2), got = s.tx.filter(x => x.date === t && x.amt > 0 && x.inc).map(x => ({ date: t, name: nameOf_(x), v: x.amt }));
    // 昨天花在哪：同一種項目加在一起，最多四條，再多就合成「其他」
    const N = {}; for (const x of Y) if (x.amt < 0 && !Stat.fixed(x)) { const i = itemOf(x); (N[i.k] ||= { k: i.k, n: i.n, v: 0 }).v -= x.amt; } let its = Object.values(N).sort((a, b) => (a.k === 'other') - (b.k === 'other') || b.v - a.v); if (its.length > 4) its = [...its.slice(0, 3), { k: 'other', n: $t`其他`, v: its.slice(3).reduce((a, q) => a + q.v, 0) }];
    const last = Array.from({ length: 7 }, (_, i) => dayAdd(t, i - 7)).map(d => day(d, d)), stay = Stat.add(Y.filter(x => x.amt < 0 && Stat.fixed(x)));
    // 給提醒用的比較：這週多在哪一類、昨天的項目平常多少錢、接下來七天要付的
    const wb = [dayAdd(wk[0], -7), dayAdd(wk[1], -7)], of = (k, [a, b]) => sum(x => x.cat === k && !Stat.fixed(x) && x.date >= a && x.date <= b), wcat = from <= wb[0] ? Object.keys(CATS).filter(k => !['income', 'sub', 'debt'].includes(k)).map(k => ({ k, a: of(k, wk), b: of(k, wb) })).filter(q => q.a !== q.b).sort((a, b) => Math.abs(b.a - b.b) - Math.abs(a.a - a.b)).slice(0, 2) : [];
    const habit = its.filter(q => q.k !== 'other').slice(0, 2).map(q => { const D = {}; for (const x of s.tx) if (x.amt < 0 && x.date < y && x.date >= dayAdd(t, -60) && itemOf(x).k === q.k) D[x.date] = (D[x.date] || 0) - x.amt; const L = Object.values(D); return { n: q.n, v: q.v, c: L.length, u: L.reduce((a, v) => a + v, 0) / (L.length || 1) }; }).filter(q => q.c > 7); // 兩個月買不到八天的，沒有「平常」可以比
    const next = [...Stat.coming(7).E.filter(e => e.v < 0).map(e => -e.v), ...Debt.due(s, t, dayAdd(t, 7)).filter(q => q.card && !q.late && q.date > t).map(q => q.v)];
    const more = { wcat, habit, next };
    return { more, t, fresh: from >= t, none: !mine.length, only: mine.length > 0 && mine.every(x => x.wk), n: mine.length, paid: mine.some(x => x.amt < 0), yes: day(y, y), its, last, stay, big, usual: Stat.enough() ? Stat.usual(30) : 0, plan, week: from <= dayAdd(wk[0], -7) ? { whole: !n, a: day(...wk), b: day(dayAdd(wk[0], -7), dayAdd(wk[1], -7)) } : null, cats, pays, gets: [...got, ...gets] };
  }
  const nameOf_ = nameText;
  // 圖：進帳＞要付錢＞平常。今天、明天的才算
  const scene = G => { const d = dayAdd(G.t, 1), soon = L => L.some(e => e.date <= d); return soon(G.gets) ? 'pay' : soon(G.pays) ? 'bill' : 'sun'; };
  // 畫面上的東西，全部是數字和名稱，跟那段字一起存起來。q 是下面的兩格：[圖, 小字, 金額, 圖要的數]
  function view_(G) {
    const Q = [], c_ = st().cur, f = v => fix(v, c_), near = dayAdd(G.t, 1), bunch = (L, k) => { if (!L.length) return null; const d = L[0].date, P = L.filter(e => e.date === d); return { d, q: [k, P.length > 1 ? (k === 'bill' ? $t`${when(d)}要付 ${P.length} 筆` : $t`${when(d)}進帳 ${P.length} 筆`) : k === 'bill' ? $t`${when(d)}付 ${own_(P[0].name)}` : $t`${when(d)}進帳 ${own_(P[0].name)}`, f(P.reduce((a, e) => a + e.v, 0))] }; }, B = [bunch(G.pays, 'bill'), bunch(G.gets, 'pay')].filter(Boolean);
    if (G.plan) Q.push(['jar', $t`今天還能花`, f(Math.max(0, G.plan.now)), Math.max(0, Math.min(1, 1 - G.plan.used / 100))]);
    Q.push(...B.filter(b => b.d <= near).map(b => b.q), ...B.filter(b => b.d > near).map(b => b.q), ...G.cats.map(q => ['pair', q.a > q.b ? $t`${CATS[q.k].n}比上個月多` : $t`${CATS[q.k].n}比上個月省`, f(q.a), [q.b, q.a]]));
    if (G.week && (G.week.a || G.week.b)) Q.push(['pair', G.week.whole ? $t`上週` : $t`這週`, f(G.week.a), [G.week.b, G.week.a]]);
    Q.forEach(q => { q[1] = join([q[1]]); }); return { y: G.fresh ? 0 : G.none ? 2 : 1, v: f(G.yes), u: f(G.usual), x: f(G.stay), w: G.last.map(f), i: G.its.map(q => [q.n, f(q.v)]), q: Q.slice(0, 2) }; // y：0 第一天、1 有昨天、2 昨天沒記
  }
  // 提醒：圖上看不到、公式就算得出來的，最多兩條
  function notes(G) {
    const c_ = st().cur, m = v => mark(money(fix(Math.abs(v), c_))), { wcat, habit, next } = G.more, P = [], h = !G.fresh && habit.find(q => q.v / q.u > 1.4 || q.v / q.u < .6), w = G.week, d = w && w.a - w.b, z = wcat[0], c = G.cats[0];
    if (h) P.push([h.n, h.v > h.u ? $t`比平常的 ${m(h.u)} 多了 ${m(h.v - h.u)}` : $t`比平常的 ${m(h.u)} 少了 ${m(h.u - h.v)}`]);
    if (next.length > 1) P.push([$t`接下來 7 天`, $t`明天起還有 ${next.length} 筆要付，共 ${m(next.reduce((a, v) => a + v, 0))}`]);
    if (d && w.b && Math.abs(d) > w.b * .15) { const by = z && (z.a > z.b) === d > 0 && Math.abs(z.a - z.b) > Math.abs(d) * .5 ? CATS[z.k].n : ''; P.push([w.whole ? $t`上週` : $t`這週`, join([w.whole ? d > 0 ? $t`比前一週多 ${m(d)}` : $t`比前一週少 ${m(d)}` : d > 0 ? $t`比上週同期多 ${m(d)}` : $t`比上週同期少 ${m(d)}`, by && $t`（主要是${by}）`])]); }
    if (c) P.push([CATS[c.k].n, c.a > c.b ? $t`這個月比上個月同期多 ${m(c.a - c.b)}` : $t`這個月比上個月同期少 ${m(c.b - c.a)}`]); return P.slice(0, 2);
  }
  // 一句重點。金額圖表上都有，這裡不重複
  function plain(G) {
    const top = G.its.length > 1 && G.its[0].k !== 'other' && G.its[0].n, d = dayAdd(G.t, 1), P = G.pays.filter(e => e.date === G.t), I = G.gets.find(e => e.date <= d), p = G.usual ? G.yes / G.usual : 0;
    const a = G.fresh ? $t`今天開始一起記帳，花了什麼隨手跟我說。` : G.none ? $t`昨天還沒有記帳，想到什麼就補一下。` : G.only ? $t`昨天只有自動記的，還有花別的就補一下。` : !G.yes ? G.paid ? $t`昨天只有固定支出。` : $t`昨天沒有花錢，厲害！` : (!p ? '' : p > 2 ? $t`比平常多很多。` : p > 1.3 ? $t`比平常多一些。` : p < .7 ? $t`比平常少，不錯。` : $t`跟平常差不多。`) || (top ? '' : $t`昨天的都記好了。`);
    return { t: join([a, !G.fresh && !G.none && G.yes && top && $t`花最多的是${top}。`, G.plan && G.plan.now <= 0 ? $t`這個月可以花的已經用完了，今天先緩一緩。` : P.length ? $t`今天要付 ${and(P.slice(0, 2).map(e => own_(e.name)))}。` : I ? $t`${when(I.date)}有 ${own_(I.name)}進帳。` : '']) };
  }
  // 今天的發現：先用存著的，沒有才問 AI；AI 也沒有新的，就把五天前講過、現在還成立的拿出來用新的數字再說一次。回傳 { f, lost }
  async function find() {
    const R = Dig.rows(), t = today(), told = (c.told || []).filter(q => dayDiff(q.d, t) < 60), used = new Set(told.map(q => Dig.key(q.q))), best = L => L.map(q => Dig.look(q, R)).filter(f => f && !used.has(Dig.key(f.q))).sort((a, b) => b.s - a.s), n = c.asked?.d === t ? c.asked.n : 0;
    if (!Dig.enough(R)) return { few: 1 }; let B = best(c.bank || []), lost = 0;
    if (!B.length && n < 3) try { const a = await AI.brief({ lang: LANG, today: t, days: Dig.lines(R), told: told.filter(q => q.q.lang === LANG).slice(-12).map(q => q.q.t) }); keep({ asked: { d: t, n: n + 1 } }); const seen = new Set(); B = best((Array.isArray(a?.ideas) ? a.ideas : []).slice(0, 6).map(Dig.tidy)).filter(f => { const k = Dig.key(f.q); return !seen.has(k) && seen.add(k); }); } catch { lost = 1; }
    const f = B[0] || (lost ? null : told.filter(q => dayDiff(q.d, t) > 4).sort((a, b) => a.d < b.d ? -1 : 1).map(q => Dig.look(q.q, R)).find(Boolean)); if (f) keep({ bank: B.slice(1, 6).map(q => q.q), told: [...told.filter(q => Dig.key(q.q) !== Dig.key(f.q)), { d: t, q: f.q }].slice(-30) }); return { f, lost };
  }
  /* ---------- 畫出來 ---------- */
  function html(v) {
    const m = q => esc(cash(q)), y = !v.y ? '' : `<div class="mb-y"><div><span>${v.y === 2 ? $t`昨天` : $t`昨天花了`}</span><strong${v.y === 2 ? ' class="mb-n"' : cash(v.v).length > 9 ? ' class="mb-l"' : ''}>${v.y === 2 ? $t`還沒有紀錄` : m(v.v)}</strong><span>${v.x ? $t`固定支出另計 ${cash(v.x)}` : v.u ? $t`平常一天 ${cash(v.u)}` : ''}</span></div><div class="mb-7" role="img" aria-label="${esc($t`最近 7 天` + ' ' + v.w.map(q => cash(q)).join(' / '))}"><u></u><span><i>${$t`最近 7 天`}</i><b>${$t`昨天`}</b></span></div></div>`;
    return `${y}<div class="mb-w"></div>${v.i.length ? '<div class="mb-g"></div>' : ''}${v.q.length ? `<div class="mb-q">${v.q.map(q => `<div><u></u><span>${esc(q[1])}<b>${m(q[2])}</b></span></div>`).join('')}</div>` : ''}<div class="mb-p" hidden></div><div class="mb-f" hidden></div>`;
  }
  // 圖要等版面有寬度才畫；一個畫面放不下就把插圖變矮、排得緊一點
  function draw(e, v) {
    const g = e.querySelector('.mb-g'), c = e.querySelector('canvas'), w7 = e.querySelector('.mb-7 u'), W = e.clientWidth, set = L => { if (g) g.innerHTML = `<div>${L.map(q => `<span>${esc(q[0])}</span>`).join('')}</div><div>${L.map(q => `<b>${numf(q[1])}</b>`).join('')}</div>`; return L; };
    if (w7) w7.replaceChildren(Doodle.week(v.w)); e.querySelectorAll('.mb-q u').forEach((u, i) => u.replaceChildren(Doodle.icon(v.q[i][0], v.q[i][3])));
    const top = parseFloat(getComputedStyle(log).paddingTop), day = ($('#stamp')?.offsetHeight || 0) + 10, room = $('#chips').getBoundingClientRect().top - log.getBoundingClientRect().top - top - 4, tall = () => e.offsetHeight - c.offsetHeight; let L = set(v.i), H = g ? g.querySelector('span')?.offsetHeight : 0;
    e.classList.remove('mb-z'); if (tall() + W * .27 > room - day) { e.classList.add('mb-z'); e.querySelector('small').textContent = dtf({ month: 'short', day: 'numeric' }, new Date(e.dataset.d + 'T12:00')); }
    if (L.length > 2 && tall() - (L.length - 2) * H + W * .19 <= room) while (L.length > 2 && tall() + W * .19 > room) L = set([...L.slice(0, -2), [$t`其他`, fix(L.at(-2)[1] + L.at(-1)[1], st().cur)]]); // 少列幾項就放得下才少列；怎樣都放不下就照樣列完，往上滑看
    Doodle.fit(c, Math.max(66, Math.min(118, (room - day - tall()) / W * 340)));
    if (g) { const [n, d] = g.children, B = [...d.children], h = n.firstElementChild.offsetHeight, w = Math.max(40, d.clientWidth - Math.max(...B.map(b => b.offsetWidth)) - 12), m = Math.max(...L.map(q => q[1])); d.prepend(Doodle.rows(L.map(q => q[1]), w, h)); B.forEach((b, i) => { b.style.cssText = `left:${Math.max(4, L[i][1] / m * w) + 9}px;top:${i * h}px`; }); }
  }
  const put = (e, o) => { e.querySelector('.mb-w').innerHTML = `<p>${bold(o.t)}</p>`; const p = e.querySelector('.mb-p'); p.hidden = !o.p.length; p.innerHTML = o.p.map(q => `<p><b>${esc(q[0])}</b>${bold(q[1])}</p>`).join(''); };
  // 發現那一塊：f 是發現、'wait' 正在翻、'few' 記得還不夠久、空的就不放
  const putF = (e, f) => { const b = e.querySelector('.mb-f'); b.hidden = !f; f === 'wait' ? e.setAttribute('aria-busy', 'true') : e.removeAttribute('aria-busy'); b.innerHTML = !f ? '' : `<h4>${$t`麻糬的發現`}<small>AI</small></h4>` + (f === 'wait' ? `<p class="mb-m">${$t`麻糬正在翻你最近的帳…`}</p><i></i>` : f === 'few' ? `<p class="mb-m">${$t`再記幾天，麻糬就能找出你的習慣。`}</p>` : `<p>${bold(f.t)}</p>${f.y ? `<p><b>${$t`試試看`}</b>${bold(f.y)}</p>` : ''}`); };
  async function show() {
    const t = today(); if (!c.on || view !== 'chat' || !st().tx.length || log.querySelector(`.mb[data-d="${t}"]`)) return; const G = gather(), v = view_(G), sig = [G.n, G.yes, G.stay].join(), same = c.card?.d === t && c.card.v && c.card.p && c.card.lang === LANG && c.card.cur === st().cur, o = same && c.card.sig === sig ? c.card : { d: t, k: scene(G), sig, v, ...plain(G), p: notes(G), lang: LANG, cur: st().cur, ...(same && 'idea' in c.card && { idea: c.card.idea }) }; // 補記了昨天的帳，數字重算，發現留著
    log.classList.add('go'); const e = el('div', 'card mb', `<div class="mb-t"><div class="mb-h"><h3>${esc(hello().replace(/^¡|[！!]$/g, ''))}</h3><small>${dtf({ month: 'long', day: 'numeric', weekday: 'long' }, new Date(t + 'T12:00'))}</small></div>${html(o.v)}</div>`); e.prepend(Doodle.make(118, o.k === 'pay' ? 'happy' : 'normal')); e.dataset.d = t; add(e); chips([$t`今天還能花多少？`, $t`錢都花去哪了？`, $t`接下來要付什麼？`]);
    keep({ card: o }); put(e, o); const old = Morn.ai && o.idea && Dig.look(o.idea, Dig.rows()), ask = Morn.ai && !G.fresh && !old && o.idea !== null; putF(e, old || (ask ? 'wait' : null)); draw(e, o.v); if (c.seen !== t) { keep({ seen: t }); Morn.tell(); } if (!ask) return;
    const r = await find(); if (r.f || !r.lost && !r.few) keep({ card: { ...c.card, idea: r.f ? r.f.q : null } }); if (!e.isConnected) return; /* 等的時候整份帳換掉了 */ putF(e, r.f || (r.few ? 'few' : null)); draw(e, o.v); // 沒連上的不留著，下次打開再問；null 是今天問過了、沒有新發現
  }
  // 要排的通知：往後七天，內容照現在知道的寫，每次記帳都會重排。沒選「通知上寫金額」或隱藏金額時不寫數字
  function alerts() {
    const s = st(), t = today(), d0 = new Date(), now = `${pad(d0.getHours())}:${pad(d0.getMinutes())}`, L = [], amt = s.calA && !hidden(), v_ = (v, w = s.cur) => cash(fix(v, w), w); if (!c.on || s.demo || !s.tx.length) return L; const E = [...Stat.coming(8).E.filter(e => e.v < 0).map(e => ({ date: e.date, name: e.name, v: -e.v })), ...Debt.due(s, t, dayAdd(t, 8)).filter(q => q.card).map(q => ({ date: q.date, name: q.d.name, v: q.v })), ...s.tx.filter(x => x.date === t && x.amt < 0 && auto(x)).map(x => ({ date: t, name: nameOf_(x), v: -x.amt }))];
    for (let i = 0; i < 8; i++) { const d = dayAdd(t, i), y = dayAdd(d, -1); if (!i && (Morn.at <= now || c.seen === t)) continue; const Y = s.tx.filter(x => x.date === y && !auto(x)), out = Stat.add(Y.filter(x => x.amt < 0 && !Stat.fixed(x))), D = E.filter(e => e.date === d);
      const a = y > t ? '' : !Y.length ? (Stat.begin() > y ? '' : $t`昨天還沒有記帳，想到什麼就補一下。`) : amt && out ? $t`昨天花了 ${v_(out)}。` : $t`昨天記了 ${Y.length} 筆。`, b = D.length ? $t`今天要付 ${and(D.slice(0, 3).map(e => own_(e.name) + (amt ? ' ' + v_(e.v) : '')))}。` : '';
      L.push({ id: 'morn-' + d, at: `${d} ${Morn.at}`, title: hello(+Morn.at.slice(0, 2)), body: join([a, b, $t`點開看今天的早安。`]) }); } return L;
  }
  return { can: false, tell: async () => true, show, alerts, plain, notes, find, gather, scene, view: view_, get on() { return !!c.on; }, get wait() { return !!c.on && c.seen !== today() && st().tx.length > 0; }, /* 今天的還沒看 */ get ai() { return !!c.ai && AI.on; }, get at() { return /^\d\d:\d\d$/.test(c.at) ? c.at : '08:00'; }, get card() { return c.card || null; },
    drop() { keep({ card: null, bank: [], told: [], asked: null }); }, async set(o) { keep(o); if ('ai' in o || o.on === 0) { keep({ card: null }); log.querySelectorAll('.mb').forEach(e => e.remove()); if (!log.querySelector('.me,.bot,.card')) clearChat(1); } if ('on' in o) { duePill(); recFit(); } return await Morn.tell(); },
    open() { if (stage === 'sheet') shut(); if (view === 'chat') show(); else go('chat'); } };
})();
document.addEventListener('visibilitychange', () => document.hidden || Morn.show());
/* ---------- 設定裡的「每天早安」 ---------- */
const mornIc = () => `<span class="si mb-i">${art('coffee')}</span>`;
function mornSheet() {
  const row = (k, a, b) => `<div class="row">${setIc(k)}<div><b>${a}</b><small>${b}</small></div></div>`, H = Array.from({ length: 15 }, (_, i) => `${pad(5 + (i >> 1))}:${i % 2 ? '30' : '00'}`), sw = (id, on) => { $(id).ariaChecked = on; };
  sheet(`<h2>${$t`每天早安`}<em>${$t`每天早上寫一張小卡給你。`}</em></h2><div class="sg">${setSw('ai', 'mnon', $t`每天寫一張`, $t`每天第一次打開聊天就看得到`, Morn.on).replace(setIc('ai'), mornIc())}${Morn.can && Morn.on ? setPut('bell', $t`幾點通知`, `<span class="sv_">${Morn.at}</span><select id="mnat">${H.map(h => `<option ${h === Morn.at ? 'selected' : ''}>${h}</option>`).join('')}</select>`, '', 'pick') + setSw('hide', 'mnam', $t`通知上寫金額`, $t`鎖定畫面上也看得到`, st().calA) : ''}${setSw('ai', 'mnai', $t`讓 AI 找出你的習慣`, AI.on ? $t`Gemini 翻你最近的帳，找出你沒注意到的事` : $t`要先打開「AI 幫忙聽懂」`, Morn.ai)}</div>
  <div class="cdw">${row('exp', $t`找習慣的時候會送出`, $t`最近 35 天每筆日常花費的日期、項目、備註和金額。收入、房租、訂閱、帳戶、餘額和你的名字不會送`)}${row('lock', $t`沒打開就不會送出去`, $t`圖表和提醒都在手機裡做，不用連網`)}</div>${Morn.on ? `<button type="button" class="cta" id="mngo">${$t`看今天的早安`}</button>` : ''}`, { face: 'happy', init() { setBack();
    $('#mnon').onclick = async () => { const on = !Morn.on, ok = await Morn.set({ on: on ? 1 : 0 }); if (stage === 'sheet' && $('#mnon')) mornSheet(); toast(!on ? $t`早安關掉了` : ok ? $t`早安打開了` : $t`早安打開了，但手機沒有允許通知`); };
    $('#mnai').onclick = async () => { if (!AI.on) return aiSheet(); await Morn.set({ ai: Morn.ai ? 0 : 1 }); if ($('#mnai')) sw('#mnai', Morn.ai); }; if ($('#mngo')) $('#mngo').onclick = () => Morn.open();
    if ($('#mnat')) { $('#mnat').onchange = async e => { await Morn.set({ at: e.target.value }); if ($('#mnat')) mornSheet(); }; $('#mnam').onclick = async () => { st().calA = !st().calA; Store.save(); sw('#mnam', st().calA); await Morn.tell(); }; } } });
}
