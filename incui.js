// 固定收入：薪水這類到日子自動記一筆。資料和自動入帳在 store.js（incs），這裡是清單、表單和聊天
const repSay = (n, d) => n === 1 ? $t`每月 ${+d.slice(8)} 號自動加` : $t`${EVERY[n]}自動加，下次 ${soonDay(incNext(d, n))}`;
const soonDay = d => dayDiff(today(), d) > 180 ? fullDate(d) : md(d); // 隔很久的要寫年份，不然像是今年
const incNext = (d, n) => { let m = d.slice(0, 7); do m = addMonths(m, n); while (dueDate(m, +d.slice(8)) <= today()); return dueDate(m, +d.slice(8)); };
function incFavs() { // 常記的收入排前面，不足的用一般人常有的補
  const n = {}, from = daysAgo(365); for (const x of st().tx) if (x.amt > 0 && x.date >= from) { const k = itemOf(x).k; if (ITEMS[k].cat === 'income') n[k] = (n[k] || 0) + 1; }
  return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), 'salary', 'bonus', 'side', 'overtime', 'invest', 'hong', 'rentin', 'cashback', 'refund', 'sell', 'pocket'])].slice(0, 10);
}
// 從某一天開始固定加。那天已經到了就先記這一筆（同一天已經記過一樣的就沿用），之後的到日子才記，中間不補
function addInc(o, date) {
  const undo = snapshot(), s = st(), past = date <= today(), q = { id: uid(), ...o, day: +date.slice(8), next: (past ? incNext(date, o.every) : date).slice(0, 7) };
  if (past) { const same = s.tx.find(x => x.amt > 0 && !x.inc && x.date === date && itemOf(x).k === o.item && (x.org?.cur || s.cur) === o.cur && (x.org?.amt || x.amt) === o.amt); if (same) same.inc = q.id; else s.tx.push({ id: uid(), date, amt: inBase(o.amt, o.cur, true), cat: 'income', item: o.item, note: o.name, inc: q.id, ...(o.cur !== s.cur && { org: { cur: o.cur, amt: o.amt } }) }); }
  s.incs.push(q); Store.save(); return [undo, q];
}
const incNote = q => { const d = dueDate(q.next, q.day); return q.every === 1 ? $t`每月 ${q.day} 號，下次 ${md(d)}` : $t`${EVERY[q.every]}，下次 ${fullDate(d)}`; };
// 有不是每個月的收入時，畫出接下來 12 個月各會進來多少
function incBars() {
  const M = Array.from({ length: 12 }, (_, i) => addMonths(ym(new Date()), i + 1)), L = Store.paydays(M[11] + '-31'), V = M.map(m => L.filter(e => e.date.startsWith(m))), sum = V.map(E => E.reduce((a, e) => a + e.v, 0)), top = Math.max(...sum); if (Math.min(...sum) === top) return '';
  return `<div class="card icb"><b>${$t`接下來 12 個月會進來的`}</b><div>${M.map((m, i) => `<span role="img" aria-label="${ymName(m)} ${money(fix(sum[i], st().cur))}"><small>${sum[i] === top && sum.indexOf(top) === i ? short(top) : ''}</small>${V[i].map(e => `<u style="height:${(e.v / top * 74).toFixed(1)}px;--k:${ITEMS[e.q.item].c}"></u>`).join('')}<em>${+m.slice(5)}</em></span>`).join('')}</div></div>`;
}
function incSheet() {
  const L = [...st().incs].sort((a, b) => dueDate(a.next, a.day) < dueDate(b.next, b.day) ? -1 : 1), v = Store.incMonth();
  sheet(`<h2 style="--c:var(--blue)">${$t`固定收入`}${L.length ? `<em>${$t`平均每月 ${money(v)}`}</em>` : ''}</h2>${L.length ? `<p class="sub">${$t`到了日子我會自動記一筆，記過的可以再改。`}</p>${incBars()}` : `<p class="sub">${$t`薪水、房租收入這類固定會進來的，設一次就會自動記。`}</p>`}
  <div style="margin-top:12px">${L.map(q => `<button class="row" data-q="${q.id}">${tile(q.item)}<div><b>${esc(q.name)}</b><small>${incNote(q)}</small></div><strong class="ok">+${money(q.amt, q.cur)}</strong></button>`).join('')}</div><button class="cta" id="iadd">${$t`＋ 新增固定收入`}</button>`, { face: 'happy', init(b) {
    b.querySelectorAll('[data-q]').forEach(r => r.onclick = () => incEdit(st().incs.find(q => q.id === r.dataset.q))); $('#iadd').onclick = () => incEdit(); } });
}
function incEdit(q, pre = {}) {
  const v = q || { item: 'salary', amt: '', cur: st().cur, every: 1, ...pre }, next = q ? dueDate(q.next, q.day) : pre.date || '', own = v.name && v.name !== ITEMS[v.item].n ? v.name : ''; let item = v.item;
  sheet(`<h2>${q ? esc(q.name) : $t`新增固定收入`}</h2><form>${amtRow('ia', $t`每次金額`, v.amt, v.cur)}
  <div class="picks one gen" role="group" aria-label="${$t`是什麼收入`}">${Object.values(INCOME).flatMap(g => g.k).map(k => `<button type="button" data-k="${k}">${art(k)}<small>${ITEMS[k].n}</small></button>`).join('')}</div>
  ${field('in', $t`名稱`, `maxlength="40" autocomplete="off" value="${esc(own)}"`)}
  <div class="two"><label class="f">${$t`多久一次`}<select id="iv">${Object.keys(EVERY).map(k => `<option value="${k}" ${+k === v.every ? 'selected' : ''}>${EVERY[k]}</option>`).join('')}</select></label>${field('id_', $t`下次進帳日`, `type="date" min="${today()}" value="${next}" data-ph="${$t`選日期`}"${next ? '' : ' class="nil"'}`)}</div>
  ${q ? `<p class="sub">${$t`改了只影響之後的，記過的帳不變。`}</p>` : ''}<p class="err" role="alert"></p><button class="cta">${q ? $t`儲存` : $t`加入`}</button>${q ? `<button type="button" class="cta bad" id="ix">${$t`不再自動加`}</button>` : ''}</form>`, { init(r) {
    const pick = () => { r.querySelectorAll('[data-k]').forEach(z => z.classList.toggle('on', z.dataset.k === item)); $('#in').placeholder = ITEMS[item].n; const on = r.querySelector('.gen .on'); on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 120; }; r.querySelectorAll('[data-k]').forEach(z => z.onclick = () => { item = z.dataset.k; pick(); }); pick();
    const hint = wireAmt('ia', (a, c) => a && +$('#iv').value > 1 ? $t`平均每月 ${money(fix(Rates.conv(a, c, st().cur) / $('#iv').value, st().cur))}` : '', true); $('#iv').onchange = hint; const dt = $('#id_'); dt.oninput = dt.onchange = () => dt.classList.toggle('nil', !dt.value);
    const f = r.querySelector('form'); f.noValidate = true; f.onsubmit = e => { e.preventDefault(); const amt = num($('#ia').value), d = $('#id_').value, err = t => r.querySelector('.err').textContent = t; if (!(amt > 0)) return err($t`請輸入每次的金額。`); if (!d) return err($t`請選下次進帳的日子。`); if (d !== next && d < today()) return err($t`下次進帳日要選今天或之後。`);
      const undo = snapshot(), o = { item, name: $('#in').value.trim() || ITEMS[item].n, amt, cur: $('#iac').value, every: +$('#iv').value };
      if (q) { if (d !== next) { o.day = +d.slice(8); o.next = d.slice(0, 7); } Object.assign(q, o); Store.sync(); Store.save(); } else addInc(o, d);
      incSheet(); toast(q ? $t`已儲存` : $t`已加入 ${o.name}`, () => { undo(); incSheet(); }); };
    if (q) $('#ix').onclick = () => { const undo = snapshot(); st().incs = st().incs.filter(z => z.id !== q.id); Store.save(); incSheet(); toast($t`不會再自動加，記過的帳還在`, () => { undo(); incSheet(); }); };
  } });
}

/* ---------- 聊天 ---------- */
// every 多久一次（先比長的）、day 幾號、fixed 在講固定收入、ask 在問問題
const INC_RE = {
  zh: { every: [[/每(?:一)?季|每\s*(?:3|三)\s*個?月/, 3], [/每半年|半年一次|每\s*(?:6|六)\s*個?月/, 6], [/每年|一年一次/, 12], [/每個?月|每月|月領|自動加/, 1]], day: /(?<d>\d{1,2})\s*[號日]/, fixed: /固定收入|固定.*進帳|自動加.*收入/, ask: /多少|幾|何時|什麼|哪|平均|[?？嗎呢]/ },
  en: { every: [[/\bquarterly\b|\b(?:every|each|per) quarter\b|\bevery (?:3|three) months\b/, 3], [/\bevery (?:6|six) months\b|\btwice a year\b|\bhalf-?yearly\b/, 6], [/\b(?:every|each|per|a) year\b|\byearly\b|\bannual(?:ly)?\b/, 12], [/\b(?:every|each|per|a) month\b|\bmonthly\b/, 1]], day: /\b(?:on\s+)?(?:the\s+)?(?<d>\d{1,2})(?:st|nd|rd|th)\b(?:\s+of)?/, fixed: /\b(?:recurring|regular|fixed) income\b/, ask: /\bhow\b|\bwhen\b|\bwhat\b|\bwhich\b|average|\?/ },
  ja: { every: [[/四半期|3\s*[かヶカ]月(?:ごと|おき|に1回)/, 3], [/半年(?:ごと|に1回)|6\s*[かヶカ]月ごと/, 6], [/毎年|年1回|年に1回/, 12], [/毎月|月々/, 1]], day: /(?<d>\d{1,2})\s*日(?:に)?/, fixed: /定期収入|固定収入/, ask: /いくら|いつ|何|どれ|平均|[?？]/ },
  ko: { every: [[/분기(?:마다|별)|3\s*개월(?:마다|에 한 ?번)/, 3], [/반년마다|6\s*개월마다/, 6], [/매년|해마다|1년에 한 ?번/, 12], [/매달|매월|다달이/, 1]], day: /(?<d>\d{1,2})\s*일(?:에)?/, fixed: /고정 ?수입|정기 ?수입/, ask: /얼마|언제|몇|무엇|뭐|평균|\?/ },
  es: { every: [[/\btrimestral(?:mente)?\b|cada trimestre|cada (?:3|tres) meses/, 3], [/\bsemestral(?:mente)?\b|cada (?:6|seis) meses/, 6], [/cada ano|al ano\b|\banual(?:mente)?\b|todos los anos/, 12], [/cada mes|al mes\b|\bmensual(?:mente)?\b|todos los meses/, 1]], day: /\b(?:el\s+)?dia\s+(?<d>\d{1,2})\b(?:\s+de)?|\bel\s+(?<d2>\d{1,2})\b(?:\s+de)?/, fixed: /ingresos? fijos?|ingresos? recurrentes?/, ask: /cuant|cuando|\bque\b|cual|promedio|\?/ },
};
const incRe = raw => INC_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || INC_RE.en;
// 「每月 5 號薪水 45000」：認出多久一次、幾號、多少錢；只看字，不改資料，可以單獨測試
function incThink(raw) {
  const L = incRe(raw), low = s => L === INC_RE.zh ? (z => z.length === s.length ? z : s)(Brain.nx(s)).toLowerCase() : L === INC_RE.es ? s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s.toLowerCase(); let t = L === INC_RE.zh ? Brain.spoken(raw) : raw.normalize('NFC'); const q = low(t);
  if (L.ask.test(q)) return null; const e = L.every.find(([re]) => re.test(q)); if (!e) return L.fixed.test(q) && !/\d/.test(q) ? { do: 'list' } : null;
  const cut = re => { const m = low(t).match(re); if (m) t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return m; }; cut(e[0]); const d = cut(L.day), day = d && +(d.groups.d || d.groups.d2);
  const o = parse(t); if (o.intent !== 'log' || !(o.amt > 0) || o.cat !== 'income' || day && (day < 1 || day > 31)) return null; const item = ITEMS[o.item]?.cat === 'income' ? o.item : 'income';
  return { do: 'add', o: { item, name: (o.note || ITEMS[item].n).slice(0, 40), amt: o.amt, cur: CUR[o.cur] ? o.cur : st().cur, every: e[1] }, day: day || 0 };
}
async function incTalk(g) {
  if (g.do === 'list') { await bot(st().incs.length ? $t`你有 ${st().incs.length} 筆固定收入，平均每月 ${money(Store.incMonth())}。` : $t`還沒有固定收入，來加一筆。`); return st().incs.length ? incSheet() : incEdit(); }
  const o = g.o, now = ym(new Date()), was = st().incs.find(q => q.item === o.item && q.name === o.name), manage = [$t`看固定收入`, incSheet]; let undo, q = was, late = '';
  if (was) { undo = snapshot(); Object.assign(was, { amt: o.amt, cur: o.cur, every: o.every }); if (g.day && g.day !== was.day) { was.day = g.day; let m = now; while (dueDate(m, g.day) <= today()) m = addMonths(m, 1); was.next = m; } Store.save(); }
  else { const d = g.day ? dueDate(now, g.day) : today(), gone = d < today(); [undo, q] = addInc(o, gone ? dueDate(addMonths(now, 1), g.day) : d); q.day = g.day || q.day; Store.save(); if (gone && !st().tx.some(x => x.amt > 0 && x.date.startsWith(now) && itemOf(x).k === o.item)) late = d; }
  refresh(); Mascot.setFace('happy', 1800); await bot(was ? $t`改好了，${q.name}之後每次是 ${money(q.amt, q.cur)}，下次 ${soonDay(dueDate(q.next, q.day))}。` : $t`好，${q.name} ${money(q.amt, q.cur)} 會自動加，下次 ${soonDay(dueDate(q.next, q.day))}。`);
  return chips([[$t`復原`, () => { undo(); bot($t`好，改回來了。`); }], ...(late ? [[$t`${md(late)} 的也記上`, () => { Store.addTx({ date: late, amt: inBase(o.amt, o.cur, true), cat: 'income', item: o.item, note: o.name, inc: q.id, ...(o.cur !== st().cur && { org: { cur: o.cur, amt: o.amt } }) }); refresh(); bot($t`記好了。`); }]] : []), manage]);
}
