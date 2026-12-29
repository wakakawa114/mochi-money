// 固定收支：薪水、房租這類到日子自動記一筆。資料和自動入帳在 store.js（收入 incs、支出 outs），這裡是清單、表單和聊天
const isOut = q => ITEMS[q.item].cat !== 'income', repOf = id => [...st().incs, ...st().outs].find(q => q.id === id);
const OUTS = ['rent', 'phone', 'net', 'power', 'water', 'stove', 'insure', 'school', 'tax', 'gym', 'park', 'metro', 'pet', 'baby', 'elder', 'donate', 'daily', 'other']; // 常見的固定支出排前面
const repSay = (n, d) => n === 1 ? $t`每月 ${+d.slice(8)} 號自動加` : $t`${EVERY[n]}自動加，下次 ${soonDay(incNext(d, n))}`;
const soonDay = d => dayDiff(today(), d) > 180 ? fullDate(d) : md(d); // 隔很久的要寫年份，不然像是今年
const incNext = (d, n) => { let m = d.slice(0, 7); do m = addMonths(m, n); while (dueDate(m, +d.slice(8)) <= today()); return dueDate(m, +d.slice(8)); };
function incFavs() { // 常記的收入排前面，不足的用一般人常有的補
  const n = {}, from = daysAgo(365); for (const x of st().tx) if (x.amt > 0 && x.date >= from) { const k = itemOf(x).k; if (ITEMS[k].cat === 'income') n[k] = (n[k] || 0) + 1; }
  return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), 'salary', 'bonus', 'side', 'overtime', 'invest', 'hong', 'rentin', 'cashback', 'refund', 'sell', 'pocket'])].slice(0, 10);
}
// 從某一天開始固定加。那天已經到了就先記這一筆（同一天已經記過一樣的就沿用），之後的到日子才記，中間不補
function addInc(o, date) {
  const undo = snapshot(), s = st(), out = isOut(o), sign = out ? -1 : 1, past = date <= today(), q = { id: uid(), ...o, day: +date.slice(8), next: (past ? incNext(date, o.every) : date).slice(0, 7) };
  if (past) { const same = s.tx.find(x => x.amt * sign > 0 && !x.inc && x.date === date && itemOf(x).k === o.item && (x.org?.cur || s.cur) === o.cur && (x.org?.amt || Math.abs(x.amt)) === o.amt); if (same) same.inc = q.id; else s.tx.push({ id: uid(), date, amt: sign * inBase(o.amt, o.cur, !out), cat: ITEMS[o.item].cat, item: o.item, note: o.name, inc: q.id, ...payPick(o), ...(o.cur !== s.cur && { org: { cur: o.cur, amt: o.amt } }) }); }
  repList(out).push(q); Store.save(); return [undo, q];
}
const incNote = q => { const d = dueDate(q.next, q.day); return q.every === 1 ? $t`每月 ${q.day} 號，下次 ${md(d)}` : $t`${EVERY[q.every]}，下次 ${fullDate(d)}`; };
// 有不是每個月的項目時，畫出接下來 12 個月各會進來、要付多少
function incBars(out) {
  const M = Array.from({ length: 12 }, (_, i) => addMonths(ym(new Date()), i + 1)), L = Store.paydays(M[11] + '-31', repList(out)), V = M.map(m => L.filter(e => e.date.startsWith(m))), sum = V.map(E => E.reduce((a, e) => a + e.v, 0)), top = Math.max(...sum); if (Math.min(...sum) === top) return '';
  return `<div class="card icb"><b>${out ? $t`接下來 12 個月要付的` : $t`接下來 12 個月會進來的`}</b><div>${M.map((m, i) => `<span role="img" aria-label="${ymName(m)} ${money(fix(sum[i], st().cur))}"><small>${sum[i] === top && sum.indexOf(top) === i ? short(top) : ''}</small>${V[i].map(e => `<u style="height:${(e.v / top * 74).toFixed(1)}px;--k:${ITEMS[e.q.item].c}"></u>`).join('')}<em>${+m.slice(5)}</em></span>`).join('')}</div></div>`;
}
function incSheet(out = false) {
  const L = [...repList(out)].sort((a, b) => dueDate(a.next, a.day) < dueDate(b.next, b.day) ? -1 : 1), v = Store.incMonth(L), G = out ? Stat.regular().filter(r => r.x.amt < 0) : []; // G：每個月都有、還沒設自動的
  sheet(`<h2 style="--c:var(--blue)">${out ? $t`固定支出` : $t`固定收入`}${L.length ? `<em>${$t`平均每月 ${money(v)}`}</em>` : ''}</h2><div class="seg" role="group" aria-label="${$t`支出或收入`}"><button type="button" data-o="1" aria-pressed="${out}">${$t`支出`}</button><button type="button" data-o="" aria-pressed="${!out}">${$t`收入`}</button></div>${PIN}
  ${L.length ? `<p class="sub">${$t`到了日子我會自動記一筆，記過的可以再改。`}</p>${incBars(out)}` : `<p class="sub">${out ? $t`房租、電話費、保險這類固定要付的，設一次就會自動記。` : $t`薪水、房租收入這類固定會進來的，設一次就會自動記。`}</p>`}
  <div style="margin-top:12px">${L.map(q => `<button class="row" data-q="${q.id}">${tile(q.item)}<div><b>${nameHtml(repTx(q))}</b><small>${incNote(q)}</small></div><strong class="${out ? '' : 'ok'}">${out ? '' : '+'}${money(q.amt, q.cur)}</strong></button>`).join('')}</div>
  ${G.length ? `<h3>${$t`這幾筆每個月都有，要自動記嗎？`}</h3>${G.map((r, i) => `<div class="row">${txIcon(r.x)}<div><b>${nameHtml(r.x)}</b><small>${$t`上次 ${md(r.x.date)}`}${DOT}${money(-r.x.amt)}</small></div><button type="button" class="pill lite" data-g="${i}">${$t`設成自動`}</button></div>`).join('')}` : ''}
  <button class="cta" id="iadd">${out ? $t`＋ 新增固定支出` : $t`＋ 新增固定收入`}</button>`, { face: 'happy', init(b) {
    b.querySelectorAll('[data-o]').forEach(r => r.onclick = () => !!r.dataset.o !== out && incSheet(!out)); b.querySelectorAll('[data-q]').forEach(r => r.onclick = () => incEdit(repOf(r.dataset.q))); $('#iadd').onclick = () => incEdit(null, {}, out);
    b.querySelectorAll('[data-g]').forEach(r => r.onclick = () => { const { x, day } = G[r.dataset.g], now = ym(new Date()), d = dueDate(now, day); incEdit(null, { item: itemOf(x).k, name: x.note, amt: x.org?.amt || -x.amt, cur: x.org?.cur || st().cur, card: x.card, wal: x.wal, date: G[r.dataset.g].paid || d < today() ? dueDate(addMonths(now, 1), day) : d }, true); }); } });
}
function incEdit(q, pre = {}, out = !!q && isOut(q)) {
  const v = q || { item: out ? 'rent' : 'salary', amt: '', cur: st().cur, every: 1, ...pre }, next = q ? dueDate(q.next, q.day) : pre.date || '', own = v.name && v.name !== ITEMS[v.item].n ? v.name : '', K = [...new Set(out ? [...(OUTS.includes(v.item) ? [] : [v.item]), ...Mine.all(i => i.cat !== 'income').map(i => i.k), ...OUTS] : [...Mine.all(i => i.cat === 'income').map(i => i.k), ...Object.values(INCOME).flatMap(g => g.k)])], C = payOpts(out); let item = v.item;
  sheet(`<h2>${q ? esc(nameText(repTx(q))) : out ? $t`新增固定支出` : $t`新增固定收入`}</h2><form>${amtRow('ia', $t`每次金額`, v.amt, v.cur)}
  <div class="picks one gen" role="group" aria-label="${out ? $t`是什麼支出` : $t`是什麼收入`}">${K.map(k => `<button type="button" data-k="${k}">${art(k)}<small>${ITEMS[k].n}</small></button>`).join('')}</div>
  ${field('in', $t`名稱`, `maxlength="40" autocomplete="off" value="${esc(own)}"`)}
  <div class="two"><label class="f">${$t`多久一次`}<select id="iv">${Object.keys(EVERY).map(k => `<option value="${k}" ${+k === v.every ? 'selected' : ''}>${EVERY[k]}</option>`).join('')}</select></label>${field('id_', out ? $t`下次扣款日` : $t`下次進帳日`, `type="date" min="${today()}" value="${next}" data-ph="${$t`選日期`}"${next ? '' : ' class="nil"'}`)}</div>
  ${C.length ? `<label class="f">${out ? $t`從哪裡扣` : $t`存到哪裡`}${paySel('icd', C, v)}</label>` : ''}
  ${q ? `<p class="sub">${$t`改了只影響之後的，記過的帳不變。`}</p>` : out ? `<p class="sub">${$t`每次金額不一樣的，先填平常的數字，記了再改。`}</p>` : ''}<p class="err" role="alert"></p><button class="cta">${q ? $t`儲存` : $t`加入`}</button>${q ? delBtn('ix', $t`不再自動加`) : ''}</form>`, { init(r) {
    const pick = () => { r.querySelectorAll('[data-k]').forEach(z => z.classList.toggle('on', z.dataset.k === item)); $('#in').placeholder = ITEMS[item].n; const on = r.querySelector('.gen .on'); on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 120; }; r.querySelectorAll('[data-k]').forEach(z => z.onclick = () => { item = z.dataset.k; pick(); }); pick();
    const hint = wireAmt('ia', (a, c) => a && +$('#iv').value > 1 ? $t`平均每月 ${cash(fix(inBase(a, c, !out) / $('#iv').value, st().cur))}` : '', !out); $('#iv').onchange = hint; const dt = $('#id_'); dt.oninput = dt.onchange = () => dt.classList.toggle('nil', !dt.value);
    const f = r.querySelector('form'); f.noValidate = true; f.onsubmit = e => { e.preventDefault(); const amt = num($('#ia').value), d = $('#id_').value, err = t => r.querySelector('.err').textContent = t; if (!(amt > 0)) return err($t`請輸入每次的金額。`); if (!d) return err(out ? $t`請選下次扣款日。` : $t`請選下次進帳的日子。`); if (d !== next && d < today()) return err(out ? $t`下次扣款日要選今天或之後。` : $t`下次進帳日要選今天或之後。`);
      const undo = snapshot(), o = { item, name: $('#in').value.trim() || ITEMS[item].n, amt, cur: $('#iac').value, every: +$('#iv').value, ...payOf($('#icd')?.value) };
      if (q) { if (d !== next) { o.day = +d.slice(8); o.next = d.slice(0, 7); } Object.assign(repOf(q.id), o); Store.sync(); Store.save(); } else addInc(o, d);
      incSheet(out); toast(q ? $t`已儲存` : $t`已加入 ${nameText(repTx(o))}`, () => { undo(); incSheet(out); }); };
    if (q) $('#ix').onclick = () => { const undo = snapshot(), L = repList(out); L.splice(L.findIndex(z => z.id === q.id), 1); Store.save(); incSheet(out); toast($t`不會再自動加，記過的帳還在`, () => { undo(); incSheet(out); }); };
  } });
}

/* ---------- 聊天 ---------- */
// every 多久一次（先比長的）、day 幾號、mon 幾月（每年、每季、每半年才看）、fixed 在講固定收入、bills 在講固定支出、ask 在問問題、no 只是在說大概花多少
const INC_RE = {
  zh: { every: [[/每(?:一)?季|每\s*(?:3|三)\s*個?月/, 3], [/每半年|半年一次|每\s*(?:6|六)\s*個?月/, 6], [/每年|一年一次/, 12], [/每個?月|每月|月領|自動加/, 1]], day: /(?<d>\d{1,2})\s*[號日]/, mon: /(?<m>\d{1,2})\s*月(?:份)?/, fixed: /固定收入|固定.*進帳|自動加.*收入/, bills: /固定(?:支出|開銷|花費|扣款)|自動加.*支出/, no: /花|存|大概|大約|差不多/, ask: /多少|幾|何時|什麼|哪|平均|[?？嗎呢]/ },
  en: { every: [[/\bquarterly\b|\b(?:every|each|per) quarter\b|\bevery (?:3|three) months\b/, 3], [/\bevery (?:6|six) months\b|\btwice a year\b|\bhalf-?yearly\b/, 6], [/\b(?:every|each|per|a) year\b|\byearly\b|\bannual(?:ly)?\b/, 12], [/\b(?:every|each|per|a) month\b|\bmonthly\b/, 1]], day: /\b(?:on\s+)?(?:the\s+)?(?<d>\d{1,2})(?:st|nd|rd|th)\b(?:\s+of)?/, mon: /\b(?:(?:in|of|on|every)\s+)?(?<mn>jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|(?<=\b(?:in|of|on) )may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/, fixed: /\b(?:recurring|regular|fixed) income\b/, bills: /\b(?:recurring|regular|fixed) (?:expenses?|bills?|costs?|payments?|spending)\b/, no: /\bspen[dt]\b|\bsav(?:e|ing)\b|\babout\b|\baround\b/, ask: /\bhow\b|\bwhen\b|\bwhat\b|\bwhich\b|average|\?/ },
  ja: { every: [[/四半期|3\s*[かヶカ]月(?:ごと|おき|に1回)/, 3], [/半年(?:ごと|に1回)|6\s*[かヶカ]月ごと/, 6], [/毎年|年1回|年に1回/, 12], [/毎月|月々/, 1]], day: /(?<d>\d{1,2})\s*日(?:に)?/, mon: /(?<m>\d{1,2})\s*月/, fixed: /定期収入|固定収入/, bills: /固定費|定期支出|固定支出/, no: /使[うっい]|貯金|くらい|ぐらい|だいたい/, ask: /いくら|いつ|何|どれ|平均|[?？]/ },
  ko: { every: [[/분기(?:마다|별)|3\s*개월(?:마다|에 한 ?번)/, 3], [/반년마다|6\s*개월마다/, 6], [/매년|해마다|1년에 한 ?번/, 12], [/매달|매월|다달이/, 1]], day: /(?<d>\d{1,2})\s*일(?:에)?/, mon: /(?<m>\d{1,2})\s*월(?:에)?/, fixed: /고정 ?수입|정기 ?수입/, bills: /고정 ?(?:지출|비)|정기 ?지출/, no: /쓰|써|썼|저축|정도|대략/, ask: /얼마|언제|몇|무엇|뭐|평균|\?/ },
  es: { every: [[/\btrimestral(?:mente)?\b|cada trimestre|cada (?:3|tres) meses/, 3], [/\bsemestral(?:mente)?\b|cada (?:6|seis) meses/, 6], [/cada ano|al ano\b|\banual(?:mente)?\b|todos los anos/, 12], [/cada mes|al mes\b|\bmensual(?:mente)?\b|todos los meses/, 1]], day: /\b(?:el\s+)?dia\s+(?<d>\d{1,2})\b(?:\s+de)?|\bel\s+(?<d2>\d{1,2})\b(?:\s+de)?/, mon: /\b(?:(?:en|de)\s+)?(?<mn>enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/, fixed: /ingresos? fijos?|ingresos? recurrentes?/, bills: /gastos? fijos?|gastos? recurrentes?|pagos? fijos?/, no: /\bgast(?:o|e|amos|ar)\b|\bahorr\w*\b|\bunos\b|\bmas o menos\b/, ask: /cuant|cuando|\bque\b|cual|promedio|\?/ },
};
const incRe = raw => INC_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || INC_RE.en;
// 「每月 5 號薪水 45000」：認出多久一次、幾號、多少錢；只看字，不改資料，可以單獨測試
function incThink(raw) {
  const L = incRe(raw), low = s => L === INC_RE.zh ? (z => z.length === s.length ? z : s)(Brain.nx(s)).toLowerCase() : L === INC_RE.es ? s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s.toLowerCase(); let t = L === INC_RE.zh ? Brain.spoken(raw) : raw.normalize('NFC'); const q = low(t);
  if (L.ask.test(q)) return null; const e = L.every.find(([re]) => re.test(q)); if (!e) return /\d/.test(q) ? null : L.fixed.test(q) ? { do: 'list' } : L.bills.test(q) ? { do: 'list', out: true } : null;
  const cut = re => { const m = low(t).match(re); if (m) t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return m; }; cut(e[0]); const mo = e[1] > 1 && cut(L.mon), mon = mo ? +mo.groups.m || (L === INC_RE.es ? ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] : ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']).indexOf(mo.groups.mn.slice(0, 3)) + 1 : 0, d = cut(L.day), day = d && +(d.groups.d || d.groups.d2);
  const o = parse(t); if (o.intent !== 'log' || !(o.amt > 0) || o.svc && (o.item === o.cat || !OUTS.includes(o.item)) || ['sub', 'debt'].includes(o.cat) || day && (day < 1 || day > 31) || mon > 12 || o.cat !== 'income' && (L.no.test(q) || o.people || many(t))) return null; const item = ITEMS[o.item]?.cat === o.cat ? o.item : o.cat;
  return { do: 'add', o: { item, name: (o.note || ITEMS[item].n).slice(0, 40), amt: o.amt, cur: CUR[o.cur] ? o.cur : st().cur, every: e[1] }, raw, day: day || 0, ...(mon && { mon }) };
}
async function incTalk(g) {
  if (g.do === 'list') { const out = !!g.out, L = repList(out), v = Store.incMonth(L); await bot(out ? L.length ? $t`你有 ${L.length} 筆固定支出，平均每月 ${money(v)}。` : $t`還沒有固定支出，來加一筆。` : L.length ? $t`你有 ${L.length} 筆固定收入，平均每月 ${money(v)}。` : $t`還沒有固定收入，來加一筆。`); return L.length || out && Stat.regular().some(r => r.x.amt < 0) ? incSheet(out) : incEdit(null, {}, out); }
  const o = g.o, out = isOut(o); { const z = { raw: g.raw, note: o.name, cat: ITEMS[o.item].cat }, c = swiped(z); if (c.card || c.wal) { Object.assign(o, c); o.name = z.note || ITEMS[o.item].n; } } // 說「刷卡」就從那張卡扣
  const L = repList(out), same = x => x.amt * (out ? -1 : 1) > 0 && itemOf(x).k === o.item, now = ym(new Date()), was = L.find(q => q.item === o.item && q.name === o.name), manage = [out ? $t`看固定支出` : $t`看固定收入`, () => incSheet(out)]; let undo, q = was, late = '';
  if (was) { undo = snapshot(); Object.assign(was, { amt: o.amt, cur: o.cur, every: o.every }); if (g.mon || g.day && g.day !== was.day) { was.day = g.day || was.day; let m = g.mon ? now.slice(0, 5) + pad(g.mon) : now; while (dueDate(m, was.day) <= today()) m = addMonths(m, g.mon ? o.every : 1); was.next = m; } Store.save(); }
  else {
    const at = g.mon ? now.slice(0, 5) + pad(g.mon) : now, had = !g.day && !g.mon && st().tx.filter(x => !x.inc && same(x) && dayDiff(x.date, today()) >= 0 && dayDiff(x.date, today()) < 28 && (x.org?.cur || st().cur) === o.cur && (x.org?.amt || Math.abs(x.amt)) === o.amt).sort(byDate)[0]; // 沒說幾號、這個月已經記過一樣的，就照那天
    const d = had ? had.date : g.day || g.mon ? dueDate(at, g.day || 1) : today(), gone = d < today() && !had; let m = at; if (gone) while (dueDate(m, g.day || 1) < today()) m = addMonths(m, g.mon ? o.every : 1);
    [undo, q] = addInc(o, gone ? dueDate(m, g.day || 1) : d); q.day = g.day || q.day; Store.save(); if (gone && at === now && !st().tx.some(x => x.date.startsWith(now) && same(x))) late = d; }
  refresh(); Mascot.setFace('happy', 1800); await bot(was ? $t`改好了，${nameText(repTx(q))}之後每次是 ${money(q.amt, q.cur)}，下次 ${soonDay(dueDate(q.next, q.day))}。` : $t`好，${nameText(repTx(q))} ${money(q.amt, q.cur)} 會自動加，下次 ${soonDay(dueDate(q.next, q.day))}。`);
  return chips([[$t`復原`, () => { undo(); bot($t`好，改回來了。`); }], ...(late ? [[$t`${md(late)} 的也記上`, () => { Store.addTx({ date: late, amt: (out ? -1 : 1) * inBase(o.amt, o.cur, !out), cat: ITEMS[o.item].cat, item: o.item, note: o.name, inc: q.id, ...payPick(q), ...(o.cur !== st().cur && { org: { cur: o.cur, amt: o.amt } }) }); refresh(); bot($t`記好了。`); }]] : []), manage]);
}
