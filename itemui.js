// 自訂項目：自己取名字、挑圖示。資料在 store.js（items），登記進 ITEMS 的部分在 art.js（Mine），這裡是表單和清單
const MYCATS = ['food', 'move', 'shop', 'home', 'fun', 'health', 'other'];
// 在目前的表單上再疊一頁，回來時原本填的都還在（搬走的是同一批元素，不是重畫）
function sheetOver(open) {
  const s = $('#sheet'), keep = [...sheetBody.childNodes], del = $('#sheet>.del'), tall = s.classList.contains('tall'), key = s.onkeydown, top = sheetBody.scrollTop, again = sheetAgain;
  open(() => { $('#sheet>.del')?.remove(); sheetBody.replaceChildren(...keep); if (del) s.append(del); s.classList.toggle('tall', tall); s.onkeydown = key; sheetAgain = again; sheetBody.scrollTop = top; sheetBody.style.scrollPaddingTop = pinH() + 8 + 'px'; reposition(); });
}
// k：改哪一個；cat、g：先放在哪一類；done(k)：加好、改好回傳代號，刪掉回傳 ''，沒做回傳 undefined
function itemEdit({ k, cat = '', g = '', income = false, done }) {
  const q = k && ITEMS[k], groups = income ? Object.entries(INCOME).map(([z, v]) => [z, v.n]) : MYCATS.map(z => [z, CATS[z].n]); let at = q ? income ? q.g : q.cat : income ? g || 'more' : cat || 'other', pic = q?.i || 'star', own = !!q, set = !!(q || cat || g);
  sheet(`<h2>${q ? $t`改這個項目` : income ? $t`新增收入項目` : $t`新增支出項目`}</h2><form id="mf_">${field('mn_', $t`名稱`, `maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="${income ? $t`例如：房客押金` : $t`例如：拜拜、保母費`}" value="${q ? esc(q.n) : ''}"`)}
  <div class="f">${$t`放在哪一類`}</div><div class="picks one" id="mg_" role="group" aria-label="${$t`放在哪一類`}">${groups.map(([z, n]) => `<button type="button" data-g="${z}">${n}</button>`).join('')}</div>
  <div class="f">${$t`圖示`}</div><div id="mp_" role="group" aria-label="${$t`圖示`}">${PICS.map((p, i) => `<button type="button" data-p="${p}" aria-label="${$t`圖示`} ${ITEMS[p]?.n || i + 1}">${art(p)}</button>`).join('')}</div>
  <label class="chk" id="mo_" hidden><input type="checkbox" checked><span></span></label><p class="err" role="alert"></p><button class="cta">${q ? $t`儲存` : $t`加入`}</button><button type="button" class="cta lite" id="mb_">${$t`返回`}</button>${q ? delBtn('mx_', $t`刪除這個項目`) : ''}</form>`, { init(b) {
    const show = go => { b.querySelectorAll('[data-g]').forEach(z => z.classList.toggle('on', z.dataset.g === at)); b.querySelectorAll('[data-p]').forEach(z => z.setAttribute('aria-pressed', z.dataset.p === pic)); hold(pic); if (go) for (const e of b.querySelectorAll('#mg_ .on,#mp_ [aria-pressed=true]')) { const r = e.parentNode; r.scrollTo({ left: e.offsetLeft - r.offsetLeft - (r.clientWidth - e.offsetWidth) / 2, behavior: go === 2 ? 'smooth' : 'instant' }); } };
    const name = () => Mine.name($('#mn_').value), old = () => q ? [] : st().tx.filter(x => !x.sub && !x.debt && x.amt > 0 === income && Mine.low(x.note || '') === Mine.low(name()));
    const typed = () => { const n = name(); if (n && !own) pic = guessPic(n) || 'star'; if (n && !set && !income) { const c = parse(n + ' 1').cat; at = MYCATS.includes(c) ? c : 'other'; } const O = n ? old().length : 0; $('#mo_').hidden = !O; if (O) $('#mo_ span').textContent = $t`以前記的 ${O} 筆「${n}」也放進來`; b.querySelector('.err').textContent = ''; show(2); };
    b.querySelectorAll('[data-g]').forEach(z => z.onclick = () => { at = z.dataset.g; set = true; show(2); }); b.querySelectorAll('[data-p]').forEach(z => z.onclick = () => { pic = z.dataset.p; own = true; show(); Mascot.poke(); });
    $('#mn_').oninput = typed; $('#mb_').onclick = () => done(); show(1);
    b.querySelector('form').onsubmit = e => { e.preventDefault(); const n = name(), err = t => b.querySelector('.err').textContent = t; if (!n) return err($t`先取個名字。`);
      if (Object.values(ITEMS).some(i => i.k !== k && i.cat === 'income' === income && Mine.low(i.n) === Mine.low(n))) return err($t`已經有「${n}」了，換個名字。`);
      const r = Store.setItem({ k, n, i: pic, ...(income ? { cat: 'income', g: at } : { cat: at }) }, !$('#mo_').hidden && $('#mo_ input').checked); if (!r) return err($t`先取個名字。`); Mascot.setFace('happy', 1500); done(r); };
    if (q) $('#mx_').onclick = () => { const undo = snapshot(); Store.dropItem(k); Brain.ctx = null; done(''); toast($t`已刪除，記過的帳都還在`, () => { undo(); if (stage === 'sheet' && $('#mylist')) itemsSheet(); }); };
  } });
}
// 設定裡的清單
function itemsSheet() {
  const L = Mine.all(), n = k => st().tx.filter(x => x.item === k).length, done = () => itemsSheet();
  sheet(`<h2>${$t`自訂項目`}</h2><p class="sub">${$t`記帳時找不到的，自己加一個。跟我聊天時說名字也認得。`}</p><div id="mylist" style="margin-top:12px">${L.map(i => `<button class="row" data-k="${i.k}">${tile(i.k)}<div><b>${esc(i.n)}</b><small>${i.cat === 'income' ? `${CATS.income.n}${DOT}${INCOME[i.g].n}` : CATS[i.cat].n}${DOT}${$t`${n(i.k)} 筆`}</small></div>${I.next}</button>`).join('')}</div><button class="cta" id="ia0">${$t`＋ 新增支出項目`}</button><button class="cta lite" id="ia1">${$t`＋ 新增收入項目`}</button>`, { init(b) {
    b.querySelectorAll('[data-k]').forEach(z => z.onclick = () => itemEdit({ k: z.dataset.k, income: ITEMS[z.dataset.k].cat === 'income', done })); $('#ia0').onclick = () => itemEdit({ done }); $('#ia1').onclick = () => itemEdit({ income: true, done }); } });
}
