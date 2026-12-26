// 要還的錢：總覽、貸款（爬山）、分期（蓋章）、信用卡、新增，還有首頁、分析和聊天用到的部分。計算在 debt.js。
const DC = ['#e8aa47', '#8982ec', '#ff8bb6', '#37bba2', '#57a8ee', '#ff985d'];
const LOANS = [['home', $t`房貸`], ['move', $t`車貸`], ['school', $t`學貸`], ['pay', $t`信貸`], ['debt', $t`貸款`]], BUYS = ['gadget', 'sofa', 'travel', 'school', 'beauty', 'doctor', 'shop'];
let debtPage = 'all', debtFrom = '', debtM = '', debtDay = '', debtDraft = null, debtMore = 0;
const seeDebt = d => Debt.see(d, st().cur), findDebt = id => st().debts.find(d => d.id === id), dKey = d => d.kind === 'card' ? 'card' : d.t, evIcon = e => e.b ? ic(e.b) : e.q ? tile(e.q.item) : e.d ? `<span class="tile" style="--k:${e.d.c || '#8982ec'}">${art(dKey(e.d))}</span>` : txIcon(e.x);
const inDays = d => (n => n < 0 ? $t`已經過了 ${-n} 天` : n ? $t`${n} 天後` : $t`今天`)(dayDiff(today(), d));
const dueSay = q => q.card && !q.d.auto ? $t`${md(q.date)}，${inDays(q.date)}要繳` : $t`${md(q.date)}，${inDays(q.date)}扣款`;
// 從哪一頁進來、進來時看的是哪一頁；退回到那一頁再按返回就離開
let debtIn = 'all'; const enterDebt = (id, from) => { if (from !== 'debt') { debtFrom = from; debtIn = id; } debtPage = id; debtMore = 0; };
const openDebt = (id, from = view) => { enterDebt(id, from); if (stage) shut(); if (view === 'debt') renderDebt(true); else go('debt'); };
const debtBack = () => { if (debtPage === debtIn || debtPage === 'all') return go(debtFrom || 'home'); debtPage = debtPage === 'edit' && debtDraft?.id ? debtDraft.id : 'all'; debtMore = 0; renderDebt(true); };
const three = L => `<div class="d-3">${L.map(([a, b]) => `<span><small>${a}</small><b>${b}</b></span>`).join('')}</div>`;

function renderDebt(anim) {
  const b = $('#debtBody'), d = findDebt(debtPage); if (!['all', 'edit'].includes(debtPage) && !d) debtPage = 'all';
  b.innerHTML = `<div class="pane ${anim ? 'anim' : ''}">${debtPage === 'edit' ? editPage() : d ? d.kind === 'card' ? cardPage(d) : loanPage(d) : allPage()}</div>`; const h = b.querySelector('.pane>.ttl'); if (h) b.prepend(h); if (anim) b.scrollTop = 0;
  const all = (q, f) => b.querySelectorAll(q).forEach(z => z.onclick = () => f(z));
  all('[data-open]', z => { debtPage = z.dataset.open; debtMore = 0; renderDebt(true); }); all('[data-new]', z => newDebt({ kind: z.dataset.new }));
  if (debtPage === 'edit') return wireEdit(b); if (!d) return wireAll(b, all); return d.kind === 'card' ? wireCard(b, d, all) : wireLoan(b, d, all, anim);
}
const newDebt = (o = {}) => { debtDraft = { kind: 'loan', ...o }; enterDebt('edit', view); if (view === 'debt') renderDebt(true); else go('debt'); };

/* ---------- 總覽 ---------- */
// 一階一階往下：每還完一樣，每月要還的就少一階
function stairs(Q) {
  const now = ym(new Date()), D = [...Q].sort((a, b) => a.last < b.last ? 1 : -1), end = D[0].last, M = []; for (let m = addMonths(now, 1); m <= end && M.length < 600; m = addMonths(m, 1)) M.push(m); if (D.length < 2 || M.length < 3) return '';
  const V = D.map(q => { const N = Object.fromEntries(q.L.map(r => [r.m, r.v])); return M.map(m => N[m] || 0); }), tot = M.map((_, i) => V.reduce((a, v) => a + v[i], 0)), mx = Math.max(...tot), W = 300 / M.length, X = i => 10 + i * W, Y = v => 138 - v / mx * 100, base = M.map(() => 0); let o = '';
  D.forEach((q, k) => { const n = V[k].reduce((a, v, i) => v ? i + 1 : a, 0); if (!n) return; let up = '', dn = ''; for (let i = 0; i < n; i++) { const a = Y(base[i] + (V[k][i] || V[k][i - 1] || V[k][i + 1] || 0)).toFixed(1), c = Y(base[i]).toFixed(1); up += `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${a}L${X(i + 1).toFixed(1)} ${a}`; dn = `L${X(i + 1).toFixed(1)} ${c}L${X(i).toFixed(1)} ${c}` + dn; }
    o += `<path d="${up}${dn}Z" fill="${q.d.c}" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/><path d="${up}${dn}Z" fill="url(#grain)"/>`; for (let i = 0; i < n; i++) base[i] += V[k][i]; });
  // 旗子插在還完的地方，名字放不下就只留旗子
  const B = [], F = D.map(q => { const i = Math.max(0, M.indexOf(q.last)), last = i + 1 >= M.length; return { q, x: X(i + 1), y: Y(last ? tot[i] : tot[i + 1]), last }; }).sort((a, b) => a.x - b.x).map(f => { const t = f.q.d.name, w = [...t].reduce((a, c) => a + (c > '\u2e80' ? 11.5 : 6.2), 0), left = f.last || f.x + 16 + w > 316, x0 = left ? f.x - (f.last ? 0 : 14) - w : f.x + 14, y = f.y - (f.last ? 26 : 11), box_ = [x0, y - 10, x0 + w, y + 2], ok = x0 > 0 && !B.some(z => z[0] < box_[2] && z[2] > box_[0] && z[1] < box_[3] && z[3] > box_[1]); if (ok) B.push(box_); B.push([f.x - 12, f.y - 20, f.x + 12, f.y]);
    return `<path d="M${f.x.toFixed(1)} ${f.y.toFixed(1)}v-20" stroke="#33406b" stroke-width="1.600" stroke-linecap="round"/><path d="M${f.x.toFixed(1)} ${(f.y - 20).toFixed(1)}l${left ? -11 : 11} 4.500l${left ? 11 : -11} 4.500z" fill="${f.q.d.c}"/>${ok ? T(x0.toFixed(1), y.toFixed(1), esc(t), '', 'class="on"') : ''}`; });
  const years = [...new Set(M.map(m => m.slice(0, 4)))], step = Math.ceil(years.length / 6), ax = years.length < 2 ? [[0, ymShort(M[0]), 'start'], [M.length, ymShort(end), 'end']] : years.filter((_, i) => i % step === 0).map(y => [Math.max(0, M.indexOf(y + '-01')), y, 'start']).filter(([i, , a]) => a !== 'start' || X(i) < 290);
  return `<div class="card"><h3>${$t`每月要還的會越來越少`}</h3><svg class="ch d-st" viewBox="0 10 320 150" role="img" aria-label="${D.map(q => `${esc(q.d.name)} ${ymShort(q.last)}`).join(LIST)}">${o}${F.join('')}${ax.map(([i, t, a]) => T(X(i).toFixed(1), 155, t, a)).join('')}</svg>${legend(D.map(q => [q.d.c, esc(q.d.name)]))}</div>`;
}
const debtMove = v => { const n = addMonths(debtM, v), now = ym(new Date()); return n < addMonths(now, -12) || n > addMonths(now, 12) ? '' : n; };
// 某個月哪幾天要扣錢：貸款、分期、卡費，加上訂閱和固定支出
function debtMonth(m) {
  const L = st().tx.filter(x => x.debt && x.date.startsWith(m)).map(x => ({ date: x.date, name: x.note, v: -x.amt, d: findDebt(x.debt), x, paid: true }));
  for (const q of Debt.due(st(), today() + '~', m + '-31')) if (!q.card && q.date.startsWith(m)) L.push({ date: q.date, name: q.d.name, v: q.v, d: q.d });
  for (const c of Debt.cards(st())) { const k = c.day > c.close ? m : addMonths(m, -1), to = dueDate(k, c.close), v = Debt.spent(st(), c, Debt.add(dueDate(addMonths(k, -1), c.close), 1), to); if (v > 0) L.push({ date: dueDate(m, c.day), name: c.name, v, d: c, card: true, paid: to <= c.paidTo }); }
  for (const x of st().tx) if (x.inc && x.amt < 0 && x.date.startsWith(m)) L.push({ date: x.date, name: x.note, v: -x.amt, x, paid: true, fix: true }); for (const e of Store.bills(m + '-31')) if (e.date.startsWith(m)) L.push({ date: e.date, name: e.q.name, v: e.v, x: { cat: ITEMS[e.q.item].cat, item: e.q.item }, fix: true });
  return [...L, ...Stat.charges(m).map(q => ({ ...q, sub: true }))].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.v - a.v);
}
function debtCal() {
  const m = debtM, L = debtMonth(m), { n } = Stat.days(m), lead = new Date(m + '-01T12:00').getDay(), D = {}; for (const q of L) (D[q.date] ||= []).push(q);
  const icon = q => q.d ? evIcon({ d: q.d }) : q.b ? ic(q.b) : txIcon(q.x), left = L.filter(q => !q.paid), S = debtDay ? D[debtDay] || [] : [];
  return `<div class="card" id="dcal"><div class="mon"><button class="round" data-mv="-1" aria-label="${$t`上個月`}" ${debtMove(-1) ? '' : 'disabled'}>${I.prev}</button><b>${$t`${+m.slice(0, 4) === new Date().getFullYear() ? moName(+m.slice(5)) : ymName(m)}哪幾天要扣錢`}</b><button class="round" data-mv="1" aria-label="${$t`下個月`}" ${debtMove(1) ? '' : 'disabled'}>${I.next}</button></div>
  <div class="cal sc">${WEEK.map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: n }, (_, i) => { const d = `${m}-${pad(i + 1)}`, Q = D[d] || []; return `<button type="button" data-d="${d}" class="${d === today() ? 'now' : ''} ${Q.length ? Q.every(q => q.paid) ? 'has old' : 'has' : ''}" aria-pressed="${d === debtDay}" aria-label="${md(d)}${Q.length ? ' ' + Q.map(q => esc(q.name)).join(LIST) : ''}" ${Q.length ? '' : 'disabled'}><em>${i + 1}</em>${Q.length ? `<span class="q${Math.min(Q.length, 2)}">${Q.slice(0, 2).map(icon).join('')}</span>${Q.length > 2 ? `<small>+${Q.length - 2}</small>` : ''}` : ''}</button>`; }).join('')}</div>
  ${S.length ? S.map(q => `<div class="row">${icon(q)}<div><b>${esc(q.name)}</b><small class="${q.paid ? 'ok' : ''}">${q.card ? q.paid ? $t`已繳清` : $t`繳卡費` : q.paid ? $t`已扣款` : inDays(q.date)}</small></div><strong>${money(fix(q.v, st().cur))}</strong></div>`).join('') : `<p class="nt">${left.length ? $t`還有 ${left.length} 筆沒扣，共 ${money(fix(left.reduce((a, q) => a + q.v, 0), st().cur))}。` : L.length ? $t`這個月都扣完了` : $t`這個月沒有要扣的。`}${L.some(q => q.fix) ? GAP + $t`訂閱和固定支出也一起算。` : L.some(q => q.sub) ? GAP + $t`訂閱也一起算。` : ''}</p>`}</div>`;
}
function allPage() {
  const s = st(), Q = Debt.loans(s).map(seeDebt), on = Q.filter(q => !q.done).sort((a, b) => a.date < b.date ? -1 : 1), off = Q.filter(q => q.done), C = Debt.cards(s).map(c => Debt.card(s, c)), ty = `<div class="d-ty">${[['loan', 'home', $t`貸款`], ['inst', 'gadget', $t`分期`], ['card', 'card', $t`信用卡`]].map(([k, i, n]) => `<button type="button" data-new="${k}">${art(i)}${n}</button>`).join('')}</div>`; debtM ||= ym(new Date());
  if (!on.length && !C.length && !off.length) return `<div class="ttl"><h2>${$t`要還的錢`}</h2></div><div class="card none">${art('debt')}<p class="sub">${$t`把貸款、分期和信用卡放進來，扣款日我會自動記帳，也會提醒你哪天要繳。`}</p></div>${ty}`;
  const left = fix(on.reduce((a, q) => a + q.left, 0), s.cur), tot = on.reduce((a, q) => a + q.R.reduce((z, r) => z + r.v, 0), 0), owed = Debt.owed(s), next = Debt.due(s, today(), dayAdd(today(), 62))[0], end = on.reduce((a, q) => q.last > a ? q.last : a, '');
  return `<div class="ttl"><h2>${$t`要還的錢`}</h2><button class="pill" id="dadd">${$t`＋ 新增`}</button></div><div id="dty" hidden>${ty}</div>
  <div class="card hero cl">${on.length ? band($t`貸款和分期還要還`, money(left), $t`預計 ${ymName(end)}全部還清`) : band($t`刷卡還沒繳`, money(owed), $t`繳款日前會提醒你`)}<div>${three([...(on.length ? [[$t`每月要還`, money(Debt.monthly(s))], [$t`已經還了`, Math.floor((tot - left) / tot * 100) + '%']] : [[$t`信用卡`, $t`${C.length} 張`]]), [$t`下一筆`, next ? md(next.date) : '—']])}</div></div>
  ${on.length ? stairs(on) : ''}
  ${on.map(q => `<button type="button" class="card d-it" data-open="${q.d.id}">${art(q.d.t)}<b>${esc(q.d.name)}</b><strong>${money(q.next.v)}</strong><small>${$t`${md(q.date)} 扣第 ${q.d.paid + 1} 期`}</small><small>${$t`還有 ${q.L.length} 期`}</small><u style="--k:${q.d.c};--w:${q.pct}%"></u></button>`).join('')}
  ${C.map(q => `<button type="button" class="card d-it" data-open="${q.c.id}">${art('card')}<b>${esc(q.c.name)}</b><strong class="${q.late ? 'no' : ''}">${money(q.amt)}</strong><small>${q.bill > 0 ? $t`${md(q.date)} 前要繳` : $t`${md(q.now.to)} 結帳`}</small><small>${q.bill > 0 ? inDays(q.date) : $t`這期刷的`}</small><u style="--k:#8982ec;--w:${cyclePct(q)}%"></u></button>`).join('')}
  ${debtCal()}${off.length ? `<h3 class="st">${$t`已經還清`}</h3>${off.map(q => `<button type="button" class="card d-it off" data-open="${q.d.id}">${art(q.d.t)}<b>${esc(q.d.name)}</b><strong class="ok">✓</strong><small>${$t`一共還了 ${money(fix(q.R.slice(0, q.d.paid).reduce((a, r) => a + r.v, 0), s.cur))}`}</small><small></small></button>`).join('')}` : ''}`;
}
const cyclePct = q => { const a = q.bill > 0 ? q.last : q.now, n = dayDiff(a.from, a.due); return Math.max(3, Math.min(100, dayDiff(a.from, today()) / n * 100)); };
function wireAll(b, all) {
  if ($('#dadd')) $('#dadd').onclick = () => { const t = $('#dty'); t.hidden = !t.hidden; $('#dadd').textContent = t.hidden ? $t`＋ 新增` : $t`收起`; if (!t.hidden) b.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); };
  const redo = () => { const c = $('#dcal'); c.outerHTML = debtCal(); wireAll(b, all); };
  b.querySelectorAll('#dcal [data-mv]').forEach(z => z.onclick = () => { debtM = debtMove(+z.dataset.mv) || debtM; debtDay = ''; redo(); }); b.querySelectorAll('#dcal [data-d]').forEach(z => z.onclick = () => { debtDay = debtDay === z.dataset.d ? '' : z.dataset.d; redo(); });
}

/* ---------- 貸款和分期 ---------- */
const PATH = 'M36 262C120 275 288 275 302 248S232 226 172 222 138 196 190 192 294 194 290 168 236 160 212 151 212 122 234 118 250 104 252 90';
const walkS = '<path transform="translate(0 -.8) scale(.99 1.07)" d="M-16 1.500c0-5.500 2.600-9 7.200-9.600C-7.200-11.900-3.900-14 0-14s7.200 2.100 8.800 5.900C13.400-7.500 16-4 16 1.500 16 8 9.500 11.500 0 11.500S-16 8-16 1.500z" fill="#fffdf9"/><ellipse cx="-5" cy="-.5" rx="1.700" ry="2.400" fill="#2d3860"/><ellipse cx="5" cy="-.5" rx="1.700" ry="2.400" fill="#2d3860"/><path d="M-2 3q2 1.800 4 0" fill="none" stroke="#2d3860" stroke-width="1.200" stroke-linecap="round"/><ellipse cx="-9" cy="4" rx="2.600" ry="1.600" fill="#ffb9b0"/><ellipse cx="9" cy="4" rx="2.600" ry="1.600" fill="#ffb9b0"/>';
// 麻糬走在山路上，太陽跟著越升越高；走到山頂就還清
function trail(q) {
  const y = 118 - q.pct * .75, hill = 'M0 300V262C60 250 96 226 134 196S208 96 250 84c12-3 20 6 30 24s42 70 70 88V300z';
  return `<div class="d-tr"><svg viewBox="0 0 350 300" role="img" aria-label="${$t`已經走了 ${Math.floor(q.pct)}%`}"><defs><linearGradient id="tg"><stop stop-color="#ffd35e"/><stop offset="1" stop-color="#ff7f57"/></linearGradient></defs><g class="d-sun"><circle cx="262" cy="${y}" r="40" fill="#fff" opacity=".4"/><circle cx="262" cy="${y}" r="29" fill="#ffb648"/><circle cx="262" cy="${y}" r="29" fill="url(#grain)"/></g>
  <path d="M0 196C50 160 92 170 136 190S250 150 350 176V300H0z" style="fill:var(--h2)"/><path d="${hill}" style="fill:var(--h1)"/><path d="${hill}" fill="url(#grain)"/><path id="tp" d="${PATH}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="9" stroke-linecap="round"/><path id="tq" d="${PATH}" pathLength="100" fill="none" stroke="url(#tg)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${q.pct} 200" ${q.pct ? '' : 'opacity="0"'}/><g id="tm"></g><g id="ts">${walkS}</g></svg>
  <div><small>${q.done ? $t`${esc(q.d.name)}還清了！` : $t`${esc(q.d.name)}還要還`}</small><strong>${money(q.left)}</strong><p>${$t`走到第 ${q.d.paid} 期，共 ${q.n} 期`}</p></div></div>`;
}
function walk(q, anim) {
  const p = $('#tp'), L = p.getTotalLength(), at = t => p.getPointAtLength(L * t), goal = q.pct / 100, top = at(1);
  $('#tm').innerHTML = [.25, .5, .75].map(t => { const a = at(t), on = t <= goal; return `<circle cx="${a.x}" cy="${a.y}" r="7" fill="${on ? '#f0653f' : '#fff'}" stroke="${on ? '#fff' : '#8982ec'}" stroke-width="2.500"/>${Math.abs(t - goal) < .05 ? '' : T(a.x, a.y + (t === .25 ? -13 : 22), t * 100 + '%', 'middle')}`; }).join('') + `<path d="M${top.x} ${top.y}v-24" stroke="#33406b" stroke-width="2.200" stroke-linecap="round"/><path d="M${top.x} ${top.y - 24}l15 5.500l-15 5.500z" fill="#f0653f"/>`;
  const put = t => { const a = at(t); $('#ts')?.setAttribute('transform', `translate(${a.x.toFixed(1)} ${(a.y - 17 + (anim && t < goal ? Math.sin(t * 90) * 1.5 : 0)).toFixed(1)}) scale(1.15)`); $('#tq')?.setAttribute('stroke-dasharray', `${t * 100} 200`); };
  if (!anim || calm || document.hidden || !goal) return put(goal); const t0 = performance.now(), ms = 500 + goal * 1100; put(0); const go_ = n => { if (!$('#ts')) return; const k = Math.min(1, (n - t0) / ms); put(goal * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(go_); }; requestAnimationFrame(go_);
}
const stamps = q => { const k = q.d.t; return `<div class="card"><div class="hd" style="margin:0"><h3>${q.done ? $t`${q.n} 格都集滿了！` : $t`集滿 ${q.n} 格就還清`}</h3><b class="d-n">${q.d.paid}${SLASH}${q.n}</b></div><div class="d-sp" style="--k:${q.d.c}">${q.R.map((r, i) => i < q.d.paid ? `<span class="y" style="--i:${i}">${art(k)}</span>` : i === q.d.paid && !q.done ? `<span class="nx">${i + 1}<small>${md(q.date)}</small></span>` : `<span>${i + 1}</span>`).join('')}</div>${q.done ? '' : `<p class="nt">${$t`到扣款日會自動記帳，蓋上新的一格。`}</p>`}</div>`; };
function splitChart(q) { // 每一期裡本金和利息各多少
  if (!(q.int > 0) || q.n < 3) return ''; const X = i => 10 + i / (q.n - 1) * 300, mx = Math.max(...q.R.map(r => r.v)), Y = v => 100 - v / mx * 80, line = q.R.map((r, i) => `${X(i).toFixed(1)} ${Y(r.it).toFixed(1)}`).join('L'), x = X(Math.min(q.d.paid, q.n - 1)), nx = q.next;
  return `<div class="card"><h3>${$t`每一期的錢去了哪`}</h3><svg class="ch d-st" viewBox="0 0 320 122" aria-hidden="true"><rect x="10" y="20" width="300" height="80" rx="8" fill="#1f9e8f"/><rect x="10" y="20" width="300" height="80" rx="8" fill="url(#grain)"/><path d="M10 100L${line}L310 100Z" fill="#f0653f" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>${q.done ? '' : `<path d="M${x} 13V100" stroke="#2d3860" stroke-width="2" stroke-dasharray="1 4" stroke-linecap="round"/>${T(Math.max(22, Math.min(298, x)), 9, $t`現在`, 'middle', 'class="on"')}`}${T(10, 118, $t`第 ${1} 期`)}${T(310, 118, $t`第 ${q.n} 期`, 'end')}</svg>${legend([['#1f9e8f', $t`還本金`], ['#f0653f', $t`利息`]])}<p class="nt">${nx ? $t`下一期 ${money(nx.v)} 裡，利息 <b>${money(nx.it)}</b>。` + GAP : ''}${$t`整筆的利息共 <b>${money(q.int)}</b>。`}</p></div>`;
}
const moreStep = q => { const v = q.d.pay / 10, p = 10 ** Math.floor(Math.log10(v)); return fix([1, 2, 5, 10].map(k => k * p).reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a), st().cur) || 1; };
const moreText = (q, v) => { const r = Debt.more(q.d, st().cur, v); return { r, n: r.n0 - r.n, html: `<div class="d-cp"><span>${$t`照現在`}</span><u style="--k:#c9c6f6;--w:100%"></u><b>${$t`${r.n0} 個月`}</b><span>${$t`多還`}</span><u style="--k:#f0653f;--w:${r.n / r.n0 * 100}%"></u><b>${$t`${r.n} 個月`}</b></div><p class="nt">${r.n < r.n0 ? $t`早 <b>${r.n0 - r.n} 個月</b>還清，少付 <b>${money(r.save)}</b> 利息。` : $t`少付 <b>${money(r.save)}</b> 利息。`}${GAP}${$t`提前還款可能有手續費，請先問銀行。`}</p>` }; };
function moreCard(q) { if (q.done || q.d.kind !== 'loan' || q.L.length < 4 || !(q.d.rate > 0)) return ''; const s = moreStep(q); debtMore ||= s * 2; return `<div class="card" id="dmore"><h3>${$t`每月多還 <span id="dmv">${money(debtMore)}</span> 會怎樣`}</h3><input type="range" min="${s}" max="${s * 10}" step="${s}" value="${debtMore}" style="--p:${(debtMore - s) / (s * 9) * 100}%" aria-label="${$t`每月多還多少`}"><div id="dmt">${moreText(q, debtMore).html}</div></div>`; }
function loanPage(d) {
  const q = seeDebt(d), c = st().cur, stamp_ = d.kind === 'inst' && q.n <= 36, info = three([[d.kind === 'inst' ? $t`每期` : $t`每月`, money(q.next?.v || d.pay)], q.done ? [$t`利息`, money(q.int)] : [$t`還清`, ymShort(q.last)], q.done ? [$t`總共`, money(fix(q.R.slice(0, d.paid).reduce((a, r) => a + r.v, 0), c))] : [$t`下次扣款`, md(q.date)]]), from = payName(d);
  return `<div class="card hero cl">${stamp_ ? band(q.done ? $t`${esc(d.name)}還清了！` : $t`${esc(d.name)}還要還`, money(q.left), q.done ? ymName(d.end || q.last) : $t`${ymName(q.last)}還清`) : trail(q)}<div>${info}${from ? `<p class="nt" style="text-align:center;margin:0 0 4px">${$t`從「${esc(from)}」扣`}</p>` : ''}</div></div><div class="dbar"><button type="button" class="ink" id="ded">${$t`修改`}</button>${q.done ? '' : `<button type="button" class="ink" id="dpay">${$t`提前還清了`}</button>`}<button type="button" class="no" id="ddel">${I.bin}${$t`刪除`}</button></div>${stamp_ ? stamps(q) : ''}${splitChart(q)}${moreCard(q)}`;
}
function wireLoan(b, d, all, anim) {
  const q = seeDebt(d); if ($('#tp')) walk(q, anim);
  const r = $('#dmore input'); if (r) r.oninput = () => { debtMore = +r.value; r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'); $('#dmv').textContent = money(debtMore); $('#dmt').innerHTML = moreText(q, debtMore).html; };
  $('#ded').onclick = () => { newDebt({ ...d }); };
  if ($('#dpay')) $('#dpay').onclick = () => sheet(`<h2>${$t`提前還清了？`}</h2><p class="sub">${$t`我會記一筆還款，之後就不再扣。金額不同可以直接改。`}</p><form>${amtRow('dz', $t`還了多少`, q.base, st().cur)}<p class="err" role="alert"></p><button class="cta">${$t`記好`}</button></form>`, { init(s) { const hint = wireAmt('dz'); hint(); s.querySelector('form').onsubmit = e => { e.preventDefault(); const v = num($('#dz').value); if (!(v > 0)) return s.querySelector('.err').textContent = $t`請輸入金額。`; const undo = snapshot(); st().tx.push({ id: uid(), date: today(), amt: -inBase(v, $('#dzc').value), cat: 'debt', item: 'debt', note: d.name, debt: d.id, ...(findWal(d.wal) && { wal: d.wal }) }); d.end = ym(new Date()); Store.save(); shut(); renderDebt(true); Mascot.setFace('happy', 2600); burst(); toast($t`${d.name}還清了！`, undo); }; } });
  $('#ddel').onclick = () => { const undo = snapshot(); st().debts = st().debts.filter(z => z.id !== d.id); Store.save(); debtPage = 'all'; renderDebt(true); toast($t`已刪除，記過的帳還在`, undo); };
}

/* ---------- 信用卡 ---------- */
const LOOK = [['#8f88ee', '#b99bf0', '#ffb49a', '#a9a2f3', '#a6d3e6'], ['#7fc9cf', '#a8dcd3', '#ffe0a8', '#6fbfb4', '#c6e9d8'], ['#ff9d86', '#ffb98f', '#ffe2a6', '#f58ba0', '#ffc2b4']];
const face = (c, i = c.look || 0) => { const [a, b, e, h1, h2] = LOOK[i]; return `<div class="d-cc" style="--a:${a};--m:${b};--z:${e}"><svg viewBox="0 0 350 196" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><circle cx="276" cy="82" r="42" fill="#fff" opacity=".3"/><circle cx="276" cy="82" r="30" fill="#ffc55e"/><path d="M0 138C60 108 120 122 190 134S300 128 350 108V196H0z" fill="${h1}"/><path d="M0 160C80 134 150 148 220 160S310 160 350 146V196H0z" fill="${h2}"/><path d="M0 0H350V196H0z" fill="url(#grain)"/></svg><b>${esc(c.name)}</b><i></i></div>`; };
function timeline(q) { // 起算、今天、結帳、繳款
  const a = q.now, n = dayDiff(a.from, a.due), P = d => Math.max(0, Math.min(100, dayDiff(a.from, d) / n * 100)), t = P(today()), c = P(a.to), at = Math.min(c, !ZH ? 54 : 100 - c < 24 ? 70 : 100), up = t > 46, near = !up && at - t < (ZH ? 20 : 28); // 「今天」太靠近就改放上面那排
  return `<div class="d-tl"><em style="left:0;top:0">${$t`${md(a.from)} 起算`}</em><div><s style="left:${c}%"></s><u style="width:${t}%"></u></div><span style="left:${c}%;--k:#8982ec"></span><span style="left:100%;--k:#f0653f"></span><span style="left:${t}%;--k:#ffb648"></span>${near ? '' : `<em class="m ${up ? 'up' : ''}" style="left:${Math.min(94, Math.max(6, t))}%"><b>${$t`今天`}</b></em>`}<em class="m" style="left:${at}%"><b>${md(a.to)}</b> ${$t`結帳`}</em><em class="r"><b>${md(a.due)}</b> ${$t`繳款`}</em></div>`;
}
function cardPage(c) {
  const s = st(), q = Debt.card(s, c), G = {}, X = s.tx.filter(x => x.card === c.id && x.date >= q.now.from && x.date <= today()); for (const x of X) G[x.cat] = (G[x.cat] || 0) - x.amt; const K = Object.keys(G).filter(k => G[k] > 0).sort((a, b) => G[b] - G[a]), F = s.lends.filter(l => l.card === c.id && l.date >= q.now.from && l.date <= today()), fv_ = F.reduce((a, l) => a + l.amt, 0); // F：幫別人先刷的
  const B = Array.from({ length: 6 }, (_, i) => { const m = addMonths(q.last.m, i - 5), to = dueDate(m, c.close); return { m, v: Math.max(0, Debt.spent(s, c, Debt.add(dueDate(addMonths(m, -1), c.close), 1), to)), paid: to <= c.paidTo }; }), mx = Math.max(...B.map(b => b.v));
  return `<div>${Debt.cards(s).length > 1 ? '<div class="d-sk"></div>' : ''}${face(c)}</div>
  <div class="dbar"><button type="button" class="ink" id="ded">${$t`修改`}</button><button type="button" class="no" id="ddel">${I.bin}${$t`刪除`}</button></div>
  ${q.bill > 0 ? `<div class="card d-due ${q.late ? 'late' : ''}"><div><small>${q.late ? $t`過了繳款日，還沒標記已繳` : $t`${md(q.last.due)} 前要繳`}</small><strong>${money(q.bill)}</strong></div>${c.auto ? `<span>${$t`到時自動扣`}</span>` : `<button class="pill" id="dpaid">${$t`已經繳了`}</button>`}</div>` : ''}
  <div class="card"><h3>${$t`這期刷了 ${money(q.cur)}`}</h3>${timeline(q)}${K.length || F.length ? `<div class="d-sg">${K.map(k => `<u style="flex:${G[k]};--k:${CATS[k].c}"></u>`).join('')}${fv_ ? `<u style="flex:${fv_};--k:#2d3860"></u>` : ''}</div>${legend([...K.map(k => [CATS[k].c, `${CATS[k].n} ${money(fix(G[k], s.cur))}`]), ...(fv_ ? [['#2d3860', `${$t`幫別人先付`} ${money(fix(fv_, s.cur))}`]] : [])])}` : `<p class="nt">${$t`記帳時選這張卡，刷的錢就會算進來。`}</p>`}${X.length + F.length ? `<details><summary>${$t`看這期的 ${X.length + F.length} 筆`}</summary>${[...X, ...F].reverse().sort(byDate).map(x => anyRow(x)).join('')}</details>` : ''}</div>
  ${mx > 0 ? `<div class="card"><h3>${$t`過去幾期帳單`}</h3><div class="d-bl">${B.map((b, i) => `<div><b>${b.v ? short(b.v) : ''}</b><u style="--h:${b.v ? Math.max(4, b.v / mx * 78) : 2}px;--k:${i === 5 ? '#8982ec' : '#c9c6f6'}"></u>${moName(+b.m.slice(5))}</div>`).join('')}</div>${q.bill > 0 ? '' : `<p class="nt">${$t`上一期的帳單已經繳清。`}</p>`}</div>` : ''}
  <div class="d-no">${art('card')}<span>${$t`刷卡那天就算支出，繳卡費時不會再算一次。`}</span></div>`;
}
const payCard = c => { const undo = snapshot(), q = Debt.card(st(), c); c.paidTo = q.last.to; Store.save(); return [undo, q.bill]; };
function wireCard(b, c) {
  wireTx(b); if ($('#dpaid')) $('#dpaid').onclick = () => { const [undo, v] = payCard(c); renderDebt(); Mascot.setFace('happy', 2000); burst(); toast($t`${money(v)} 繳清了`, undo); };
  $('#ded').onclick = () => newDebt({ ...c }); $('#ddel').onclick = () => { const undo = snapshot(); Store.dropCard(c.id); debtPage = 'all'; renderDebt(true); toast($t`已刪除，記過的帳還在`, undo); };
}

/* ---------- 新增和修改 ---------- */
const dRow = (id, label, attrs) => `<label class="d-f"><span>${label}</span><input id="${id}" autocomplete="off" ${attrs}></label>`;
function editPage() {
  const o = debtDraft, k = o.kind, tw = k === 'loan' ? LOANS : BUYS.map(t => [t, ITEMS[t].n]); if (k !== 'card') { o.t = tw.some(z => z[0] === o.t) || o.id ? o.t : tw[0][0]; o.date ||= o.first ? dueDate(addMonths(o.first, o.paid), o.day) : dueDate(addMonths(ym(new Date()), 1), +today().slice(8)); }
  const kinds = [['loan', 'home', $t`貸款`], ['inst', 'gadget', $t`分期`], ['card', 'card', $t`信用卡`]], from = payOpts(true), val = v => v ? esc(String(v)) : '';
  return `<div class="ttl"><h2>${o.id ? $t`修改「${esc(o.name)}」` : $t`新增要還的錢`}</h2></div>${o.id ? '' : `<div class="d-ty">${kinds.map(([q, i, n]) => `<button type="button" data-k="${q}" aria-pressed="${q === k}">${art(i)}${n}</button>`).join('')}</div>`}<form id="df">
  ${k === 'card' ? `<div id="dface">${face({ name: o.name || $t`信用卡` }, o.look || 0)}</div><div class="card"><div class="d-lk" role="group" aria-label="${$t`卡面`}">${LOOK.map((q, i) => `<button type="button" data-look="${i}" aria-label="${$t`卡面 ${i + 1}`}" aria-pressed="${i === (o.look || 0)}" style="background:linear-gradient(135deg,${q[0]},${q[2]})"></button>`).join('')}</div>${dRow('dm', $t`名稱`, `maxlength="24" placeholder="${$t`信用卡`}" value="${esc(o.name || '')}"`)}${dRow('dcl', $t`每月幾號結帳`, `inputmode="numeric" placeholder="5" value="${val(o.close)}"`)}${dRow('ddy', $t`每月幾號繳款`, `inputmode="numeric" placeholder="22" value="${val(o.day)}"`)}<label class="chk"><input type="checkbox" id="dau" ${o.auto ? 'checked' : ''}><span>${$t`銀行會自動扣繳`}<small>${$t`沒勾的話，繳完要回來按「已經繳了」`}</small></span></label></div>`
  : `<div class="card"><div class="picks one d-pk">${tw.map(([t, n]) => `<button type="button" data-t="${t}" class="${t === o.t ? 'on' : ''}">${n}</button>`).join('')}</div>${dRow('dm', $t`名稱`, `maxlength="24" placeholder="${esc(autoName(o))}" value="${esc(o.name || '')}"`)}${dRow('dt', k === 'loan' ? $t`借了多少` : $t`總金額`, `inputmode="decimal" placeholder="0" value="${val(o.total)}"`)}${dRow('dn', $t`分幾期`, `inputmode="numeric" placeholder="${k === 'loan' ? 60 : 12}" value="${val(o.n)}"`)}${k === 'loan' ? dRow('dr', $t`年利率 %`, `inputmode="decimal" placeholder="0" value="${val(o.rate)}"`) : ''}${dRow('dp', $t`已經繳了幾期`, `inputmode="numeric" placeholder="0" value="${val(o.paid)}"`)}${dRow('dd', $t`下次扣款日`, `type="date" value="${o.date}"`)}${dRow('dy', $t`每期多少`, `inputmode="decimal" placeholder="${$t`自動算`}" value="${val(o.own_ || o.id ? o.pay : '')}"`)}${from.length ? `<label class="d-f"><span>${$t`從哪裡扣`}</span>${paySel('dc', from, o)}</label>` : ''}</div><div id="dpv"></div>`}
  <p class="err" role="alert"></p><button class="cta">${o.id ? $t`儲存` : $t`加入`}</button></form>`;
}
const autoName = o => o.kind === 'loan' ? (LOANS.find(q => q[0] === o.t) || LOANS[4])[1] : $t`${ITEMS[o.t]?.n || ''}分期`;
const whole01 = (v, a, b) => { const n = num(v); return Number.isInteger(n) && n >= a && n <= b ? n : NaN; };
// 把表單讀成一筆資料；有問題就回傳要顯示的話
function readDebt(o) {
  const c = st().cur, v = id => $('#' + id)?.value.trim() || '';
  if (o.kind === 'card') { const close = whole01(v('dcl'), 1, 31), day = whole01(v('ddy'), 1, 31); if (!close) return $t`請填結帳日，1 到 31。`; if (!day) return $t`請填繳款日，1 到 31。`; if (day === close) return $t`結帳日和繳款日不能是同一天。`; return { kind: 'card', name: v('dm') || $t`信用卡`, close, day, auto: $('#dau').checked, look: o.look || 0 }; }
  const n = whole01(v('dn'), 1, 600), own = num(v('dy')), rate = v('dr') ? num(v('dr')) : 0, paid = v('dp') ? whole01(v('dp'), 0, 599) : 0; let total = num(v('dt')); if (!(total > 0) && o.kind === 'inst' && own > 0 && n) total = own * n; total = fix(total, c);
  if (!(total > 0)) return o.kind === 'loan' ? $t`請填借了多少。` : $t`請填總金額，或每期多少。`; if (!n) return $t`請填分幾期，1 到 600。`; if (!(rate >= 0 && rate <= 100)) return $t`年利率請填 0 到 100。`; if (!(paid >= 0 && paid < n)) return $t`已經繳的期數要比總期數少。`; const d = v('dd'); if (!d) return $t`請選下次扣款日。`; if (d <= today() && !(o.id && d === o.date)) return $t`下次扣款日要選明天或之後。`;
  const pay = own > 0 ? fix(own, c) : Debt.calc(total, n, rate, c); if (pay <= total * rate / 1200) return $t`每期的錢比利息還少，這樣還不完。`;
  const q = { kind: o.kind, t: o.t, name: v('dm') || autoName(o), total, n, rate, pay, first: addMonths(d.slice(0, 7), -paid), day: +d.slice(8), paid, c: o.c || DC.find(z => !st().debts.some(x => x.c === z && !x.end)) || DC[st().debts.length % DC.length], ...payOf(v('dc')) }; if (Debt.rows(q, c).length <= paid) return $t`照這個金額早就還清了，請再看一下期數。`; return q;
}
function wireEdit(b) {
  const o = debtDraft, keep = () => { const v = id => $('#' + id)?.value.trim(); Object.assign(o, { name: v('dm') ?? o.name, total: num(v('dt')) || o.total, n: num(v('dn')) || o.n, rate: num(v('dr')) || o.rate, paid: num(v('dp')) || o.paid, date: v('dd') || o.date, close: num(v('dcl')) || o.close, day: num(v('ddy')) || o.day, ...($('#dc') && payOf(v('dc'))) }); if (num(v('dy')) > 0) { o.pay = num(v('dy')); o.own_ = true; } if ($('#dau')) o.auto = $('#dau').checked; };
  b.querySelectorAll('[data-k]').forEach(z => z.onclick = () => { if (z.dataset.k === o.kind) return; keep(); o.kind = z.dataset.k; delete o.t; renderDebt(); });
  b.querySelectorAll('[data-t]').forEach(z => z.onclick = () => { o.t = z.dataset.t; b.querySelectorAll('[data-t]').forEach(y => y.classList.toggle('on', y === z)); $('#dm').placeholder = autoName(o); show(); Mascot.poke(); });
  b.querySelectorAll('[data-look]').forEach(z => z.onclick = () => { o.look = +z.dataset.look; b.querySelectorAll('[data-look]').forEach(y => y.ariaPressed = y === z); show(); });
  const show = () => { b.querySelector('.err').textContent = ''; if (o.kind === 'card') return $('#dface').innerHTML = face({ name: $('#dm').value.trim() || $t`信用卡` }, o.look || 0); const q = readDebt(o), p = $('#dpv'); if (typeof q === 'string') return p.innerHTML = ''; const s = seeDebt(q), last = s.R.at(-1).v; if (!num($('#dy').value)) $('#dy').placeholder = $t`約 ${cash(q.pay)}`;
    p.innerHTML = `<div class="card hero cl">${band(q.kind === 'inst' ? $t`每期` : $t`每月`, cash(q.pay), $t`${ymName(s.last)}還清`)}<div>${three([[$t`還要還`, cash(s.left)], [$t`還有幾期`, $t`${s.L.length} 期`], [$t`利息一共`, cash(s.int)]])}${Math.abs(last - q.pay) > q.pay * .2 ? `<p class="nt" style="text-align:center;margin:0">${$t`最後一期是 ${cash(last)}`}</p>` : ''}</div></div>`; };
  b.querySelectorAll('input,select').forEach(z => z.addEventListener('input', show)); if (o.kind !== 'card') show();
  $('#df').noValidate = true; $('#df').onsubmit = e => { e.preventDefault(); const q = readDebt(o), er = b.querySelector('.err'); if (typeof q === 'string') { er.textContent = q; er.scrollIntoView({ block: 'nearest' }); return Mascot.poke(); } document.activeElement?.blur?.(); const undo = snapshot(); let d = o.id && findDebt(o.id);
    if (d) { delete d.card; delete d.wal; Object.assign(d, q); if (d.kind !== 'card') d.end = null; } else { d = { id: uid(), ...q, end: null }; if (d.kind === 'card') d.paidTo = Debt.add(Debt.cyc(d, today()).from, -1); st().debts.push(d); }
    if (o.last) { for (const x of st().tx) if (x.id === o.last) x.card = d.id; } Store.sync(); Store.save(); debtPage = d.id; renderDebt(true); Mascot.setFace('happy', 2000); toast(o.id ? $t`已更新` : $t`已加入 ${d.name}`, undo); };
}

/* ---------- 首頁、分析 ---------- */
const nextDue = (n = 7) => Debt.due(st(), today(), dayAdd(today(), n)).find(q => !(q.card && (q.open || q.d.auto && q.late))) || null;
function duePill() { // 首頁提醒：示範資料 > 快到期或過期的 > 該備份了 > 7 天內的下一筆
  const e = $('#due'), tip = (k, a, b, f) => { e.hidden = false; e.className = 'b tip'; e.innerHTML = `${art(k)}<span><b>${a}</b><small>${b}</small></span>${I.next}`; e.onclick = f; }; e.className = 'b';
  if (st().demo) return tip('pay', $t`現在看到的是示範資料`, $t`點這裡，開始記你自己的帳`, startSheet);
  const late = Debt.cards(st()).map(c => Debt.card(st(), c)).find(q => q.late && !q.c.auto), q = late ? { d: late.c, v: late.bill, date: late.last.due, card: true } : nextDue(); if (needBackup() && !(q && dayDiff(today(), q.date) <= 2)) return tip('insure', st().backup ? $t`${dayDiff(st().backup, today())} 天沒備份了` : $t`還沒備份過`, $t`點一下存一份，換手機也能還原`, backup); e.hidden = !q; if (!q) return;
  e.innerHTML = `${art(dKey(q.d))}<span><b>${esc(q.d.name)}</b><small>${late ? $t`過了繳款日，繳了嗎？` : dueSay(q)}</small></span><strong>${money(q.v)}</strong>`; e.onclick = () => openDebt(q.d.id);
}
function loadCard() { // 收入有多少要先拿去還
  const s = st(), D = Debt.loans(s).map(seeDebt).filter(q => !q.done).sort((a, b) => b.next.v - a.next.v), P = Stat.plan(), inc = P?.inc || 0, v = Debt.monthly(s); if (!D.length || !(inc > 0)) return ''; const p = v / inc * 100, left = fix(inc - v, s.cur);
  return `<button type="button" class="card d-ld" data-debts><h3>${$t`收入有多少要先拿去還`}</h3><span class="d-sg">${D.map(q => `<u style="flex:${q.next.v};--k:${q.d.c}"></u>`).join('')}${left > 0 ? `<u style="flex:${left};--k:#f7ebe2"></u>` : ''}</span><span class="hd"><b>${p < 1 ? '<1' : Math.round(p)}%</b><span>${left > 0 ? $t`剩 ${money(left)} 可以安排` : $t`比收入還多`}</span></span>${legend(D.map(q => [q.d.c, esc(q.d.name)]))}</button>`;
}

/* ---------- 聊天 ---------- */
// per 分幾期、each 每期多少、loan 貸款的說法、left 在問還剩多少、swipe 用卡付的、bill 在問卡費、pay 繳卡費
const DEBT_RE = {
  zh: { per: /(?<n>\d+)\s*期/, each: /每\s*(?:期|個?月)\s*(?:付|繳|還|扣|是)?\s*(?<v>\d+(?:\.\d+)?)/, loan: /貸/, left: /剩|還要|還欠|欠|幾期|還完|還清|繳完|多久|還多少/, swipe: /用?(?:刷卡|信用卡)(?!費)|刷的/, bill: /卡費|信用卡.*(?:多少|何時|什麼時候|哪天|欠|帳單)|刷了多少|卡.*帳單|帳單.*卡/, pay: /卡費|繳卡|卡.*繳/, ask: /多少|幾|何時|什麼|哪|[?？嗎呢]/ },
  en: { per: /(?<n>\d+)\s*(?:monthly\s+)?(?:installments?|instalments?|payments)\b|over\s+(?<n2>\d+)\s*months/, each: /(?<v>\d+(?:\.\d+)?)\s*(?:a|per|each|\/)\s*(?:month|mo\b|installment|instalment|payment)|\b(?:each|monthly)\s*(?:payment)?\s*(?:of|is)?\s*\$?(?<v2>\d+(?:\.\d+)?)|(?<v3>\d+(?:\.\d+)?)\s*each|(?:installments?|instalments?|payments) of\s*\$?(?<v4>\d+(?:\.\d+)?)/, loan: /\bloans?\b|mortgage/, left: /\bleft\b|\bowe\b|remain|pay(?:ing)? off|paid off|how (?:long|many)|still/, swipe: /\b(?:on|with|by)\s+(?:my\s+)?(?:credit\s+)?card\b|\bcredit card\b(?! bill)/, bill: /\bcard\b.*(?:bill|owe|due|balance|statement)|(?:bill|owe|due|balance|statement|how much).*\bcard\b/, pay: /card (?:bill|payment)|paid.*card/, ask: /how|when|what|which|\?/ },
  ja: { per: /(?<n>\d+)\s*回(?:払|分割|ローン)|分割\D{0,4}(?<n2>\d+)\s*回/, each: /(?:毎月|月々|1回|毎回)\s*(?:に|は)?\s*(?<v>\d+(?:\.\d+)?)/, loan: /ローン|奨学金/, left: /残|あと|完済|終わ|いつまで/, swipe: /(?:カード|クレカ)(?:で|払い)|クレジットカード(?!の?(?:請求|支払))/, bill: /(?:カード|クレカ).*(?:請求|支払い?|引き落とし|いくら|いつ)/, pay: /カード代|カードの?(?:請求|支払|引き落とし)/, ask: /いくら|いつ|何|どれ|[?？]/ },
  ko: { per: /(?<n>\d+)\s*개월\s*할부|할부\s*(?<n2>\d+)\s*(?:개월|회)/, each: /(?:매달|매월|월|회당|한 ?달에)\s*(?<v>\d+(?:\.\d+)?)/, loan: /대출/, left: /남|언제.*(?:끝|갚)|완납|얼마나 더|갚아야/, swipe: /카드로|신용카드(?!\s*(?:청구|대금|값))/, bill: /카드.*(?:청구|결제일|대금|얼마|언제|명세)/, pay: /카드\s*(?:값|대금|청구)/, ask: /얼마|언제|몇|무엇|뭐|\?/ },
  es: { per: /(?<n>\d+)\s*(?:cuotas|plazos|mensualidades)/, each: /(?<v>\d+(?:\.\d+)?)\s*(?:€|\$|euros)?\s*(?:al mes|por cuota|cada (?:mes|cuota|uno|una))|(?:cuotas?|plazos?|mensualidades) de\s*(?<v2>\d+(?:\.\d+)?)/, loan: /prestamo|hipoteca|financiaci/, left: /queda|falta|debo|pendiente|cuando (?:termin|acab|pag)/, swipe: /con (?:la )?tarjeta|tarjeta de credito/, bill: /tarjeta.*(?:cuant|cuando|factura|debo|venc|recibo)|(?:cuant|cuando|factura|debo|recibo).*tarjeta/, pay: /(?:pag|factura|recibo).*tarjeta/, ask: /cuant|cuando|que |cual|\?/ },
};
const debtRe = raw => DEBT_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || DEBT_RE.en;
const debtText = raw => (s => LANG === 'es' ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s)(Brain.nx(debtRe(raw) === DEBT_RE.zh ? Brain.spoken(raw) : raw)).replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
// 決定一句話是不是在講還款；只看字，不改資料，可以單獨測試
function debtThink(raw) {
  const L = debtRe(raw), t = debtText(raw), ask = L.ask.test(t), s = st(), on = Debt.loans(s).filter(d => !seeDebt(d).done), C = Debt.cards(s), low = n => debtText(n), has = Q => [...Q].sort((a, b) => b.name.length - a.name.length).find(d => d.name && t.includes(low(d.name)));
  const per = t.match(L.per); if (per && !ask) { const n = +(per.groups.n || per.groups.n2), e = t.match(L.each), v = e && +(e.groups.v || e.groups.v2 || e.groups.v3 || e.groups.v4), rest = t.replace(e?.[0] || '\0', ' ').replace(per[0], ' ').replace(e ? new RegExp(`\\b${n}\\b`) : '\0', ' '), m = [...rest.matchAll(/\d+(?:\.\d+)?/g)].map(q => +q[0]).at(-1); if (n > 1 && n <= 600 && (v || m)) { const loan = L.loan.test(t), i = !loan && BUYS.find(k => ITEMS[k].re?.test(t)); const nm = !loan && raw.match(/^\s*([\u4e00-\u9fff]{1,6}?)分/)?.[1]; return { do: 'new', o: { ...(nm && { name: $t`${nm}分期` }), kind: loan ? 'loan' : 'inst', t: loan ? (LOANS.find(q => t.includes(low(q[1]))) || LOANS[4])[0] : i || 'shop', n, total: m || (loan ? 0 : v * n), ...(v && { pay: v, own_: true }) } }; } }
  const d = has(on), c = has(C) || C[0], o = parse(raw); if (d && !o.amt && (L.left.test(t) || ask && !/花/.test(t) || low(d.name) === t.trim())) return { do: 'left', d }; if (!o.amt && on.length && L.loan.test(t) && L.left.test(t)) return { do: 'left' };
  if (C.length && !o.amt && L.bill.test(t)) return { do: 'bill', c }; if (o.intent === 'log' && o.amt > 0) { if (C.length && L.pay.test(t)) return { do: 'paid', c, o }; if (d && o.cat === 'debt') return { do: 'auto', d, o }; }
  return null;
}
// 說「刷卡」就記在卡上，備註裡不留這幾個字
function swiped(o) { const C = Debt.cards(st()), L = debtRe(o.raw || ''), t = debtText(o.raw || ''), c = C.find(c => t.includes(debtText(c.name))) || (L.swipe.test(t) ? C.find(c => c.id === st().tx.filter(x => x.card).at(-1)?.card) || C[0] : null); if (!c || o.cat === 'income') return paidBy(o); if (o.note) o.note = o.note.replace(new RegExp(L.swipe.source, 'i'), ' ').replace(c.name, ' ').replace(/(?:カード|クレカ)$/, ' ').replace(/\s+/g, ' ').trim(); return { card: c.id }; }
async function debtTalk(g) {
  if (g.do === 'new') { await bot($t`好，${g.o.n} 期。確認一下金額和扣款日。`); return newDebt(g.o); }
  if (g.do === 'left') { const Q = (g.d ? [g.d] : Debt.loans(st())).map(seeDebt).filter(q => !q.done), left = fix(Q.reduce((a, q) => a + q.left, 0), st().cur), end = Q.reduce((a, q) => q.last > a ? q.last : a, ''); await bot(g.d ? $t`${g.d.name}還有 ${Q[0].L.length} 期，共 ${money(left)}，${ymName(end)}還清。` : $t`還有 ${Q.length} 筆在還，共 ${money(left)}，${ymName(end)}全部還清。`);
    const c = add(el('div', 'card ask', Q.map(q => `<button type="button" class="d-it" data-id="${q.d.id}">${art(q.d.t)}<b>${esc(q.d.name)}</b><strong>${money(q.next.v)}</strong><small>${$t`${md(q.date)} 扣第 ${q.d.paid + 1} 期`}</small><small>${$t`還有 ${q.L.length} 期`}</small><u style="--k:${q.d.c};--w:${q.pct}%"></u></button>`).join(''))); c.querySelectorAll('[data-id]').forEach(z => z.onclick = () => openDebt(z.dataset.id)); return chips([[$t`看全部要還的`, () => openDebt('all')], $t`接下來要付什麼？`]); }
  if (g.do === 'bill') { const q = Debt.card(st(), g.c); await bot(q.bill > 0 ? $t`${g.c.name}要繳 ${money(q.bill)}，${md(q.last.due)} 前繳。這期又刷了 ${money(q.cur)}。` : $t`${g.c.name}這期刷了 ${money(q.cur)}，${md(q.now.to)} 結帳，${md(q.now.due)} 繳款。`); return chips([[$t`看這張卡`, () => openDebt(g.c.id)], ...(q.bill > 0 && !g.c.auto ? [[$t`已經繳了`, () => debtTalk({ do: 'paid', c: g.c })]] : []), $t`今天還能花多少？`]); }
  if (g.do === 'paid') { const q = Debt.card(st(), g.c); if (!(q.bill > 0)) { await bot($t`${g.c.name}現在沒有要繳的帳單。刷卡那天就算支出了，繳卡費不用再記。`); return chips([[$t`看這張卡`, () => openDebt(g.c.id)], ...(g.o ? [[$t`還是記一筆`, () => reply(g.o)]] : [])]); } const [undo, v] = payCard(g.c); refresh(); Mascot.setFace('happy', 1800); await bot($t`${money(v)} 標記為繳清。刷卡那天就算支出了，所以不會再記一筆。`); return chips([[$t`復原`, () => { undo(); bot($t`好，改回來了。`); }], ...(g.o ? [[$t`還是記一筆`, () => reply(g.o)]] : []), [$t`看這張卡`, () => openDebt(g.c.id)]]); }
  await bot($t`${g.d.name}每月 ${g.d.day} 號會自動記，不用再記一次。`); return chips([[$t`看${g.d.name}`, () => openDebt(g.d.id)], [$t`還是記一筆`, () => reply(g.o)]]);
}
