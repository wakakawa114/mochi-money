// 帳戶和轉帳：現金、悠遊卡、另一個銀行。資料和餘額在 store.js（wals、moves），這裡是清單、表單和聊天
// [預設名稱, 圖示, 顏色, 圖示下面的短名]
const WALT = { cash: [$t`現金`, 'wcash', '#37bba2'], pass: [$t`悠遊卡`, 'wpass', '#57a8ee', $t`悠遊卡@@短`], bank: [$t`另一個銀行`, 'wbank', '#8982ec', $t`銀行`], epay: [$t`行動支付`, 'wepay', '#ff8bb6', $t`行動支付@@短`], save: [$t`儲蓄`, 'pocket', '#e8aa47'] };
const isSave = id => findWal(id)?.t === 'save'; // 先放著的
const MAIN = { c: '#ff985d' }, mainName = t => t && t !== 'bank' ? WALT[t][0] : $t`銀行存款`, findWal = id => st().wals.find(w => w.id === id), findMove = id => st().moves.find(m => m.id === id);
const walName = id => findWal(id)?.name || st().main || mainName(st().mainT), walT = id => id ? findWal(id)?.t : st().mainT || 'bank', walIcon = id => (WALT[walT(id)] || WALT.bank)[1], walColor = id => WALT[findWal(id)?.t]?.[2] || MAIN.c;
const walTile = id => `<span class="tile" style="--k:${walColor(id)}">${art(walIcon(id))}</span>`, walIds = () => ['', ...st().wals.map(w => w.id)];
// 一筆帳從哪裡付：card 是信用卡，wal 是帳戶，都沒有就是主要帳戶
const payOpts = out => [...(out ? Debt.cards(st()) : []), ...st().wals], payName = x => x.card && findDebt(x.card)?.name || x.wal && findWal(x.wal)?.name || '';
const payOf = id => ({ card: Debt.cards(st()).some(c => c.id === id) ? id : undefined, wal: findWal(id) ? id : undefined }), payPick = o => o.card ? { card: o.card } : o.wal ? { wal: o.wal } : {};
const paySel = (id, L, v) => `<select id="${id}"><option value="">${esc(walName(''))}</option>${L.map(c => `<option value="${c.id}" ${c.id === (v?.card || v?.wal) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;

/* ---------- 轉帳 ---------- */
const moveTo = m => m.card ? findDebt(m.card)?.name || '' : walName(m.to), moveKind = m => { if (m.card) return $t`繳卡費`; const t = walT(m.to); return t === 'save' ? $t`存起來` : t === 'cash' ? $t`領現金` : ['pass', 'epay'].includes(t) ? $t`儲值` : $t`轉帳`; };
// at：從哪個帳戶的角度看，錢出去是負的、進來是正的；不給就只寫金額
const moveRow = (m, day = true, at) => `<button class="row" data-${m.card ? 'cp' : 'mo'}="${m.id}"><span class="tile" style="--k:#8982ec">${art(m.card ? 'card' : 'xfer')}</span><div><b>${esc(walName(m.from))} → ${esc(moveTo(m))}</b><small>${day === false ? '' : (day === 'n' ? dayName(m.date) : md(m.date)) + DOT}${moveKind(m)}</small></div><strong style="${at === m.to ? 'color:var(--green)' : ''}">${at === undefined ? '' : at === m.to ? '+' : '−'}${money(m.amt)}</strong></button>`;
function addMove(o) { const m = { id: uid(), date: today(), ...o }; st().moves.push(m); Store.save(); return m; }
// 繳過的卡費：換成從別的帳戶扣（選主要帳戶就不用留這筆）
function cardPaySheet(m) {
  sheet(`<h2 style="--c:var(--blue)">${$t`繳卡費`}<em>${money(m.amt)}</em></h2><p class="sub">${esc(moveTo(m))}${DOT}${md(m.date)}</p><form><label class="f">${$t`從哪裡扣`}${paySel('cpw', st().wals, { wal: m.from })}</label><button class="cta">${$t`儲存`}</button><button type="button" class="cta lite" id="cpc">${$t`看這張卡`}</button></form>`, { init(b) {
    $('#cpc').onclick = () => { const id = m.card; shut(); openDebt(id); };
    b.querySelector('form').onsubmit = e => { e.preventDefault(); const undo = snapshot(), w = $('#cpw').value; if (w) findMove(m.id).from = w; else Store.delMove(m.id); Store.save(); shut(); refresh(); toast($t`已更新`, undo); }; } });
}
function moveSheet(m = {}) {
  if (!st().wals.length) return walEdit(null, { move: m });
  const edit = !!m.id, last = st().moves.filter(q => !q.card).at(-1), ids = walIds(); let v = m.amt ? String(m.amt) : '', date = m.date || today(), from = m.from ?? (last && ids.includes(last.from) ? last.from : ''), to = m.to ?? (last && ids.includes(last.to) ? last.to : ids[1]); if (from === to) from = ids.find(k => k !== to);
  const now = Object.fromEntries(ids.map(k => [k, Store.wal(k) + (edit && m.date <= today() ? (k === m.from ? m.amt : 0) - (k === m.to ? m.amt : 0) : 0)]));
  const ez = easy(), xsB = `<button type="button" class="same" id="xs">${$t`對調`}</button>`;
  sheet(`<form id="tf" class="tk mv ${ez ? 'ezm' : ''}"><h2 class="vh">${edit ? $t`修改這筆轉帳` : $t`轉帳`}</h2>${edit ? `<h3>${$t`轉帳`}</h3>` : segHtml()}
  ${(ez ? easyTk : tkHtml)(`<div class="amt ${after(st().cur) ? 'aft' : ''}"><label class="cur"><span>${symbol(st().cur)}</span></label><output id="xa" aria-label="${$t`金額`}"></output></div>`, `<p class="sub hint" id="xh"></p>${ez ? '' : xsB}`, ez ? '' : [tkCell('d', $t`日期`), `<span><small>${$t`從`}</small><b id="xfr"></b></span>`, `<span><small>${$t`到`}</small><b id="xto"></b></span>`])}
  <div id="xbox"><div id="xls">${['from', 'to'].map(w => `<div class="wls" role="group" aria-label="${w === 'from' ? $t`從哪裡轉出` : $t`轉到哪裡`}"><em>${w === 'from' ? $t`從` : $t`到`}</em><div>${ids.map(k => `<button type="button" data-w="${w}" data-id="${k}">${walTile(k)}<span><b>${esc(walName(k))}</b><small></small></span></button>`).join('')}${edit ? '' : `<button type="button" class="ad" data-ad aria-label="${$t`新增帳戶`}">${I.plus}</button>`}</div></div>`).join('')}</div>
  ${tkDays(date)}</div>
  ${ez ? easyRow('', 0, xsB.replace('class="same"', '')) : ''}${padHtml(edit)}${edit ? delBtn('xx', $t`刪除這一筆`) : ''}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); const out = $('#xa'), hint = $('#xh');
    const show = pop => { padShow(out, v, pop); hint.classList.remove('bad'); hint.textContent = v.includes('+') ? `= ${cash(total(v))}` : $t`只是換地方放，不算收支`; if (!ez) { $('#xfr').textContent = walName(from); $('#xto').textContent = walName(to); } const a = date <= today() ? total(v) || 0 : 0;
      b.querySelectorAll('[data-w]').forEach(z => { const k = z.dataset.id, on = k === (z.dataset.w === 'from' ? from : to); z.setAttribute('aria-pressed', on); const n = fix(now[k] + (on && a ? z.dataset.w === 'from' ? -a : a : 0), st().cur), s = z.querySelector('small'); s.textContent = (on && a ? '→ ' : '') + money(n); s.classList.toggle('no', on && n < 0); }); };
    const pick = (w, k) => { if (w === 'from') { if (k === to) to = from; from = k; } else { if (k === from) from = to; to = k; } show(); Mascot.poke(); };
    b.querySelectorAll('[data-w]').forEach(z => z.onclick = () => pick(z.dataset.w, z.dataset.id)); b.querySelectorAll('[data-ad]').forEach(z => z.onclick = () => walEdit(null, { move: { amt: total(v) || undefined, date } }));
    $('#xs').onclick = () => { [from, to] = [to, from]; show(); Mascot.poke(); }; segWire(b, () => ({ amt: total(v) || undefined, date }));
    tkFace('xfer', $t`轉帳`); const open = tkWire(b); tkDate(b, () => date, d => { date = d; show(); open(''); });
    padWire(b, () => v, (n, pop) => { v = n; show(pop); }); show(); requestAnimationFrame(() => b.querySelectorAll('.wls>div').forEach(r => { const on = r.querySelector('[aria-pressed=true]'); if (on && on.offsetLeft + on.offsetWidth > r.clientWidth) r.scrollLeft = on.offsetLeft - 60; }));
    $('#tf').onsubmit = e => { e.preventDefault(); const amt = fix(total(v) || 0, st().cur); if (!(amt > 0)) { hint.textContent = $t`先按金額`; hint.classList.add('bad'); return Mascot.poke(); } const undo = snapshot(), o = { date, from, to, amt };
      if (edit) Object.assign(findMove(m.id), o); else addMove(o); Store.save(); shut(); FX.play('ok'); Mascot.setFace('happy', 1800); burst(); toast(edit ? $t`已更新` : $t`${walName(to)}現在有 ${money(Store.wal(to))}`, undo); };
    if ($('#xx')) $('#xx').onclick = () => { const undo = snapshot(); Store.delMove(m.id); shut(); toast($t`已刪除`, undo); };
  } });
}

/* ---------- 帳戶 ---------- */
const wireWal = b => { b.querySelectorAll('[data-wal]').forEach(z => z.onclick = () => walPage(z.dataset.wal)); if ($('#wmv')) $('#wmv').onclick = () => moveSheet(); if ($('#wad')) $('#wad').onclick = () => walEdit(null); };
const walRow = (k, v) => `<button class="row" data-wal="${k}">${walTile(k)}<div><b>${esc(walName(k))}</b>${k ? '' : `<small>${$t`沒選帳戶的都算這裡`}</small>`}</div><strong class="${v < 0 ? 'no' : ''}">${money(v)}</strong>${I.next}</button>`; // 總覽的「錢在哪裡」用
/* ---------- 可花用：錢包、卡片和收據 ---------- */
// 每種帳戶的卡面花紋，畫在右半邊，不搶字
const WPAT = {
  bank: '<circle cx="292" cy="16" r="58"/><circle cx="292" cy="16" r="38"/><circle cx="222" cy="78" r="34"/>',
  cash: '<g fill="none" stroke="url(#g-br)" stroke-width="5"><ellipse cx="262" cy="34" rx="62" ry="26"/><ellipse cx="262" cy="34" rx="46" ry="38"/><ellipse cx="262" cy="34" rx="26" ry="48"/></g><circle cx="262" cy="34" r="13"/>',
  pass: '<g fill="none" stroke="url(#g-br)" stroke-width="10" stroke-linecap="round"><path d="M214 66C240 60 250 8 330 2"/><path d="M238 84C262 76 276 34 334 26"/><path d="M190 48C216 42 222 -6 300 -12"/></g>',
  epay: '<path d="M206 8h14v14h-14zM228 8h14v14h-14zM250 30h14v14h-14zM206 30h14v14h-14zM272 8h14v14h-14zM294 30h14v14h-14zM228 52h14v14h-14zM272 52h14v14h-14zM294 8h14v14h-14zM250 74h14v14h-14z"/>',
  save: '<g><ellipse cx="282" cy="58" rx="30" ry="9"/><ellipse cx="282" cy="44" rx="30" ry="9"/><ellipse cx="282" cy="30" rx="30" ry="9"/><ellipse cx="222" cy="58" rx="24" ry="8"/><ellipse cx="222" cy="45" rx="24" ry="8"/></g>',
};
const walSpent = id => { const m = ym(new Date()), t = today(); return -Stat.add(st().tx.filter(x => x.amt < 0 && x.date.startsWith(m) && x.date <= t && (id ? x.wal === id : !x.wal && !x.card))); };
function walCard(k, i) {
  const v = Store.wal(k), s = Math.abs(walSpent(k)), many = st().wals.length > 5; return `<button type="button" class="wv-c" data-wal="${k}" style="--k:${walColor(k)};--i:${i}"><svg class="wv-p" fill="url(#g-br)" viewBox="0 0 320 112" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${WPAT[walT(k)] || WPAT.bank}</svg>${art(walIcon(k))}<b>${esc(walName(k))}</b><strong class="${v < 0 ? 'no' : ''}">${money(v)}</strong>${many ? '' : `<small>${isSave(k) ? $t`先放著的` : s ? $t`這個月花 ${money(s)}` : k ? $t`這個月還沒用` : $t`沒選帳戶的都算這裡`}</small>`}</button>`;
}
function walPurse(all, anim) {
  const L = walIds(), one = L.length < 2, m = addMonths(ym(new Date()), -1), d = Stat.first() <= m ? fix(all - L.reduce((a, k) => a + walAt(k, m), 0), st().cur) : 0;
  return `<div class="wv${anim ? ' anim' : ''}${L.length > 6 ? ' many' : ''}"><i class="wv-b"></i>${L.map(walCard).join('')}<div class="wv-f"><i class="wv-k">${SUN(27)}</i>${one ? '' : `<p><span>${$t`所有帳戶加起來`}</span><b>${money(all)}</b></p>`}${d ? `<small>${d > 0 ? $t`比上個月底多 ${money(d)}` : $t`比上個月底少 ${money(-d)}`}</small>` : ''}<div>${one ? '' : `<button type="button" id="wmv">${$t`轉帳`}</button>`}<button type="button" id="wad">${one ? $t`＋ 把現金、悠遊卡分開記` : $t`＋ 新增帳戶`}</button></div></div></div>`;
}
// 收據：從所有帳戶一路減到可花用，沒有要扣的就不寫。[圖示, 名稱, 說明, 金額, 點了去哪裡]
function walSlip(all) {
  const s = st(), names = L => [...new Set(L)].map(esc).join(LIST), sv = Store.aside(), p = Store.pendingSubs(), pd = Debt.pending(s), po = Store.pendingOuts(), r = Store.hold(), lt = Store.lent();
  const L = [[sv, 'pocket', $t`先放著的`, names(s.wals.filter(w => w.t === 'save').map(w => w.name)), ''], ...Debt.cards(s).map(c => Debt.card(s, c)).filter(q => q.owed).map(q => [q.owed, 'card', q.c.name, $t`刷卡還沒繳` + (q.owed > 0 ? DOT + md(q.date) : ''), 'd:' + q.c.id]), [p, 'sub', $t`這個月還沒扣的訂閱`, names(Store.pending().map(b => b.name)), 'subs'], [Store.pendingDebts(), 'debt', $t`這個月還沒扣的還款`, names(pd.map(q => q.d.name)), 'd:all'], [po, 'rent', $t`還沒扣的固定支出`, names(Store.bills(ym(new Date()) + '-31').map(e => nameText(repTx(e.q)))), ''], [r, 'pocket', $t`存錢計畫`, sv > 0 ? $t`還沒存進儲蓄帳戶的部分` : $t`已經預留的部分`, '']].filter(q => q[0]);
  const row = ([v, k, t, n, go]) => `<${go ? `button type="button" data-wgo="${go}"` : 'div'} class="wv-r">${art(k)}<b>${esc(t)}</b><strong${v > 0 ? ' class="no"' : ''}>${money(-v)}</strong><i>${go ? I.next : ''}</i>${n ? `<small>${n}</small>` : ''}</${go ? 'button' : 'div'}>`, v = Store.spendable();
  return `<div class="wv-w"><div class="wv-s"><h3>${$t`可花用怎麼算`}</h3><svg class="wv-m" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="34" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="38" cy="38" r="29" fill="none" stroke="currentColor" stroke-width="1.200" stroke-dasharray="2 3"/><g transform="translate(38 31)" fill="none" stroke="currentColor" stroke-width="2"><path d="M-16 1.500c0-5.500 2.600-9 7.200-9.600C-7.200-11.900-3.900-14 0-14s7.200 2.100 8.800 5.900C13.400-7.500 16-4 16 1.500 16 8 9.500 11.500 0 11.500S-16 8-16 1.500z"/><path d="M-4 -1.500v3M4 -1.500v3" stroke-linecap="round" stroke-width="2.800"/></g><text x="38" y="58" text-anchor="middle">${md(today())}</text></svg><div class="wv-r">${art('pay')}<b>${s.wals.length ? $t`所有帳戶加起來` : $t`帳戶餘額`}</b><strong>${money(all)}</strong><i></i><small>${lt ? $t`別人還沒還的 ${money(lt)} 先不算` : $t`起始餘額加上所有收支`}</small></div>${L.map(row).join('')}${bigOn || body.classList.contains('xr') ? lately((lt > 0 && innerHeight < 780 ? 3 : 4) - L.length) : ''}<p class="wv-t"><span>${$t`可花用`}</span><b class="${v < 0 ? 'no' : ''}">${money(v)}</b></p></div></div>`;
}
function balSheet() {
  const all = fix(Store.balance() + Debt.owed(st()), st().cur), lt = Store.lent(), q = Stat.plan(), per = q ? q.now + q.vt : 0, v = Store.spendable();
  sheet(`<h2 class="wv-h${v < 0 ? ' low' : ''}">${$t`可花用`}<em>${money(v)}</em></h2>${q ? `<button type="button" class="wv-d" id="bq">${per > 0 ? ring(Math.max(0, q.now) / per) : ''}<span>${$t`今天還能花 <b>${money(whole(Math.max(0, q.now)))}</b>`}</span>${I.next}</button>` : ''}${walPurse(all, stage !== 'sheet')}${walSlip(all)}${lt > 0 ? `<button type="button" class="wv-n" id="blt">${art('split')}<span><b>${$t`別人欠你的`}</b><small>${$t`還回來就會加回可花用`}</small></span><strong>${money(lt)}</strong>${I.next}</button>` : ''}`, { init(b) {
    sheetAgain = balSheet; wireWal(b); wireTx(b); const e = b.querySelector('.wv-h em'); e.classList.toggle('lng', e.scrollWidth > e.clientWidth);
    // 點卡片：先從錢包抽出來一點再打開
    b.querySelectorAll('.wv-c').forEach(c => { const go = c.onclick; c.onclick = () => { if (calm) return go(); if (c.dataset.up) return; c.dataset.up = 1; c.animate([{}, { transform: 'translateY(-26px)' }], { duration: 170, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' }).onfinish = () => stage === 'sheet' && c.isConnected && go(); }; });
    b.querySelectorAll('[data-wgo]').forEach(z => z.onclick = () => z.dataset.wgo === 'subs' ? subsSheet() : openDebt(z.dataset.wgo.slice(2)));
    if ($('#blt')) $('#blt').onclick = lendSheet; if ($('#bq')) $('#bq').onclick = () => { shut(); statView = 'do'; openStats('health'); };
  } });
}
function walPage(id) {
  if (id && !findWal(id)) return balSheet(); const own = id ? x => x.wal === id : x => !x.wal && !x.card, L = [...st().moves.filter(m => m.from === id || m.to === id && !m.card), ...lendRows(id), ...st().tx.filter(own)].sort(byDate), v = Store.wal(id);
  sheet(`<h2 style="--c:var(--blue)">${esc(walName(id))}<em>${money(v)}</em></h2>${isSave(id) ? `<p class="sub">${$t`先放著的，不算進可花用`}</p>` : !id && st().wals.length ? `<p class="sub">${$t`沒選帳戶的都算這裡`}</p>` : ''}<div class="picks pmid"><button type="button" id="wt">${$t`轉帳`}</button><button type="button" id="we">${$t`改名稱或金額`}</button><button type="button" id="wb">${$t`所有帳戶`}</button></div>${PIN}<div id="wl" style="margin-top:8px">${L.slice(0, 40).map(x => 'l' in x ? lendMove(x) : 'from' in x ? moveRow(x, true, id) : txRow(x)).join('') || `<p class="sub">${$t`還沒有進出。記帳時選「${esc(walName(id))}」就會從這裡扣。`}</p>`}${L.length > 40 ? `<p class="sub">${$t`只顯示最近 40 筆。`}</p>` : ''}</div>`, { init(b) {
    sheetAgain = () => walPage(id); wireTx(b); $('#wt').onclick = () => moveSheet(id ? ['cash', 'pass', 'epay', 'save'].includes(findWal(id).t) ? { from: '', to: id } : { from: id, to: '' } : { from: '' }); $('#we').onclick = () => walEdit(id ? findWal(id) : MAIN); $('#wb').onclick = balSheet; } });
}

// pre.move：加好之後接著轉帳；pre.t、pre.done：聊天裡缺哪一種、加好要做什麼
function walEdit(w, pre = {}) {
  const main = w === MAIN, id = main ? '' : w?.id, had = w ? Store.wal(id) : 0, K = Object.keys(WALT).filter(k => !main || k !== 'save'), used = new Set([walT(''), ...st().wals.map(q => q.t)]); let t = main ? walT('') : w?.t || pre.t || K.find(k => !used.has(k)) || 'bank', apart = true;
  sheet(`${pre.move ? segHtml() : ''}<h2>${main ? esc(walName('')) : w ? esc(w.name) : pre.move && !st().wals.length ? `${$t`先加一個帳戶，`}<em>${$t`才有地方可以轉。`}</em>` : $t`新增帳戶`}</h2>${main ? `<p class="sub">${$t`平常收支用的錢。記帳沒選帳戶的，都算在這裡。`}</p>` : ''}<form>
  ${`<div class="picks one gen wgen" role="group" aria-label="${$t`是哪一種`}">${K.map(k => `<button type="button" data-k="${k}">${art(WALT[k][1])}<small>${WALT[k][3] || WALT[k][0]}</small></button>`).join('')}</div>`}${main ? '' : '<p class="sub" id="wk"></p>'}
  <div class="two">${field('wn', $t`名稱`, `maxlength="24" autocomplete="off" value="${w ? esc(walName(id)) : ''}"`)}${field('wa', $t`現在有多少`, `inputmode="decimal" autocomplete="off" placeholder="0" value="${w ? dec(had) : ''}"`)}</div>
  ${w ? '' : `<div class="picks" id="wf" role="group" aria-label="${$t`這些錢從哪來`}"><button type="button" data-ap="1" class="on">${$t`從${esc(walName(''))}分出來`}</button><button type="button" data-ap="">${$t`是另外的錢`}</button></div>`}<p class="sub" id="wh"></p>
  <p class="err" role="alert"></p><button class="cta">${w ? $t`儲存` : $t`加入`}</button>${w && !main ? delBtn('wx', $t`刪除這個帳戶`) : ''}</form>`, { init(b) {
    if (pre.move) { $('#sheet').classList.add('tall'); segWire(b, () => ({ amt: pre.move.amt, date: pre.move.date })); b.querySelector('[data-mv]').onclick = () => st().wals.length && moveSheet(pre.move); } // 從轉帳來的：支出、收入還是切得回去
    if (!w) $('#sheet').classList.add('tall');
    const amt = () => { const s = $('#wa').value.trim(); return s ? fix(num(s), st().cur) : w ? had : 0; };
    const show = () => { b.querySelectorAll('[data-k]').forEach(z => z.classList.toggle('on', z.dataset.k === t)); b.querySelectorAll('[data-ap]').forEach(z => z.classList.toggle('on', !!z.dataset.ap === apart)); $('#wn').placeholder = main ? mainName(t) : WALT[t][0]; if (!main) { $('#wk').textContent = t === 'save' ? $t`先放著不動的錢，像定存、股票。不算進可花用。` : $t`平常拿來花的，算進可花用。`; } const a = amt() || 0, d = fix(a - had, st().cur);
      $('#wh').textContent = w ? d ? d > 0 ? $t`全部的錢會多 ${money(d)}，不會多記一筆帳。` : $t`全部的錢會少 ${money(-d)}，不會多記一筆帳。` : $t`餘額對不上時，直接改成實際的數字。` : apart ? $t`${walName('')}會變成 ${money(fix(Store.wal('') - a, st().cur))}，全部的錢不變。` : $t`全部的錢會多 ${money(a)}，不算收入。`; };
    b.querySelectorAll('[data-k]').forEach(z => z.onclick = () => { t = z.dataset.k; show(); Mascot.poke(); }); b.querySelectorAll('[data-ap]').forEach(z => z.onclick = () => { apart = !!z.dataset.ap; show(); }); $('#wa').oninput = show; show();
    b.querySelector('form').noValidate = true; b.querySelector('form').onsubmit = e => { e.preventDefault(); const a = amt(), err = q => b.querySelector('.err').textContent = q; if (!isFinite(a)) return err($t`金額只能填數字。`); const s = st(), name = $('#wn').value.trim() || (main ? mainName(t) : WALT[t][0]); if (name && walIds().some(k => k !== id && walName(k) === name)) return err($t`已經有「${name}」了，換個名字。`);
      const undo = snapshot(), d = fix(a - had, s.cur); if (main) { s.main = name === mainName(t) ? '' : name; s.mainT = t === 'bank' ? '' : t; s.opening = fix(s.opening + d, s.cur); } else if (w) { const q = findWal(id); if (q.name !== name) delete q.own; Object.assign(q, { name, t, open: fix(q.open + d, s.cur) }); s.opening = fix(s.opening + d, s.cur); }
      else { w = { id: uid(), name, t, open: a }; s.wals.push(w); if (!apart) s.opening = fix(s.opening + a, s.cur); Store.save(); if (pre.done) { shut(); return pre.done(w.id); } if (pre.move) return moveSheet({ ...pre.move, from: '', to: w.id }); balSheet(); return toast($t`已加入 ${name}`, () => { undo(); balSheet(); }); }
      Store.save(); walPage(id); toast($t`已儲存`, () => { undo(); walPage(id); }); };
    if ($('#wx')) $('#wx').onclick = () => { const undo = snapshot(); Store.dropWal(id); balSheet(); toast($t`已刪除，錢和紀錄併回${walName('')}`, () => { undo(); balSheet(); }); };
  } });
}

// 開始記自己的帳：錢放在哪裡，可以複選。第一個平常花的當主要帳戶，都沒選就是銀行存款；金額不填也能開始
function whereSheet({ keep, undo }) {
  const K = ['bank', ...Object.keys(WALT).filter(k => k !== 'bank')], on = new Set(['bank']), val = {}; let cur = st().cur;
  sheet(`<h2>${$t`你的錢放在哪裡？`}<em>${$t`可以選好幾個。`}</em></h2><form id="hf" novalidate><div class="picks one gen wgen" role="group" aria-label="${$t`是哪一種`}">${K.map(k => `<button type="button" data-k="${k}">${art(WALT[k][1])}<small>${WALT[k][3] || WALT[k][0]}</small></button>`).join('')}</div><div id="hr"></div>
  <div class="hsum"><span>${$t`一共`}</span><label class="cur"><span></span><select id="hc" aria-label="${$t`幣別`}">${curOptions(cur)}</select></label><b></b></div><p class="sub" id="hh">${$t`大概就好，不填也可以，之後都能改。`}</p><p class="err" role="alert"></p><button class="cta">${$t`開始記帳`}</button></form>`, { face: 'happy', init(b) {
    $('#sheet').classList.add('tall'); const L = () => K.filter(k => on.has(k)), amt = k => { const v = (val[k]?.a || '').trim(); return v ? num(v) : NaN; };
    const sum = () => { curTag(b.querySelector('.hsum .cur span'), cur); b.querySelector('.hsum b').textContent = numf(fix(L().reduce((a, k) => a + (amt(k) || 0), 0), cur)); b.querySelector('.err').textContent = ''; };
    const rows = () => { b.querySelectorAll('.wgen [data-k]').forEach(z => { z.classList.toggle('on', on.has(z.dataset.k)); z.setAttribute('aria-pressed', on.has(z.dataset.k)); });
      $('#hr').innerHTML = L().map(k => `<div class="hw"><span class="tile">${art(WALT[k][1])}</span><input data-n="${k}" maxlength="24" autocomplete="off" enterkeyhint="next" aria-label="${$t`名稱`}" placeholder="${k === 'bank' ? $t`哪一家銀行？` : esc(WALT[k][0])}" value="${esc(val[k]?.n || '')}"><input data-a="${k}" inputmode="decimal" autocomplete="off" aria-label="${$t`現在有多少`}" placeholder="0" value="${esc(val[k]?.a || '')}"></div>`).join('');
      $('#hr').querySelectorAll('input').forEach(i => i.oninput = () => { const k = i.dataset.n || i.dataset.a; (val[k] ||= {})[i.dataset.n ? 'n' : 'a'] = i.value; sum(); }); sum(); };
    b.querySelectorAll('.wgen [data-k]').forEach(z => z.onclick = () => { const k = z.dataset.k; on.has(k) ? on.size > 1 && on.delete(k) : on.add(k); Mascot.poke(); rows(); }); $('#hc').onchange = e => { cur = e.target.value; sum(); }; rows();
    $('#hf').onsubmit = e => { e.preventDefault(); const err = q => b.querySelector('.err').textContent = q, P = L(), m = P.find(k => k !== 'save') || 'bank', nm = k => (val[k]?.n || '').trim() || (k === m ? mainName(k) : WALT[k][0]);
      if (P.some(k => (val[k]?.a || '').trim() && !isFinite(amt(k)))) return err($t`金額只能填數字。`); const N = P.map(nm), dup = N.find((n, i) => N.indexOf(n) !== i); if (dup) return err($t`已經有「${dup}」了，換個名字。`);
      Store.start({ have: on.has(m) ? amt(m) : NaN, cur, keep, main: nm(m) === mainName(m) ? '' : nm(m), mainT: m, wals: P.filter(k => k !== m).map(k => ({ t: k, name: nm(k), have: amt(k) })) }); freshStart($t`準備好了！`, undo); };
  } });
}

/* ---------- 聊天 ---------- */
// top 儲值、draw 領錢、move 轉帳、from/to 帳戶名稱前面的字、fromA/toA 名稱後面的字、ask 在問餘額、spend 在問花費、list 看帳戶
const WAL_RE = {
  zh: { top: /儲值|加值|充值/, draw: /提款|提領|提錢|領錢|領現|取(?:錢|現|款)|領了?\s*\d[\d,.]*\s*(?:元|塊錢?)?\s*(?:現金|出來)?\s*$/, move: /轉|匯(?!率)|存(?:進|到|入)|存.*(?:到|進|入)|搬/, from: /(?:從|由|把|用|以|拿)\s*$/, to: /(?:到|進|給|去|入|至)\s*$/, ask: /剩|多少|餘額|還有/, spend: /花|用了|用掉/, list: /^(?:看|我的?|所有|全部)*帳戶(?:有哪些|清單)?[?？]?$/ },
  en: { top: /\btop(?:ped)?[- ]?up\b|\b(?:re)?load(?:ed)?\b|\badded?\b/, draw: /\bwithdr[ae]w(?:n|al)?\b|\batm\b|\btook out\b|\bcash(?:ed)? out\b/, move: /\btransfer(?:red)?\b|\bmoved?\b|\bdeposit(?:ed)?\b/, from: /\b(?:from|out of|with|using)(?: my| the)?\s*$/, to: /\b(?:to|into|in)(?: my| the)?\s*$/, ask: /\bhow much\b|\bbalance\b|\bleft\b/, spend: /\bspen[dt]\b|\bpaid\b/, list: /^(?:show )?(?:my )?accounts\??$/ },
  ja: { top: /チャージ|入金/, draw: /引き?出|おろし|下ろし|降ろし|出金/, move: /振替|振り替え|移し|移す|移動|入れた|預け/, fromA: /^\s*(?:から|より|で)/, toA: /^\s*(?:に|へ)/, ask: /残高|残り|残って|いくら|あと/, spend: /使[っう]|払[っう]/, list: /^(?:口座|口座一覧|口座を見せて)[?？]?$/ },
  ko: { top: /충전/, draw: /출금|인출|뽑/, move: /이체|옮|입금/, fromA: /^\s*(?:에서|(?:으로|로)(?=.*충전))/, toA: /^\s*(?:으?로|에(?!서))/, ask: /얼마|잔액|남/, spend: /썼|쓴|지출/, list: /^(?:내 )?계좌(?: 목록| 보여 ?줘)?\??$/ },
  es: { top: /\brecarg\w*/, draw: /\bsa(?:que|car|cado)\b|\bretir\w*|\bcajero\b/, move: /\btransf\w*|\btraspas\w*|\bpas(?:e|ar|ado)\b|\bmovi\b|\bmover\b|\bingres(?:e|ar)\b/, from: /\b(?:del?|desde|con)(?: la| el| mi)?\s*$/, to: /\b(?:al?|en)(?: la| el| mi)?\s*$/, ask: /cuant|saldo|queda/, spend: /\bgast/, list: /^(?:ver )?(?:mis )?cuentas\??$/ },
};
// 沒叫名字、只說「現金」「悠遊卡」也認得；MAINW 是主要帳戶的說法，轉帳時才看
const WALW = { cash: /付現(?!金)|現金|\bcash\b|현금|\befectivo\b/g, pass: /悠遊卡?|一卡通|交通卡|\b(?:transit|metro|travel|bus|oyster|octopus) card\b|suica|pasmo|icoca|スイカ|パスモ|교통카드|티머니|\btarjeta (?:de )?(?:transporte|metro|bus)\b/g }, MAINW = /存款|銀行|戶頭|帳戶|\b(?:bank|account)\b|口座|預金|통장|계좌|은행|예금|\b(?:banco|cuenta)\b/g;
const walRe = raw => WAL_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || WAL_RE.en;
const walLow = (raw, L = walRe(raw)) => { const s = raw.normalize('NFC'), z = L === WAL_RE.zh ? Brain.nx(s) : L === WAL_RE.es ? s.replace(/[À-ÿ]/g, c => c.normalize('NFD')[0]) : s, q = z.toLowerCase(); return q.length === s.length ? q : s.toLowerCase(); };
// 句子裡提到哪些帳戶、在哪個位置。main：主要帳戶也找
function walsIn(raw, main) {
  const L = walRe(raw), t = walLow(raw, L), F = [], free = (i, n) => !F.some(f => i < f.i + f.n && f.i < i + n), put = (id, i, n) => { if (free(i, n) && !/^\s*(?:回饋|返現|還元|back|캐시백)/.test(t.slice(i + n))) F.push({ id, i, n }); };
  const names = [...st().wals.map(w => [w.id, w.name]), ...(main ? [['', walName('')]] : [])].map(([id, n]) => [id, walLow(n, L)]).filter(q => q[1]).sort((a, b) => b[1].length - a[1].length);
  for (const [id, n] of names) for (let i = t.indexOf(n); i >= 0; i = t.indexOf(n, i + n.length)) if (!/^[a-z0-9]/.test(n) || !/[a-z0-9]$/.test(t.slice(0, i)) && !/^[a-z0-9]/.test(t.slice(i + n.length))) put(id, i, n.length);
  for (const k in WALW) { const w = st().wals.find(q => q.t === k); if (w) for (const m of t.matchAll(WALW[k])) put(w.id, m.index, m[0].length); } if (main) for (const m of t.matchAll(MAINW)) put('', m.index, m[0].length);
  return F.sort((a, b) => a.i - b.i);
}
const blank_ = (raw, F) => F.reduce((s, f) => s.slice(0, f.i) + ' '.repeat(f.n) + s.slice(f.i + f.n), raw.normalize('NFC'));
// 決定一句話是不是在講帳戶；只看字，不改資料，可以單獨測試
function walThink(raw) {
  const L = walRe(raw); raw = (L === WAL_RE.zh || LANG === 'ja' ? Brain.spoken(raw) : raw).normalize('NFC').trim(); const t = walLow(raw, L), W = st().wals; if (L.list.test(t)) return { do: 'list' };
  const own = walsIn(raw), top = L.top.test(t), draw = L.draw.test(t), move = L.move.test(t), cash = W.find(w => w.t === 'cash') || (st().mainT === 'cash' ? { id: '' } : null);
  if (own.length && L.ask.test(t) && !L.spend.test(t) && !/\d/.test(blank_(t, own))) return { do: 'left', id: own[0].id }; if (!top && !draw && !move || L.ask.test(t)) return null;
  const F = walsIn(raw, true), rest = blank_(raw, F), p = parse(rest), amt = p.amt > 0 ? inBase(p.amt, CUR[p.cur] ? p.cur : st().cur, true) : 0, D = Brain.dateIn(rest), a2 = D && parse(D.rest).amt, o = { amt: D && a2 > 0 ? inBase(a2, CUR[p.cur] ? p.cur : st().cur, true) : amt, date: D ? D.date : p.date };
  if (p.cat === 'income' && !own.length || many(rest)) return null;
  const side = f => { const a = t.slice(0, f.i), z = t.slice(f.i + f.n); return L.from?.test(a) || L.fromA?.test(z) ? 'from' : L.to?.test(a) || L.toA?.test(z) ? 'to' : ''; }, from = F.find(f => side(f) === 'from'), to = F.find(f => side(f) === 'to' && f !== from), else_ = F.filter(f => f !== from && f !== to);
  if (draw) { const at = [from, ...else_, to].find(f => f && f.id !== cash?.id); if (!cash) return o.amt ? { do: 'need', t: 'cash', from: at?.id || '', ...o } : null; return go_(at?.id || '', cash.id); }
  if (!own.length) return null; if (top) { const id = (own.find(f => ['pass', 'epay'].includes(findWal(f.id).t)) || to || else_.find(f => f.id) || own[0]).id; return go_((from || F.find(f => f.id !== id))?.id || '', id); }
  if (from && to) return go_(from.id, to.id); if (from) return go_(from.id, else_[0]?.id ?? ''); if (to) return go_(else_[0]?.id ?? '', to.id); return F.length > 1 ? go_(F[0].id, F[1].id) : go_('', F[0].id);
  function go_(a, b) { return a === b ? null : { do: 'move', from: a, to: b, ...o }; }
}
// 「悠遊卡 捷運 30」：從那個帳戶扣，備註裡不留帳戶的名字；拿掉名字之後重新認是什麼項目
function paidBy(o) {
  const F = walsIn(o.raw || ''); if (!F.length) return {}; const id = F[0].id;
  if (o.note) { const N = walsIn(o.note).filter(f => f.id === id); let n = o.note.normalize('NFC'); for (const f of N.reverse()) { const a = n.slice(0, f.i).replace(/(?:用|以|拿|付|刷|從|从|\b(?:paid )?(?:in|by|with|from|using|on)(?: my)?|\b(?:con|en|de)(?: la| el| mi)?)\s*$/i, ''), z = n.slice(f.i + f.n).replace(/^\s*(?:付款|支付|付的?|で(?:支払い?|払った)?|から|으로|로|에서|결제)/, ''); n = a + ' ' + z; } n = n.replace(/\s+/g, ' ').trim();
    if (N.length) { o.note = n; if (n && o.cat !== 'income') { const p = parse(n + ' 1'); if (p.cat !== 'income' && ITEMS[p.item]) { o.cat = p.cat; o.item = p.item; } } } }
  return { wal: id };
}
async function walTalk(g, raw) {
  const see = [$t`看所有帳戶`, balSheet]; if (g.do === 'list') { await bot(st().wals.length ? $t`你有 ${st().wals.length + 1} 個帳戶。` : $t`現在只有一個帳戶，可以把現金、悠遊卡分開記。`); return st().wals.length ? balSheet() : walEdit(null); }
  if (g.do === 'left') { await bot($t`${walName(g.id)}還有 ${money(Store.wal(g.id))}。`); return chips([[$t`看${walName(g.id)}的進出`, () => walPage(g.id)], see]); }
  if (g.do === 'need') { await bot($t`你還沒有「${WALT[g.t][0]}」帳戶。加了之後，領錢就不會算成支出。`); return chips([[$t`加${WALT[g.t][0]}帳戶`, () => walEdit(null, { t: g.t, done: id => walTalk({ ...g, do: 'move', to: id }) })], [$t`記成支出`, () => reply({ ...parse(raw), intent: 'log', cat: 'other', item: 'other', date: g.date })]]); }
  if (!g.amt) { await bot($t`好，要轉多少？`); return moveSheet(g); }
  const undo = snapshot(), m = addMove({ from: g.from, to: g.to, amt: g.amt, date: g.date }); refresh(); Mascot.setFace('happy', 1500); await bot($t`記好了，不算支出。${walName(g.to)}現在有 ${money(Store.wal(g.to))}。`); const c = add(el('div', 'card', moveRow(m))); wireTx(c); return chips([[$t`復原`, () => { undo(); c.style.opacity = .5; bot($t`好，改回來了。`); }], see]);
}
