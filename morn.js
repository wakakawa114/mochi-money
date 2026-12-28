/* ---------- 每天早安：每天第一次打開聊天，麻糬給一張小卡，一個畫面看得完 ----------
   版面和圖表是手機的模板（view() 算、draw() 畫）：昨天花多少、最近 7 天、花在哪，下面兩格是今天最要緊的事。文字有一句重點，AI 還會在最下面寫兩三條圖上看不到的觀察。打開「讓 AI 寫」才會問 Gemini，一天一次，送出去的是 facts() 那幾行；沒網路、沒打開、AI 亂寫就用 plain() 那句。
   localStorage 的 mochi-morn：on 開著嗎、at 幾點跳通知（只有 iPhone App）、ai 要不要 AI 寫、seen 最近看過哪天的、card 今天寫好的那張（v 是畫面上的數字，t 是那句重點，p 是 AI 的觀察 [小標, 內容]）
   App 會接手的三個地方：can（能不能跳通知）、tell（設定改了，重新排通知；回傳 false 是沒有允許）、alerts（要排的通知），點通知時叫 open */
const Morn = (() => {
  const KEY = 'mochi-morn'; let c = {}, wait_ = null; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = o => { c = { ...c, ...o }; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const A = '\u0001', Z = '\u0002', mark = v => A + v + Z, bold = t => esc(t).replaceAll(A, '<em>').replaceAll(Z, '</em>'), join = L => { const t = L.filter(Boolean).join(ZH || LANG === 'ja' ? '' : ' '); return ZH ? t.replace(/([\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '$1') : t; }, // 中文字和中文字中間不空格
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
    // 只給 AI 的比較：這週多在哪一類、昨天的項目平常多少錢、接下來七天要付的、週末和平日、整個月跟上個月
    const wb = [dayAdd(wk[0], -7), dayAdd(wk[1], -7)], of = (k, [a, b]) => sum(x => x.cat === k && !Stat.fixed(x) && x.date >= a && x.date <= b), wcat = from <= wb[0] ? Object.keys(CATS).filter(k => !['income', 'sub', 'debt'].includes(k)).map(k => ({ k, a: of(k, wk), b: of(k, wb) })).filter(q => q.a !== q.b).sort((a, b) => Math.abs(b.a - b.b) - Math.abs(a.a - a.b)).slice(0, 2) : [];
    const habit = its.filter(q => q.k !== 'other').slice(0, 2).map(q => { const D = {}; for (const x of s.tx) if (x.amt < 0 && x.date < y && x.date >= dayAdd(t, -60) && itemOf(x).k === q.k) D[x.date] = (D[x.date] || 0) - x.amt; const L = Object.values(D); return { n: q.n, v: q.v, c: L.length, u: L.reduce((a, v) => a + v, 0) / (L.length || 1) }; }).filter(q => q.c > 3);
    const next = [...Stat.coming(7).E.filter(e => e.v < 0).map(e => -e.v), ...Debt.due(s, t, dayAdd(t, 7)).filter(q => q.card && !q.late && q.date > t).map(q => q.v)], E = [[0, 0], [0, 0]], a0 = [dayAdd(t, -28), Stat.start()].sort()[1]; for (let d = a0; d < t; d = dayAdd(d, 1)) { const q = E[new Date(d + 'T12:00').getDay() % 6 ? 0 : 1]; q[0] += day(d, d); q[1]++; }
    const more = { wcat, habit, next, ends: dayDiff(a0, t) > 20 ? E.map(q => q[0] / q[1]) : null, mon: from <= l + '-01' && +t.slice(8) >= 5 ? [day(m + '-01', y), sum(x => !Stat.fixed(x) && x.date.startsWith(l) && x.date <= dayAdd(cut, -1))] : null };
    return { more, t, fresh: from >= t, none: !mine.length, n: mine.length, paid: mine.some(x => x.amt < 0), yes: day(y, y), its, last, stay, big, usual: Stat.enough() ? Stat.usual(30) : 0, plan, week: from <= dayAdd(wk[0], -7) ? { whole: !n, a: day(...wk), b: day(dayAdd(wk[0], -7), dayAdd(wk[1], -7)) } : null, cats, pays, gets: [...got, ...gets], bud: budget(), left: Stat.days(m).n - Stat.days(m).past + 1, top: Stat.top(m, 2).filter(q => q.n > 3) };
  }
  const nameOf_ = x => x.note || itemOf(x).n;
  // 圖：進帳＞要付錢＞平常。今天、明天的才算
  const scene = G => { const d = dayAdd(G.t, 1), soon = L => L.some(e => e.date <= d); return soon(G.gets) ? 'pay' : soon(G.pays) ? 'bill' : 'sun'; };
  // 畫面上的東西，全部是數字和名稱，跟那段字一起存起來。q 是下面的兩格：[圖, 小字, 金額, 圖要的數]
  function view_(G) {
    const Q = [], c_ = st().cur, f = v => fix(v, c_), near = dayAdd(G.t, 1), bunch = (L, k) => { if (!L.length) return null; const d = L[0].date, P = L.filter(e => e.date === d); return { d, q: [k, P.length > 1 ? (k === 'bill' ? $t`${when(d)}要付 ${P.length} 筆` : $t`${when(d)}進帳 ${P.length} 筆`) : k === 'bill' ? $t`${when(d)}付 ${P[0].name}` : $t`${when(d)}進帳 ${P[0].name}`, f(P.reduce((a, e) => a + e.v, 0))] }; }, B = [bunch(G.pays, 'bill'), bunch(G.gets, 'pay')].filter(Boolean);
    if (G.plan) Q.push(['jar', $t`今天還能花`, f(Math.max(0, G.plan.now)), Math.max(0, Math.min(1, 1 - G.plan.used / 100))]);
    Q.push(...B.filter(b => b.d <= near).map(b => b.q), ...B.filter(b => b.d > near).map(b => b.q), ...G.cats.map(q => ['pair', q.a > q.b ? $t`${CATS[q.k].n}比上個月多` : $t`${CATS[q.k].n}比上個月省`, f(q.a), [q.b, q.a]]));
    if (G.week && (G.week.a || G.week.b)) Q.push(['pair', G.week.whole ? $t`上週` : $t`這週`, f(G.week.a), [G.week.b, G.week.a]]);
    Q.forEach(q => { q[1] = join([q[1]]); }); return { y: G.fresh ? 0 : G.none ? 2 : 1, v: f(G.yes), u: f(G.usual), x: f(G.stay), w: G.last.map(f), i: G.its.map(q => [q.n, f(q.v)]), q: Q.slice(0, 2) }; // y：0 第一天、1 有昨天、2 昨天沒記
  }
  // 給 AI 的：facts 是數字，notes 是沒有數字的事實
  function facts(G) {
    const F = [], N = [], c_ = st().cur, put = (k, n, v) => F.push({ k, n, v: typeof v === 'string' ? v : money(fix(v, c_)) }), at = d => ['today', 'tomorrow', 'in 2 days', 'in 3 days'][Math.max(0, dayDiff(G.t, d))];
    if (G.fresh) N.push('the user started using this app today, there is no yesterday to talk about'); else if (G.none) N.push('nothing was recorded yesterday');
    if (!G.fresh && !G.none && !G.yes) N.push(G.paid ? 'only fixed costs such as rent or bills were recorded yesterday' : 'no spending yesterday, only money received');
    if (!G.fresh && G.yes) { put('yes_out', 'spent yesterday, without fixed costs', G.yes); G.its.forEach((q, i) => put('it' + (i + 1), `spent yesterday on ${q.n}`, q.v)); if (G.its.length > 1) { const p = G.its[0].v / G.yes; N.push(`${G.its[0].n} was ${p > .8 ? 'almost all' : p > .55 ? 'more than half' : p > .45 ? 'about half' : p > .36 ? 'a little under half' : p > .28 ? 'about a third' : 'the largest part, but less than a third'} of what was spent yesterday`); }
    if (G.usual) { const p = G.yes / G.usual; N.push(`yesterday was ${p > 2 ? 'more than twice the usual day' : p > 1.3 ? 'clearly above the usual day' : p > 1.1 ? 'a little above the usual day' : p < .5 ? 'less than half the usual day' : p < .75 ? 'clearly below the usual day' : p < .9 ? 'a little below the usual day' : 'about the same as the usual day'}`); } if (G.big && G.n > 1 && G.big.note && G.big.note !== itemOf(G.big).n) put('yes_big', `largest entry yesterday: ${and([itemOf(G.big).n, G.big.note !== itemOf(G.big).n && G.big.note].filter(Boolean))}`, -G.big.amt); }
    if (G.usual) put('day_avg', 'usual spending per day, last 30 days, without fixed costs', G.usual); if (G.plan) { if (G.plan.now > 0) put('per_day', 'can still spend today to stay on plan', G.plan.now); else N.push('the spending money planned for this month is used up'); }
    if (G.week) { put('week_a', G.week.whole ? 'spent last week, whole week, without fixed costs' : 'spent this week through yesterday, without fixed costs', G.week.a); put('week_b', G.week.whole ? 'spent the week before last, whole week' : 'spent last week through the same weekday', G.week.b); }
    G.pays.forEach((e, i) => put('due' + (i + 1), `to pay ${at(e.date)}: ${e.name}`, e.v)); G.gets.forEach((e, i) => put('get' + (i + 1), `money coming in ${at(e.date)}: ${e.name}`, e.v));
    for (const q of G.cats) { put(q.k + '_now', CATS[q.k].n + ', this month so far', q.a); put(q.k + '_last', CATS[q.k].n + ', last month up to the same day', q.b); }
    { const { wcat, habit, next, ends, mon } = G.more, gap = (k, n, a, b, than) => { if (a !== b) put(k, `${n}: how much ${a > b ? 'more' : 'less'} than ${than}`, Math.abs(a - b)); };
      if (G.week) { const w = G.week.whole ? 'last week' : 'this week through yesterday', o = G.week.whole ? 'the week before' : 'the same days last week'; gap('week_gap', `total, ${w}`, G.week.a, G.week.b, o); const d = G.week.a - G.week.b, z = wcat[0], one = z && d && Math.abs((z.a - z.b) / d - 1) < .1; if (one) N.push(`nearly all of the difference between ${w} and ${o} is ${CATS[z.k].n}`); else wcat.forEach((q, i) => gap('week_gap' + (i + 1), `${CATS[q.k].n}, ${w}`, q.a, q.b, o)); }
      for (const q of G.cats) gap(q.k + '_gap', CATS[q.k].n + ', this month so far', q.a, q.b, 'last month up to the same day');
      if (mon && mon[0] && mon[1]) { put('month_now', 'all daily spending this month through yesterday', mon[0]); gap('month_gap', 'all daily spending this month through yesterday', ...mon, 'the same days last month'); }
      habit.forEach((q, i) => { put('norm' + (i + 1), `usual amount for ${q.n} on a day that has it, last 60 days`, q.u); const p = q.v / q.u; if (p > 1.4 || p < .7) N.push(`${q.n} yesterday was ${p > 2 ? 'more than twice' : p > 1.4 ? 'clearly more than' : 'clearly less than'} its usual amount`); });
      if (next.length > 1) put('next7', `to pay in the 7 days after today (today not included), ${next.length} payments, total`, next.reduce((a, v) => a + v, 0));
      if (ends && ends[0] && ends[1] && Math.max(...ends) / Math.min(...ends) > 1.25) { put('weekday', 'usual spending on one weekday, last 4 weeks', ends[0]); put('weekend', 'usual spending on one weekend day, last 4 weeks', ends[1]); }
      if (G.plan && G.plan.pool > 0 && G.plan.now > 0) { const d = G.plan.used - (G.plan.time - 100 / Stat.days(G.t.slice(0, 7)).n); N.push(`the spending money for this month is going ${d > 12 ? 'clearly faster than the days pass' : d > 4 ? 'a little faster than the days pass' : d < -12 ? 'clearly slower than the days pass' : d < -4 ? 'a little slower than the days pass' : 'at the same speed as the days pass'}`); } }
    if (G.bud) put(G.bud.left < 0 ? 'bud_over' : 'bud_left', G.bud.left < 0 ? 'over the monthly budget by' : 'left in the monthly budget', Math.abs(G.bud.left)); put('days_left', 'days left in this month, including today', $t`${G.left} 天`); G.top.forEach((q, i) => put('top' + (i + 1), `${q.name}, ${q.n} times this month, total`, q.v)); return { F, N };
  }
  // 不問 AI 的時候，手機自己寫的那句。金額圖表上都有，這裡不重複
  function plain(G) {
    const top = G.its.length > 1 && G.its[0].k !== 'other' && G.its[0].n, d = dayAdd(G.t, 1), P = G.pays.filter(e => e.date === G.t), I = G.gets.find(e => e.date <= d), p = G.usual ? G.yes / G.usual : 0;
    const a = G.fresh ? $t`今天開始一起記帳，花了什麼隨手跟我說。` : G.none ? $t`昨天還沒有記帳，想到什麼就補一下。` : !G.yes ? G.paid ? $t`昨天只有固定支出。` : $t`昨天沒有花錢，厲害！` : (!p ? '' : p > 2 ? $t`比平常多很多。` : p > 1.3 ? $t`比平常多一些。` : p < .7 ? $t`比平常少，不錯。` : $t`跟平常差不多。`) || (top ? '' : $t`昨天的都記好了。`);
    return { t: join([a, !G.fresh && !G.none && G.yes && top && $t`花最多的是${top}。`, G.plan && G.plan.now <= 0 ? $t`這個月可以花的已經用完了，今天先緩一緩。` : P.length ? $t`今天要付 ${and(P.slice(0, 2).map(e => e.name))}。` : I ? $t`${when(I.date)}有 ${I.name}進帳。` : '']) };
  }
  // AI 寫的要檢查：自己編了數字、用了沒有的代號，就不要
  async function ask(G) {
    const { F, N } = facts(G), a = await AI.brief({ lang: LANG, today: G.t, weekday: new Date(G.t + 'T12:00').toLocaleDateString('en', { weekday: 'long' }), facts: F, notes: N }), M = F.map(f => ({ k: f.k, v: mark(f.v) })), own = [...F.map(f => f.n), ...N].join(' '), f = q => typeof q === 'string' ? AI.fill(q, M, own).replace(/\s*\n\s*/g, ' ') : '', t = f(a.lead), p = (Array.isArray(a.points) ? a.points : []).map(q => [f(q?.head).replace(/[:：。.]$/, ''), f(q?.text)]).filter(q => q[0] && q[1]).slice(0, 3); return t && p.length ? { t, p, ai: 1 } : null; // 有一條寫壞就丟掉那條，全壞才整份不要
  }
  /* ---------- 畫出來 ---------- */
  function html(v) {
    const m = q => esc(cash(q)), y = !v.y ? '' : `<div class="mb-y"><div><span>${v.y === 2 ? $t`昨天` : $t`昨天花了`}</span><strong${v.y === 2 ? ' class="mb-n"' : cash(v.v).length > 9 ? ' class="mb-l"' : ''}>${v.y === 2 ? $t`還沒有紀錄` : m(v.v)}</strong><span>${v.x ? $t`固定支出另計 ${cash(v.x)}` : v.u ? $t`平常一天 ${cash(v.u)}` : ''}</span></div><div class="mb-7" role="img" aria-label="${esc($t`最近 7 天` + ' ' + v.w.map(q => cash(q)).join(' / '))}"><u></u><span><i>${$t`最近 7 天`}</i><b>${$t`昨天`}</b></span></div></div>`;
    return `${y}<div class="mb-w"><i></i><i></i></div>${v.i.length ? '<div class="mb-g"></div>' : ''}${v.q.length ? `<div class="mb-q">${v.q.map(q => `<div><u></u><span>${esc(q[1])}<b>${m(q[2])}</b></span></div>`).join('')}</div>` : ''}<div class="mb-p" hidden></div>`;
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
  const put = (e, o) => { e.querySelector('.mb-w').innerHTML = `<p>${bold(o.t)}</p>`; const p = e.querySelector('.mb-p'); p.hidden = !o.p; p.innerHTML = (o.p || []).map(q => `<p><b>${bold(q[0])}</b>${bold(q[1])}</p>`).join(''); e.classList.toggle('ai', !!o.ai); e.removeAttribute('aria-busy'); draw(e, o.v); };
  async function show() {
    const t = today(); if (!c.on || view !== 'chat' || !st().tx.length || log.querySelector(`.mb[data-d="${t}"]`)) return; const G = gather(), v = view_(G), sig = [G.n, G.yes, G.stay].join(), same = c.card?.d === t && c.card.v && c.card.lang === LANG && c.card.cur === st().cur, had = same && c.card.sig === sig && !(c.card.ai && !c.card.p) ? c.card : null, smart = Morn.ai && !G.fresh && !(same && c.card.n > 2); // 補記了昨天的帳就重寫，一天最多問三次
    log.classList.add('go'); const V = had ? had.v : v, k = had ? had.k : scene(G), e = el('div', 'card mb', `<div class="mb-t"><div class="mb-h"><h3>${esc(hello().replace(/^¡|[！!]$/g, ''))}</h3><small>${dtf({ month: 'long', day: 'numeric', weekday: 'long' }, new Date(t + 'T12:00'))}</small></div>${html(V)}</div>`); e.prepend(Doodle.make(118, k === 'pay' ? 'happy' : 'normal')); e.dataset.d = t; add(e); chips([$t`今天還能花多少？`, $t`錢都花去哪了？`, $t`接下來要付什麼？`]); if (had) put(e, had); else { e.setAttribute('aria-busy', 'true'); if (smart) { const p = e.querySelector('.mb-p'); p.hidden = false; p.innerHTML = '<i></i>'.repeat(4); } draw(e, V); }
    if (c.seen !== t) { keep({ seen: t }); Morn.tell(); } if (had) return; let o = null; if (smart) try { o = await ask(G); } catch {} if (!e.isConnected) return; // 等的時候整份帳換掉了
    const lost = smart && !o; /* 第一天沒什麼好分析，不用問 */ o = { ...(o || plain(G)), v }; put(e, o); if (!lost) keep({ card: { d: t, k, sig, n: (same ? c.card.n || 1 : 0) + (o.ai || 0), lang: LANG, cur: st().cur, ...o } }); // 這次沒連上的不留著，下次打開再請 AI 寫
  }
  // 要排的通知：往後七天，內容照現在知道的寫，每次記帳都會重排。沒選「通知上寫金額」或隱藏金額時不寫數字
  function alerts() {
    const s = st(), t = today(), d0 = new Date(), now = `${pad(d0.getHours())}:${pad(d0.getMinutes())}`, L = [], amt = s.calA && !hidden(), v_ = (v, w = s.cur) => cash(fix(v, w), w); if (!c.on || s.demo || !s.tx.length) return L; const E = [...Stat.coming(8).E.filter(e => e.v < 0).map(e => ({ date: e.date, name: e.name, v: -e.v })), ...Debt.due(s, t, dayAdd(t, 8)).filter(q => q.card).map(q => ({ date: q.date, name: q.d.name, v: q.v })), ...s.tx.filter(x => x.date === t && x.amt < 0 && auto(x)).map(x => ({ date: t, name: nameOf_(x), v: -x.amt }))];
    for (let i = 0; i < 8; i++) { const d = dayAdd(t, i), y = dayAdd(d, -1); if (!i && (Morn.at <= now || c.seen === t)) continue; const Y = s.tx.filter(x => x.date === y && !auto(x)), out = Stat.add(Y.filter(x => x.amt < 0 && !Stat.fixed(x))), D = E.filter(e => e.date === d);
      const a = y > t ? '' : !Y.length ? (Stat.begin() > y ? '' : $t`昨天還沒有記帳，想到什麼就補一下。`) : amt && out ? $t`昨天花了 ${v_(out)}。` : $t`昨天記了 ${Y.length} 筆。`, b = D.length ? $t`今天要付 ${and(D.slice(0, 3).map(e => e.name + (amt ? ' ' + v_(e.v) : '')))}。` : '';
      L.push({ id: 'morn-' + d, at: `${d} ${Morn.at}`, title: hello(+Morn.at.slice(0, 2)), body: join([a, b, $t`點開看今天的早安。`]) }); } return L;
  }
  return { can: false, tell: async () => true, show, alerts, plain, facts, ask, gather, scene, view: view_, get on() { return !!c.on; }, get wait() { return !!c.on && c.seen !== today() && st().tx.length > 0; }, /* 今天的還沒看 */ get ai() { return !!c.ai && AI.on; }, get at() { return /^\d\d:\d\d$/.test(c.at) ? c.at : '08:00'; }, get card() { return c.card || null; },
    drop() { keep({ card: null }); }, async set(o) { keep(o); if ('ai' in o || o.on === 0) { keep({ card: null }); log.querySelectorAll('.mb').forEach(e => e.remove()); if (!log.querySelector('.me,.bot,.card')) clearChat(); } if ('on' in o) { duePill(); recFit(); } return await Morn.tell(); },
    open() { if (stage === 'sheet') shut(); if (view === 'chat') show(); else go('chat'); } };
})();
document.addEventListener('visibilitychange', () => document.hidden || Morn.show());
/* ---------- 設定裡的「每天早安」 ---------- */
const mornIc = () => `<span class="si mb-i">${art('coffee')}</span>`;
function mornSheet() {
  const row = (k, a, b) => `<div class="row">${setIc(k)}<div><b>${a}</b><small>${b}</small></div></div>`, H = Array.from({ length: 15 }, (_, i) => `${pad(5 + (i >> 1))}:${i % 2 ? '30' : '00'}`), sw = (id, on) => { $(id).ariaChecked = on; };
  sheet(`<h2>${$t`每天早安`}<em>${$t`每天早上寫一張小卡給你。`}</em></h2><div class="sg">${setSw('ai', 'mnon', $t`每天寫一張`, $t`每天第一次打開聊天就看得到`, Morn.on).replace(setIc('ai'), mornIc())}${Morn.can && Morn.on ? setPut('bell', $t`幾點通知`, `<span class="sv_">${Morn.at}</span><select id="mnat">${H.map(h => `<option ${h === Morn.at ? 'selected' : ''}>${h}</option>`).join('')}</select>`, '', 'pick') + setSw('hide', 'mnam', $t`通知上寫金額`, $t`鎖定畫面上也看得到`, st().calA) : ''}${setSw('ai', 'mnai', $t`讓 AI 寫`, AI.on ? $t`每天問一次 Gemini，多寫幾條觀察` : $t`要先打開「AI 幫忙聽懂」`, Morn.ai)}</div>
  <div class="cdw">${row('exp', $t`讓 AI 寫的時候，每天會送出`, $t`花費的總數、昨天每個項目的名稱和金額、快到期的帳單和收入的名稱，還有常買項目的次數和平常的金額。你的名字不會送`)}${row('lock', $t`沒打開就全部在手機裡寫`, $t`圖表一樣有，文字比較簡單，不用連網`)}</div>${Morn.on ? `<button type="button" class="cta" id="mngo">${$t`看今天的早安`}</button>` : ''}`, { face: 'happy', init() { setBack();
    $('#mnon').onclick = async () => { const on = !Morn.on, ok = await Morn.set({ on: on ? 1 : 0 }); if (stage === 'sheet' && $('#mnon')) mornSheet(); toast(!on ? $t`早安關掉了` : ok ? $t`早安打開了` : $t`早安打開了，但手機沒有允許通知`); };
    $('#mnai').onclick = async () => { if (!AI.on) return aiSheet(); await Morn.set({ ai: Morn.ai ? 0 : 1 }); if ($('#mnai')) sw('#mnai', Morn.ai); }; if ($('#mngo')) $('#mngo').onclick = () => Morn.open();
    if ($('#mnat')) { $('#mnat').onchange = async e => { await Morn.set({ at: e.target.value }); if ($('#mnat')) mornSheet(); }; $('#mnam').onclick = async () => { st().calA = !st().calA; Store.save(); sw('#mnam', st().calA); await Morn.tell(); }; } } });
}
