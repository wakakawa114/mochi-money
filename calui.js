// 扣款日加進手機的行事曆：網頁 App 不能自己排通知，所以做成 .ics 檔，由行事曆 App 到時間提醒。資料不經過任何伺服器
// 手機不會更新已經加過的事件，所以記下加過哪些（Store.s.cal = { 編號: { sig, name } }），之後只給新的和改過的
function calItems() {
  const s = st(), t = today(), L = [], amt = (v, c) => s.calA ? ' ' + cash(v, c) : '';
  for (const b of Store.active()) L.push({ id: 's-' + b.id, icon: ic(b), name: b.name, title: (b.trial ? $t`${b.name} 試用到期，開始扣款` : $t`${b.name} 扣款`) + amt(b.price, b.cur), date: dueDate(b.next, b.day), day: b.day, every: b.every });
  for (const q of s.outs) if (!q.wd) L.push({ id: 'o-' + q.id, icon: tile(q.item), name: q.name, q, title: $t`${nameText(repTx(q))} 扣款` + amt(q.amt, q.cur), was: $t`${q.name} 扣款` + amt(q.amt, q.cur), date: dueDate(q.next, q.day), day: q.day, every: q.every });
  for (const d of Debt.loans(s)) { const q = seeDebt(d); if (!q.done) L.push({ id: 'd-' + d.id, icon: evIcon({ d }), name: d.name, title: $t`${d.name} 扣款` + amt(d.pay), date: q.date, day: d.day, every: 1, count: q.L.length, last: q.last }); }
  for (const c of Debt.cards(s)) { const q = Debt.card(s, c), date = c.auto || q.last.due < t || !q.bill ? q.now.due : q.last.due; L.push({ id: 'c-' + c.id, icon: evIcon({ d: c }), name: c.name, title: c.auto ? $t`${c.name} 自動扣卡費` : $t`繳${c.name}的卡費`, date, day: c.day, every: 1 }); }
  for (const e of L) { const [y, m] = e.date.split('-').map(Number); e.sig = [e.was || e.title /* 標題後來多了項目名，比對照舊，已經加過的才不會變成「改過了」 */, e.day, e.every, (y * 12 + m) % e.every, e.last || '', s.calR].join('|'); const had = s.cal[e.id]; e.state = !had ? 'new' : had.sig === e.sig ? 'ok' : 'old'; }
  return L.sort((a, b) => a.date < b.date ? -1 : 1);
}
// 已經加過、但之後改掉或停掉的，要自己到行事曆刪
const calGone = L => Object.entries(st().cal).filter(([id]) => !L.some(e => e.id === id)).map(([id, v]) => ({ id, name: v.name }));
function calFile(L, now = new Date()) {
  const hash = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); }, text = t => t.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' '), enc = new TextEncoder();
  const fold = l => { let out = '', n = 0; for (const c of l) { const k = enc.encode(c).length; if (n + k > 73) { out += '\r\n '; n = 1; } out += c; n += k; } return out; }; // 一行最多 75 個位元組，中文不能切一半
  const R = { 0: 'PT9H', 1: '-PT15H', 3: '-PT63H' }[st().calR], stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mochi Money//Bills//EN', 'CALSCALE:GREGORIAN', ...L.flatMap(e => ['BEGIN:VEVENT', `UID:mochi-${e.id}-${hash(e.sig)}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${e.date.replaceAll('-', '')}`, `SUMMARY:${text(e.title)}`,
    `RRULE:FREQ=MONTHLY${e.every > 1 ? `;INTERVAL=${e.every}` : ''}${e.day > 28 ? `;BYMONTHDAY=${Array.from({ length: e.day - 27 }, (_, i) => 28 + i).join()};BYSETPOS=-1` : ''}${e.count ? `;COUNT=${e.count}` : ''}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(e.title)}`, `TRIGGER:${R}`, 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const calMark = L => { for (const e of L) st().cal[e.id] = { sig: e.sig, name: e.name }; Store.save(); };
const calWhen = { 0: $t`當天早上 9 點`, 1: $t`前一天早上 9 點`, 3: $t`三天前早上 9 點` };
const calLine = () => { const L = calItems(), n = L.filter(e => e.state !== 'ok').length; return st().demo || !L.length ? $t`到日子手機會跳通知` : !Object.keys(st().cal).length ? $t`${L.length} 個扣款日，到日子手機會跳通知` : n ? $t`有 ${n} 個還沒加，或是改過了` : $t`${L.length} 個都加好了`; };
const calRow = () => `<button class="row" id="cal_"><span class="tile" style="--k:#f0653f">${art('cal')}</span><div><b>${$t`扣款日加進行事曆`}</b><small>${calLine()}</small></div>${I.next}</button>`;
let calUrl = '';
function calSheet(all) {
  const s = st(), L = calItems(), P = all ? L : L.filter(e => e.state !== 'ok'), old = L.filter(e => e.state === 'old'), gone = calGone(L), bye = [...old, ...gone]; URL.revokeObjectURL(calUrl); calUrl = P.length && !s.demo ? URL.createObjectURL(new Blob([calFile(P)], { type: 'text/calendar' })) : '';
  const say = e => `${EVERY[e.every]}${DOT}${$t`下次 ${soonDay(e.date)}`}${e.count ? DOT + $t`還有 ${e.count} 期` : ''}`;
  sheet(`<h2>${$t`扣款日加進行事曆`}</h2><p class="sub">${$t`到了時間由手機的行事曆提醒你，不用打開麻糬。`}</p>${s.demo ? `<p class="sub">${$t`現在是示範資料，先開始記自己的帳再加。`}</p><button class="cta" id="kd">${$t`開始記我的帳`}</button>` : !L.length ? `<p class="sub">${$t`還沒有扣款日。先加訂閱、固定支出或要還的錢。`}</p>` : `
  ${bye.length ? `<div class="card cbye"><b>${$t`這幾個要到行事曆刪掉舊的`}</b><small>${bye.map(e => esc(s.cal[e.id].name)).join(LIST)}</small><small>${$t`我不能改手機裡已經加過的，所以會重新加一個。`}</small>${gone.length && !old.length ? `<button type="button" class="pill lite" id="kg">${$t`刪好了`}</button>` : ''}</div>` : ''}
  <div class="two"><label class="f">${$t`什麼時候提醒`}<select id="kr">${Object.entries(calWhen).map(([k, n]) => `<option value="${k}" ${+k === s.calR ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="f">${$t`通知上寫金額`}<select id="ka"><option value="">${$t`不寫`}</option><option value="1" ${s.calA ? 'selected' : ''}>${$t`要寫`}</option></select></label></div>
  <div id="kl_">${P.length ? `<a class="cta" id="kgo" href="${calUrl}"${IOS ? '' : ` download="${$t`麻糬扣款日`}.ics"`}>${$t`加入 ${P.length} 個扣款日`}</a>` : `<button type="button" class="cta done" disabled>${$t`✓ 都加好了`}</button><div class="links"><button type="button" class="ink" id="kall">${$t`全部重新加一次`}</button></div>`}</div>
  <div style="margin-top:12px">${L.map(e => `<div class="row">${e.icon}<div><b>${evName(e)}</b><small>${say(e)}</small></div>${e.state === 'ok' ? `<small class="ok">${$t`已加入`}</small>` : e.state === 'old' ? `<small class="no">${$t`改過了`}</small>` : ''}</div>`).join('')}</div>`}`, { face: 'happy', init(b) {
    if ($('#kd')) $('#kd').onclick = startSheet; if ($('#kr')) $('#kr').onchange = e => { s.calR = +e.target.value; Store.save(); calSheet(all); }; if ($('#ka')) $('#ka').onchange = e => { s.calA = !!e.target.value; Store.save(); calSheet(all); };
    if ($('#kall')) $('#kall').onclick = () => calSheet(true); const wipe = () => { for (const e of gone) delete s.cal[e.id]; }; if ($('#kg')) $('#kg').onclick = () => { wipe(); Store.save(); calSheet(); };
    // 有沒有真的加進去，網頁看不到，所以請使用者按一下
    if ($('#kgo')) $('#kgo').onclick = () => setTimeout(() => { if (!$('#kl_')) return; $('#kl_').innerHTML = `<p class="sub">${IOS ? $t`在跳出來的畫面按加入，再回到這裡。` : $t`打開下載的檔案，選行事曆。`}</p><button type="button" class="cta" id="kok">${$t`加好了`}</button><button type="button" class="cta lite" id="kre">${$t`再開一次`}</button>`;
      $('#kok').onclick = () => { calMark(P); wipe(); Store.save(); Mascot.setFace('happy', 1800); calSheet(); toast($t`好，到時候手機會提醒你`); }; $('#kre').onclick = () => calSheet(all); }, 900); } });
}
