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

function lendSheet() {
  const G = debtors(), done = st().lends.filter(l => !Lend.left(l)).sort(byDate);
  sheet(`<h2 style="--c:var(--blue)">${$t`誰欠我錢`}${G.length ? `<em>${money(Store.lent())}</em>` : ''}</h2>${segLend(true)}${PIN}<p class="sub">${G.length ? $t`不算支出，還回來也不算收入。` : $t`借錢給別人，或是幫大家先付，記在這裡就不會忘。不算支出，還回來也不算收入。`}</p>
  <div style="margin-top:12px">${G.map((g, i) => `<div class="row lw"><button type="button" data-w="${i}">${face_(g.who)}<span><b>${esc(whoName(g.who))}</b><small>${lendSay(g)}</small></span><strong>${money(g.v)}</strong></button><button type="button" class="pill lite" data-ok="${i}">${$t`還了`}</button></div>`).join('')}</div>
  <button class="cta" id="ladd">${$t`＋ 記一筆借出去的`}</button>${done.length ? `<details class="ldone"><summary>${$t`還清的 ${done.length} 筆`}</summary><div>${done.slice(0, 30).map(l => lendRow(l)).join('')}</div></details>` : ''}`, { face: G.length ? 'normal' : 'happy', init(b) {
    sheetAgain = lendSheet; wireSeg(b); wireTx(b); $('#ladd').onclick = () => lendEdit(); b.querySelectorAll('[data-w]').forEach(z => z.onclick = () => lendWho(G[z.dataset.w].who)); b.querySelectorAll('[data-ok]').forEach(z => z.onclick = () => { const g = G[z.dataset.ok]; paidBack(g, g.v, lendWal(), lendSheet); }); } });
}
// 一個人欠的：全部還、還一部分、複製提醒訊息
function lendWho(who) {
  const g = debtors().find(g => g.who === who); if (!g) return lendSheet(); const L = [...g.L].sort(byDate), W = st().wals, one = [...new Set(L.map(l => l.note).filter(Boolean))].slice(0, 3).join(LIST);
  sheet(`<h2 style="--c:var(--blue)">${$t`${esc(whoName(who))}欠我`}<em>${money(g.v)}</em></h2><form><div class="${W.length ? 'two' : ''}">${field('lb', $t`這次還了多少`, `inputmode="decimal" autocomplete="off" value="${dec(g.v)}"`)}${W.length ? `<label class="f">${$t`放進哪裡`}${paySel('lbw', W, { wal: lendWal() })}</label>` : ''}</div><p class="err" role="alert"></p><button class="cta">${$t`還了`}</button><button type="button" class="cta lite" id="lcp">${$t`複製提醒訊息`}</button></form><div style="margin-top:14px">${L.map(l => lendRow(l)).join('')}</div><div class="links"><button type="button" class="ink" id="lbk">${$t`看所有人`}</button></div>`, { init(b) {
    sheetAgain = () => lendWho(who); wireTx(b); $('#lbk').onclick = lendSheet; const f = b.querySelector('form'); f.noValidate = true;
    f.onsubmit = e => { e.preventDefault(); const v = fix(num($('#lb').value), st().cur), err = t => b.querySelector('.err').textContent = t; if (!(v > 0)) return err($t`先輸入金額。`); if (v > g.v) return err($t`比欠的還多，最多是 ${cash(g.v)}。`); paidBack(g, v, $('#lbw')?.value || '', () => lendWho(who)); };
    $('#lcp').onclick = () => copy(one ? $t`嗨，${one}的 ${cash(g.v)} 有空再給我喔，謝謝！` : $t`嗨，之前的 ${cash(g.v)} 有空再給我喔，謝謝！`); } });
}
function lendEdit(l, pre = {}) {
  const v = l || { who: '', amt: '', note: '', date: today(), ...pre }, N = lendNames(), P = payOpts(true), left = l ? Lend.left(l) : 0, again = () => l ? Lend.left(l) ? lendWho(v.who) : lendSheet() : lendSheet();
  sheet(`<h2>${l ? $t`改這一筆` : $t`借給誰？`}</h2><form>${amtRow('la', $t`金額`, v.amt, st().cur)}${field('lw', $t`名字`, `maxlength="16" autocomplete="off" enterkeyhint="done" placeholder="${$t`例如：小美`}" value="${esc(v.who)}"`)}${N.length ? `<div class="picks one" id="lwn">${N.map(n => `<button type="button">${esc(n)}</button>`).join('')}</div>` : ''}
  <div class="two">${field('ln', $t`為了什麼（可不填）`, `maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(v.note)}"`)}${field('ld', $t`日期`, `type="date" max="${today()}" value="${v.date}"`)}</div>${P.length ? `<label class="f">${$t`從哪裡付的`}${paySel('lf', P, v)}</label>` : ''}
  ${l?.back.length ? `<div class="f">${$t`已經還的`}</div><div class="lbs">${l.back.map(b => `<div><span>${md(b.date)}${DOT}${money(b.amt)}</span><button type="button" class="no" data-b="${b.id}">${$t`拿掉`}</button></div>`).join('')}</div>` : ''}
  <p class="err" role="alert"></p><button class="cta">${l ? $t`儲存` : $t`記下來`}</button>${left > 0 ? `<button type="button" class="cta lite" id="lt">${$t`不用還了，算我請客`}</button>` : ''}${l ? delBtn('lx', $t`刪除這一筆`) : ''}</form>`, { init(b) {
    wireAmt('la'); const mark = () => b.querySelectorAll('#lwn button').forEach(z => z.classList.toggle('on', z.textContent === $('#lw').value.trim())); b.querySelectorAll('#lwn button').forEach(z => z.onclick = () => { $('#lw').value = z.textContent; mark(); Mascot.poke(); }); $('#lw').oninput = mark; mark();
    const f = b.querySelector('form'), err = t => b.querySelector('.err').textContent = t; f.noValidate = true;
    f.onsubmit = e => { e.preventDefault(); const a = num($('#la').value), who = $('#lw').value.trim(); if (!(a > 0)) return err($t`先輸入金額。`); if (!who && !l) return err($t`寫一下是誰，之後才知道跟誰要。`); const amt = inBase(a, $('#lac').value), got = l ? Lend.got(l) : 0; if (amt < got) return err($t`已經還了 ${cash(got)}，金額不能比它少。`);
      const undo = snapshot(), d = $('#ld').value, o = { who, amt, note: $('#ln').value.trim(), date: d && d <= today() ? d : v.date, ...payOf($('#lf')?.value) }; if (l) { Object.assign(l, o); for (const q of l.back) if (q.date < l.date) q.date = l.date; Store.save(); } else Store.addLend(o); v.who = who; lendSheet(); FX.play('ok'); Mascot.setFace('happy', 1500); toast(l ? $t`已更新` : $t`記好了，${whoName(who)}欠你 ${money(amt)}`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
    b.querySelectorAll('[data-b]').forEach(z => z.onclick = () => { const undo = snapshot(), i = l.back.findIndex(q => q.id === z.dataset.b); l.back.splice(i, 1); Store.save(); lendEdit(l); toast($t`已拿掉`, () => { undo(); if (stage === 'sheet') lendSheet(); }); });
    if ($('#lt')) $('#lt').onclick = () => { const undo = snapshot(), who = whoName(l.who); Store.treat(l.id, l.note ? $t`請${who}：${l.note}` : $t`請${who}`); lendSheet(); toast($t`好，${money(left)} 算成你的支出`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
    if ($('#lx')) $('#lx').onclick = () => { const undo = snapshot(); Store.delLend(l.id); again(); toast($t`已刪除`, () => { undo(); if (stage === 'sheet') lendSheet(); }); };
  } });
}

/* ---------- 分帳 ---------- */
const share = (total, n) => { const p = 10 ** CUR[st().cur][2]; return Math.ceil(total / n * p - 1e-6) / p; };
// 「小美、阿明」拆成一個一個名字；中文名字也可以用空格隔開
const splitNames = t => [...new Set(t.split(/[、,，;；/\n]+/).flatMap(q => cjkText(q) ? q.trim().split(/\s+/) : [q.trim()]).map(q => q.trim().slice(0, 16)).filter(Boolean))];
let splitMe = true; // 上次是不是我先付的
function splitSheet(amt = '', n = 2, note = '') {
  const P = payOpts(true), N = lendNames(), last = st().tx.findLast(x => x.amt < 0 && !x.sub && !x.debt && !x.inc);
  sheet(`<h2>${$t`這頓怎麼分？`}</h2>${segLend(false)}${PIN}<form>${amtRow('pa', $t`總金額`, amt, st().cur)}\n  <div class="step"><button type="button" class="round" aria-label="${$t`少一人`}">${I.minus}</button><span id="pn"></span><button type="button" class="round" aria-label="${$t`多一人`}">${I.plus}</button></div>\n  <div class="card" style="--c:var(--blue);margin-top:14px"><div class="t">${$t`每人`}</div><div class="big" id="pe"></div><div class="s" id="ps"></div></div>
  <div class="picks pmid" role="group" aria-label="${$t`誰付的錢`}"><button type="button" data-me="1">${$t`我先付的`}</button><button type="button" data-me="">${$t`別人付的`}</button></div>
  <div id="pwho">${field('pw', $t`跟誰分？（可不填）`, `maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="${$t`小美、阿明`}"`)}${N.length ? `<div class="picks one" id="pwn">${N.map(q => `<button type="button">${esc(q)}</button>`).join('')}</div>` : ''}${P.length ? `<label class="f">${$t`用什麼付`}${paySel('pf', P, last)}</label>` : ''}</div>
  <p class="sub" id="pm"></p><p class="err" role="alert"></p><button class="cta" type="submit"></button><button type="button" class="cta lite" id="pc">${$t`複製分帳訊息`}</button></form>`, { init(b) {
    wireSeg(b); const total = () => { const a = num($('#pa').value); return a > 0 ? inBase(a, $('#pac').value) : 0; }, each = () => share(total(), n), mine = () => { const m = fix(total() - each() * (n - 1), st().cur); return m > 0 ? m : each(); }, rest = () => fix(total() - mine(), st().cur), who = () => splitNames($('#pw').value);
    const up = () => { $('#pn').textContent = $t`${n} 人`; roll($('#pe'), cash(each())); $('#ps').textContent = total() ? $t`向其他 ${n - 1} 人收 ${cash(each() * (n - 1))}${each() * n - total() > .001 ? $t`（已進位）` : ''}` : $t`輸入總金額就會算好`;
      b.querySelectorAll('[data-me]').forEach(z => { z.classList.toggle('on', !!z.dataset.me === splitMe); z.setAttribute('aria-pressed', !!z.dataset.me === splitMe); }); $('#pwho').hidden = !splitMe; const W = who(); b.querySelectorAll('#pwn button').forEach(z => z.classList.toggle('on', W.includes(z.textContent)));
      $('#pm').textContent = !total() ? '' : splitMe ? $t`你的 ${cash(mine())} 算支出，其他 ${cash(rest())} 等他們還。` : $t`只記你的 ${cash(mine())}。`; b.querySelector('[type=submit]').textContent = splitMe ? $t`記下來` : $t`記下我的那份`; };
    const hint = wireAmt('pa'); $('#pa').oninput = $('#pac').onchange = () => { hint(); b.querySelector('.err').textContent = ''; up(); };
    const [m, p] = b.querySelectorAll('.step button'); m.onclick = () => { n = Math.max(2, splitMe ? who().length + 1 : 2, n - 1); up(); }; p.onclick = () => { n = Math.min(50, n + 1); up(); Mascot.poke(); };
    b.querySelectorAll('[data-me]').forEach(z => z.onclick = () => { splitMe = !!z.dataset.me; up(); }); const named = () => { n = Math.min(50, Math.max(n, who().length + 1)); up(); }; $('#pw').oninput = named;
    b.querySelectorAll('#pwn button').forEach(z => z.onclick = () => { const W = who(), t = z.textContent; $('#pw').value = (W.includes(t) ? W.filter(q => q !== t) : [...W, t]).join(LIST); named(); Mascot.poke(); }); up();
    const ok = () => total() > 0 || (b.querySelector('.err').textContent = $t`先輸入總金額。`, false);
    b.querySelector('form').onsubmit = e => { e.preventDefault(); if (!ok()) return; const undo = snapshot(), v = mine(), pay = splitMe ? payOf($('#pf')?.value) : {}, back = () => undo();
      Store.addTx({ amt: -v, cat: 'food', note: note ? $t`${note}（${n} 人分）` : $t`分帳（${n} 人）`, ...pay }); if (!splitMe) { shut(); FX.play('out'); Mascot.setFace('happy', 1800); return toast($t`已記下你的 ${money(v)}`, back); }
      const r = rest(), W = who().slice(0, n - 1); lendSplit(r, W, n, note || $t`分帳`, pay); shut(); FX.play('out'); Mascot.setFace('happy', 1800); toast($t`記好了，還有 ${money(r)} 等他們還`, back); };
    $('#pc').onclick = () => ok() && copy($t`這次一共 ${cash(total())}，${n} 個人分，每人 ${cash(each())}，謝謝！`);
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
