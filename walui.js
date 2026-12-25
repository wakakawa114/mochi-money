// 帳戶和轉帳：現金、悠遊卡、另一個銀行。資料和餘額在 store.js（wals、moves），這裡是清單、表單和聊天
// [預設名稱, 圖示, 顏色, 圖示下面的短名]
const WALT = { cash: [$t`現金`, 'wcash', '#37bba2'], pass: [$t`悠遊卡`, 'wpass', '#57a8ee', $t`悠遊卡@@短`], bank: [$t`另一個銀行`, 'wbank', '#8982ec', $t`銀行`], epay: [$t`行動支付`, 'wepay', '#ff8bb6', $t`行動支付@@短`], save: [$t`儲蓄`, 'pocket', '#e8aa47'], inv: [$t`投資`, 'invest', '#f2735f'] };
const ASIDE = ['save', 'inv'], isInv = id => findWal(id)?.t === 'inv', payWals = () => st().wals.filter(w => w.t !== 'inv'); // 先放著的；投資不能拿來付錢
const MAIN = { t: '', c: '#ff985d', i: 'wbank' }, findWal = id => st().wals.find(w => w.id === id), findMove = id => st().moves.find(m => m.id === id);
const walName = id => findWal(id)?.name || st().main || $t`銀行存款`, walIcon = id => WALT[findWal(id)?.t]?.[1] || MAIN.i, walColor = id => WALT[findWal(id)?.t]?.[2] || MAIN.c;
const walTile = id => `<span class="tile" style="--k:${walColor(id)}">${art(walIcon(id))}</span>`, walIds = () => ['', ...st().wals.map(w => w.id)];
// 一筆帳從哪裡付：card 是信用卡，wal 是帳戶，都沒有就是主要帳戶
const payOpts = out => [...(out ? Debt.cards(st()) : []), ...payWals()], payName = x => x.card && findDebt(x.card)?.name || x.wal && findWal(x.wal)?.name || '';
const payOf = id => ({ card: Debt.cards(st()).some(c => c.id === id) ? id : undefined, wal: findWal(id) ? id : undefined }), payPick = o => o.card ? { card: o.card } : o.wal ? { wal: o.wal } : {};
const paySel = (id, L, v) => `<select id="${id}"><option value="">${esc(walName(''))}</option>${L.map(c => `<option value="${c.id}" ${c.id === (v?.card || v?.wal) ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`;

/* ---------- 轉帳 ---------- */
const moveKind = m => { const t = findWal(m.to)?.t; return t === 'inv' ? $t`買進` : isInv(m.from) ? $t`賣出` : t === 'save' ? $t`存起來` : t === 'cash' ? $t`領現金` : ['pass', 'epay'].includes(t) ? $t`儲值` : $t`轉帳`; };
// at：從哪個帳戶的角度看，錢出去是負的、進來是正的；不給就只寫金額
const moveRow = (m, day = true, at) => `<button class="row" data-mo="${m.id}"><span class="tile" style="--k:#8982ec">${art('move')}</span><div><b>${esc(walName(m.from))} → ${esc(walName(m.to))}</b><small>${day === false ? '' : (day === 'n' ? dayName(m.date) : md(m.date)) + DOT}${moveKind(m)}</small></div><strong style="${at === m.to ? 'color:var(--green)' : ''}">${at === undefined ? '' : at === m.to ? '+' : '−'}${money(m.amt)}</strong></button>`;
function addMove(o) { const m = { id: uid(), date: today(), ...o }; st().moves.push(m); Store.save(); return m; }
function moveSheet(m = {}) {
  if (!st().wals.length) return walEdit(null, { move: m });
  const edit = !!m.id, last = st().moves.at(-1), ids = walIds(); let v = m.amt ? String(m.amt) : '', date = m.date || today(), from = m.from ?? (last && ids.includes(last.from) ? last.from : ''), to = m.to ?? (last && ids.includes(last.to) ? last.to : ids[1]); if (from === to) from = ids.find(k => k !== to);
  const now = Object.fromEntries(ids.map(k => [k, Store.wal(k) + (edit && m.date <= today() ? (k === m.from ? m.amt : 0) - (k === m.to ? m.amt : 0) : 0)]));
  sheet(`<form id="tf" class="mv"><h2 class="vh">${edit ? $t`修改這筆轉帳` : $t`轉帳`}</h2>${edit ? `<h3>${$t`轉帳`}</h3>` : segHtml()}<div class="amt"><label class="cur"><span>${symbol(st().cur)}</span></label><output id="xa" aria-label="${$t`金額`}"></output></div><p class="sub hint" id="xh"></p>
  ${['from', 'to'].map(w => `<div class="wls" role="group" aria-label="${w === 'from' ? $t`從哪裡轉出` : $t`轉到哪裡`}"><em>${w === 'from' ? $t`從` : $t`到`}</em><div>${ids.map(k => `<button type="button" data-w="${w}" data-id="${k}">${walTile(k)}<span><b>${esc(walName(k))}</b><small></small></span></button>`).join('')}${edit ? '' : `<button type="button" class="ad" data-ad aria-label="${$t`新增帳戶`}">${I.plus}</button>`}</div></div>`).join('')}
  <div class="opt"><label class="when"><span></span><input id="xd" type="date" aria-label="${$t`日期`}" value="${date}"></label><button type="button" id="xy">${$t`昨天`}</button><button type="button" id="xs">${$t`對調`}</button></div>${padHtml(edit)}${edit ? delBtn('xx', $t`刪除這一筆`) : ''}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); const out = $('#xa'), hint = $('#xh');
    const show = pop => { padShow(out, v, pop); hint.classList.remove('bad'); hint.textContent = v.includes('+') ? `= ${money(total(v))}` : $t`只是換地方放，不算收支`; const a = date <= today() ? total(v) || 0 : 0;
      b.querySelectorAll('[data-w]').forEach(z => { const k = z.dataset.id, on = k === (z.dataset.w === 'from' ? from : to); z.setAttribute('aria-pressed', on); const n = fix(now[k] + (on && a ? z.dataset.w === 'from' ? -a : a : 0), st().cur), s = z.querySelector('small'); s.textContent = (on && a ? '→ ' : '') + money(n); s.classList.toggle('no', on && n < 0); }); };
    const pick = (w, k) => { if (w === 'from') { if (k === to) to = from; from = k; } else { if (k === from) from = to; to = k; } show(); Mascot.poke(); };
    b.querySelectorAll('[data-w]').forEach(z => z.onclick = () => pick(z.dataset.w, z.dataset.id)); b.querySelectorAll('[data-ad]').forEach(z => z.onclick = () => walEdit(null, { move: { amt: total(v) || undefined, date } }));
    $('#xs').onclick = () => { [from, to] = [to, from]; show(); Mascot.poke(); }; segWire(b, () => ({ amt: total(v) || undefined, date }));
    const when = () => { b.querySelector('.when span').textContent = dayName(date); $('#xy').hidden = date !== today(); }; $('#xd').onchange = () => { date = $('#xd').value || today(); $('#xd').value = date; when(); show(); }; $('#xy').onclick = () => { date = $('#xd').value = daysAgo(1); when(); show(); };
    padWire(b, () => v, (n, pop) => { v = n; show(pop); }); when(); show(); hold('move'); requestAnimationFrame(() => b.querySelectorAll('.wls>div').forEach(r => { const on = r.querySelector('[aria-pressed=true]'); if (on && on.offsetLeft + on.offsetWidth > r.clientWidth) r.scrollLeft = on.offsetLeft - 60; }));
    $('#tf').onsubmit = e => { e.preventDefault(); const amt = fix(total(v) || 0, st().cur); if (!(amt > 0)) { hint.textContent = $t`先按金額`; hint.classList.add('bad'); return Mascot.poke(); } const undo = snapshot(), o = { date, from, to, amt };
      if (edit) Object.assign(findMove(m.id), o); else addMove(o); Store.save(); shut(); Mascot.setFace('happy', 1800); burst(); toast(edit ? $t`已更新` : $t`${walName(to)}現在有 ${money(Store.wal(to))}`, undo); };
    if ($('#xx')) $('#xx').onclick = () => { const undo = snapshot(); Store.delMove(m.id); shut(); toast($t`已刪除`, undo); };
  } });
}

/* ---------- 帳戶 ---------- */
const upSay = (w, old) => { const u = w.up?.map(q => q.date).sort().at(-1); if (!u) return ''; const n = dayDiff(u, today()); return n > 30 ? $t`${n} 天沒更新` : old ? '' : $t`${md(u)} 更新`; }, gainSay = v => v > 0 ? $t`賺 ${money(v)}` : v < 0 ? $t`賠 ${money(-v)}` : $t`持平`;
const walRow = (k, v) => `<button class="row" data-wal="${k}">${walTile(k)}<div><b>${esc(walName(k))}</b>${isInv(k) ? `<small>${gainSay(Store.gains(today(), k))}${upSay(findWal(k), true) && DOT + upSay(findWal(k), true)}</small>` : k ? '' : `<small>${$t`沒選帳戶的都算這裡`}</small>`}</div><strong class="${v < 0 ? 'no' : ''}">${money(v)}</strong>${I.next}</button>`;
const walRows = () => { const L = walIds().map(k => [k, Store.wal(k)]), up = L.filter(q => q[1] > 0), put = L.filter(q => ASIDE.includes(findWal(q[0])?.t)), use = L.filter(q => !put.includes(q)), G = (t, A) => `<div class="wgh"><b>${t}</b><span>${money(fix(A.reduce((a, q) => a + q[1], 0), st().cur))}</span></div>${A.map(q => walRow(...q)).join('')}`;
  return `${up.length > 1 ? `<span class="d-sg wbar" aria-hidden="true">${up.map(([k, v]) => `<u style="flex:${v};--k:${walColor(k)}"></u>`).join('')}</span>` : ''}${put.length ? G($t`平常花的`, use) + G($t`先放著的`, put) : L.map(q => walRow(...q)).join('')}`; };
const wireWal = b => { b.querySelectorAll('[data-wal]').forEach(z => z.onclick = () => walPage(z.dataset.wal)); if ($('#wmv')) $('#wmv').onclick = () => moveSheet(); if ($('#wad')) $('#wad').onclick = () => walEdit(null); };
function walPage(id) {
  if (id && !findWal(id)) return balSheet(); const own = id ? x => x.wal === id : x => !x.wal && !x.card, inv = isInv(id), w = findWal(id), g = inv ? Store.gains(today(), id) : 0, put = fix(Store.wal(id) - g, st().cur), L = [...st().moves.filter(m => m.from === id || m.to === id), ...st().tx.filter(own), ...(w?.up || []).filter(u => u.d).map(u => ({ id: '', date: u.date, up: u.d }))].sort(byDate), v = Store.wal(id);
  sheet(`<h2 style="--c:var(--blue)">${esc(walName(id))}<em>${money(v)}</em></h2>${inv ? `<div class="wiv"><div><small>${$t`投入`}</small><b>${money(put)}</b></div><div><small>${g < 0 ? $t`賠了` : $t`賺了`}</small><b>${money(Math.abs(g))}${put > 0 && g ? ` <i>${(Math.abs(g) / put * 100).toFixed(1)}%</i>` : ''}</b></div></div><button type="button" class="cta" id="wv">${$t`更新現值`}</button><p class="sub bal">${upSay(w)}${DOT}${$t`漲跌不算收入，也不算支出`}</p>` : w?.t === 'save' ? `<p class="sub">${$t`先放著的，不算進可花用`}</p>` : ''}<div class="picks pmid"><button type="button" id="wt">${inv ? $t`買進、賣出` : $t`轉帳`}</button><button type="button" id="we">${$t`改名稱或金額`}</button><button type="button" id="wb">${$t`所有帳戶`}</button></div>${PIN}<div id="wl" style="margin-top:8px">${L.slice(0, 40).map(x => 'up' in x ? `<div class="row"><span class="tile" style="--k:#f2735f">${art('invest')}</span><div><b>${$t`更新現值`}</b><small>${md(x.date)}</small></div><strong>${x.up > 0 ? '+' : '−'}${money(Math.abs(x.up))}</strong></div>` : 'from' in x ? moveRow(x, true, id) : txRow(x)).join('') || `<p class="sub">${$t`還沒有進出。記帳時選「${esc(walName(id))}」就會從這裡扣。`}</p>`}${L.length > 40 ? `<p class="sub">${$t`只顯示最近 40 筆。`}</p>` : ''}</div>`, { init(b) {
    sheetAgain = () => walPage(id); wireTx(b); $('#wt').onclick = () => moveSheet(id ? ['cash', 'pass', 'epay', 'save', 'inv'].includes(findWal(id).t) ? { from: '', to: id } : { from: id, to: '' } : { from: '' }); $('#we').onclick = () => walEdit(id ? findWal(id) : MAIN); $('#wb').onclick = balSheet; if (inv) $('#wv').onclick = () => valSheet(id); } });
}
// 更新投資現在值多少：只補漲跌，不多記一筆帳
const valSay = (id, v, d) => d ? d > 0 ? $t`${walName(id)}現在值 ${money(v)}，比上次多 ${money(d)}` : $t`${walName(id)}現在值 ${money(v)}，比上次少 ${money(-d)}` : $t`${walName(id)}現在值 ${money(v)}，跟上次一樣`;
function valSheet(id) {
  const had = Store.wal(id); let v = '';
  sheet(`<form id="tf" class="mv"><h2>${esc(walName(id))}<em>${$t`現在值多少？`}</em></h2><div class="amt"><label class="cur"><span>${symbol(st().cur)}</span></label><output id="xa" aria-label="${$t`金額`}"></output></div><p class="sub hint" id="xh"></p>${padHtml(true)}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); const show = pop => { padShow($('#xa'), v, pop); const d = v ? fix((total(v) || 0) - had, st().cur) : 0; $('#xh').classList.remove('bad'); $('#xh').textContent = !v ? $t`上次是 ${money(had)}` : d ? d > 0 ? $t`比上次多 ${money(d)}` : $t`比上次少 ${money(-d)}` : $t`跟上次一樣`; };
    padWire(b, () => v, (n, pop) => { v = n; show(pop); }); show(); hold('invest');
    $('#tf').onsubmit = e => { e.preventDefault(); if (!v || !isFinite(total(v))) { $('#xh').textContent = $t`先按金額`; $('#xh').classList.add('bad'); return Mascot.poke(); } const undo = snapshot(), a = fix(total(v), st().cur), d = Store.mark(id, a); walPage(id); if (d > 0) Mascot.setFace('happy', 1800); toast(valSay(id, a, d), () => { undo(); walPage(id); }); };
  } });
}
// pre.move：加好之後接著轉帳；pre.t、pre.done：聊天裡缺哪一種、加好要做什麼
function walEdit(w, pre = {}) {
  const main = w === MAIN, id = main ? '' : w?.id, had = w ? Store.wal(id) : 0, K = w ? isInv(id) ? ['inv'] : Object.keys(WALT).filter(k => k !== 'inv') : Object.keys(WALT), gain = isInv(id) ? Store.gains(today(), id) : 0, used = new Set(st().wals.map(q => q.t)); let t = w?.t || pre.t || K.find(k => !used.has(k)) || 'bank', apart = true, pick = false;
  sheet(`${pre.move ? segHtml() : ''}<h2>${main ? esc(walName('')) : w ? esc(w.name) : pre.move && !st().wals.length ? `${$t`先加一個帳戶，`}<em>${$t`才有地方可以轉。`}</em>` : $t`新增帳戶`}</h2>${main ? `<p class="sub">${$t`平常收支用的錢。記帳沒選帳戶的，都算在這裡。`}</p>` : ''}<form>
  ${main || isInv(id) ? '' : `<div class="picks one gen wgen" role="group" aria-label="${$t`是哪一種`}">${K.map(k => `<button type="button" data-k="${k}">${art(WALT[k][1])}<small>${WALT[k][3] || WALT[k][0]}</small></button>`).join('')}</div>`}${main ? '' : '<p class="sub" id="wk"></p>'}
  <div class="two">${field('wn', $t`名稱`, `maxlength="24" autocomplete="off" value="${w ? esc(walName(id)) : ''}"`)}${field('wa', $t`現在有多少`, `inputmode="decimal" autocomplete="off" placeholder="0" value="${w ? had : ''}"`)}</div>${main || w && !isInv(id) ? '' : `<div id="wcb">${field('wc', $t`當初投入多少（可不填）`, `inputmode="decimal" autocomplete="off" placeholder="${isInv(id) ? '' : $t`跟現在一樣`}" value="${isInv(id) ? fix(had - gain, st().cur) : ''}"`)}</div>`}
  ${w ? '' : `<div class="picks" id="wf" role="group" aria-label="${$t`這些錢從哪來`}"><button type="button" data-ap="1" class="on">${$t`從${esc(walName(''))}分出來`}</button><button type="button" data-ap="">${$t`是另外的錢`}</button></div>`}<p class="sub" id="wh"></p>
  <p class="err" role="alert"></p><button class="cta">${w ? $t`儲存` : $t`加入`}</button>${w && !main ? delBtn('wx', $t`刪除這個帳戶`) : ''}</form>`, { init(b) {
    if (pre.move) { $('#sheet').classList.add('tall'); segWire(b, () => ({ amt: pre.move.amt, date: pre.move.date })); b.querySelector('[data-mv]').onclick = () => st().wals.length && moveSheet(pre.move); } // 從轉帳來的：支出、收入還是切得回去
    if (!w) $('#sheet').classList.add('tall');
    const amt = () => { const s = $('#wa').value.trim(); return s ? fix(num(s), st().cur) : w ? had : 0; }, cost = () => { const s = t === 'inv' && $('#wc') ? $('#wc').value.trim() : ''; return s ? fix(num(s), st().cur) : isInv(id) ? fix(had - gain, st().cur) : amt(); };
    const show = () => { b.querySelectorAll('[data-k]').forEach(z => z.classList.toggle('on', z.dataset.k === t)); b.querySelectorAll('[data-ap]').forEach(z => z.classList.toggle('on', !!z.dataset.ap === apart)); if (!main) { $('#wn').placeholder = WALT[t][0]; $('#wk').textContent = t === 'inv' ? $t`股票、基金。不算進可花用，漲跌也不算收支。` : t === 'save' ? $t`先放著不動的錢，不算進可花用。` : $t`平常拿來花的，算進可花用。`; const L = b.querySelector('label[for=wa],label:has(#wa)'); if (L) L.firstChild.textContent = t === 'inv' ? $t`現在值多少` : $t`現在有多少`; } if ($('#wcb')) $('#wcb').hidden = t !== 'inv'; const a = amt() || 0, d = fix(a - had, st().cur);
      $('#wh').textContent = isInv(id) ? $t`漲跌不算收入，也不算支出` : w ? d ? d > 0 ? $t`全部的錢會多 ${money(d)}，不會多記一筆帳。` : $t`全部的錢會少 ${money(-d)}，不會多記一筆帳。` : $t`餘額對不上時，直接改成實際的數字。` : apart ? $t`${walName('')}會變成 ${money(fix(Store.wal('') - (cost() || 0), st().cur))}，全部的錢不變。` : $t`全部的錢會多 ${money(a)}，不算收入。`; };
    b.querySelectorAll('[data-k]').forEach(z => z.onclick = () => { t = z.dataset.k; if (!pick) apart = t !== 'inv'; show(); Mascot.poke(); }); b.querySelectorAll('[data-ap]').forEach(z => z.onclick = () => { apart = !!z.dataset.ap; pick = true; show(); }); $('#wa').oninput = show; if ($('#wc')) $('#wc').oninput = show; show();
    b.querySelector('form').noValidate = true; b.querySelector('form').onsubmit = e => { e.preventDefault(); const a = amt(), err = q => b.querySelector('.err').textContent = q; if (!isFinite(a) || !isFinite(cost())) return err($t`金額只能填數字。`); const s = st(), name = $('#wn').value.trim() || (main ? '' : WALT[t][0]); if (name && walIds().some(k => k !== id && walName(k) === name)) return err($t`已經有「${name}」了，換個名字。`);
      const undo = snapshot(), d = fix(a - had, s.cur); if (main) { s.main = name === $t`銀行存款` ? '' : name; s.opening = fix(s.opening + d, s.cur); } else if (w) { const q = findWal(id); if (q.name !== name) delete q.own; if (isInv(id)) { const c = fix(cost() - had + gain, s.cur); Object.assign(q, { name, open: fix(q.open + c, s.cur) }); s.opening = fix(s.opening + c, s.cur); if (d || c) Store.mark(id, a); } else { Object.assign(q, { name, t, open: fix(q.open + d, s.cur) }); s.opening = fix(s.opening + d, s.cur); } }
      else { const c = cost(); w = { id: uid(), name, t, open: c, ...(t === 'inv' && { up: [{ date: today(), d: fix(a - c, s.cur) }] }) }; s.wals.push(w); if (!apart) s.opening = fix(s.opening + c, s.cur); Store.save(); if (pre.done) { shut(); return pre.done(w.id); } if (pre.move) return moveSheet({ ...pre.move, from: '', to: w.id }); balSheet(); return toast($t`已加入 ${name}`, () => { undo(); balSheet(); }); }
      Store.save(); walPage(id); toast($t`已儲存`, () => { undo(); walPage(id); }); };
    if ($('#wx')) $('#wx').onclick = () => { const undo = snapshot(); Store.dropWal(id); balSheet(); toast($t`已刪除，錢和紀錄併回${walName('')}`, () => { undo(); balSheet(); }); };
  } });
}

/* ---------- 聊天 ---------- */
// top 儲值、draw 領錢、move 轉帳、from/to 帳戶名稱前面的字、fromA/toA 名稱後面的字、ask 在問餘額、spend 在問花費、list 看帳戶
const WAL_RE = {
  zh: { buy: /買|投入|加碼|定期定額|申購|轉|存/, sell: /賣|贖回|出場|(?:從|由|把)\s*(?:股票|基金|投資)/, val: /現值|市值|現在|漲到|跌到|變成|剩/, top: /儲值|加值|充值/, draw: /提款|提領|提錢|領錢|領現|取(?:錢|現|款)|領了?\s*\d[\d,.]*\s*(?:元|塊錢?)?\s*(?:現金|出來)?\s*$/, move: /轉|匯(?!率)|存(?:進|到|入)|存.*(?:到|進|入)|搬/, from: /(?:從|由|把|用|以|拿)\s*$/, to: /(?:到|進|給|去|入|至)\s*$/, ask: /剩|多少|餘額|還有/, spend: /花|用了|用掉/, list: /^(?:看|我的?|所有|全部)*帳戶(?:有哪些|清單)?[?？]?$/ },
  en: { buy: /\bb(?:uy|ought)\b|\binvest(?:ed)?\b|\bput\b|\b(?:in)?to\b/, sell: /\bs(?:ell|old)\b|\bredeem(?:ed)?\b|\bfrom\b/, val: /\bnow\b|\bworth\b|\bvalue\b/, top: /\btop(?:ped)?[- ]?up\b|\b(?:re)?load(?:ed)?\b|\badded?\b/, draw: /\bwithdr[ae]w(?:n|al)?\b|\batm\b|\btook out\b|\bcash(?:ed)? out\b/, move: /\btransfer(?:red)?\b|\bmoved?\b|\bdeposit(?:ed)?\b/, from: /\b(?:from|out of|with|using)(?: my| the)?\s*$/, to: /\b(?:to|into|in)(?: my| the)?\s*$/, ask: /\bhow much\b|\bbalance\b|\bleft\b/, spend: /\bspen[dt]\b|\bpaid\b/, list: /^(?:show )?(?:my )?accounts\??$/ },
  ja: { buy: /買|購入|投入|積立|(?:に|へ)/, sell: /売|解約|から/, val: /今|現在|時価|評価額|になった/, top: /チャージ|入金/, draw: /引き?出|おろし|下ろし|降ろし|出金/, move: /振替|振り替え|移し|移す|移動|入れた|預け/, fromA: /^\s*(?:から|より|で)/, toA: /^\s*(?:に|へ)/, ask: /残高|残り|残って|いくら|あと/, spend: /使[っう]|払[っう]/, list: /^(?:口座|口座一覧|口座を見せて)[?？]?$/ },
  ko: { buy: /샀|매수|매입|투자했|넣었|으?로|에(?!서)/, sell: /팔|매도|환매|에서/, val: /지금|현재|평가|됐/, top: /충전/, draw: /출금|인출|뽑/, move: /이체|옮|입금/, fromA: /^\s*(?:에서|(?:으로|로)(?=.*충전))/, toA: /^\s*(?:으?로|에(?!서))/, ask: /얼마|잔액|남/, spend: /썼|쓴|지출/, list: /^(?:내 )?계좌(?: 목록| 보여 ?줘)?\??$/ },
  es: { buy: /\bcompr|\binvert|\bmeti|\ba(?:l)?\b|\ben\b/, sell: /\bvend|\brescat|\bdesde\b/, val: /\bahora\b|\bvale(?:n)?\b|\bvalor\b/, top: /\brecarg\w*/, draw: /\bsa(?:que|car|cado)\b|\bretir\w*|\bcajero\b/, move: /\btransf\w*|\btraspas\w*|\bpas(?:e|ar|ado)\b|\bmovi\b|\bmover\b|\bingres(?:e|ar)\b/, from: /\b(?:del?|desde|con)(?: la| el| mi)?\s*$/, to: /\b(?:al?|en)(?: la| el| mi)?\s*$/, ask: /cuant|saldo|queda/, spend: /\bgast/, list: /^(?:ver )?(?:mis )?cuentas\??$/ },
};
// 沒叫名字、只說「現金」「悠遊卡」也認得；MAINW 是主要帳戶的說法，轉帳時才看
const WALW = { cash: /付現(?!金)|現金|\bcash\b|현금|\befectivo\b/g, pass: /悠遊卡?|一卡通|交通卡|\b(?:transit|metro|travel|bus|oyster|octopus) card\b|suica|pasmo|icoca|スイカ|パスモ|교통카드|티머니|\btarjeta (?:de )?(?:transporte|metro|bus)\b/g }, MAINW = /存款|銀行|戶頭|帳戶|\b(?:bank|account)\b|口座|預金|통장|계좌|은행|예금|\b(?:banco|cuenta)\b/g;
const INVW = /股票|(?<![遊急備育休老行婚房車])基金|投資(?!信託)|投資信託|株|\bstocks?\b|\bfunds?\b|\betfs?\b|\binvestments?\b|주식|펀드|투자|\bacciones\b|\bfondos?\b|\binversion(?:es)?\b/g, INVX = /^\s*(?:書|課|雜誌|の?本|책|강의|\s?(?:books?|course)\b)/; // 後面接書、課的是在買東西，不是投資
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
  const own = walsIn(raw), top = L.top.test(t), draw = L.draw.test(t), move = L.move.test(t), cash = W.find(w => w.t === 'cash');
  if (own.length && L.ask.test(t) && !L.spend.test(t) && !/\d/.test(blank_(t, own))) return { do: 'left', id: own[0].id };
  { // 投資：買進、賣出是轉帳，「股票現在 52000」是更新現值
    const W2 = W.filter(w => w.t === 'inv'), hit = own.find(f => isInv(f.id)), m = W2.length && !hit ? [...t.matchAll(INVW)].find(m => !INVX.test(t.slice(m.index + m[0].length))) : null, f = hit || m && { id: W2[0].id, i: m.index, n: m[0].length };
    if (f) { const F2 = [f, ...own.filter(q => q !== f)], rest = blank_(raw, F2), p = parse(rest), amt = p.amt > 0 ? inBase(p.amt, CUR[p.cur] ? p.cur : st().cur, true) : 0, D = Brain.dateIn(rest), a2 = D && parse(D.rest).amt, o = { amt: D && a2 > 0 ? inBase(a2, CUR[p.cur] ? p.cur : st().cur, true) : amt, date: D ? D.date : p.date }, oth = F2[1]?.id || '';
      if (INVX.test(t.slice(f.i + f.n)) || many(rest)) return null; if (!o.amt) return L.ask.test(t) && !L.spend.test(t) && !/\d/.test(rest) ? { do: 'left', id: f.id } : null;
      if (L.val.test(blank_(t, F2)) && !L.sell.test(t)) return { do: 'val', id: f.id, amt: o.amt }; if (L.ask.test(t) && L !== WAL_RE.zh) return null; if (L.sell.test(t)) return { do: 'move', from: f.id, to: oth, ...o }; if (L.buy.test(blank_(t, F2))) return { do: 'move', from: oth, to: f.id, ...o }; return null; } }
  if (!top && !draw && !move || L.ask.test(t)) return null;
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
  const F = walsIn(o.raw || '').filter(f => !isInv(f.id)); if (!F.length) return {}; const id = F[0].id;
  if (o.note) { const N = walsIn(o.note).filter(f => f.id === id); let n = o.note.normalize('NFC'); for (const f of N.reverse()) { const a = n.slice(0, f.i).replace(/(?:用|以|拿|付|刷|從|从|\b(?:paid )?(?:in|by|with|from|using|on)(?: my)?|\b(?:con|en|de)(?: la| el| mi)?)\s*$/i, ''), z = n.slice(f.i + f.n).replace(/^\s*(?:付款|支付|付的?|で(?:支払い?|払った)?|から|으로|로|에서|결제)/, ''); n = a + ' ' + z; } n = n.replace(/\s+/g, ' ').trim();
    if (N.length) { o.note = n; if (n && o.cat !== 'income') { const p = parse(n + ' 1'); if (p.cat !== 'income' && ITEMS[p.item]) { o.cat = p.cat; o.item = p.item; } } } }
  return { wal: id };
}
async function walTalk(g, raw) {
  const see = [$t`看所有帳戶`, balSheet]; if (g.do === 'list') { await bot(st().wals.length ? $t`你有 ${st().wals.length + 1} 個帳戶。` : $t`現在只有一個帳戶，可以把現金、悠遊卡分開記。`); return st().wals.length ? balSheet() : walEdit(null); }
  if (g.do === 'left') { await bot($t`${walName(g.id)}還有 ${money(Store.wal(g.id))}。`); return chips([[$t`看${walName(g.id)}的進出`, () => walPage(g.id)], see]); }
  if (g.do === 'val') { const undo = snapshot(), d = Store.mark(g.id, g.amt); refresh(); if (d > 0) Mascot.setFace('happy', 1500); await bot(valSay(g.id, g.amt, d)); return chips([[$t`復原`, () => { undo(); bot($t`好，改回來了。`); }], [$t`看${walName(g.id)}的進出`, () => walPage(g.id)]]); }
  if (g.do === 'need') { await bot($t`你還沒有「${WALT[g.t][0]}」帳戶。加了之後，領錢就不會算成支出。`); return chips([[$t`加${WALT[g.t][0]}帳戶`, () => walEdit(null, { t: g.t, done: id => walTalk({ ...g, do: 'move', to: id }) })], [$t`記成支出`, () => reply({ ...parse(raw), intent: 'log', cat: 'other', item: 'other', date: g.date })]]); }
  if (!g.amt) { await bot($t`好，要轉多少？`); return moveSheet(g); }
  const undo = snapshot(), m = addMove({ from: g.from, to: g.to, amt: g.amt, date: g.date }); refresh(); Mascot.setFace('happy', 1500); await bot($t`記好了，不算支出。${walName(g.to)}現在有 ${money(Store.wal(g.to))}。`); const c = add(el('div', 'card', moveRow(m))); wireTx(c); return chips([[$t`復原`, () => { undo(); c.style.opacity = .5; bot($t`好，改回來了。`); }], see]);
}
