// 誰欠我錢：借出去的、分帳先付的。算帳在 debt.js（Lend）和 store.js（lends），這裡是清單、表單和聊天
const HUE = ['#ff985d', '#8982ec', '#ff8bb6', '#37bba2', '#e8aa47', '#57a8ee'];
const whoName = w => w || $t`朋友`, lendOf = id => st().lends.find(l => l.id === id);
const face_ = w => w ? `<span class="tile who" style="--k:${HUE[[...w].reduce((a, c) => a + c.codePointAt(0), 0) % HUE.length]}">${esc([...w][0].toUpperCase())}</span>` : `<span class="tile" style="--k:#37bba2">${art('split')}</span>`;
const lendWal = () => { const L = st().lends.flatMap(l => l.back).sort((a, b) => a.date < b.date ? -1 : 1), w = L.at(-1)?.wal; return findWal(w) ? w : ''; }; // 還錢放進上次用的帳戶
const lendRow = (l, day = true) => { const left = Lend.left(l), got = Lend.got(l); return `<button class="row" data-le="${l.id}">${face_(l.who)}<div><b>${$t`借給${esc(whoName(l.who))}`}</b><small>${[day === false ? '' : day === 'n' ? dayName(l.date) : md(l.date), esc(l.note), !left ? $t`還清了` : got ? $t`還差 ${money(left)}` : $t`還沒還`].filter(Boolean).join(DOT)}</small></div><strong>${money(l.amt)}</strong></button>`; };
// 帳戶頁用：同一筆借出去和還回來是兩行
const lendRows = id => st().lends.flatMap(l => [...(!l.card && (l.wal || '') === id ? [{ l, date: l.date, v: -l.amt }] : []), ...l.back.filter(b => (b.wal || '') === id).map(b => ({ l, date: b.date, v: b.amt, back: true }))]);
const lendMove = q => `<button class="row" data-le="${q.l.id}">${face_(q.l.who)}<div><b>${q.back ? $t`${esc(whoName(q.l.who))}還錢` : $t`借給${esc(whoName(q.l.who))}`}</b><small>${md(q.date)}${q.l.note ? DOT + esc(q.l.note) : ''}</small></div><strong style="${q.v > 0 ? 'color:var(--green)' : ''}">${q.v > 0 ? '+' : ''}${money(q.v)}</strong></button>`;
// 還沒還的照人分組，欠最多的排前面
const debtors = () => { const G = new Map(); for (const l of Lend.open(st())) { const g = G.get(l.who) || { who: l.who, L: [], v: 0 }; g.L.push(l); g.v = fix(g.v + Lend.left(l), st().cur); G.set(l.who, g); } return [...G.values()].sort((a, b) => b.v - a.v); };
const lendNames = () => [...new Set([...st().lends].reverse().map(l => l.who).filter(Boolean))].slice(0, 8);
const lendSay = g => { const N = [...new Set(g.L.map(l => l.note).filter(Boolean))], d = Math.max(...g.L.map(l => dayDiff(l.date, today()))); return [d ? $t`${d} 天了` : $t`今天`, N.slice(0, 2).map(esc).join(LIST) + (N.length > 2 ? '…' : '')].filter(Boolean).join(DOT); };
const segLend = on => `<div class="seg sp" role="group" aria-label="${$t`分帳或誰欠我`}"><button type="button" data-l="" aria-pressed="${!on}">${$t`分帳`}</button><button type="button" data-l="1" aria-pressed="${on}">${$t`誰欠我`}</button></div>`;
const wireSeg = b => b.querySelectorAll('[data-l]').forEach(z => z.onclick = () => z.getAttribute('aria-pressed') === 'true' || (z.dataset.l ? lendSheet() : splitSheet()));
function paidBack(g, v, wal, then) { const undo = snapshot(), got = Store.payBack(g.L.map(l => l.id), v, wal), left = fix(g.v - got, st().cur); FX.play('in'); Mascot.setFace('happy', 1800); burst(); then(); toast(left > 0 ? $t`${whoName(g.who)}還了 ${money(got)}，還差 ${money(left)}` : st().wals.length ? $t`${whoName(g.who)}還清了，${money(got)} 放進${walName(wal)}` : $t`${whoName(g.who)}還清了 ${money(got)}`, () => { undo(); if (stage === 'sheet') lendSheet(); }); }

/* 小票下面的一排人：分帳可以選好幾個，借錢只選一個。沒寫名字的合成一個，＋ 可以寫新的名字 */
const NOBODY = '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.300" r="3.800"/><path d="M4.800 19.500c.8-3.600 3.600-5.300 7.200-5.300s6.400 1.700 7.200 5.300"/></svg>';
const whoBox = () => `<div class="tkp spw" data-p="w" role="group" aria-label="${$t`名字`}" hidden><label class="tkn">${I.pen}<input id="spn" maxlength="60" placeholder="${$t`例如：小美`}" aria-label="${$t`名字`}" enterkeyhint="done" autocomplete="off"></label><button type="button" class="mg" id="spk">${$t`好了`}</button></div>`;
function whoGrid({ me, on, extra = 0, tap, add }) {
  const g = $('#xg'), N = lendNames(), A = [...on.filter(w => !N.includes(w)), ...N], room = 9 - !!me - !!extra, L = A.length > room ? [...A.filter(w => on.includes(w)), ...A.filter(w => !on.includes(w))].slice(0, room) : A;
  const T = [me && `<button type="button" class="my_" aria-pressed="true" tabindex="-1"><span class="tile">${I.face}</span><span>${$t`我`}</span></button>`, ...L.map(w => `<button type="button" data-n="${esc(w)}" aria-pressed="${on.includes(w)}">${face_(w)}<span>${esc(w)}</span></button>`), extra && `<button type="button" class="nb" data-new aria-pressed="true"><span class="tile who">${NOBODY}${extra > 1 ? `<i>${extra}</i>` : ''}</span><span>${extra > 1 ? $t`其他人` : $t`一位朋友`}</span></button>`, `<button type="button" class="ad" data-new><span class="tile">${I.plus}</span><span>${$t`新的人`}</span></button>`].filter(Boolean);
  g.className = T.length > 6 ? '' : 'r1'; g.style.setProperty('--n', T.length); g.innerHTML = T.map((h, i) => h.replace('<button', `<button style="--i:${i}"`)).join(''); g.querySelectorAll('[data-n]').forEach(q => q.onclick = () => { tap(q.dataset.n); Mascot.poke(); }); g.querySelectorAll('[data-new]').forEach(q => q.onclick = add);
}
// ＋：在同一塊地方寫名字，一次可以寫好幾個。按好了、按鍵盤的完成、去點別的地方都算寫好
function whoAsk(open, done) {
  const i = $('#spn'); let end = false; i.value = ''; open('w'); i.focus(); const go = () => { if (end || !i.isConnected) return; end = true; const L = splitNames(i.value); open(''); if (L.length) done(L); };
  i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) { i.blur(); go(); } } }; i.onblur = () => setTimeout(go, 60); $('#spk').onclick = go;
}
const spAmt = () => `<div class="amt"><label class="cur"><span></span><select id="xac" aria-label="${$t`幣別`}"></select></label><output id="xa" aria-label="${$t`金額`}"></output></div>`;
const spNote = (t, ez) => `<label class="tkn">${I.pen}<input id="xn" maxlength="40" placeholder="${ez ? $t`備註` : $t`寫點備註`}" aria-label="${$t`備註`}" enterkeyhint="done" autocomplete="off" value="${esc(t)}"></label>`;

function lendSheet() {
  const G = debtors(), done = st().lends.filter(l => !Lend.left(l)).sort(byDate);
  sheet(`<div class="tk sp lnd">${segLend(true)}<div class="tkt"><div class="tkh"><i id="xic" aria-hidden="true"></i><h2 class="tk1"><b>${$t`誰欠我錢`}</b>${G.length ? `<em>${money(Store.lent())}</em>` : ''}</h2><p class="sub">${G.length ? $t`不算支出，還回來也不算收入。` : $t`借錢給別人，或是幫大家先付，記在這裡就不會忘。不算支出，還回來也不算收入。`}</p></div>
  ${G.length ? `<div class="tkl"></div>${G.map((g, i) => `<div class="row lw"><button type="button" data-w="${i}">${face_(g.who)}<span><b>${esc(whoName(g.who))}</b><small>${lendSay(g)}</small></span><strong>${money(g.v)}</strong></button><button type="button" class="pill lite" data-ok="${i}">${$t`還了`}</button></div>`).join('')}` : ''}</div>
  <button class="cta" id="ladd">${$t`＋ 記一筆借出去的`}</button>${done.length ? `<details class="ldone"><summary>${$t`還清的 ${done.length} 筆`}</summary><div>${done.slice(0, 30).map(l => lendRow(l)).join('')}</div></details>` : ''}</div>`, { face: G.length ? 'normal' : 'happy', init(b) {
    sheetAgain = lendSheet; $('#xic').innerHTML = `<span class="m-hop">${art('split')}</span>`; wireSeg(b); wireTx(b); $('#ladd').onclick = () => lendEdit(); b.querySelectorAll('[data-w]').forEach(z => z.onclick = () => lendWho(G[z.dataset.w].who)); b.querySelectorAll('[data-ok]').forEach(z => z.onclick = () => { const g = G[z.dataset.ok]; paidBack(g, g.v, lendWal(), lendSheet); }); } });
}
// 一個人欠的：全部還、還一部分、複製提醒訊息
function lendWho(who) {
  const g = debtors().find(g => g.who === who); if (!g) return lendSheet(); const L = [...g.L].sort(byDate), W = st().wals, one = [...new Set(L.map(l => l.note).filter(Boolean))].slice(0, 3).join(LIST);
  sheet(`<div class="tk sp lnd"><div class="tkt"><div class="tkh"><i id="xic" aria-hidden="true">${face_(g.who)}</i><h2 class="tk1"><b>${$t`${esc(whoName(who))}欠我`}</b><em>${money(g.v)}</em></h2><p class="sub">${lendSay(g)}</p></div><div class="tkl"></div>${L.map(l => lendRow(l)).join('')}</div><form><div class="${W.length ? 'two' : ''}">${field('lb', $t`這次還了多少`, `inputmode="decimal" autocomplete="off" value="${dec(g.v)}"`)}${W.length ? `<label class="f">${$t`放進哪裡`}${paySel('lbw', W, { wal: lendWal() })}</label>` : ''}</div><p class="err" role="alert"></p><button class="cta">${$t`還了`}</button><button type="button" class="cta lite" id="lcp">${$t`複製提醒訊息`}</button></form><div class="links"><button type="button" class="ink" id="lbk">${$t`看所有人`}</button></div></div>`, { init(b) {
    sheetAgain = () => lendWho(who); wireTx(b); $('#lbk').onclick = lendSheet; const f = b.querySelector('form'); f.noValidate = true;
    f.onsubmit = e => { e.preventDefault(); const v = fix(num($('#lb').value), st().cur), err = t => b.querySelector('.err').textContent = t; if (!(v > 0)) return err($t`先輸入金額。`); if (v > g.v) return err($t`比欠的還多，最多是 ${cash(g.v)}。`); paidBack(g, v, $('#lbw')?.value || '', () => lendWho(who)); };
    $('#lcp').onclick = () => copy(one ? $t`嗨，${one}的 ${cash(g.v)} 有空再給我喔，謝謝！` : $t`嗨，之前的 ${cash(g.v)} 有空再給我喔，謝謝！`); } });
}
function lendEdit(l, pre = {}) {
  const o = l || { who: '', amt: '', note: '', date: today(), ...pre }, pays = payOpts(true), left = l ? Lend.left(l) : 0, ez = easy(); let v = o.amt ? String(o.amt) : '', who = o.who, date = o.date, pay = o.card || o.wal || ''; const again = () => l && Lend.left(l) ? lendWho(who) : lendSheet();
  sheet(`<form id="tf" class="tk sp ${ez ? 'ezm' : ''}"><h3>${l ? $t`改這一筆` : $t`記一筆借出去的`}</h3>
  ${(ez ? easyTk : tkHtml)(spAmt(), `${ez ? '' : spNote(o.note)}<p class="sub hint" id="xh"></p>`, ez ? '' : [tkCell('d', $t`日期`), pays.length && tkCell('p', $t`從哪裡付的`)])}
  <div id="xbox"><div id="xls"><div id="xw"><div id="xg"></div></div></div>${tkDays(date)}${tkPays(pays)}${whoBox()}</div>
  ${l?.back.length ? `<div class="lbs">${l.back.map(b => `<div><span>${$t`已經還的`}${DOT}${md(b.date)}${DOT}${money(b.amt)}</span><button type="button" class="no" data-b="${b.id}">${$t`拿掉`}</button></div>`).join('')}</div>` : ''}${left > 0 ? `<button type="button" class="same wd" id="lt">${$t`不用還了，算我請客`}</button>` : ''}
  ${ez ? easyRow(spNote(o.note, true), pays.length) : ''}${padHtml(!!l)}${l ? delBtn('lx', $t`刪除這一筆`) : ''}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); const cur = $('#xac'), out = $('#xa'), hint = $('#xh'), open = tkWire(b), bad = t => { hint.textContent = t; hint.classList.add('bad'); Mascot.poke(); }; cur.innerHTML = curOptions(st().cur); $('#xd').max = today();
    const show = pop => { const a = total(v); curTag(cur.previousElementSibling, cur.value); padShow(out, v, pop); hint.classList.remove('bad'); hint.textContent = [v.includes('+') ? `= ${cash(a, cur.value)}` : '', cur.value !== st().cur && a > 0 ? about(inBase(a, cur.value)) : ''].filter(Boolean).join(DOT); rateBy(hint, cur.value !== st().cur && a > 0); tkFit(out); };
    const pick = w => { who = w; const e = $('#xic'); e.innerHTML = who ? face_(who) : `<span class="m-hop">${art('split')}</span>`; $('#xin').textContent = who ? $t`借給${who}` : l ? $t`借給${whoName('')}` : $t`借給誰？`; whoGrid({ on: who ? [who] : [], extra: l && !who ? 1 : 0, tap: pick, add: () => whoAsk(open, L => pick(L[0])) }); show(); };
    const pays_ = () => { b.querySelectorAll('[data-cd]').forEach(z => z.setAttribute('aria-pressed', z.dataset.cd === pay)); tkSay('p', pays.find(c => c.id === pay)?.name || walName('')); };
    b.querySelectorAll('[data-cd]').forEach(z => z.onclick = () => { pay = z.dataset.cd; pays_(); open(''); }); cur.onchange = () => show(); $('#xn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) e.target.blur(); } };
    tkDate(b, () => date, d => { date = d > today() ? today() : d; open(''); }); padWire(b, () => v, (n, pop) => { v = n; show(pop); }); pays_(); pick(who);
    $('#tf').onsubmit = e => { e.preventDefault(); const a = total(v); if (!(a > 0)) return bad($t`先按金額`); if (!who && !l) return bad($t`寫一下是誰，之後才知道跟誰要。`); const amt = inBase(a, cur.value), got = l ? Lend.got(l) : 0; if (amt < got) return bad($t`已經還了 ${cash(got)}，金額不能比它少。`);
      const undo = snapshot(), q = { who, amt, note: $('#xn').value.trim(), date, ...payOf(pay) }; if (l) { Object.assign(l, q); for (const z of l.back) if (z.date < l.date) z.date = l.date; Store.save(); } else Store.addLend(q); lendSheet(); FX.play('ok'); Mascot.setFace('happy', 1500); toast(l ? $t`已更新` : $t`記好了，${whoName(who)}欠你 ${money(amt)}`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
    b.querySelectorAll('[data-b]').forEach(z => z.onclick = () => { const undo = snapshot(), i = l.back.findIndex(q => q.id === z.dataset.b); l.back.splice(i, 1); Store.save(); lendEdit(l); toast($t`已拿掉`, () => { undo(); if (stage === 'sheet') lendSheet(); }); });
    if ($('#lt')) $('#lt').onclick = () => { const undo = snapshot(), w = whoName(l.who); Store.treat(l.id, l.note ? $t`請${w}：${l.note}` : $t`請${w}`); lendSheet(); toast($t`好，${money(left)} 算成你的支出`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
    if ($('#lx')) $('#lx').onclick = () => { const undo = snapshot(); Store.delLend(l.id); again(); toast($t`已刪除`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
  } });
}

/* ---------- 分帳 ---------- */
const share = (total, n) => { const p = 10 ** CUR[st().cur][2]; return Math.ceil(total / n * p - 1e-6) / p; };
// 「小美、阿明」拆成一個一個名字；中文名字也可以用空格隔開
const splitNames = t => [...new Set(t.split(/[、,，;；/\n]+/).flatMap(q => cjkText(q) ? q.trim().split(/\s+/) : [q.trim()]).map(q => q.trim().slice(0, 16)).filter(Boolean))];
let splitMe = true; // 上次是不是我先付的
function splitSheet(amt = '', n = 2, note = '') {
  const pays = payOpts(true), last = st().tx.findLast(x => x.amt < 0 && !x.sub && !x.debt && !x.inc), ez = easy(); let v = amt ? String(amt) : '', date = today(), pay = pays.some(c => c.id === (last?.card || last?.wal)) ? last.card || last.wal : '', W = []; // W：寫了名字的人；其他 n - 1 - W.length 個沒寫
  const each_ = `<div class="spr"><div><small>${$t`每人`}</small><b id="spe"></b></div><div class="step"><button type="button" aria-label="${$t`少一人`}">${I.minus}</button><span id="spc" role="status"></span><button type="button" aria-label="${$t`多一人`}">${I.plus}</button></div><p id="sps"></p><button type="button" class="same" id="spy">${$t`複製訊息`}</button></div>`;
  sheet(`<form id="tf" class="tk sp ${ez ? 'ezm' : ''}"><h2 class="vh">${$t`分帳`}</h2>${segLend(false)}
  ${(ez ? easyTk : tkHtml)(spAmt(), `${ez ? '' : spNote(note)}<p class="sub hint" id="xh"></p>`, ez ? '' : [tkCell('d', $t`日期`), tkCell('m', $t`誰付的錢`), pays.length && tkCell('p', $t`用什麼付`)], each_)}${ez ? each_ : ''}
  <div id="xbox"><div id="xls"><div id="xw"><div id="xg"></div></div></div>${tkDays(date)}${tkPays(pays)}<div class="tkp two_ spm" data-p="m" role="group" aria-label="${$t`誰付的錢`}" hidden>${[['1', $t`我先付的`, $t`其他人的份等他們還`], ['', $t`別人付的`, $t`只記我的那份`]].map(([k, a, s]) => `<button type="button" data-me="${k}"><b>${a}</b><small>${s}</small></button>`).join('')}</div>${whoBox()}</div>
  ${ez ? easyRow(spNote(note, true), pays.length, `<button type="button" data-pn="m" aria-expanded="false"><small class="vh">${$t`誰付的錢`}</small><b></b></button>`) : ''}${padHtml(false)}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); wireSeg(b); const cur = $('#xac'), out = $('#xa'), hint = $('#xh'), open = tkWire(b); cur.innerHTML = curOptions(st().cur); $('#xd').max = today(); tkFace('split', $t`分帳`);
    const sum = () => { const a = total(v); return a > 0 ? inBase(a, cur.value) : 0; }, each = () => share(sum(), n), mine = () => { const m = fix(sum() - each() * (n - 1), st().cur); return m > 0 ? m : each(); }, rest = () => fix(sum() - mine(), st().cur);
    const show = pop => { const a = total(v), e = $('#spe'); curTag(cur.previousElementSibling, cur.value); padShow(out, v, pop); hint.classList.remove('bad'); hint.textContent = [v.includes('+') ? `= ${cash(a, cur.value)}` : '', cur.value !== st().cur && a > 0 ? about(inBase(a, cur.value)) : ''].filter(Boolean).join(DOT); rateBy(hint, cur.value !== st().cur && a > 0); tkFit(out);
      $('#spc').textContent = 'wide' in document.documentElement.dataset ? n : $t`${n} 人`; $('#spc').ariaLabel = $t`${n} 人`; roll(e, cash(each())); e.style.fontSize = Math.max(13, Math.min(25, (e.parentElement.clientWidth - e.previousElementSibling.offsetWidth - 9) / (cash(each()).length * .59))) + 'px'; $('#sps').textContent = !sum() ? $t`輸入總金額就會算好` : splitMe ? $t`你的 ${cash(mine())} 算支出，其他 ${cash(rest())} 等他們還。` : $t`只記你的 ${cash(mine())}。`; b.querySelector('.step button').disabled = n < 3;
      $('#xg').querySelectorAll('button').forEach(z => { const me = z.classList.contains('my_'), k = z.classList.contains('nb') ? n - 1 - W.length : 1; z.dataset.amt = sum() && z.getAttribute('aria-pressed') === 'true' ? cash(me ? mine() : each() * k) : ''; }); /* 寬畫面：每個人下面直接寫要付多少 */ };
    const men = () => { whoGrid({ me: true, on: W, extra: n - 1 - W.length, tap: w => { if (W.includes(w)) { W = W.filter(q => q !== w); n = Math.max(2, n - 1); } else join([w]); men(); }, add: () => whoAsk(open, L => { join(L); men(); }) }); show(); };
    const join = L => { for (const w of L) if (!W.includes(w) && W.length < 49) { W.push(w); n = Math.max(n, W.length + 1); } };
    const paid = () => { b.querySelectorAll('[data-me]').forEach(z => z.setAttribute('aria-pressed', !!z.dataset.me === splitMe)); tkSay('m', splitMe ? $t`我先付的` : $t`別人付的`); const q = $('[data-pn=p]'); if (q) q.hidden = !splitMe; b.querySelectorAll('[data-cd]').forEach(z => z.setAttribute('aria-pressed', z.dataset.cd === pay)); tkSay('p', pays.find(c => c.id === pay)?.name || walName('')); };
    const [m, p] = b.querySelectorAll('.step button'); m.onclick = () => { if (n < 3) return; n--; W = W.slice(0, n - 1); men(); Mascot.poke(); }; p.onclick = () => { n = Math.min(50, n + 1); men(); Mascot.poke(); };
    b.querySelectorAll('[data-me]').forEach(z => z.onclick = () => { splitMe = !!z.dataset.me; paid(); show(); open(''); }); b.querySelectorAll('[data-cd]').forEach(z => z.onclick = () => { pay = z.dataset.cd; paid(); open(''); });
    cur.onchange = () => show(); $('#xn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) e.target.blur(); } };
    tkDate(b, () => date, d => { date = d > today() ? today() : d; open(''); }); padWire(b, () => v, (x, pop) => { v = x; show(pop); }); paid(); men();
    const ok = () => { if (sum() > 0) return true; hint.textContent = $t`先按金額`; hint.classList.add('bad'); Mascot.poke(); return false; };
    $('#tf').onsubmit = e => { e.preventDefault(); if (!ok()) return; const undo = snapshot(), a = mine(), r = rest(), t = $('#xn').value.trim(), src = { date, ...(splitMe ? payOf(pay) : {}) };
      Store.addTx({ amt: -a, cat: 'food', note: t ? $t`${t}（${n} 人分）` : $t`分帳（${n} 人）`, ...src }); if (splitMe) lendSplit(r, W, n, t || $t`分帳`, src); shut(); FX.play('out'); Mascot.setFace('happy', 1800); toast(splitMe ? $t`記好了，還有 ${money(r)} 等他們還` : $t`已記下你的 ${money(a)}`, () => undo()); };
    $('#spy').onclick = () => ok() && copy($t`這次一共 ${cash(sum())}，${n} 個人分，每人 ${cash(each())}，謝謝！`);
  } });
}
// 把其他人的份記下來：有名字的一人一筆，沒名字的合成一筆。每個人照每人的金額，零頭算在最後一筆，加起來剛好是我墊的
function lendSplit(r, W, n, note, pay) { const each = fix(r / (n - 1), st().cur); let left = r; W.forEach((who, i) => { const last = i === n - 2, v = last ? left : Math.min(each, left); left = fix(left - v, st().cur); if (v > 0) Store.addLend({ who, amt: v, note, ...pay }); }); if (left > 0) Store.addLend({ who: '', amt: left, note, ...pay }); }

/* ---------- 聊天 ---------- */
// list 問誰欠我、lend 我借出去（who 是誰、rest 是金額和原因）、back 還給我。只看字，不改資料，可以單獨測試
const LEND_RE = {
  zh: { list: /誰.*(?:欠我|還沒還|沒還我?)|有誰欠|欠我(?:多少|的錢)|^(?:看)?(?:誰)?欠我錢?(?:的人|清單)?[?？]?$/, lend: [/^(?<who>[^\d\s，,]{1,10}?)\s*(?:還|總共|一共|又)?欠了?我錢?\s*(?<rest>.*\d.*)$/, /^我?(?:先)?借(?:錢)?給了?\s*(?<who>[^\d\s，,]{1,10}?)\s*(?<rest>\d.*)$/, /^我?(?:先)?借了?\s*(?<who>(?!錢|了|車|書|場|衣|傘|貸|用|到|來|出)[^\d\s，,]{2,10}?)\s*(?<rest>\d.*)$/, /^我?(?:先)?[幫替代]\s*(?<who>[^\d\s，,]{1,10}?)\s*(?:先付|代付|先?墊付?|代墊|先出|先買)了?\s*(?<rest>.*\d.*)$/], back: [/^(?:收到|拿到)\s*(?<who>[^\d\s，,]{1,10}?)\s*還(?:我)?的\s*(?<rest>.*)$/, /^(?<who>[^\d\s，,]{1,10}?)\s*(?:已經|都|剛剛?|終於)*還(?!沒|有|要|款)(?:給|了)?(?<me>我)?錢?了?\s*(?<rest>.*)$/], not: /^(?:我|你|妳|他|她|誰|還|都|有人|大家)$|銀行|信用卡|卡費|貸/ },
  en: { list: /\bwho (?:still )?owes me\b|\bowed to me\b/, lend: [/^(?<who>[a-z][\w .'’-]{0,15}?) (?:still )?owes me (?<rest>.*\d.*)$/, /^(?:i )?(?:lent|loaned) (?<who>[a-z][\w .'’-]{0,15}?) (?<rest>(?:nt|us|hk)?[$£€¥]?\s*\d.*)$/, /^(?:i )?(?:lent|loaned) (?<rest>\D{0,4}\d[\d.,]*(?: [a-z]{3,7})?) to (?<who>[a-z][\w .'’-]{0,15})$/], back: [/^(?<who>[a-z][\w .'’-]{0,15}?) (?:has )?(?:paid|gave|sent) (?:me |it )?(?<me>back)(?<rest>.*)$/, /^(?<who>[a-z][\w .'’-]{0,15}?) (?:has )?(?:paid|repaid) me(?<rest>.*)$/], not: /^(?:i|you|he|she|they|we|who|it)$|\bbank\b|\bcard\b/ },
  ja: { list: /誰に.*貸し|貸した(?:お金|人|リスト)|誰が.*返して(?:い)?ない/, lend: [/^(?<who>[^\d\s、,]{1,10}?)に\s*(?<rest>.*\d.*?)を?貸し(?:た|ました|てる)?$/, /^(?<who>[^\d\s、,]{1,10}?)の?(?:分|ぶん)を?\s*(?<rest>.*\d.*?)を?立て?替え(?:た|ました)?$/], back: [/^(?<who>[^\d\s、,]{1,10}?)(?:が|から)\s*(?<rest>.*?)を?(?<me>返して(?:くれた|もらった)|返した|返ってきた|返済した?)$/], not: /^(?:私|僕|俺|誰|君)$|銀行|カード/ },
  ko: { list: /누가.*(?:빚|안 ?갚)|빌려 ?준 (?:돈|사람)|안 갚은/, lend: [/^(?<who>[^\d\s,]{1,10}?)(?:에게|한테)\s*(?<rest>.*\d.*?)\s*빌려 ?(?:줬|주었|줌).*$/], back: [/^(?<who>[^\d\s,]{1,10}?)(?:이가|이|가|은|는|한테서|에게서)?\s+(?<rest>.*?)\s*(?<me>갚았|갚음|돌려 ?줬|돌려받).*$/], not: /^(?:나|내|저|누구?|제)$|은행|카드/ },
  es: { list: /quien(?:es)? me debe|\bme deben\b/, lend: [/^(?<who>[a-z][\w .'’-]{0,15}?) (?:todavia |aun )?me debe (?<rest>.*\d.*)$/, /^(?:yo )?(?:le )?preste (?<rest>\D{0,4}\d[\d.,]*(?: (?:euros?|pesos?|dolares?))?) a (?<who>[a-z][\w .'’-]{0,15})$/], back: [/^(?<who>[a-z][\w .'’-]{0,15}?) (?:ya )?me (?:ha )?(?<me>devolvio|devuelto)(?<rest>.*)$/, /^(?<who>[a-z][\w .'’-]{0,15}?) (?:ya )?me (?:ha )?(?:pago|pagado)(?<rest>.*)$/], not: /^(?:yo|tu|el|ella|quien)$|\bbanco\b|\btarjeta\b/ },
};
function lendThink(raw) {
  const zh = ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw), L = zh ? LEND_RE.zh : LEND_RE[LANG] || LEND_RE.en, W = Brain.when(raw), day = W.P?.k === 'd'; let t = (day ? W.rest : raw).normalize('NFC').trim(); if (zh || LANG === 'ja') t = Brain.spoken(t).trim();
  const low = walLow(t, zh ? WAL_RE.zh : walRe(raw)); if (L.list.test(low) && !/\d/.test(low)) return { do: 'list' };
  const hit = R => { for (const re of R) { const m = low.match(re); if (!m) continue; const i = low.indexOf(m.groups.who), who = t.slice(i, i + m.groups.who.length).trim(), k = m.groups.rest ? low.indexOf(m.groups.rest, m.groups.rest && re.source.indexOf('<rest>') < re.source.indexOf('<who>') ? 0 : i + m.groups.who.length) : -1; if (!who || L.not.test(m.groups.who.trim())) continue; return { who, rest: k < 0 ? '' : t.slice(k, k + m.groups.rest.length).trim(), me: !!m.groups.me }; } return null; };
  const same = w => debtors().find(g => g.who && walLow(g.who) === walLow(w))?.who, date = day ? W.P.from : today();
  const b = hit(L.back); if (b) { const who = same(b.who), p = b.rest ? parse(b.rest) : {}, amt = p.amt > 0 ? inBase(p.amt, CUR[p.cur] ? p.cur : st().cur, true) : 0; if (who !== undefined) return { do: 'back', who, amt, date }; if (b.me) return { do: 'none', who: b.who, amt, raw }; }
  const l = hit(L.lend); if (!l) return null; const p = parse(l.rest), amt = p.amt > 0 ? inBase(p.amt, CUR[p.cur] ? p.cur : st().cur) : 0; if (!(amt > 0)) return null; return { do: 'lend', who: same(l.who) ?? l.who.slice(0, 16), amt, note: (p.note || '').slice(0, 40), date, raw };
}
async function lendTalk(g) {
  const see = [$t`看誰欠我錢`, lendSheet]; if (g.do === 'list') { const G = debtors(); if (!G.length) { await bot($t`沒有人欠你錢。`); return chips([[$t`記一筆借出去的`, () => lendEdit()]]); } await bot($t`${G.length} 個人欠你，一共 ${money(Store.lent())}。`); add(el('div', 'card', G.slice(0, 6).map(q => `<div class="row">${face_(q.who)}<div><b>${esc(whoName(q.who))}</b><small>${lendSay(q)}</small></div><strong>${money(q.v)}</strong></div>`).join(''))); return chips([see, [$t`記一筆借出去的`, () => lendEdit()]]); }
  if (g.do === 'none') { await bot($t`我沒有${g.who}欠你錢的紀錄。`); return chips([...(g.amt ? [[$t`記成收入`, () => txSheet({ amt: g.amt }, true)]] : []), see]); }
  const undo = snapshot(), back = c => [$t`復原`, () => { undo(); if (c) c.style.opacity = .5; bot($t`好，改回來了。`); }];
  if (g.do === 'back') { const q = debtors().find(z => z.who === g.who), got = Store.payBack(q.L.map(l => l.id), Math.min(g.amt || q.v, q.v), lendWal(), g.date), left = fix(q.v - got, st().cur); refresh(); FX.play('in'); Mascot.setFace('happy', 1800); await bot(left > 0 ? $t`好，${g.who}還了 ${money(got)}，還差 ${money(left)}。` : $t`好，${g.who}還了 ${money(got)}，都還清了。`); return chips([back(), see]); }
  const z = { raw: g.raw, note: g.note, cat: 'other' }, pay = swiped(z), l = Store.addLend({ who: g.who, amt: g.amt, note: z.note || '', date: g.date, ...pay }); refresh(); FX.play('ok'); Mascot.setFace('happy', 1500); await bot($t`記好了，${g.who}欠你 ${money(g.amt)}。不算支出，還了再跟我說。`); const c = add(el('div', 'card', lendRow(l))); wireTx(c); return chips([back(c), see]);
}
