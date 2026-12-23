const $ = s => document.querySelector(s), el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const fill = 'fill="currentColor" stroke="none"';
const I = {
  menu: svg('<path d="M4 9h16M4 15h9"/>', 22), back: svg('<path d="M15 5l-7 7 7 7"/>', 22), next: svg('<path d="M9 5l7 7-7 7"/>', 20), prev: svg('<path d="M15 5l-7 7 7 7"/>', 20),
  bell: svg(`<path ${fill} d="M12 3a6 6 0 0 0-6 6v4l-1.700 3a1 1 0 0 0 .9 1.500h13.600a1 1 0 0 0 .9-1.500L18 13V9a6 6 0 0 0-6-6zM9.500 19h5a2.500 2.500 0 0 1-5 0z"/>`, 23),
  minus: svg('<path d="M5 12h14"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  split: svg(`<g ${fill}><circle cx="8" cy="8.500" r="3.300"/><circle cx="16.500" cy="8" r="3.500"/><path d="M1.500 18.500c0-3.500 3-5.500 6.300-5.500 1 0 2 .2 2.800.6-1.600 1.200-2.500 2.900-2.500 4.900zM9.600 18.500c0-3.700 3-6 6.700-6s6.400 2.300 6.400 6z"/></g>`, 27),
  card: svg(`<path ${fill} d="M5 5h14a3 3 0 0 1 3 3v.8H2V8a3 3 0 0 1 3-3zM2 11.200h20V16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zm3 3v2h3.500v-2z"/>`, 25),
  home: svg(`<path d="M3 11.500L12 4l9 7.500"/><path ${fill} fill-rule="evenodd" d="M5.500 12L12 6.700l6.500 5.300v6a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zm5 3v3.500h3V15z"/>`, 25),
  face: svg(`<path ${fill} fill-rule="evenodd" d="M12 2c2.300 0 3.200 1 4 2.500.7 1.200 1.300 1.500 2.600 1.700 2.900.5 4.300 2.600 3.500 5.200-.4 1.400-1.200 2.200-1.500 3.300-.3 1.200 0 2.200-.3 3.600-.6 2.700-3 3.600-5 3-1.300-.4-2.100-.7-3.300-.7s-2 .3-3.300.7c-2 .6-4.400-.3-5-3-.3-1.400 0-2.400-.3-3.600-.3-1.100-1.100-1.900-1.500-3.300-.8-2.600.6-4.700 3.500-5.200C6.700 6 7.300 5.700 8 4.500 8.800 3 9.700 2 12 2zM9.200 9.500c-.7 0-1.100.8-1.100 1.900s.4 1.900 1.100 1.900 1.100-.8 1.100-1.900-.4-1.900-1.100-1.900zm5.600 0c-.7 0-1.100.8-1.100 1.900s.4 1.900 1.100 1.900 1.100-.8 1.100-1.900-.4-1.900-1.100-1.900z"/>`, 27),
  stats: svg(`<g ${fill}><rect x="3" y="11" width="5" height="9" rx="1.700"/><rect x="9.500" y="8" width="5" height="12" rx="1.700"/><rect x="16" y="4.500" width="5" height="15.500" rx="1.700"/></g>`),
  find: svg('<circle cx="10.500" cy="10.500" r="6.300"/><path d="M15.300 15.300L20 20"/>'), mic: svg(`<rect ${fill} x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>`),
};
const st = () => Store.s, NAME = '麻糬';
const ic = (name, color, off) => `<span class="ic ${off ? 'off' : ''}" style="--k:${color}">${esc([...name][0] || '?')}</span>`;
const plural = n => n === 1 ? '這個' : n + ' 個';

/* ---------- 尺寸 ---------- */
const phone = $('#phone'), screen_ = $('#screen'), body = document.body;
let maxH = 0, lastW = 0;
function fit() {
  const vv = window.visualViewport, full = innerWidth <= 500 || (body.classList.contains('full') && document.activeElement?.matches('input')) || innerHeight <= 480; body.classList.toggle('full', full);
  // 鍵盤打開時（不論 iOS 有沒有縮小版面）用可視範圍決定 App 高度
  const vh = vv ? vv.height : innerHeight; if (innerWidth !== lastW) { lastW = innerWidth; maxH = 0; } maxH = Math.max(maxH, vh);
  const kb = full && vv && document.activeElement?.matches('input,select') && vv.scale < 1.05 && maxH - vh > 120; body.classList.toggle('kb', !!kb);
  phone.style.height = kb ? vv.height + 'px' : ''; phone.style.top = kb ? vv.offsetTop + 'px' : '';
  window.PHONE_SCALE = full ? 1 : Math.min(1.15, (innerHeight - 24) / 868);
  phone.style.transform = full ? '' : `scale(${PHONE_SCALE})`; reposition(true);
}
const box = e => { const a = e.getBoundingClientRect(), b = screen_.getBoundingClientRect(), k = PHONE_SCALE; return { x:(a.left - b.left) / k, y:(a.top - b.top) / k, w:a.width / k, h:a.height / k }; };

/* ---------- 數字滾動 ---------- */
function roll(e, text) {
  if (e.dataset.v === text) return; const old = [...(e.dataset.v || '')], now = [...text]; e.dataset.v = text; e.setAttribute('aria-label', text);
  const w = el('span', 'dg'); w.setAttribute('aria-hidden', 'true');
  now.forEach((c, i) => { const o = old[old.length - now.length + i], s = el('span', ''); 
    if (o === c) s.textContent = c; else { const n = el('span', 'n'); n.textContent = c; s.append(n); if (o) { const q = el('span', 'o'); q.textContent = o; s.append(q); } }
    w.append(s); });
  e.replaceChildren(w);
}

/* ---------- 麻糬站位 ---------- */
let view = 'home', stage = null; // stage: 'sheet' | 'island' | null
function reposition(snap) {
  if (!body.classList) return; const W = screen_.clientWidth, H = screen_.clientHeight; let z = 12;
  if (stage === 'island') { Mascot.place(W / 2, 80, .4); z = 45; }
  else if (stage === 'sheet') { const h = $('#sheet').offsetHeight; Mascot.place(W / 2, H - h - 8 - 22, .76); z = 25; }
  else if (view === 'home') { const a = $('#aHome'); Mascot.place(W / 2, a.offsetTop + a.offsetHeight / 2, Math.min(.98, a.offsetHeight / 215)); }
  else { const t = $('header').offsetTop; Mascot.place(W / 2, t + 26, .31); }
  Mascot.el.style.zIndex = z; if (snap) Mascot.snap();
}
function burst(n = 11) {
  const p = Mascot.pos(), r = 105 * p.s;
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 + (i + .5) / n), s = el('i', 'spark'); s.style.cssText = `left:${p.x}px;top:${p.y}px;background:${i % 2 ? '#e3316d' : '#19b4f5'}`; screen_.append(s);
    const at = d => `rotate(${a + Math.PI / 2}rad) translateY(${-d}px)`;
    s.animate([{ transform: at(r * .8) + ' scaleY(.3)', opacity: 0 }, { transform: at(r * 1.25), opacity: 1, offset: .4 }, { transform: at(r * 1.75) + ' scale(.3)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove(); }
}
function coin(from, delay = 0) {
  return new Promise(res => setTimeout(() => { const c = el('div', 'coin', '$'), t = Mascot.pos(); screen_.append(c);
    c.animate([{ transform: `translate(${from.x}px,${from.y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${(from.x + t.x) / 2 + 50}px,${Math.min(from.y, t.y) - 40}px) scale(1) rotateY(200deg)`, opacity: 1, offset: .5 }, { transform: `translate(${t.x}px,${t.y}px) scale(.3) rotateY(400deg)`, opacity: .9 }], { duration: 620, easing: 'ease-in-out' })
      .onfinish = () => { c.remove(); Mascot.poke(); res(); }; }, delay));
}
let bubT; function bubble(text, ms = 4200) {
  const b = $('#bubble'); clearTimeout(bubT); b.classList.remove('on'); if (!text) return;
  bubT = setTimeout(() => { if (view !== 'home') return; b.textContent = text; const a = $('#aHome'), top = a.offsetTop + a.offsetHeight / 2 - 112 * Math.min(.98, a.offsetHeight / 215) - 18;
    b.style.left = '34px'; b.style.bottom = screen_.clientHeight - top + 'px'; b.classList.add('on'); bubT = setTimeout(() => b.classList.remove('on'), ms); }, 220);
}
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }

/* ---------- 切換畫面 ---------- */
function go(v) {
  if (v === view) return; const was = view; view = v; body.dataset.view = v; bubble(''); document.querySelector('meta[name=theme-color]').content = v === 'home' ? '#17aefc' : '#fcfcfd';
  $('#menu').innerHTML = v === 'home' ? I.menu : I.back; $('#menu').ariaLabel = v === 'home' ? '選單' : '回首頁';
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  stage = null; reposition(); if (was === 'home' || v === 'home') Mascot.place(...(({ x, y, s }) => [x, y, s])(target()), v === 'home' ? -1 : 1);
  Mascot.setFace('normal');
  if (v === 'chat') { stamp(); if (!$('#log').classList.contains('go')) chips(['錢都花去哪了？', '晚餐 1200 四個人分', '我還能花多少？', '午餐 120']); }
  if (v === 'stats') renderStats();
  if (v === 'home') { $('#msg').blur(); $('#bal').dataset.v = ''; setTimeout(refresh, 260); setTimeout(() => view === 'home' && mood(), 900); }
}
function target() { const W = screen_.clientWidth, a = $('#aHome'); return view === 'home' ? { x: W / 2, y: a.offsetTop + a.offsetHeight / 2, s: Math.min(.98, a.offsetHeight / 215) } : { x: W / 2, y: $('header').offsetTop + 26, s: .31 }; }
function refresh() {
  roll($('#bal'), money(Store.spendable())); const L = $('#bal').dataset.v.length; $('#bal').style.fontSize = L > 11 ? '38px' : '';
  $('#bell').classList.toggle('on', Store.idle().length > 0 || st().subs.some(b => b.todo)); if (view === 'stats') renderStats();
}
const hello = () => { const h = new Date().getHours(); return (h < 5 ? '夜深了' : h < 11 ? '早安' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚安') + (st().name ? '，' + st().name : '') + '！'; };
let moodT; function mood(first) {
  clearTimeout(moodT); if (view !== 'home' || stage) return; const idle = Store.idle(), left = Store.spendable();
  const worry = left < 0 ? '這個月已經超支了…' : idle.length ? `每個月多付了 ${money(idle.reduce((a, b) => a + b.price, 0))}。` : '';
  const say = () => { if (view !== 'home' || stage) return; if (worry) { Mascot.setFace('sad'); bubble(worry, 7000); } else if (!st().tx.length) bubble('記下第一筆，我們就開始！', 6000); };
  if (first) { bubble(hello(), 2000); moodT = setTimeout(say, 2700); } else say();
}

/* ---------- 面板 ---------- */
let sheetEnd;
function sheet(html, { face = 'normal', init } = {}) {
  clearTimeout(moodT); bubble(''); const was = stage === 'sheet'; sheetBody.innerHTML = html; sheetBody.scrollTop = 0; init && init(sheetBody);
  stage = 'sheet'; body.classList.add('sh'); reposition(); Mascot.setFace(face); if (!was) { sheetEnd = document.activeElement; $('#sheet').focus({ preventScroll: true }); }
}
const sheetBody = $('#sheetBody');
function shut() { if (!body.classList.contains('sh')) return; body.classList.remove('sh'); document.activeElement?.blur?.(); stage = null; reposition(); Mascot.setFace('normal'); sheetEnd?.focus?.({ preventScroll: true }); refresh(); }
new ResizeObserver(() => stage === 'sheet' && reposition()).observe($('#sheet'));
$('#dim').onclick = shut; addEventListener('keydown', e => e.key === 'Escape' && shut());
{ let y0 = null, dy = 0; const g = $('#grab'), s = $('#sheet');
  g.onpointerdown = e => { y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); s.style.transition = 'none'; };
  g.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, (e.clientY - y0) / PHONE_SCALE); s.style.setProperty('--drag', dy + 'px'); };
  g.onpointerup = g.onpointercancel = () => { y0 = null; s.style.transition = ''; s.style.removeProperty('--drag'); if (dy > 80) shut(); }; }

const num = v => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : NaN; };
const field = (id, label, attrs) => `<label class="f">${label}<input id="${id}" ${attrs}></label>`;
function txSheet(x = {}, income = x.amt > 0) {
  let cat = x.cat || (income ? 'income' : 'food'); const keys = Object.keys(CATS).filter(k => k !== 'income');
  sheet(`<h2>${x.id ? '修改這一筆' : income ? '有錢進來了' : '花了多少？'}</h2><form><div class="amt">${esc(st().cur)}<input id="xa" inputmode="decimal" placeholder="0" aria-label="金額" autocomplete="off" value="${x.amt ? Math.abs(x.amt) : ''}"></div>
  ${income ? '' : `<div class="picks">${keys.map(k => `<button type="button" data-k="${k}" class="${k === cat ? 'on' : ''}">${CATS[k].n}</button>`).join('')}</div>`}
  <div class="two">${field('xn', '備註', `maxlength="40" placeholder="${income ? '薪水、獎金…' : '例如：午餐'}" value="${esc(x.note || '')}"`)}${field('xd', '日期', `type="date" required value="${x.date || today()}"`)}</div>
  <p class="err" role="alert"></p><button class="cta">${x.id ? '儲存' : '記下來'}</button>${x.id ? '<button type="button" class="cta bad" id="xx">刪除這一筆</button>' : ''}</form>`,
  { init(b) {
    b.querySelectorAll('.picks button').forEach(p => p.onclick = () => { cat = p.dataset.k; b.querySelectorAll('.picks button').forEach(q => q.classList.toggle('on', q === p)); });
    if (!x.id) setTimeout(() => $('#xa')?.focus({ preventScroll: true }), 350);
    b.querySelector('form').onsubmit = e => { e.preventDefault(); const a = num($('#xa').value); if (!(a > 0)) { b.querySelector('.err').textContent = '請輸入大於 0 的金額。'; Mascot.poke(); return; }
      const v = { amt: income ? a : -a, cat, note: $('#xn').value.trim() || CATS[cat].n, date: $('#xd').value || today() };
      if (x.id) { Object.assign(st().tx.find(t => t.id === x.id), v); Store.save(); shut(); toast('已更新'); }
      else { Store.addTx(v); shut(); setTimeout(() => { coin({ x: 195, y: 620 }).then(() => { Mascot.setFace('happy', 1800); burst(); }); }, 250); toast(`記好了：${v.note} ${money(a)}`); } };
    if ($('#xx')) $('#xx').onclick = () => { Store.delTx(x.id); shut(); toast('已刪除'); };
  } });
}
function splitSheet(amt = '', n = 2) {
  sheet(`<h2>這頓怎麼分？</h2><form><div class="amt">${esc(st().cur)}<input id="pa" inputmode="decimal" placeholder="0" aria-label="總金額" autocomplete="off" value="${amt}"></div>
  <div class="step"><button type="button" class="round" aria-label="少一人">${I.minus}</button><span id="pn"></span><button type="button" class="round" aria-label="多一人">${I.plus}</button></div>
  <div class="card" style="--c:var(--blue);margin-top:16px"><div class="t">每人</div><div class="big" id="pe"></div><div class="s" id="ps"></div></div>
  <p class="err" role="alert"></p><button class="cta" type="submit">記下我的那份</button><button type="button" class="cta lite" id="pc">複製分帳訊息</button></form>`, { init(b) {
    const each = () => Math.ceil((num($('#pa').value) || 0) / n);
    const up = () => { $('#pn').textContent = n + ' 人'; roll($('#pe'), money(each())); const total = num($('#pa').value) || 0, extra = each() * n - total; $('#ps').textContent = total ? `向其他 ${n - 1} 人收 ${money(each() * (n - 1))}${extra > .001 ? '（已進位到整數）' : ''}` : '輸入總金額就會算好'; };
    const [m, p] = b.querySelectorAll('.step button'); m.onclick = () => { n = Math.max(2, n - 1); up(); }; p.onclick = () => { n = Math.min(50, n + 1); up(); Mascot.poke(); }; $('#pa').oninput = up; up();
    const ok = () => num($('#pa').value) > 0 || (b.querySelector('.err').textContent = '先輸入總金額。', false);
    b.querySelector('form').onsubmit = e => { e.preventDefault(); if (!ok()) return; const mine = num($('#pa').value) - each() * (n - 1); const v = mine > 0 ? mine : each(); Store.addTx({ amt: -v, cat: 'food', note: `分帳（${n} 人）` }); shut(); Mascot.setFace('happy', 1800); toast(`已記下你的 ${money(v)}`); };
    $('#pc').onclick = () => ok() && copy(`這次一共 ${money(num($('#pa').value))}，${n} 個人分，每人 ${money(each())}，謝謝！`);
  } });
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('已複製'); } catch { toast('無法複製，請手動選取'); } }

const subNote = b => b.end ? (b.todo ? '已停記，還沒確認退訂' : '已取消') : Store.idle().includes(b) ? `上次使用是 ${dayDiff(b.lastUsed, today())} 天前` : `每月 ${b.day} 號扣款`;
function subsSheet() {
  const a = Store.active(), ended = st().subs.filter(b => b.end), idle = Store.idle();
  const row = b => `<button class="row" data-id="${b.id}">${ic(b.name, b.color, b.end)}<div><b>${esc(b.name)}</b><small>${subNote(b)}</small></div><strong>${money(b.price)}</strong></button>`;
  sheet(`<h2 style="--c:var(--blue)">每月訂閱<em>${money(Store.subNow())}</em></h2>${a.map(row).join('') || '<p class="sub">還沒有訂閱。加進來，扣款日我會自動記帳。</p>'}${ended.length ? '<h3>已取消</h3>' + ended.map(row).join('') : ''}
  ${idle.length ? `<button class="cta" id="sr">檢查沒在用的 ${idle.length} 個</button>` : ''}<button class="cta ${idle.length ? 'lite' : ''}" id="sa">新增訂閱</button>`, { face: idle.length ? 'sad' : 'normal', init(b) {
    b.querySelectorAll('.row').forEach(r => r.onclick = () => subEdit(st().subs.find(q => q.id === r.dataset.id))); $('#sa').onclick = () => subEdit(); if ($('#sr')) $('#sr').onclick = review; } });
}
const COLORS = ['#e0457b', '#7c7df2', '#19a7f5', '#2bb3a3', '#ff8a3d', '#30343c'];
function subEdit(b) {
  let color = b?.color || COLORS[st().subs.length % COLORS.length];
  sheet(`<h2>${b ? esc(b.name) : '新增訂閱'}</h2><form>${field('sn', '名稱', `maxlength="24" required placeholder="例如：影音平台" value="${esc(b?.name || '')}"`)}
  <div class="two">${field('sp', '每月金額', `inputmode="decimal" required value="${b?.price ?? ''}"`)}${field('sd', '每月幾號扣款', `type="number" min="1" max="31" required value="${b?.day || new Date().getDate()}"`)}</div>${field('su', '上次使用日期', `type="date" max="${today()}" value="${b?.lastUsed || today()}"`)}
  <p class="err" role="alert"></p><button class="cta">儲存</button>${b ? b.end ? `${b.todo ? '<button type="button" class="cta lite" id="st">我已在平台退訂</button>' : ''}<button type="button" class="cta lite" id="so">恢復這個訂閱</button>` : '<button type="button" class="cta lite" id="su2">今天有用到</button><button type="button" class="cta bad" id="sc">標記為取消</button>' : ''}</form>`, { init(r) {
    r.querySelector('form').onsubmit = e => { e.preventDefault(); const price = num($('#sp').value), day = +$('#sd').value; if (!(price > 0)) return r.querySelector('.err').textContent = '請輸入每月金額。';
      const now = ym(new Date()), v = { name: $('#sn').value.trim() || '訂閱', price, day, lastUsed: $('#su').value || today(), color };
      if (b) Object.assign(b, v); else st().subs.push({ id: uid(), ...v, start: now, next: dueDate(now, day) < today() ? addMonths(now, 1) : now, end: null, todo: false });
      Store.sync(); Store.save(); subsSheet(); };
    const on = (id, f) => { if ($(id)) $(id).onclick = () => { f(); Store.save(); subsSheet(); }; };
    on('#su2', () => b.lastUsed = today()); on('#sc', () => Store.cancel([b.id])); on('#st', () => b.todo = false);
    on('#so', () => { const now = ym(new Date()); b.end = null; b.todo = false; b.lastUsed = today(); b.next = dueDate(now, b.day) < today() ? addMonths(now, 1) : now; });
  } });
}

/* ---------- 清掉沒在用的訂閱 ---------- */
let chartCard = null, reviewCard = null;
function review() {
  const L = Store.idle(); if (!L.length) return toast('目前沒有閒置的訂閱');
  const sum = L.reduce((a, b) => a + b.price, 0);
  sheet(`<h2>你早就沒在用了，<em>它們還在扣錢。</em></h2><div style="margin-top:12px">${L.map(b => `<div class="row" data-id="${b.id}">${ic(b.name, b.color)}<div><b>${esc(b.name)}</b><small>上次使用：${+b.lastUsed.slice(5, 7)} 月 ${+b.lastUsed.slice(8)} 日</small></div><strong>${money(b.price)}</strong></div>`).join('')}</div>
  <button class="cta">${L.length > 1 ? plural(L.length) + '全部取消' : '取消它'}</button><p class="sub">我會停止記帳並提醒你；實際退訂要到各平台完成。</p>`, { face: 'sad', init(b) {
    b.querySelectorAll('.row>strong').forEach(s => { const t = s.textContent; s.textContent = ''; roll(s, t); });
    const c = b.querySelector('.cta'); c.onclick = async () => {
      c.disabled = true; Mascot.setFace('wow'); $('#dim').onclick = null;
      Store.cancel(L.map(q => q.id));
      for (const r of b.querySelectorAll('.row')) { const p = box(r); r.querySelector('.ic').classList.add('off'); const s = r.querySelector('small'); s.className = 'ok'; s.textContent = '已標記取消'; roll(r.querySelector('strong'), money(0)); coin({ x: p.x + p.w - 30, y: p.y }); await wait(300); }
      await wait(350); c.classList.add('done'); c.textContent = '✓ 都處理好了'; burst(); Mascot.setFace('happy'); await wait(1100);
      $('#dim').onclick = shut; if (view !== 'chat') go('chat'); body.classList.remove('sh'); sheetEnd?.focus?.({ preventScroll: true }); await island(sum, L.length); refresh(); await afterCancel(L, sum);
    }; } });
}
async function island(sum, n) {
  const i = $('#island'), [a, b, c] = [i.querySelector('small'), i.querySelector('strong'), i.querySelector('p')];
  stage = 'island'; i.classList.add('on'); reposition(); Mascot.place(screen_.clientWidth / 2, 80, .4, 1); Mascot.setFace('happy');
  a.textContent = '每個月省下'; b.dataset.v = ''; roll(b, money(sum)); c.textContent = `已取消 ${n} 個訂閱`; await wait(1700); a.textContent = '一年省下'; roll(b, money(sum * 12)); await wait(1700);
  i.classList.remove('on'); stage = null; reposition(); Mascot.setFace('normal');
}
async function afterCancel(L, sum) {
  if (view !== 'chat') return; $('#log').classList.add('go'); chips([]);
  if (chartCard?.isConnected) chartCard.update(true);
  const html = reviewRow(L, true); if (reviewCard?.isConnected) { reviewCard.innerHTML = html; } else add(el('div', 'card review', html)); reviewCard = null;
  await bot(`這樣每個月多出 ${money(sum)}，想拿來做什麼？\n記得到各平台按下退訂，我放在右上角的提醒裡了。`);
  chips([['存起來', () => saving(sum, '存錢計畫')], ['旅遊基金', () => saving(sum, '旅遊基金')], ['先留著花', () => bot('好，那就留在可花用裡。')]]);
}
const reviewRow = (L, done) => `<div class="row"><div class="stack">${L.slice(0, 4).map(b => ic(b.name, b.color, done)).join('')}</div><div><b>${done ? `已取消 ${L.length} 個` : `${L.length} 個很久沒用`}</b></div>${done ? `<strong style="color:var(--blue)">${money(-L.reduce((a, b) => a + b.price, 0))}</strong>` : '<button class="pill">看看</button>'}</div>`;

/* ---------- 聊天 ---------- */
const log = $('#log');
const stamp = () => { const d = new Date(); $('#stamp').textContent = `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function add(e) { log.append(e); log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); return e; }
function chips(a) { const c = $('#chips'); c.replaceChildren(...a.map((x, i) => { const [t, f] = Array.isArray(x) ? x : [x], b = el('button', 'chip'); b.type = 'button'; b.textContent = t; b.style.animationDelay = i * 60 + 200 + 'ms'; b.onclick = () => { if (f) { say(t); chips([]); f(); } else ask(t); }; return b; })); c.scrollLeft = 0; }
const say = t => { log.classList.add('go'); const e = el('div', 'me'); e.textContent = t; add(e); };
async function bot(t) { log.classList.add('go'); const d = add(el('div', 'bot typing', '<i></i><i></i><i></i>')); Mascot.look(-.25, -.2); await wait(650); d.remove(); Mascot.look(0, 0); const e = el('div', 'bot'); e.textContent = t; add(e); await wait(200); return e; }
let queue = Promise.resolve();
function ask(t) { say(t); chips([]); queue = queue.then(() => reply(parse(t))).catch(e => { console.error(e); return bot('我卡住了，請換個說法再試一次。'); }); }
const MORE = ['錢都花去哪了？', '我還能花多少？', '這個月花了多少？', '檢查訂閱'];
async function reply(o) {
  const now = ym(new Date());
  switch (o.intent) {
    case 'log': { const inc = o.cat === 'income', x = Store.addTx({ amt: inc ? o.amt : -o.amt, cat: o.cat, note: (o.note || CATS[o.cat].n).slice(0, 40), date: o.date });
      if (!(o.amt > 0)) { Store.delTx(x.id); return bot('金額要大於 0 喔。'); }
      await bot(inc ? '入帳！記好了。' : '記好了。'); const c = add(el('div', 'card review', `<div class="row">${ic(CATS[o.cat].n, CATS[o.cat].c)}<div><b>${esc(x.note)}</b><small>${CATS[o.cat].n}・${o.day || '今天'}</small></div><strong>${money(x.amt)}</strong><button class="pill lite">復原</button></div>`));
      c.querySelector('.pill').onclick = e => { Store.delTx(x.id); c.style.opacity = .45; e.target.replaceWith('已復原'); refresh(); };
      Mascot.setFace('happy', 1500); refresh(); return chips(['今天花了多少？', '我還能花多少？']); }
    case 'split': { if (!o.amt) { await bot('總共多少錢、幾個人？'); return splitSheet(); } const n = Math.min(50, Math.max(2, o.people || 2)), each = Math.ceil(o.amt / n), mine = Math.max(0, o.amt - each * (n - 1)) || each;
      await bot(`${n} 個人分，算好了。`); const c = add(el('div', 'card', `<div class="t">每人</div><div class="big"></div><div class="s">總共 ${money(o.amt)}，向其他 ${n - 1} 人收 ${money(each * (n - 1))}</div><button class="cta">記下我的那份</button><button class="cta lite">複製分帳訊息</button>`)); c.style.setProperty('--c', 'var(--blue)'); roll(c.querySelector('.big'), money(each));
      const [a, b] = c.querySelectorAll('button'); a.onclick = () => { Store.addTx({ amt: -mine, cat: 'food', note: (o.note.replace(/分帳|平分|均分|分攤|怎麼分|個|分$|AA/gi, '').trim() || '分帳') + `（${n} 人分）` }); a.disabled = true; a.classList.add('done'); a.textContent = '✓ 已記下 ' + money(mine); Mascot.setFace('happy', 1500); refresh(); };
      b.onclick = () => copy(`這次一共 ${money(o.amt)}，${n} 個人分，每人 ${money(each)}，謝謝！`); return chips(MORE.slice(0, 2)); }
    case 'where': { const a = Store.subMonth(addMonths(now, -11)), b = Store.subNow(); if (Store.idle().length && b > a * 1.3) return subsReply('是訂閱。這一年它們悄悄變多了。'); return cats(); }
    case 'subs': return st().subs.length ? subsReply(Store.idle().length ? '有幾個你很久沒用了。' : '目前的訂閱都有在用，很好。') : (await bot('你還沒有加入訂閱，加進來我會幫你盯著。'), chips([['新增訂閱', () => subEdit()]]));
    case 'balance': { const left = Store.spendable(), d = new Date(), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1; await bot(left > 0 ? `可花用還有 ${money(left)}。到月底還有 ${days} 天，平均一天 ${money(Math.floor(left / days))}。` : `可花用是 ${money(left)}，已經超支了，先緩一緩。`); if (left <= 0) Mascot.setFace('sad', 2500); return chips(['這個月花了多少？', '錢都花去哪了？']); }
    case 'afford': { const left = Store.spendable() - o.amt; if (left < 0) Mascot.setFace('sad', 2500); await bot(left < 0 ? `現在買會超出 ${money(-left)}，建議再等等。` : `付得起。買完可花用剩 ${money(left)}，用掉現在的 ${Math.round(o.amt / Store.spendable() * 100)}%。`); return chips(MORE.slice(0, 2)); }
    case 'sum': { let from = now + '-01', to = today(), n = '這個月'; const r = o.raw; if (/上個?月/.test(r)) { const m = addMonths(now, -1); from = m + '-01'; to = m + '-31'; n = '上個月'; } else if (/今年/.test(r)) { from = now.slice(0, 4) + '-01-01'; n = '今年'; } else if (/七天|這週|本週|這周|一週/.test(r)) { from = daysAgo(6); n = '最近 7 天'; } else if (o.day || /今天/.test(r)) { from = to = o.date; n = o.day || '今天'; }
      if (/收入|賺|薪水/.test(r)) { const s = st().tx.reduce((a, x) => a + (x.amt > 0 && x.date >= from && x.date <= to ? x.amt : 0), 0); return bot(`${n}收入 ${money(s)}。`); }
      const cat = Object.keys(CATS).find(k => r.includes(CATS[k].n)) || (['food', 'move', 'home', 'fun', 'health', 'sub'].includes(o.cat) ? o.cat : ''); await bot(`${n}${cat ? '在' + CATS[cat].n + '上' : '一共'}花了 ${money(Store.spent(from, to, cat))}。`); return chips(['錢都花去哪了？', '我還能花多少？']); }
    case 'save': return saving(o.amt || Math.max(500, Math.round(Store.income(addMonths(now, -1)) * .1 / 100) * 100), /旅/.test(o.raw) ? '旅遊基金' : '存錢計畫');
    case 'hi': await bot(hello() + '今天想看什麼？'); return chips(MORE);
    case 'thanks': Mascot.setFace('happy', 2000); return bot('不客氣，這是我的工作。');
    default: await bot('這個我還不會。你可以這樣跟我說：\n・午餐 120、昨天計程車 250\n・晚餐 1200 四個人分\n・可以買 3000 的鞋嗎？\n・每個月存 3000'); return chips(MORE);
  }
}
async function subsReply(text) {
  await bot(text); chartCard = dotCard(); add(chartCard); const L = Store.idle(); await wait(900);
  if (L.length) { reviewCard = add(el('div', 'card review', reviewRow(L))); reviewCard.querySelector('.pill').onclick = review; chips([['看看是哪些', review], '其他花費呢，哪類最多？'].map(x => x === '其他花費呢，哪類最多？' ? ['看其他花費', cats] : x)); } else chips(MORE.slice(1, 3));
}
async function cats() { const now = ym(new Date()); await bot('這個月的錢，花在這些地方。'); const c = add(el('div', 'card', `<div class="t">這個月支出</div><div class="big"></div>${catBars(now)}`)); c.style.setProperty('--c', 'var(--blue)'); roll(c.querySelector('.big'), money(Store.spent(now + '-01', now + '-31'))); chips(['這個月花了多少？', '我還能花多少？']); }
function catBars(m) { const L = Object.keys(CATS).map(k => [k, Store.spent(m + '-01', m + '-31', k)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), max = L[0]?.[1] || 1; return L.map(([k, v]) => `<div class="cat" style="--k:${CATS[k].c};--w:${v / max * 100}%"><span>${CATS[k].n}</span><strong>${money(v)}</strong><u></u></div>`).join('') || '<p class="sub">這個月還沒有支出。</p>'; }

/* ---------- 點陣圖（可拖曳看每個月） ---------- */
function dotCard() {
  const now = ym(new Date()), months = Array.from({ length: 12 }, (_, i) => addMonths(now, i - 11)), R = 8;
  const c = el('div', 'card', `<div class="t">訂閱</div><div class="big"></div><div class="s"></div><div class="dots">${Array.from({ length: 24 }, (_, x) => `<i style="--x:${x}">${Array.from({ length: R }, (_, y) => `<b style="--y:${y}"></b>`).join('')}</i>`).join('')}<div class="lens"></div></div><div class="ax"><span>${+months[0].slice(5)} 月</span><span>${+months[5].slice(5)} 月</span><span>${+now.slice(5)} 月</span></div>`);
  const D = c.querySelector('.dots'), big = c.querySelector('.big'), s = c.querySelector('.s'), cols = [...D.querySelectorAll('i')]; let vals, cut = false, max = 0;
  const rest = () => { roll(big, money(vals[11])); const k = vals[0] ? vals[11] / vals[0] : 0; s.textContent = cut ? '每月，從現在起' : k >= 1.3 ? `每月，是 ${+months[0].slice(5)} 月的 ${k.toFixed(1).replace('.0', '')} 倍` : '每月'; };
  c.update = done => { cut = done; vals = months.map(m => Store.subMonth(m)); max = Math.max(max, ...vals, 1); c.style.setProperty('--c', cut ? 'var(--blue)' : 'var(--pink)');
    cols.forEach((col, x) => { const m = x >> 1, n = vals[m] ? Math.max(1, Math.round(vals[m] / max * R)) : 0; [...col.children].forEach((b, y) => { b.classList.toggle('on', y < n); b.style.setProperty('--k', y >= n ? '#d6dae0' : cut && m === 11 ? '#19a7f5' : `color-mix(in srgb,#d1316b ${45 + m * 5}%,#fbd3e0)`); }); }); rest(); };
  const at = e => { const r = D.getBoundingClientRect(), m = Math.max(0, Math.min(11, Math.floor((e.clientX - r.left) / r.width * 12))); D.classList.add('scrub'); D.querySelector('.lens').style.left = m / 12 * 100 + '%'; cols.forEach((q, x) => q.classList.toggle('cur', x >> 1 === m)); roll(big, money(vals[m])); s.textContent = `${months[m].slice(0, 4)} 年 ${+months[m].slice(5)} 月`; };
  const off = () => { D.classList.remove('scrub'); rest(); };
  D.onpointerdown = e => { D.setPointerCapture(e.pointerId); at(e); }; D.onpointermove = e => (e.pointerType === 'mouse' || e.buttons) && at(e); D.onpointerup = e => e.pointerType !== 'mouse' && off(); D.onpointerleave = D.onpointercancel = off;
  vals = months.map(() => 0); roll(big, money(0)); setTimeout(() => c.update(false), 250); return c;
}

/* ---------- 存錢試算 ---------- */
async function saving(monthly, name) {
  await bot(`每個月存 ${money(monthly)}，拖拖看會變多少。`); const rate = st().rate, N = 16;
  const c = add(el('div', 'card', `<div class="t">${esc(name)}・假設年利率 ${rate}%</div><div class="big"></div><div class="s"></div><div class="bars">${Array.from({ length: N }, (_, i) => `<i style="--x:${i};height:${12 + 88 * i / (N - 1)}%"></i>`).join('')}</div><input type="range" min="1" max="10" value="1" step="1" aria-label="存幾年"><button class="cta">開始存</button>`));
  c.style.setProperty('--c', 'var(--blue)'); const r = c.querySelector('input'), b = c.querySelector('.cta');
  const up = () => { const y = +r.value; r.style.setProperty('--p', (y - 1) / 9 * 100 + '%'); r.setAttribute('aria-valuetext', y + ' 年'); roll(c.querySelector('.big'), money(Math.round(fv(monthly, y * 12, rate)))); c.querySelector('.s').textContent = `${y} 年後`; c.querySelectorAll('.bars i').forEach((e, i) => e.classList.toggle('on', i / (N - 1) <= (y - 1) / 9 + .001)); };
  r.oninput = () => { up(); Mascot.setFace('happy', 900); }; up();
  b.onclick = async () => { b.disabled = r.disabled = true; st().plans.push({ id: uid(), name, monthly, start: ym(new Date()), months: r.value * 12 }); Store.save(); b.classList.add('done'); b.textContent = '✓ 交給我'; chips([]); await wait(650); const p = box(b); go('home'); await coin({ x: p.x + p.w / 2, y: p.y }, 150); burst(); Mascot.setFace('happy', 2600); bubble(`每月先幫你留 ${money(monthly)}！`, 4500); };
}

/* ---------- 統計、搜尋、提醒、選單 ---------- */
let statM = ym(new Date());
const txRow = x => `<button class="row" data-tx="${x.id}">${ic(CATS[x.cat].n, CATS[x.cat].c)}<div><b>${esc(x.note)}</b><small>${+x.date.slice(5, 7)}/${+x.date.slice(8)}・${CATS[x.cat].n}</small></div><strong style="${x.amt > 0 ? 'color:var(--blue)' : ''}">${x.amt > 0 ? '+' : ''}${money(x.amt)}</strong></button>`;
const wireTx = r => r.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => txSheet(st().tx.find(x => x.id === b.dataset.tx)));
const byDate = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
function renderStats() {
  const m = statM, now = ym(new Date()), sp = Store.spent(m + '-01', m + '-31'), prev = Store.spent(addMonths(m, -1) + '-01', addMonths(m, -1) + '-' + (m === now ? pad(new Date().getDate()) : '31')), L = st().tx.filter(x => x.date.startsWith(m)).sort(byDate), r = $('#statBody'), top = r.scrollTop;
  const diff = prev ? Math.round((sp / prev - 1) * 100) : null;
  r.innerHTML = `<div class="mon"><button class="round" aria-label="上個月">${I.prev}</button><b>${m.slice(0, 4)} 年 ${+m.slice(5)} 月</b><button class="round" aria-label="下個月" ${m >= now ? 'disabled' : ''}>${I.next}</button></div>
  <div class="card" style="--c:${diff > 0 ? 'var(--pink)' : 'var(--blue)'}"><div class="t">支出</div><div class="big">${money(sp)}</div><div class="s">${diff === null ? '沒有上個月可以比' : `比上個月${m === now ? '同期' : ''}${diff > 0 ? '多' : '少'} ${Math.abs(diff)}%`}・收入 ${money(Store.income(m))}</div>${catBars(m)}</div>
  ${st().plans.length ? `<div class="card" style="--c:var(--blue)"><div class="t">存錢計畫</div>${st().plans.map(p => `<div class="row"><div><b>${esc(p.name)}</b><small>每月 ${money(p.monthly)}，共 ${p.months / 12} 年</small></div><button class="pill lite" data-p="${p.id}">停止</button></div>`).join('')}</div>` : ''}
  <div class="card"><h3 style="margin:0">明細</h3>${L.map(txRow).join('') || '<p class="sub">這個月還沒有紀錄。</p>'}</div>`;
  r.scrollTop = top; const [a, b] = r.querySelectorAll('.mon .round'); a.onclick = () => { statM = addMonths(m, -1); renderStats(); }; b.onclick = () => { statM = addMonths(m, 1); renderStats(); }; wireTx(r);
  r.querySelectorAll('[data-p]').forEach(q => q.onclick = () => { st().plans = st().plans.filter(p => p.id !== q.dataset.p); Store.save(); renderStats(); toast('已停止，預留的錢回到可花用'); });
}
function findSheet() {
  sheet(`<h2>找一筆</h2>${field('fq', '', 'type="search" placeholder="午餐、交通、120…" aria-label="搜尋" autocomplete="off"')}<div id="fr" style="min-height:300px;margin-top:8px"></div>`, { init(b) {
    const up = () => { const q = $('#fq').value.trim().toLowerCase(), L = st().tx.filter(x => !q || x.note.toLowerCase().includes(q) || CATS[x.cat].n.includes(q) || String(Math.abs(x.amt)).includes(q) || x.date.includes(q)).sort(byDate); $('#fr').innerHTML = (q && L.length ? `<p class="sub" style="text-align:start">${L.length} 筆，支出 ${money(L.reduce((a, x) => a + (x.amt < 0 ? -x.amt : 0), 0))}</p>` : '') + (L.slice(0, 60).map(txRow).join('') || '<p class="sub">找不到符合的紀錄。</p>') + (L.length > 60 ? '<p class="sub">只顯示最近 60 筆，再多打幾個字縮小範圍。</p>' : ''); wireTx($('#fr')); };
    $('#fq').oninput = up; up(); setTimeout(() => $('#fq')?.focus({ preventScroll: true }), 350); } });
}
function bellSheet() {
  const idle = Store.idle(), todo = st().subs.filter(b => b.todo), soon = Store.active().map(b => [b, dayDiff(today(), dueDate(b.next, b.day))]).filter(x => x[1] <= 7).sort((a, b) => a[1] - b[1]);
  sheet(`<h2>提醒</h2>${idle.length ? `<div class="card review" style="margin-top:12px">${reviewRow(idle)}</div>` : ''}${todo.length ? '<h3>記得到平台退訂</h3>' + todo.map(b => `<div class="row">${ic(b.name, b.color)}<div><b>${esc(b.name)}</b><small>我已停止記帳</small></div><button class="pill lite" data-t="${b.id}">已退訂</button></div>`).join('') : ''}${soon.length ? '<h3>7 天內扣款</h3>' + soon.map(([b, d]) => `<div class="row">${ic(b.name, b.color)}<div><b>${esc(b.name)}</b><small>${d ? d + ' 天後' : '今天'}</small></div><strong>${money(b.price)}</strong></div>`).join('') : ''}${idle.length + todo.length + soon.length ? '' : '<p class="sub">沒有要處理的事。</p>'}`, { face: idle.length || todo.length ? 'normal' : 'happy', init(r) {
    if (idle.length) r.querySelector('.pill').onclick = review; r.querySelectorAll('[data-t]').forEach(q => q.onclick = () => { st().subs.find(b => b.id === q.dataset.t).todo = false; Store.save(); bellSheet(); refresh(); }); } });
}
function menuSheet() {
  const s = st(); sheet(`<h2>設定</h2>${s.demo ? '<p class="sub">現在看到的是示範資料。</p>' : ''}<form><div class="two">${field('mn', '怎麼稱呼你', `maxlength="12" value="${esc(s.name)}"`)}<label class="f">幣別<select id="mc">${[...new Set(['NT$', '$', '¥', '€', 'HK$', s.cur])].map(c => `<option ${c === s.cur ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
  <div class="two">${field('mo', '起始餘額', `inputmode="decimal" value="${s.opening}"`)}${field('mr', '試算年利率 %', `inputmode="decimal" value="${s.rate}"`)}</div><button class="cta">儲存</button></form>
  <h3>資料</h3><p class="sub" style="text-align:start;margin:0 0 10px">帳目只存在這個瀏覽器。清除瀏覽資料會一起刪掉，請定期備份。</p><div class="picks"><button data-a="exp">備份</button><button data-a="csv">匯出 CSV</button><button data-a="imp">還原備份</button><button data-a="demo">載入示範</button></div><button class="cta bad" data-a="wipe">${s.demo ? '清空示範，開始記我的帳' : '清空所有資料'}</button><input type="file" id="mf" accept=".json,application/json" hidden>`, { init(b) {
    b.querySelector('form').onsubmit = e => { e.preventDefault(); const o = num($('#mo').value), r = num($('#mr').value); s.name = $('#mn').value.trim(); s.cur = $('#mc').value; if (isFinite(o)) s.opening = o; if (r >= 0 && r <= 30) s.rate = r; Store.save(); shut(); toast('已儲存'); };
    const dl = async (name, text, type) => { const file = new File([text], name, { type });
      if (IOS && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; } // iPhone 用分享選單存到「檔案」
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
    const safe = t => '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"';
    const arm = (q, f) => { if (q.dataset.ok) return f(); const t = q.textContent; q.dataset.ok = 1; q.textContent = '再按一次：會覆蓋目前所有資料'; setTimeout(() => { delete q.dataset.ok; q.textContent = t; }, 3500); };
    const fresh = t => { shut(); chartCard = reviewCard = null; log.querySelectorAll('.me,.bot,.card').forEach(e => e.remove()); log.classList.remove('go'); statM = ym(new Date()); go('home'); refresh(); mood(); toast(t); };
    const A = { exp: () => dl(`麻糬記帳備份-${today()}.json`, JSON.stringify(st(), null, 1), 'application/json'), csv: () => dl(`麻糬記帳-${today()}.csv`, '\ufeff日期,類別,備註,金額\n' + [...st().tx].sort(byDate).map(x => [x.date, CATS[x.cat].n, safe(x.note), x.amt].join()).join('\n'), 'text/csv'),
      imp: () => $('#mf').click(), demo: q => arm(q, () => { Store.reset('demo'); fresh('已載入示範資料'); }), wipe: q => arm(q, () => { Store.reset(); fresh('已清空，從零開始'); }) };
    b.querySelectorAll('[data-a]').forEach(q => q.onclick = () => A[q.dataset.a](q));
    $('#mf').onchange = async e => { let o; try { o = JSON.parse(await e.target.files[0].text()); } catch {} o && Store.load(o) ? fresh('已還原備份') : toast('這個檔案不是麻糬記帳的備份'); };
  } });
}
function balSheet() { const p = Store.pending().reduce((a, b) => a + b.price, 0), r = Store.reserved(), row = (t, s, v) => `<div class="row"><div><b>${t}</b><small>${s}</small></div><strong>${money(v)}</strong></div>`;
  sheet(`<h2 style="--c:var(--blue)">可花用<em>${money(Store.spendable())}</em></h2><div style="margin-top:12px">${row('帳戶餘額', '起始餘額加上所有收支', Store.balance())}${row('這個月還沒扣的訂閱', '先幫你扣起來', -p)}${row('存錢計畫', '已經預留的部分', -r)}</div>`); }

/* ---------- iPhone 安裝提示 ---------- */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), APP = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function installSheet() { sheet(`<h2 style="--c:var(--blue)">先把我放到主畫面，<em>再開始記帳。</em></h2><div style="margin-top:12px"><div class="row"><span class="ic" style="--k:#19a7f5">1</span><div><b>點 Safari 的「分享」</b><small>看不到的話，先點「⋯」或網址列左邊的圖示</small></div></div><div class="row"><span class="ic" style="--k:#19a7f5">2</span><div><b>選「加入主畫面」</b><small>在清單下面，或點「顯示更多」</small></div></div><div class="row"><span class="ic" style="--k:#19a7f5">3</span><div><b>從主畫面的圖示打開</b></div></div></div><p class="sub">Safari 和主畫面的帳目是分開的，從圖示開始記才不會分兩邊。</p><button class="cta">知道了</button>`, { face: 'happy', init: b => b.querySelector('.cta').onclick = shut }); }
if (IOS && !APP) setTimeout(() => !stage && installSheet(), 2600);
if (APP) navigator.storage?.persist?.().catch(() => {});

/* ---------- 啟動 ---------- */
$('#acts').innerHTML = [['minus', '支出'], ['plus', '收入'], ['split', '分帳'], ['card', '訂閱']].map(([i, n], k) => `<button class="b" style="--i:${k}"><i>${I[i]}</i>${n}</button>`).join('');
[() => txSheet({}, false), () => txSheet({}, true), () => splitSheet(), subsSheet].forEach((f, i) => $('#acts').children[i].onclick = f);
$('nav').insertAdjacentHTML('beforeend', [['home', 'home', '首頁'], ['chat', 'face', '和麻糬聊天'], ['stats', 'stats', '統計']].map(([v, i, n]) => `<button data-v="${v}" aria-label="${n}">${I[i]}</button>`).join(''));
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));
$('#menu').innerHTML = I.menu; $('#bell').innerHTML = I.bell; $('#find').innerHTML = I.find; $('#send').innerHTML = I.mic;
$('#menu').onclick = () => view === 'home' ? menuSheet() : go('home'); $('#aTop').onclick = () => go('home'); $('#bell').onclick = bellSheet; $('#find').onclick = findSheet; $('#balance').onclick = balSheet;
$('#aHome').onclick = () => { Mascot.poke(); Mascot.setFace('happy', 1400); const d = Store.spent(today(), today()); bubble(['呵呵，好癢！', d ? `今天花了 ${money(d)}。` : '今天還沒花錢，厲害！', '要不要記一筆？', '戳我也不會變有錢喔。'][Math.floor(Math.random() * 4)], 2600); };
$('#msg').oninput = () => { const t = !!$('#msg').value.trim(); $('#send').innerHTML = t ? I.up : I.mic; $('#send').ariaLabel = t ? '送出' : '語音輸入'; };
let rec; $('#form').onsubmit = e => { e.preventDefault(); const v = $('#msg').value.trim(); if (v) { $('#msg').value = ''; $('#msg').oninput(); return ask(v); }
  if (document.activeElement === $('#msg')) return; if (rec) return rec.stop(); const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast('這個瀏覽器不支援語音輸入');
  rec = new SR(); rec.lang = 'zh-TW'; rec.interimResults = true; const b = $('#send'); b.classList.add('rec'); rec.onresult = q => { $('#msg').value = [...q.results].map(r => r[0].transcript).join(''); }; rec.onerror = q => toast(q.error === 'service-not-allowed' ? '這裡不能用語音，改按鍵盤上的麥克風' : q.error === 'not-allowed' ? '需要允許麥克風才能語音輸入' : '沒聽清楚，再試一次'); rec.onend = () => { rec = null; b.classList.remove('rec'); $('#msg').oninput(); const t = $('#msg').value.trim(); if (t) { $('#msg').value = ''; $('#msg').oninput(); ask(t); } }; try { rec.start(); } catch { rec = null; b.classList.remove('rec'); } };
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = screen_.getBoundingClientRect(), p = Mascot.pos(), x = (e.clientX - b.left) / PHONE_SCALE - p.x, y = (e.clientY - b.top) / PHONE_SCALE - p.y; Mascot.look(Math.max(-.5, Math.min(.5, -x / 420)), Math.max(-.35, Math.min(.35, y / 700))); });
const tick = () => { const d = new Date(); $('#clock').textContent = d.getHours() + ':' + pad(d.getMinutes()); }; tick(); setInterval(tick, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Store.sync(); Store.save(); refresh(); } });
addEventListener('resize', fit); visualViewport?.addEventListener('resize', fit); visualViewport?.addEventListener('scroll', () => body.classList.contains('kb') && fit()); fit(); stamp(); refresh(); setTimeout(() => mood(true), 500);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
