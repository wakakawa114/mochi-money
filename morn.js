/* ---------- 每天早安：每天第一次打開聊天，麻糬寫一張小卡（昨天花多少、今天要付什麼、這個月哪裡不一樣） ----------
   數字和動圖都是手機自己做的。打開「讓 AI 寫」才會問 Gemini，一天一次，送出去的是 facts() 那幾行；沒網路、沒打開、AI 亂寫就用 plain() 的簡單版。
   localStorage 的 mochi-morn：on 開著嗎、at 幾點跳通知（只有 iPhone App）、ai 要不要 AI 寫、seen 最近看過哪天的、card 今天寫好的那張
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
    return { t, fresh: from >= t, none: !mine.length, n: mine.length, paid: mine.some(x => x.amt < 0), yes: day(y, y), big, usual: Stat.enough() ? Stat.usual(30) : 0, plan, week: from <= dayAdd(wk[0], -7) ? { whole: !n, a: day(...wk), b: day(dayAdd(wk[0], -7), dayAdd(wk[1], -7)) } : null, cats, pays, gets: [...got, ...gets], bud: budget(), left: Stat.days(m).n - Stat.days(m).past + 1, top: Stat.top(m, 2).filter(q => q.n > 3) };
  }
  const nameOf_ = x => x.note || itemOf(x).n;
  // 圖：進帳＞要付錢＞平常。今天、明天的才算
  const scene = G => { const d = dayAdd(G.t, 1), soon = L => L.some(e => e.date <= d); return soon(G.gets) ? 'pay' : soon(G.pays) ? 'bill' : 'sun'; };
  // 給 AI 的：facts 是數字，notes 是沒有數字的事實
  function facts(G) {
    const F = [], N = [], c_ = st().cur, put = (k, n, v) => F.push({ k, n, v: typeof v === 'string' ? v : money(fix(v, c_)) }), at = d => ['today', 'tomorrow', 'in 2 days', 'in 3 days'][Math.max(0, dayDiff(G.t, d))];
    if (G.fresh) N.push('the user started using this app today, there is no yesterday to talk about'); else if (G.none) N.push('nothing was recorded yesterday');
    if (!G.fresh && !G.none && !G.yes) N.push(G.paid ? 'only fixed costs such as rent or bills were recorded yesterday' : 'no spending yesterday, only money received');
    if (!G.fresh && G.yes) { put('yes_out', 'spent yesterday, without fixed costs', G.yes); if (G.big && G.n > 1) put('yes_big', `largest entry yesterday: ${and([itemOf(G.big).n, G.big.note !== itemOf(G.big).n && G.big.note].filter(Boolean))}`, -G.big.amt); }
    if (G.usual) put('day_avg', 'usual spending per day, last 30 days, without fixed costs', G.usual); if (G.plan) { if (G.plan.now > 0) put('per_day', 'can still spend today to stay on plan', G.plan.now); else N.push('the spending money planned for this month is used up'); }
    if (G.week) { put('week_a', G.week.whole ? 'spent last week, whole week, without fixed costs' : 'spent this week through yesterday, without fixed costs', G.week.a); put('week_b', G.week.whole ? 'spent the week before last, whole week' : 'spent last week through the same weekday', G.week.b); }
    G.pays.forEach((e, i) => put('due' + (i + 1), `to pay ${at(e.date)}: ${e.name}`, e.v)); G.gets.forEach((e, i) => put('get' + (i + 1), `money coming in ${at(e.date)}: ${e.name}`, e.v));
    for (const q of G.cats) { put(q.k + '_now', CATS[q.k].n + ', this month so far', q.a); put(q.k + '_last', CATS[q.k].n + ', last month up to the same day', q.b); }
    if (G.bud) put(G.bud.left < 0 ? 'bud_over' : 'bud_left', G.bud.left < 0 ? 'over the monthly budget by' : 'left in the monthly budget', Math.abs(G.bud.left)); put('days_left', 'days left in this month, including today', $t`${G.left} 天`); G.top.forEach((q, i) => put('top' + (i + 1), `${q.name}, ${q.n} times this month, total`, q.v)); return { F, N };
  }
  // 不問 AI 的簡單版
  function plain(G) {
    const m = v => mark(money(fix(v, st().cur))), P = [], a = G.fresh ? $t`今天開始一起記帳，花了什麼隨手跟我說。` : G.none ? $t`昨天還沒有記帳，想到什麼就補一下。` : !G.yes ? G.paid ? $t`昨天記了 ${G.n} 筆。` : $t`昨天沒有花錢，厲害！` : G.usual && G.yes > G.usual * 1.3 ? $t`昨天花了 ${m(G.yes)}，比平常多一些。` : G.usual && G.yes < G.usual * .7 ? $t`昨天花了 ${m(G.yes)}，比平常少。` : $t`昨天花了 ${m(G.yes)}。`;
    const lead = join([a, G.plan && (G.plan.now > 0 ? $t`今天還能花 ${m(G.plan.now)}。` : $t`這個月可以花的已經用完了，今天先緩一緩。`)]);
    if (G.pays.length) P.push([$t`接下來要付的`, join(G.pays.slice(0, 2).map(e => $t`${when(e.date)}要付 ${e.name}，${m(e.v)}。`))]); if (G.gets.length) P.push([$t`快進帳了`, join(G.gets.slice(0, 2).map(e => $t`${when(e.date)}有 ${e.name}，${m(e.v)}。`))]);
    for (const q of G.cats.slice(0, 2)) P.push([q.a > q.b ? $t`${CATS[q.k].n}比上個月多` : $t`${CATS[q.k].n}比上個月省`, $t`這個月到今天 ${m(q.a)}，上個月同一天是 ${m(q.b)}。`]);
    if (P.length < 3 && G.week && (G.week.a || G.week.b)) P.push([G.week.whole ? $t`上週` : $t`這週`, G.week.whole ? $t`上週花了 ${m(G.week.a)}，再上一週是 ${m(G.week.b)}。` : $t`到昨天花了 ${m(G.week.a)}，上週同一天是 ${m(G.week.b)}。`]);
    if (P.length < 3 && G.bud) P.push([$t`這個月的預算`, G.bud.left < 0 ? $t`已經超過 ${m(-G.bud.left)}，還有 ${G.left} 天。` : $t`還剩 ${m(G.bud.left)}，還有 ${G.left} 天。`]); return { lead, pts: P.slice(0, 3) };
  }
  // AI 寫的每一段都檢查：自己編了數字、用了沒有的代號，那一段就不要；開頭那句不行就整張用簡單版
  async function ask(G) {
    const { F, N } = facts(G), a = await AI.brief({ lang: LANG, today: G.t, weekday: new Date(G.t + 'T12:00').toLocaleDateString('en', { weekday: 'long' }), facts: F, notes: N }), M = F.map(f => ({ k: f.k, v: mark(f.v) })), own = F.map(f => f.n).join(' '), put = s => AI.fill(s, M, own).replace(/\s*\n\s*/g, ' ');
    const lead = put(a.lead), pts = (Array.isArray(a.points) ? a.points : []).map(p => [put(p?.head), put(p?.text)]).filter(p => p[0] && p[1]).slice(0, 3); return lead && pts.length ? { lead, pts, ai: 1 } : null;
  }
  const words = o => `<p>${bold(o.lead)}</p><ul>${o.pts.map(([h, t]) => `<li><b>${bold(h)}</b><span>${bold(t)}</span></li>`).join('')}</ul>`;
  const put = (e, o) => { e.querySelector('.mb-w').innerHTML = words(o); e.classList.toggle('ai', !!o.ai); e.removeAttribute('aria-busy'); };
  async function show() {
    const t = today(); if (!c.on || view !== 'chat' || !st().tx.length || log.querySelector(`.mb[data-d="${t}"]`)) return; const had = c.card?.d === t && c.card.lang === LANG && c.card.cur === st().cur ? c.card : null, G = had ? null : gather(), k = had ? had.k : scene(G), smart = Morn.ai;
    log.classList.add('go'); const e = el('div', 'card mb', `<div class="mb-t"><h3>${esc(hello().replace(/^¡|[！!]$/g, ''))}</h3><small>${dtf({ month: 'long', day: 'numeric', weekday: 'long' }, new Date(t + 'T12:00'))}</small><div class="mb-w"><i></i><i></i><i></i></div></div>`); e.prepend(Doodle.make(k)); e.dataset.d = t; if (had) put(e, had); else e.setAttribute('aria-busy', 'true'); add(e); chips([$t`今天還能花多少？`, $t`錢都花去哪了？`, $t`接下來要付什麼？`]);
    if (c.seen !== t) { keep({ seen: t }); Morn.tell(); } if (had) return; let o = null; if (smart && !G.fresh) try { o = await ask(G); } catch {} if (!e.isConnected) return; // 等的時候整份帳換掉了
    const lost = smart && !G.fresh && !o; /* 第一天沒什麼好分析，不用問 */ o ||= plain(G); put(e, o); if (!lost) keep({ card: { d: t, k, lang: LANG, cur: st().cur, ...o } }); // 這次沒連上的不留著，下次打開再請 AI 寫
  }
  // 要排的通知：往後七天，內容照現在知道的寫，每次記帳都會重排。沒選「通知上寫金額」或隱藏金額時不寫數字
  function alerts() {
    const s = st(), t = today(), d0 = new Date(), now = `${pad(d0.getHours())}:${pad(d0.getMinutes())}`, L = [], amt = s.calA && !hidden(), v_ = (v, w = s.cur) => cash(fix(v, w), w); if (!c.on || s.demo || !s.tx.length) return L; const E = [...Stat.coming(8).E.filter(e => e.v < 0).map(e => ({ date: e.date, name: e.name, v: -e.v })), ...Debt.due(s, t, dayAdd(t, 8)).filter(q => q.card).map(q => ({ date: q.date, name: q.d.name, v: q.v })), ...s.tx.filter(x => x.date === t && x.amt < 0 && auto(x)).map(x => ({ date: t, name: nameOf_(x), v: -x.amt }))];
    for (let i = 0; i < 8; i++) { const d = dayAdd(t, i), y = dayAdd(d, -1); if (!i && (Morn.at <= now || c.seen === t)) continue; const Y = s.tx.filter(x => x.date === y && !auto(x)), out = Stat.add(Y.filter(x => x.amt < 0 && !Stat.fixed(x))), D = E.filter(e => e.date === d);
      const a = y > t ? '' : !Y.length ? (Stat.begin() > y ? '' : $t`昨天還沒有記帳，想到什麼就補一下。`) : amt && out ? $t`昨天花了 ${v_(out)}。` : $t`昨天記了 ${Y.length} 筆。`, b = D.length ? $t`今天要付 ${and(D.slice(0, 3).map(e => e.name + (amt ? ' ' + v_(e.v) : '')))}。` : '';
      L.push({ id: 'morn-' + d, at: `${d} ${Morn.at}`, title: hello(+Morn.at.slice(0, 2)), body: join([a, b, $t`點開看今天的早安。`]) }); } return L;
  }
  return { can: false, tell: async () => true, show, alerts, plain, facts, ask, gather, scene, get on() { return !!c.on; }, get wait() { return !!c.on && c.seen !== today() && st().tx.length > 0; }, /* 今天的還沒看 */ get ai() { return !!c.ai && AI.on; }, get at() { return /^\d\d:\d\d$/.test(c.at) ? c.at : '08:00'; }, get card() { return c.card || null; },
    drop() { keep({ card: null }); }, async set(o) { keep(o); if ('ai' in o || o.on === 0) { keep({ card: null }); log.querySelectorAll('.mb').forEach(e => e.remove()); if (!log.querySelector('.me,.bot,.card')) clearChat(); } if ('on' in o) { duePill(); recFit(); } return await Morn.tell(); },
    open() { if (stage === 'sheet') shut(); if (view === 'chat') show(); else go('chat'); } };
})();
document.addEventListener('visibilitychange', () => document.hidden || Morn.show());
/* ---------- 設定裡的「每天早安」 ---------- */
const mornIc = () => `<span class="si mb-i">${art('coffee')}</span>`;
function mornSheet() {
  const row = (k, a, b) => `<div class="row">${setIc(k)}<div><b>${a}</b><small>${b}</small></div></div>`, H = Array.from({ length: 15 }, (_, i) => `${pad(5 + (i >> 1))}:${i % 2 ? '30' : '00'}`), sw = (id, on) => { $(id).ariaChecked = on; };
  sheet(`<h2>${$t`每天早安`}<em>${$t`每天早上寫一張小卡給你。`}</em></h2><div class="sg">${setSw('ai', 'mnon', $t`每天寫一張`, $t`每天第一次打開聊天就看得到`, Morn.on).replace(setIc('ai'), mornIc())}${Morn.can && Morn.on ? setPut('bell', $t`幾點通知`, `<span class="sv_">${Morn.at}</span><select id="mnat">${H.map(h => `<option ${h === Morn.at ? 'selected' : ''}>${h}</option>`).join('')}</select>`, '', 'pick') + setSw('hide', 'mnam', $t`通知上寫金額`, $t`鎖定畫面上也看得到`, st().calA) : ''}${setSw('ai', 'mnai', $t`讓 AI 寫`, AI.on ? $t`每天問一次 Gemini，寫得比較仔細` : $t`要先打開「AI 幫忙聽懂」`, Morn.ai)}</div>
  <div class="cdw">${row('exp', $t`讓 AI 寫的時候，每天會送出`, $t`花費的總數、快到期的帳單和收入的名稱、昨天最大一筆的名稱，還有常買項目的次數。你的名字不會送`)}${row('lock', $t`沒打開就全部在手機裡寫`, $t`內容比較簡單，不用連網`)}</div>${Morn.on ? `<button type="button" class="cta" id="mngo">${$t`看今天的早安`}</button>` : ''}`, { face: 'happy', init() { setBack();
    $('#mnon').onclick = async () => { const on = !Morn.on, ok = await Morn.set({ on: on ? 1 : 0 }); if (stage === 'sheet' && $('#mnon')) mornSheet(); toast(!on ? $t`早安關掉了` : ok ? $t`早安打開了` : $t`早安打開了，但手機沒有允許通知`); };
    $('#mnai').onclick = async () => { if (!AI.on) return aiSheet(); await Morn.set({ ai: Morn.ai ? 0 : 1 }); if ($('#mnai')) sw('#mnai', Morn.ai); }; if ($('#mngo')) $('#mngo').onclick = () => Morn.open();
    if ($('#mnat')) { $('#mnat').onchange = async e => { await Morn.set({ at: e.target.value }); if ($('#mnat')) mornSheet(); }; $('#mnam').onclick = async () => { st().calA = !st().calA; Store.save(); sw('#mnam', st().calA); await Morn.tell(); }; } } });
}
