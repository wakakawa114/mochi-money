const $ = s => document.querySelector(s), el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const svg = (d, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const thin = d => svg(d).replace('2.400', '2'); // 設定的滑桿和鈴鐺線條細一點
const fill = 'fill="currentColor" stroke="none"';
const I = {
  bin: svg('<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.200 11v5M13.800 11v5"/>', 20),
  hanger: svg('<path d="M12 9.500V8.300a2.200 2.200 0 1 0-2.200-2.200M12 9.500l8.700 6.300a1.500 1.500 0 0 1-.9 2.700H4.200a1.500 1.500 0 0 1-.9-2.700z"/>', 23),
  gear: thin('<path d="M4 8h7"/><path d="M11.2 8a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0"/><path d="M17 8h3"/><path d="M4 16h3"/><path d="M7.2 16a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0"/><path d="M13 16h7"/>'), del: svg('<path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7zM11.500 9.500l5 5M16.500 9.500l-5 5"/>', 26), back: svg('<path d="M15 5l-7 7 7 7"/>', 22), next: svg('<path d="M9 5l7 7-7 7"/>', 20), prev: svg('<path d="M15 5l-7 7 7 7"/>', 20),
  stop: svg(`<rect ${fill} x="6.500" y="6.500" width="11" height="11" rx="2.600"/>`), x: thin('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'),
  cam: thin('<path d="M4 9.2a2.200 2.200 0 0 1 2.200-2.200h1.500l1.400-2.100h5.800L16.300 7h1.500A2.200 2.200 0 0 1 20 9.200v7.600a2.200 2.200 0 0 1-2.200 2.200H6.200A2.200 2.200 0 0 1 4 16.800z"/><path d="M8.800 12.800a3.200 3.200 0 1 0 6.400 0a3.200 3.200 0 1 0-6.400 0"/>'),
  bell: thin('<path d="M12 3.8c3.6 0 5.9 2.5 5.9 5.9 0 3.5.8 5 2 6.5.5.7.1 1.5-.7 1.5H4.8c-.8 0-1.200-.8-.7-1.500 1.200-1.500 2-3 2-6.500 0-3.400 2.300-5.900 5.900-5.900zM10 20.600c1.200.8 2.800.8 4 0"/>'),
  share: svg('<path d="M12 14.500V3.500M8 7.200l4-3.900 4 3.900M7.500 10.500H6.300A1.800 1.800 0 0 0 4.500 12.300v6.200a1.800 1.800 0 0 0 1.800 1.800h11.400a1.800 1.800 0 0 0 1.800-1.800v-6.200a1.800 1.800 0 0 0-1.800-1.800h-1.200"/>', 23),
  eye: svg('<path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>', 19), shut: svg('<path d="M3 9.500c2.300 3.300 5.300 5 9 5s6.700-1.700 9-5M12 14.500v3.300M6.800 13.200l-1.900 2.700M17.200 13.200l1.900 2.700"/>', 19),
  pen: svg('<path d="M4.500 19.500l1.100-4.300L16 4.800a1.900 1.900 0 0 1 2.700 0l.5.5a1.900 1.900 0 0 1 0 2.700L8.800 18.400z"/>', 16), cal: svg('<rect x="4" y="5.500" width="16" height="14.500" rx="3.500"/><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4"/>', 19),
  minus: svg('<path d="M5 12h14"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), up: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  split: svg(`<g ${fill}><circle cx="8" cy="8.500" r="3.300"/><circle cx="16.500" cy="8" r="3.500"/><path d="M1.500 18.500c0-3.500 3-5.500 6.300-5.500 1 0 2 .2 2.800.6-1.600 1.200-2.500 2.900-2.500 4.900zM9.600 18.500c0-3.700 3-6 6.700-6s6.400 2.300 6.400 6z"/></g>`, 27),
  card: svg(`<path ${fill} d="M5 5h14a3 3 0 0 1 3 3v.8H2V8a3 3 0 0 1 3-3zM2 11.200h20V16a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zm3 3v2h3.500v-2z"/>`, 25),
  home: svg(`<path ${fill} fill-rule="evenodd" d="M12 2.900c.9 0 1.700.3 2.400.9l5.900 5c1.100 1 1.700 2.100 1.700 3.600v4c0 2.900-1.800 4.600-4.700 4.600H6.700C3.800 21 2 19.300 2 16.400v-4c0-1.500.6-2.600 1.700-3.600l5.900-5c.7-.6 1.500-.9 2.400-.9zM12 12.300a2.700 2.700 0 0 0-2.700 2.700v3a.9.9 0 0 0 .9.900h3.600a.9.9 0 0 0 .9-.9v-3a2.700 2.700 0 0 0-2.700-2.700z"/>`, 26),
  face: svg(`<path transform="translate(0 -1) scale(1 1.06)" ${fill} fill-rule="evenodd" d="M1.800 14.300c0-3.600 1.700-5.900 4.700-6.300C7.500 5.500 9.500 4.200 12 4.200s4.500 1.300 5.500 3.800c3 .4 4.700 2.700 4.700 6.300 0 4.100-4.100 6.200-10.200 6.200S1.800 18.400 1.800 14.300zM9.500 10.900c-.9 0-1.400.8-1.400 1.900s.5 1.900 1.400 1.900 1.400-.8 1.400-1.900-.5-1.900-1.400-1.900zM14.500 10.900c-.9 0-1.400.8-1.400 1.900s.5 1.900 1.400 1.900 1.400-.8 1.400-1.900-.5-1.900-1.400-1.900z"/>`, 27),
  stats: svg(`<path ${fill} d="M9.900 4.700c.7-.1 1.200.4 1.200 1.100v5.100a2 2 0 0 0 2 2h5.100c.7 0 1.200.5 1.100 1.200A8.700 8.700 0 1 1 9.900 4.700z"/><path ${fill} d="M14.200 2.800c3.700.5 6.500 3.300 7 7 .1.700-.4 1.200-1.100 1.200h-5a2 2 0 0 1-2-2V3.900c0-.7.5-1.200 1.100-1.100z"/>`, 26),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9z"/>'), find: svg('<circle cx="10.500" cy="10.500" r="6.300"/><path d="M15.300 15.300L20 20"/>'), mic: svg(`<rect ${fill} x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>`),
};
localizePage();
const st = () => Store.s, NAME = $t`麻糬`;
// 隱藏金額：畫面上的錢都變成圓點。和麻糬聊天時照樣說，因為那是自己問的。只記在這台裝置，不進備份
const hidden = () => { try { return localStorage.getItem('mochi-hide') === '1'; } catch { return false; } }, veiled = () => { veil = hidden() && view !== 'chat'; document.body.classList.toggle('veil', hidden()); const e = $('#eye'); e.innerHTML = hidden() ? I.shut : I.eye; e.setAttribute('aria-label', hidden() ? $t`顯示金額` : $t`隱藏金額`); };
function hideMoney(on) { try { on ? localStorage.setItem('mochi-hide', '1') : localStorage.removeItem('mochi-hide'); } catch {} if (on) { bubble(''); $('#toast').classList.remove('on'); } veiled(); refresh(); } // 正在說的話、剛跳出的提示可能有金額，馬上收掉
// 訂閱的手繪圖：b 可以是使用者的訂閱，也可以是目錄裡的服務
const svIcon = n => `<i class="sart" style="--x:${n % 9 / 8 * 100}%;--y:${Math.floor(n / 9) / 13 * 100}%" aria-hidden="true"></i>`;
const ic = (b, off) => { const s = b.icon ? -1 : SERVICES.indexOf(b.plans ? b : svcOf(b)); return `<span class="sv ${off ? 'off' : ''}">${svIcon(s >= 0 ? s : SERVICES.length + GEN.indexOf(genOf(b)))}</span>`; };

/* ---------- 尺寸 ---------- */
const phone = $('#phone'), screen_ = $('#screen'), body = document.body;
let maxH = 0, lastW = 0, bigOn = false, landOn = false, dockOn = false, homeX = 0; // bigOn（xl）：iPad、展開的 iPhone Duo；landOn（xw）：而且比較寬，首頁分左右兩邊。homeX：首頁那一區的中心，手機是畫面正中間
const TOUCH = matchMedia('(pointer:coarse)').matches || !!window.webkit?.messageHandlers?.mochi; // 觸控的平板、折疊機用整個畫面；電腦的瀏覽器才畫手機外框
// 還款表單很長，鍵盤打開後把正在填的那格捲到看得到的地方
function showField() { const e = document.activeElement; if (!body.classList.contains('kb') || !e?.matches('#df input,#df select,#sheetBody input,#sheetBody select')) return; const s = $('#sheetBody'); if (s.contains(e)) { const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(); if (e.closest('.hdtop')) return; if (r.bottom > q.bottom - 12 || r.top < q.top + pinH() + 24) s.scrollTop += r.top + r.height / 2 - (q.top + q.height * .55); } else { const b = $('#debtBody'), r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); b.scrollTop += r.top + r.height / 2 - (q.top + q.height * .55); } }
function fit() {
  const vv = window.visualViewport, full = innerWidth <= 500 || TOUCH || (body.classList.contains('full') && document.activeElement?.matches('input,textarea')) || innerHeight <= 480; body.classList.toggle('full', full);
  // 鍵盤打開時（不論 iOS 有沒有縮小版面）用可視範圍決定 App 高度
  const vh = vv ? vv.height : innerHeight; if (innerWidth !== lastW) { if (lastW && TOUCH && document.activeElement?.matches('input,textarea')) document.activeElement.blur(); lastW = innerWidth; maxH = 0; } maxH = Math.max(maxH, vh); // 開合、轉方向時先收鍵盤（字還在），不然會把鍵盤上面那一小塊當成整個畫面
  const kb = full && vv && document.activeElement?.matches('input,select,textarea') && vv.scale < 1.05 && maxH - vh > 120; body.classList.toggle('kb', !!kb); if (kb) requestAnimationFrame(showField);
  const b0 = bigOn, l0 = landOn, d0 = dockOn, W0 = screen_.clientWidth; { const xr = full && phone.clientWidth - screen_.offsetWidth - screen_.offsetLeft >= 60 && screen_.offsetLeft < 20; dockOn = full && !xr && W0 >= 700 && maxH >= 600; const slim = dockOn && W0 < maxH * 1.02; body.classList.toggle('xd', dockOn); body.classList.toggle('xn', slim); body.classList.toggle('xt', slim && maxH >= 1000); } /* xd：iPad，分頁在頂端中間；xn：直著拿，卡片排在下面 */ const W = screen_.clientWidth; bigOn = dockOn || full && (W >= 700 || W >= 640 && maxH >= 800); /* 展開的 Duo 直著拿是 669 寬 */ landOn = bigOn && W > maxH * 1.02; body.classList.toggle('xl', bigOn); body.classList.toggle('xw', landOn); body.classList.toggle('xm', bigOn && !dockOn && W < 700); body.classList.toggle('xs', landOn && maxH < 780); { const R = phone.clientWidth - screen_.offsetWidth - screen_.offsetLeft; body.classList.toggle('xr', full && !dockOn && screen_.offsetLeft < 20 && R >= 60); } /* 摺疊 iPhone 右邊那一條放鏡頭和時間，分頁列直著放在它下面 */ if (bigOn) screen_.style.setProperty('--side', Math.round(Math.min(560, W * .46)) + 'px'); homeX = !dockOn && landOn ? (W - Math.round(Math.min(560, W * .46))) / 2 : W / 2; if (b0 !== bigOn || l0 !== landOn || d0 !== dockOn) { menuKey(); recent(); bigSide(); if (view === 'stats') renderStats(); if (view === 'chat') askPics(); pair(); } // 合起、展開、轉方向時換一種排法
  phone.style.height = kb ? vv.height + 'px' : ''; phone.style.top = kb ? vv.offsetTop + 'px' : '';
  window.PHONE_SCALE = full ? 1 : Math.min(1.15, (innerHeight - 24) / 868);
  phone.style.transform = full ? '' : `scale(${PHONE_SCALE})`; recFit(); reposition(true);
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
const small = () => dockOn ? Mascot.tall() ? [46, .36] : [40, .44] : Mascot.tall() ? [33, .25] : [26, .31]; // 其他頁頂端的小麻糬，戴帽子時縮小一點才不會切到
let view = 'home', stage = null; // stage: 'sheet' | 'island' | null
let duck = null; // 說話時縮低一點，讓泡泡放在按鈕那排下面
function spot() { const a = $('#aHome'), s = Math.min(dockOn ? 1.35 : bigOn ? 1.2 : .86, a.offsetHeight / 225), x = homeX, y = a.offsetTop + a.offsetHeight / 2; return duck ? { x, y: y + 112 * s * (1 - duck), s: s * duck } : { x, y, s }; }
function reposition(snap) {
  if (!body.classList) return; const W = screen_.clientWidth, H = screen_.clientHeight, full = body.classList.contains('full'), yd = body.classList.contains('yd'), wide = dockOn && landOn && stage === 'sheet' && $('#sheet').classList.contains('gm'), X0 = wide ? $('#sheet').offsetLeft / 2 : yd ? W / 2 : homeX, L = X0 + (full ? screen_.offsetLeft : 0), R = (full ? phone.clientWidth : W) - L, k = bigOn ? Math.max(H / (dockOn ? 1480 : 1150), R / 1600, L / 740) : Math.max(2 * Math.max(L, R) / 900, H / 1500); let z = 12; const Y = yardFit(k, X0);
  if (stage === 'island') { Mascot.place(W / 2, 80, .4); z = 45; }
  else if (wide) { const s = Math.min(1.35, H / 720), y = H * .7 + (yd ? 0 : 20); Mascot.place(X0 + (yd ? 47 * k : 0), yd ? y - 100 * Math.min(1, s) : H * .5, yd ? Math.min(1, s) * .9 : s); z = 25; if (yd) screen_.style.setProperty('--ys', '0px'); } // 左邊整塊都是麻糬和小窩
  else if (stage === 'sheet') { const MX = W / 2, h = $('#sheet').offsetHeight, top = $('#sheet').offsetTop, up = $('#sheet').classList.contains('gm'); const s = Math.min(.74, 1.2 * k); if (yd) Mascot.place(MX + 47 * k, top - 4 - 96 * s, s); else { const rt = parseFloat(getComputedStyle(document.body).getPropertyValue('--rt')) || 0, up_ = top, room = up_ - Math.max(4, rt - 3), T = Mascot.top(), low = T > 81 && room < 22 + .76 * T ? 14 : 22; // rt：App 的狀態列和動態島
    // 面板上面空間不多時，麻糬縮小一點，頭和帽子才不會被切掉或被動態島擋住；戴帽子又放不下時，身體再往面板後面躲一點
    const g = up ? 1 : Math.min(1, Math.max(T > 81 ? .3 : .5, room / (low + .76 * T))); Mascot.place(MX, up_ - (up ? 66 : low * g), up ? .74 : .76 * g); $('#held').style.scale = Math.min(1, Math.max(.45, (up_ - 6 - Math.max(0, rt - 16)) / 92)); } z = 25; if (yd) screen_.style.setProperty('--ys', Math.min(0, Math.round(yardTab === 'air' ? Math.max(top - 6 - 606 * k - Y, $('header').offsetTop + 34 - (YPOS.air[1] - YPOS.air[2]) * k - Y) : top - 6 - 606 * k - Y)) + 'px'); }
  else if (view === 'home') { const q = spot(); Mascot.place(q.x, q.y, q.s); }
  else { const q = target(); Mascot.place(q.x, q.y, q.s); }
  Mascot.el.style.zIndex = z; if (snap) Mascot.snap();
}
function burst(n = 11) {
  const p = Mascot.pos(), r = 105 * p.s;
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 + (i + .5) / n), s = el('i', 'spark'); s.style.cssText = `left:${p.x}px;top:${p.y}px;background:#33406b`; screen_.append(s);
    const at = d => `rotate(${a + Math.PI / 2}rad) translateY(${-d}px)`;
    s.animate([{ transform: at(r * .8) + ' scaleY(.3)', opacity: 0 }, { transform: at(r * 1.25), opacity: 1, offset: .4 }, { transform: at(r * 1.75) + ' scale(.3)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => s.remove(); }
}
function coin(from, delay = 0) {
  return new Promise(res => setTimeout(() => { const c = el('div', 'flyer small', art('income')), t = Mascot.pos(); screen_.append(c);
    c.animate([{ transform: `translate(${from.x}px,${from.y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${(from.x + t.x) / 2 + 50}px,${Math.min(from.y, t.y) - 40}px) scale(1.4) rotateY(200deg)`, opacity: 1, offset: .5 }, { transform: `translate(${t.x}px,${t.y}px) scale(.3) rotateY(400deg)`, opacity: .9 }], { duration: 620, easing: 'ease-in-out' })
      .onfinish = () => { c.remove(); Mascot.poke(); res(); }; }, delay));
}
let bubT, bubPut = null; /* 畫面大小變了，泡泡還在的話要重擺 */ function bubble(text, ms = 4200) {
  const b = $('#bubble'), hush = () => { bubPut = null; b.classList.remove('on'); $('#play').classList.remove('hush'); if (duck) { duck = null; if (view === 'home' && !stage) reposition(); } }; clearTimeout(bubT); hush(); if (!text) return;
  bubT = setTimeout(() => { if (view !== 'home') return; b.textContent = text; bubPut = () => { duck = null; $('#play').classList.remove('hush'); b.classList.remove('nar'); const q = spot(), up = Mascot.tall() ? 136 : 96, row = $('header').offsetTop + (dockOn ? 68 : 50), feet = q.y + 112 * q.s, room = t => (feet - t - b.offsetHeight - 16) / ((112 + up) * q.s); let k = room(row); const fit = k >= .7;
    if (!fit) { b.classList.add('nar'); $('#play').classList.add('hush'); k = Math.max(.5, room(8)); } if (k < 1) { duck = k; reposition(); }
    const z = spot(), top = z.y - up * z.s - 16 - b.offsetHeight; b.style.top = Math.max(fit ? row : 8, top) + 'px'; }; bubPut(); b.classList.add('on'); bubT = setTimeout(hush, ms); }, 220);
}
let toastT; function toast(t, undo, say = $t`復原`) { const e = $('#toast'); e.textContent = t; if (undo) { const b = el('button', '', say); b.onclick = () => { e.classList.remove('on'); FX.play('undo'); undo(); }; e.append(b); } e.classList.toggle('act', !!undo); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), undo ? 6000 : 2600); }
const snapshot = () => { const j = JSON.stringify(st()); return () => { Store.load(JSON.parse(j)); refresh(); toast($t`已復原`); }; };

/* ---------- 切換畫面 ---------- */
// 底部選到哪一頁，那個圖示就動一下：小屋跳一下、麻糬壓扁再彈起、圓餅把一片彈出來；底色像麻糬一樣拉長再彈回
function navPop(v, move = true) {
  const s = $(`nav [data-v=${v}] svg`); if (!s || calm) return; const go_ = (e, K, duration, delay = 0) => e.animate(K.map(k => ({ transform: k })), { duration, delay, easing: 'ease-in-out', fill: 'backwards' });
  if (move) $('#thumb').animate([{ scale: '1 1' }, { scale: '1.22 .84', offset: .3 }, { scale: '.94 1.06', offset: .65 }, { scale: '1 1' }], { duration: 480, easing: 'ease-in-out' });
  if (v === 'home') { go_(s, ['none', 'translateY(1.5px) scale(1.1,.86)', 'translateY(-4px) scale(.96,1.06)', 'scale(1.05,.95)', 'none'], 520); }
  else if (v === 'chat') go_(s, ['none', 'scale(1.2,.72)', 'translateY(-4px) scale(.88,1.16)', 'scale(1.08,.92)', 'none'], 480);
  else { go_(s.children[0], ['none', 'scale(1.06,.9)', 'scale(.96,1.05)', 'none'], 460); go_(s.children[1], ['translate(-2.5px,2.5px) scale(.7)', 'translate(3px,-3px) scale(1.08)', 'translate(-.6px,.6px)', 'none'], 520, 60); }
}
// 左上角那顆：首頁是設定。iPad 的分頁一直在頂端，不用「回首頁」，所以每頁都是設定，只有還款和詳細頁是返回
const menuGear = () => view === 'home' || dockOn && view !== 'debt' && !(view === 'stats' && easy() && statAll === 1);
function menuKey() { const g = menuGear(), b = $('#menu'); if (b.dataset.i !== (g ? 'gear' : 'back')) { b.dataset.i = g ? 'gear' : 'back'; b.innerHTML = g ? I.gear : I.back; } b.ariaLabel = g ? $t`設定` : view === 'home' || view === 'chat' || view === 'stats' && !dockOn ? $t`回首頁` : $t`返回`; }
function go(v) {
  if (v === view) return; const was = view; view = v; body.dataset.view = v; bubble(''); veiled(); if (hidden() && v === 'home') refresh(); // 聊天時首頁可能用真的數字重畫過
  menuKey();
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); navPop(v);
  stage = null; reposition(); if (was === 'home' || v === 'home') Mascot.place(...(({ x, y, s }) => [x, y, s])(target()), v === 'home' ? -1 : 1);
  Mascot.setFace('normal');
  if (v === 'chat') { askPics(); stamp(); if (!$('#log').classList.contains('go')) chips([$t`這個月為什麼花這麼多？`, $t`午餐 120、咖啡 60`, $t`晚餐 1200 四個人分`, $t`100 美金是多少？`]); Morn.show(); }
  if (v === 'stats') { chartAt = performance.now() + 300; renderStats(true); $('#statBody').scrollTop = 0; } if (v === 'debt') renderDebt(true);
  if (v === 'home') { $('#msg').blur(); $('#bal').dataset.v = ''; setTimeout(refresh, 260); setTimeout(() => view === 'home' && mood(), 900); }
}
function target() { const W = screen_.clientWidth; return view === 'home' ? spot() : dockOn && view !== 'chat' ? { x: W / 2, y: -120, s: .3 } : { x: W / 2, y: $('header').offsetTop + small()[0] + (dockOn ? 58 : 0), s: small()[1] }; }
// 今天還能花／本月支出固定一行：金額長就把字縮小，縮到底還放不下才在中間分成兩行
function miniFit() {
  const e = $('#mini'); e.classList.remove('two'); e.style.fontSize = ''; if (!e.offsetWidth) return;
  let f = parseFloat(getComputedStyle(e).fontSize); const r = document.createRange(), wide = () => { r.selectNodeContents(e); return r.getBoundingClientRect().width > (dockOn && landOn ? screen_.clientWidth - 2 * parseFloat(getComputedStyle($('#home')).paddingLeft) : homeX * 2 - 20); };
  while (wide() && f > 11) e.style.fontSize = (f -= .5) + 'px'; if (wide()) { e.style.fontSize = ''; e.classList.add('two'); }
}
function refresh() {
  bigSide();
  { const m = nowM(); const q = Stat.plan(); const per = q ? q.now + q.vt : 0; $('#mini').innerHTML = `${q && per > 0 ? ring(Math.max(0, q.now) / per) : ''}${q ? $t`今天還能花 <b>${money(whole(Math.max(0, q.now)))}</b>` : $t`本月收入 <b>${money(Stat.in(m))}</b>`}<i></i>${$t`本月支出 <b>${money(Stat.out(m))}</b>`}`; miniFit(); }
  roll($('#bal'), money(Store.spendable())); const L = $('#bal').dataset.v.length; $('#bal').style.fontSize = L > 11 ? '38px' : '';
  $('#bell').classList.toggle('on', needBackup() || Store.idle().length > 0 || st().subs.some(b => b.todo) || trials().length > 0 || Debt.cards(st()).some(c => !c.auto && (q => q.bill > 0 && dayDiff(today(), q.last.due) <= 3)(Debt.card(st(), c)))); if (view === 'stats') renderStats(); if (view === 'debt' && debtPage !== 'edit') renderDebt(); duePill(); recent(); if (stage !== 'sheet') dress(); if (view === 'home' && !stage) reposition(); reward();
}
const trials = () => Store.active().filter(b => b.trial && dayDiff(today(), dueDate(b.next, b.day)) <= 3);
const budget = (m = nowM()) => { const b = st().budget, spent = Store.spent(moFrom(m), moTo(m)); return b > 0 ? { b, spent, left: fix(b - spent, st().cur), pct: Math.round(spent / b * 100) } : null; };
const hello = (h = new Date().getHours()) => { const q = h < 5 ? $t`夜深了` : h < 11 ? $t`早安` : h < 14 ? $t`午安` : h < 18 ? $t`下午好` : $t`晚安`; return st().name ? $t`${q}，${st().name}！@@名字` : $t`${q}！@@招呼`; };
let moodT; function mood(first) {
  clearTimeout(moodT); if (view !== 'home' || stage) return; const idle = Store.idle(), left = Store.spendable(), bg = budget();
  const worry = left < 0 ? $t`這個月已經超支了…` : idle.length ? $t`每個月多付了 ${money(Store.sumMon(idle))}。` : trials().length ? $t`「${trials()[0].name}」試用快到期了！` : bg && bg.pct > 100 ? $t`超出預算 ${money(-bg.left)} 了…` : bg && bg.pct >= 80 ? $t`這個月預算用掉 ${bg.pct}% 了。` : (q => q?.left < 0 ? $t`${ITEMS[q.k].n}超過上限 ${money(-q.left)} 了…` : '')(Stat.caps(nowM())[0]);
  const say = () => { if (view !== 'home' || stage) return; if (worry) { Mascot.setFace(left < 0 ? 'cry' : idle.length || trials().length ? 'sad' : bg && bg.pct > 100 ? 'mad' : 'sad'); bubble(worry, 7000); } else if (!st().tx.length) bubble($t`記下第一筆，我們就開始！`, 6000); else if (!st().game.hi) { st().game.hi = true; Store.save(); bubble($t`我可以換裝了，點衣架看看！`, 6000); } else if (!st().game.hy) { st().game.hy = true; Store.save(); bubble($t`可以幫我佈置小窩了，點衣架看看！`, 6000); } else if (st().game.days[today()] === undefined) bubble($t`今天還沒打卡喔。`, 5000); };
  if (first) { bubble(hello(), 2000); moodT = setTimeout(say, 2700); } else say();
}

// 記到有設上限的項目時，順便說用了多少
const capNote = k => { const q = k && Stat.caps(nowM()).find(z => z.k === k); return q ? q.left < 0 ? $t`${ITEMS[k].n}超過上限 ${money(-q.left)} 了` : $t`${ITEMS[k].n}這個月還有 ${money(q.left)}` : ''; };

/* ---------- 面板 ---------- */
let sheetEnd, sheetAgain = null; // sheetAgain：滑動刪除之後重畫目前這一頁
// 刪除：每張表單都固定在右上角，不跟著內容捲走。寫在表單裡就好，sheet() 會把它搬上去
const delBtn = (id, say) => `<button type="button" class="del" id="${id}" aria-label="${say}">${I.bin}<span>${$t`刪除`}</span></button>`;
// 標題固定在表單頂端，內容從下面捲過去。預設只固定標題；標題下面的列也要固定時，在那後面放 PIN
const PIN = '<hr class="pin">';
function pinTop() {
  const cut = sheetBody.querySelector(':scope>hr.pin'), first = sheetBody.firstElementChild, L = cut ? [...sheetBody.children].slice(0, [...sheetBody.children].indexOf(cut)) : first?.matches('h2:not(.vh)') ? [first] : []; cut?.remove();
  if (L.length) { const t = el('div', 'hdtop'); sheetBody.prepend(t); t.append(...L); } sheetBody.classList.remove('tight');
}
const pinH = () => sheetBody.querySelector('.hdtop')?.offsetHeight || 0;
function sheet(html, { face = 'normal', init } = {}) {
  clearTimeout(moodT); bubble(''); hold(''); sheetAgain = null; $('#toast').classList.remove('on'); $('#sheet').classList.remove('tall', 'ap', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6'); $('#sheet').classList.toggle('gm', /^<div class="gh">/.test(html)); body.classList.toggle('yd', gameTab === 'yard' && /^<div class="gh">/.test(html)); dress(); const was = stage === 'sheet'; sheetBody.innerHTML = html; sheetBody.scrollTop = 0; $('#sheet>.del')?.remove(); { const d = sheetBody.querySelector('.del'); if (d) $('#sheet').append(d); } pinTop(); init && init(sheetBody); sheetBody.style.scrollPaddingTop = pinH() + 8 + 'px';
  stage = 'sheet'; body.classList.add('sh'); reposition(); Mascot.setFace(face); if (!was) { sheetEnd = document.activeElement; $('#sheet').focus({ preventScroll: true }); }
}
for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault(), { passive: false }); // Safari 不理 user-scalable=no，兩指放大要在這裡擋
for (const b of [$('#sheetBody'), $('#statBody'), $('#debtBody')]) b.addEventListener('scroll', () => b.classList.toggle('tight', b.scrollTop > 18), { passive: true });
const sheetBody = $('#sheetBody');
// 麻糬旁邊舉著的大圖，換項目時用那一類的動作登場
let holdT; function hold(k) { const h = $('#held'), f = () => h.innerHTML = k ? `<span class="m-${ITEMS[k]?.m || 'hop'}">${art(k)}</span>` : ''; clearTimeout(holdT); if (k && stage !== 'sheet') { h.innerHTML = ''; holdT = setTimeout(f, 260); } else f(); }
// 記好之後：支出的圖飛給麻糬、收入的圖帶著一串金幣，最後金額從可花用飄起來
function fly(k, amt, from) {
  if (view !== 'home') return; const up = () => { const e = el('div', 'delta', (amt > 0 ? '+' : '') + money(amt)), b = box($('#balance')); e.style.cssText = `left:${b.x + b.w / 2}px;top:${b.y}px;color:${amt > 0 ? '#12806f' : '#cf3f2a'}`; screen_.append(e); setTimeout(() => e.remove(), 1500); };
  const hit = () => { FX.play(amt > 0 ? 'in' : 'out'); Mascot.poke(); Mascot.setFace('happy', 1900); burst(); up(); setTimeout(() => { if (view !== 'home' || stage || $('#bubble').classList.contains('on')) return; const j = jabKind(k, amt); clearTimeout(moodT); { const f = jabFace[j]; if (f) Mascot.setFace(f, 3000); } bubble(jabLine(k, amt), 3600); }, calm ? 1500 : 500); }; if (calm) return hit(); // 有獎勵的話要說就先讓它說
  const one = (html, cls, d, x, turn) => new Promise(r => { const c = el('div', cls, html), t = Mascot.pos(); screen_.append(c);
    c.animate([{ transform: `translate(${x}px,${from.y}px) scale(.5)`, opacity: 0 }, { transform: `translate(${x + (t.x - x) * .2}px,${from.y - 90}px) scale(1.15) rotate(${-turn}deg)`, opacity: 1, offset: .3 }, { transform: `translate(${(x + t.x) / 2 + turn * 2}px,${t.y - 110}px) scale(1) rotate(${turn}deg)`, opacity: 1, offset: .7 }, { transform: `translate(${t.x}px,${t.y}px) scale(.25) rotate(0deg)`, opacity: .9 }], { duration: 900, delay: d, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'backwards' }).onfinish = () => { c.remove(); r(); }; });
  if (amt > 0) for (let i = 0; i < 6; i++) one(art('income'), 'flyer small', 90 + i * 75, 60 + (i * 97) % 270, i % 2 ? 16 : -16).then(() => Mascot.poke());
  one(art(k), 'flyer', 0, from.x, 14).then(hit);
}
function shut() { if (!body.classList.contains('sh')) return; body.classList.remove('sh', 'yd'); document.activeElement?.blur?.(); stage = null; hold(''); dress(); reposition(); Mascot.setFace('normal'); sheetEnd?.focus?.({ preventScroll: true }); refresh(); }
new ResizeObserver(() => stage === 'sheet' && reposition()).observe($('#sheet'));
$('#dim').onclick = shut; addEventListener('keydown', e => e.key === 'Escape' && shut());
{ let y0 = null, dy = 0; const g = $('#grab'), s = $('#sheet');
  g.onpointerdown = e => { y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); s.style.transition = 'none'; };
  g.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, (e.clientY - y0) / PHONE_SCALE); s.style.setProperty('--drag', dy + 'px'); };
  g.onpointerup = g.onpointercancel = () => { y0 = null; s.style.transition = ''; s.style.removeProperty('--drag'); if (dy > 80) shut(); }; }

const field = (id, label, attrs) => `<label class="f">${label}<input id="${id}" ${attrs}></label>`;
// 選幣別的小標籤：單位寫在後面的，標籤也放在數字後面
const curTag = (e, c) => { e.textContent = symbol(c); e.closest('.amt,.hsum').classList.toggle('aft', after(c)); };
const amtRow = (id, label, val, cur) => `<div class="amt ${after(cur) ? 'aft' : ''}"><label class="cur"><span>${symbol(cur)}</span><select id="${id}c" aria-label="${$t`幣別`}">${curOptions(cur)}</select></label><input id="${id}" readonly inputmode="none" placeholder="0" aria-label="${label}" autocomplete="off" value="${dec(val)}"></div><p class="sub hint" id="${id}h"></p>`;
const inBase = (a, c, income) => income ? fix(Rates.conv(a, c, st().cur), st().cur) : Store.toBase(a, c);
const RATE_BY = '<a class="rby" href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer">Rates By Exchange Rate API</a>', rateBy = (e, on = true, gap = ' ') => { if (on) e.insertAdjacentHTML('beforeend', gap + RATE_BY); }; // 匯率服務的條件：用到匯率的畫面都要標來源
const about = (v, income) => st().fee && !income ? $t`約 ${cash(v)}（含 ${st().fee}% 手續費）` : $t`約 ${cash(v)}`;
// 金額太長就縮小到放得下，最後一個字才不會被切到
function amtFit(i) { // 用畫面上真的文字量：畫布在 Android 量出來會偏窄；系統字體越小字距越寬，也不能照比例算
  i.style.fontSize = ''; const s = getComputedStyle(i), row = i.parentElement, max = parseFloat(s.fontSize), room = Math.min(240, row.clientWidth - row.querySelector('.cur').offsetWidth - 8) - 9; // 9：游標和一點餘裕
  if (!row.clientWidth || !i.value) return; const e = el('i', '', i.value); e.style.cssText = `position:absolute;visibility:hidden;white-space:pre;transition:none!important;font-style:normal;font-family:${s.fontFamily};font-weight:${s.fontWeight};letter-spacing:-.04em;font-size:${max}px`; row.append(e);
  let f = max; while (f > 16 && e.offsetWidth > room) e.style.fontSize = --f + 'px'; e.remove(); if (f < max) i.style.fontSize = f + 'px';
}
function wireAmt(id, extra, income) { const i = $('#' + id), c = $('#' + id + 'c'), up = () => { curTag(c.previousElementSibling, c.value); amtFit(i); const a = num(i.value); $('#' + id + 'h').textContent = [c.value !== st().cur && a > 0 ? about(inBase(a, c.value, income), income) : '', extra ? extra(a > 0 ? a : 0, c.value) : ''].filter(Boolean).join(DOT); rateBy($('#' + id + 'h'), c.value !== st().cur && a > 0); }; i.oninput = c.onchange = up; amtPad(i); up(); return up; }
let lastCur = null; // 出國時不用每次重選幣別
const dayName = d => ({ 0: $t`今天`, 1: $t`昨天`, 2: $t`前天` })[dayDiff(d, today())] || md(d);
// 金額可以連加：120+35
const total = t => Math.round(t.split('+').reduce((a, b) => a + (parseFloat(b) || 0), 0) * 100) / 100;
const MEAL = () => { const h = new Date().getHours(); return h < 5 ? 'dinner' : h < 10 ? 'breakfast' : h < 14 ? 'lunch' : h < 17 ? 'drink' : 'dinner'; };
let FAVS = ['lunch', 'dinner', 'breakfast', 'drink', 'coffee', 'metro', 'grocery', 'daily', 'clothes', 'movie', 'taxi', 'bus', 'fruit', 'snack', 'hair', 'gift', 'doctor'];
function favorites() { // 最近 90 天最常記的排前面，不足的用一般人常用的補
  const n = {}, from = daysAgo(90); for (const x of st().tx) if (x.amt < 0 && !x.sub && !x.debt && !x.inc && !x.wk && x.date >= from) { const k = itemOf(x).k; n[k] = (n[k] || 0) + 1; }
  return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), ...FAVS])].slice(0, Math.max(10, FAV()));
}
// 支出、收入、轉帳三選一；在轉帳頁也用同一排
const segHtml = edit => `<div class="seg" role="group" aria-label="${edit ? $t`支出或收入` : $t`支出、收入或轉帳`}"><button type="button" data-i="">${$t`支出`}</button><button type="button" data-i="1">${$t`收入`}</button>${edit ? '' : `<button type="button" data-mv aria-pressed="false">${$t`轉帳`}</button>`}</div>`;
const segWire = (b, now) => { b.querySelectorAll('.seg button').forEach(q => { q.setAttribute('aria-pressed', 'mv' in q.dataset); q.onclick = () => { if (!('mv' in q.dataset)) txSheet(now(), !!q.dataset.i); }; }); };
// 小票：上半截是項目和金額，撕線下面一格一格是日期、帳戶、多久一次。記帳、轉帳、分帳共用（mid 是分帳的「每人多少」）
const tkHtml = (amt, line, cells, mid = '') => `<div class="tkt"><div class="tkh"><i id="xic" aria-hidden="true"></i><div class="tk1"><b id="xin"></b>${amt}</div><p id="xmo" aria-hidden="true"></p><div class="tk2">${line}</div></div><div class="tkl"></div>${mid}<div class="tkf">${cells.filter(Boolean).join('')}</div></div>`;
const tkCell = (k, name) => `<button type="button" data-pn="${k}" aria-expanded="false"><small>${name}</small><b></b></button>`;
const tkDays = date => `<div class="tkp" data-p="d" role="group" aria-label="${$t`日期`}" hidden>${[0, 1, 2, 3, 4].map(n => { const d = daysAgo(n); return `<button type="button" data-d="${d}"><b>${n < 3 ? dayName(d) : dtf({ weekday: 'short' }, new Date(d + 'T12:00'))}</b><small>${md(d)}${n < 3 && ZH ? `（${WEEKSHORT[new Date(d + 'T12:00').getDay()]}）` : ''}</small></button>`; }).join('')}<label class="when">${I.cal}<span>${$t`選日期`}</span><input id="xd" type="date" aria-label="${$t`選日期`}" value="${date}"></label></div>`;
const tkPays = L => L.length ? `<div class="tkp two_" data-p="p" id="xcd" role="group" aria-label="${$t`用什麼付`}" hidden>${[{ id: '' }, ...L].map(c => { const k = c.id && !findWal(c.id); return `<button type="button" data-cd="${c.id}">${k ? `<span class="tile">${art('card')}</span>` : walTile(c.id)}<span><b>${esc(c.id ? c.name : walName(''))}</b><small>${k ? $t`信用卡` : money(Store.wal(c.id))}</small></span></button>`; }).join('')}</div>` : '';
// 點一格，選項就攤開在圖示那一塊；選好自己收起來
function tkWire(b) {
  const F = [...b.querySelectorAll('[data-pn]')], P = [...b.querySelectorAll('.tkp')], open = k => { const was = P.find(p => !p.hidden), back = was?.contains(document.activeElement); F.forEach(q => q.setAttribute('aria-expanded', q.dataset.pn === k)); P.forEach(p => p.hidden = p.dataset.p !== k); $('#xls').inert = !!k; $('#xbox').classList.toggle('on', !!k); if (!k && back) F.find(q => q.dataset.pn === was.dataset.p)?.focus({ preventScroll: true }); };
  F.forEach(q => q.onclick = () => { if (document.activeElement?.matches('input')) document.activeElement.blur(); /* 正在打備註就先收鍵盤，不然攤開的那塊會被擋住 */ open(q.getAttribute('aria-expanded') === 'true' ? '' : q.dataset.pn); }); return open;
}
const tkSay = (k, t) => { const q = $(`[data-pn=${k}] b`); if (q) q.textContent = t; };
function tkDate(b, get, set) { // 日期那格：最近五天直接點，其他的叫出手機的日曆
  const up = () => { const d = get(); tkSay('d', dayName(d)); b.querySelectorAll('[data-d]').forEach(q => q.setAttribute('aria-pressed', q.dataset.d === d)); b.querySelector('.when').classList.toggle('on', !b.querySelector(`[data-d="${d}"]`)); }, go = d => { $('#xd').value = d; set(d); up(); };
  b.querySelectorAll('[data-d]').forEach(q => q.onclick = () => go(q.dataset.d)); $('#xd').onchange = () => go($('#xd').value || today()); up();
}
const tkFace = (k, n) => { const e = $('#xic'); if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = `<span class="m-${ITEMS[k]?.m || 'hop'}">${art(k)}</span>`; } $('#xin').textContent = n; };
// 金額太長先縮小，再不夠就讓出項目名稱的位置（左邊的圖還看得出是什麼）
function tkFit(out) {
  if (landOn && !body.classList.contains('kb')) { out.closest('.tk1')?.classList.remove('nn_'); out.style.fontSize = ''; const w = out.offsetWidth, room = out.closest('.amt').clientWidth - out.previousElementSibling.offsetWidth - 34; if (w > room) out.style.fontSize = Math.max(20, Math.floor(parseFloat(getComputedStyle(out).fontSize) * room / w)) + 'px'; return; } // 寬畫面：金額自己一張卡
  if (out.closest('.ezt')) return easyFit(out);
  const r = out.closest('.tk1'), cur = r.querySelector('.cur').offsetWidth + 6; r.classList.remove('nn_'); out.style.fontSize = ''; const w = out.offsetWidth, max = parseFloat(getComputedStyle(out).fontSize), at = room => Math.floor(max * Math.min(1, (room - 5) / w));
  let f = at(r.clientWidth - cur - Math.min(84, r.firstElementChild.scrollWidth) - 8); if (f < 25) { r.classList.add('nn_'); f = Math.min(30, at(r.clientWidth - cur)); } if (f < max) out.style.fontSize = Math.max(11, f) + 'px';
}
// 數字鍵盤：記帳和轉帳共用
const padHtml = (edit, done) => `<div id="pad">${['1', '2', '3', 'del', '4', '5', '6', '+', '7', '8', '9', 'ok', '.', '0', '00'].map(k => k === 'ok' ? `<button class="ok"${done ? ' type="button"' : ''}>${I.face}<span>${done ? $t`好了` : edit ? $t`儲存` : $t`記好`}</span></button>` : `<button type="button" data-n="${k}" ${k === 'del' ? `class="fn" aria-label="${$t`刪除一個數字`}"` : k === '+' ? `class="fn" aria-label="${$t`加上另一筆金額`}"` : ''}>${k === 'del' ? I.del : k === '.' ? DEC : k}</button>`).join('')}</div>`;
// 新按的數字從下面跳上來，原本的數字滑到新位置讓開；有金額了「記好」才亮起來
const padText = v => v.split('+').map(q => q && numf(+q.split('.')[0] || 0) + (q.includes('.') ? DEC + q.split('.')[1] : '')).join('+');
function padShow(out, v, pop) {
  const digits = () => [...out.children].filter(e => (/[\d+]/.test(e.textContent) || e.textContent === DEC) && !e.classList.contains('nil')), move = pop !== undefined && !calm, old = move ? digits().map(e => e.getBoundingClientRect().left) : [];
  const t = padText(v);
  out.innerHTML = t ? [...t].map(c => `<b>${c}</b>`).join('') : '<b class="nil">0</b>'; tkFit(out); $('#pad .ok')?.classList.toggle('rdy', total(v) > 0);
  if (pop !== undefined) digits().forEach((e, i) => { if (i >= old.length) { if (pop) { e.className = 'pop'; e.style.animationDelay = (i - old.length) * 40 + 'ms'; } return; } const d = old[i] - e.getBoundingClientRect().left; if (Math.abs(d) > .5) e.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
}
function padWire(b, get, set) {
  const no = () => { if (!calm) b.querySelector('#xa,.amt input').animate([0, -7, 6, -4, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 260 }); }; // 不能再輸入了：左右晃一下
  const key = k => { let v = get(); const was = v, part = v.split('+').at(-1), n = k;
    if (k === 'del') v = v.slice(0, -1); else if (k === '+') { if (part && v.length < 22) v += '+'; } else if (k === '.') { if (!part.includes('.')) v += part ? '.' : '0.'; }
    else { const [int, dec] = part.split('.'); if (dec !== undefined ? dec.length + k.length > 2 : int.length + k.length > 9) return no(); if (part === '0') v = v.slice(0, -1); if (k === '00' && (!part || part === '0')) k = '0'; v += k; }
    if (v === was && n !== '0' && n !== '00') return no(); FX.key(n); Mascot.nod(); set(v, k !== 'del'); };
  // 手指一碰到就輸入，不等放開；兩隻手指輪流按也不會漏。click 只留給鍵盤和螢幕報讀
  const pad_ = $('#pad'), box_ = $('#sheet'), over = () => sheetBody.scrollHeight > sheetBody.clientHeight + 1; let lv = 0, tall_ = 0;
  // 放不下就一級一級收緊（style.css 的 .f1 到 .f6，.f3 先縮數字鍵，.f4 才把項目收成一排），只緊不鬆，打字時鍵盤才不會忽大忽小；畫面高度變了才重來。都收了還放不下，鍵盤也貼在最下面不會被切
  const fit_ = () => { if (!pad_.isConnected || document.body.classList.contains('kb')) return; if (box_.classList.contains('ap')) { pad_.style.touchAction = over() ? 'pan-y' : 'none'; return; } box_.classList.add('mz'); /* 量的時候先不要過場 */ if (screen_.clientHeight !== tall_) { tall_ = screen_.clientHeight; for (; lv; lv--) box_.classList.remove('f' + lv); } const was = lv; while (lv < 6 && over()) box_.classList.add('f' + ++lv); pad_.style.touchAction = over() ? 'pan-y' : 'none'; box_.classList.remove('mz'); if (lv !== was && stage === 'sheet') reposition(); };
  const eye = new ResizeObserver(fit_); eye.observe(b.querySelector('form')); eye.observe(sheetBody); eye.observe(screen_); requestAnimationFrame(fit_); // 畫面放不下時，從鍵盤上也能往上滑
  pad_.querySelectorAll('button').forEach(q => { const n = q.dataset.n; let t0 = 0, held, was, hit = false;
    const up = () => { clearTimeout(held); if (!t0) return; setTimeout(() => q.classList.remove('dn'), Math.max(0, 110 - (Date.now() - t0))); t0 = 0; setTimeout(() => hit = false, 400); };
    q.onpointerdown = e => { if (e.button) return; const r = q.getBoundingClientRect(); q.style.setProperty('--x', e.clientX - r.left + 'px'); q.style.setProperty('--y', e.clientY - r.top + 'px'); q.classList.remove('rp'); void q.offsetWidth; q.classList.add('dn', 'rp'); t0 = Date.now(); if (!n) return; hit = true; was = get(); key(n); if (n === 'del') held = setTimeout(() => { if (get()) { FX.play('del'); set('', false); } }, 480); };
    q.onpointerup = q.onpointerleave = up; q.onpointercancel = () => { if (n && t0) set(was, false); up(); }; // 其實是要往上滑：把剛輸入的收回
    if (n) q.onclick = () => { if (hit) hit = false; else key(n); }; });
  b.onkeydown = $('#sheet').onkeydown = e => { if (!$('#pad') || e.target.matches('input:not([readonly]),select') || e.metaKey || e.ctrlKey) return; const k = e.key === 'Backspace' ? 'del' : e.key === ',' ? '.' : e.key; if (/^(\d|\.|\+|del)$/.test(k)) { e.preventDefault(); e.stopPropagation(); key(k); } else if (k === 'Enter' && !e.target.matches('button')) { e.preventDefault(); e.stopPropagation(); b.querySelector('form').requestSubmit(); } };
}
// 其他面板的金額：點了才升起同一個鍵盤，不叫出手機的（太高，整頁會被擠掉）。按「好了」或去填別格就收起來
function amtPad(i) {
  const b = $('#sheetBody'), box_ = $('#sheet'), grp = numf(1000)[1], raw = () => i.value.split(grp).join('').split(DEC).join('.');
  const put = v => { const t = padText(v); i.value = t; $('#pad .ok')?.classList.toggle('rdy', total(v) > 0); i.dispatchEvent(new Event('input', { bubbles: true })); };
  const close = () => { if (!box_.classList.contains('ap')) return; box_.classList.remove('ap'); $('#pad')?.remove(); b.onkeydown = box_.onkeydown = null; const v = raw(); if (v.includes('+')) put(String(total(v) || '')); i.blur(); };
  const open = () => { if (box_.classList.contains('ap')) return; document.activeElement?.blur?.(); box_.classList.add('ap'); b.insertAdjacentHTML('beforeend', padHtml(false, true)); padWire(b, raw, put); $('#pad .ok').onclick = close; put(raw()); box_.focus({ preventScroll: true }); requestAnimationFrame(() => { const r = i.getBoundingClientRect(), q = b.getBoundingClientRect(), p = $('#pad')?.getBoundingClientRect(); if (p && (r.top < q.top + 40 || r.bottom > p.top)) b.scrollTop += r.top - q.top - 60; }); };
  i.onmousedown = e => { e.preventDefault(); open(); }; i.onfocus = open; i.closest('form').addEventListener('focusin', e => { if (i.isConnected && e.target !== i && e.target.matches('input,select,textarea') && !e.target.closest('.amt')) close(); });
}
const FAV = () => landOn ? 14 : 9; // 寬畫面放得下三排常用的
function txSheet(x = {}, income = x.amt > 0) {
  const edit = !!x.id, amt0 = edit ? x.org?.amt || Math.abs(x.amt) : Math.abs(x.amt || 0), cur0 = edit ? x.org?.cur || st().cur : x.cur || !income && lastCur || st().cur, wasIncome = income;
  const cards = Debt.cards(st()), wals = st().wals, pays = [...cards, ...wals]; let pay = x.card || x.wal || '', picked = edit || !!x.draft; // draft：收據讀出來、還沒存的一筆
  let v = amt0 ? String(amt0) : '', date = x.date || today(), item, tab = '', rep = 0;
  const ez = easy(); let W = [], open_ = !ez; // 簡單畫面：先看到五個常用的，點「全部」才攤開
  const lastOf = k => st().tx.filter(t => !t.sub && itemOf(t).k === k).sort(byDate)[0];
  const first = () => { if (!income) return MEAL(); const n = { salary: .5 }; for (const t of st().tx) if (t.amt > 0) { const k = itemOf(t).k; n[k] = (n[k] || 0) + 1; } return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }; item = edit ? itemOf(x).k : x.item || first();
  const myOf = f => Mine.all(f).map(i => i.k);
  const note0 = x.draft ? x.note || '' : edit && x.note !== ITEMS[item].n && x.note !== CATS[x.cat].n ? x.note : '';
  const noteH = `<label class="tkn">${I.pen}<input id="xn" maxlength="40" placeholder="${ez ? $t`備註` : $t`寫點備註`}" aria-label="${$t`備註`}" enterkeyhint="done" autocomplete="off" value="${esc(note0)}"></label>`;
  sheet(`<form id="tf" class="tk ${ez ? 'ezm' : ''}"><h2 class="vh">${edit ? $t`修改這一筆` : $t`記一筆`}</h2>${segHtml(edit)}
  ${(ez ? easyTk : tkHtml)(`<button type="button" id="xie" aria-label="${$t`改這個項目`}" hidden>${I.pen}</button><div class="amt"><label class="cur"><span></span><select id="xac" aria-label="${$t`幣別`}">${curOptions(cur0)}</select></label><output id="xa" aria-label="${$t`金額`}"></output></div>`,
    `${ez ? '' : noteH}<p class="sub hint" id="xh"></p>`,
    ez ? '' : [tkCell('d', $t`日期`), pays.length && tkCell('p', ''), !edit && tkCell('r', $t`重複`)])}
  <div id="xbox"><div id="xls"><div class="picks one" id="xt"></div><div id="xw"><div id="xg"></div><button type="button" id="xm" aria-label="${$t`看更多項目`}" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M9.500 5.500L16 12l-6.500 6.500"/></svg></button></div></div>
  ${tkDays(date)}${tkPays(pays)}${edit || ez ? '' : `<div class="tkp" data-p="r" id="xrp" role="group" aria-label="${$t`多久自動加一次`}" hidden>${[['', $t`只這一次`], ...Object.entries(EVERY), [7, repN(7)]].map(([k, n]) => `<button type="button" data-rp="${k}"><b>${n}</b></button>`).join('')}<button type="button" class="mg" data-mg></button></div>`}</div>
  ${ez ? easyRow(noteH, pays.length) : ''}${padHtml(edit)}\n  ${edit ? `${delBtn('xx', $t`刪除這一筆`)}` : ''}</form>`, { init(b) {
    $('#sheet').classList.add('tall'); const cur = $('#xac'), out = $('#xa'), hint = $('#xh');
    const show = pop => {
      const a = total(v); curTag(cur.previousElementSibling, cur.value); padShow(out, v, pop); hint.classList.remove('bad');
      const L = lastOf(item), parts = [v.includes('+') ? `= ${cash(a, cur.value)}` : '', cur.value !== st().cur && a > 0 ? about(inBase(a, cur.value, income), income) : '', rp() ? repSay(rep, date) : ''].filter(Boolean);
      hint.textContent = parts.join(DOT); rateBy(hint, cur.value !== st().cur && a > 0); if (edit && repOf(x.inc || x.wk)) { const q = el('button', 'same', x.amt > 0 ? $t`改固定收入` : $t`改固定支出`); q.type = 'button'; q.dataset.mg = ''; q.onclick = () => incEdit(repOf(x.inc || x.wk)); hint.append(parts.length ? ' ' : '', q); } else if (!v && L && !rp()) { const q = el('button', 'same', $t`跟上次一樣 ${money(L.org?.amt || Math.abs(L.amt), L.org?.cur || st().cur)}`); q.type = 'button'; q.onclick = () => { v = String(L.org?.amt || Math.abs(L.amt)); cur.value = L.org?.cur || st().cur; if (!$('#xn').value && L.note !== ITEMS[item].n) $('#xn').value = L.note; show(true); }; hint.append(q); }
      $('#xie').hidden = !ITEMS[item].my || !!v; tkFit(out); const mo = $('#xmo'); if (mo) { const M = st().tx.filter(t => moOf(t.date) === nowM() && t.id !== x.id && itemOf(t).k === item && t.amt > 0 === income); mo.innerHTML = M.length ? `<small>${$t`這個月`}${DOT}${$t`${M.length} 次`}</small><b>${money(Math.abs(M.reduce((a, t) => a + t.amt, 0)))}</b>` : ''; } };
    const face = () => tkFace(item, ITEMS[item].n); $('#xie').onclick = () => mine(item); const open = tkWire(b);
    let wide_ = landOn; const more = () => { const g = $('#xg'); if (!g || !$('#xm')) return; if (wide_ !== landOn) { wide_ = landOn; return grid(); } const on = g.scrollWidth - g.clientWidth - g.scrollLeft > 12, bk = !on && g.scrollLeft > 12; $('#xm').hidden = !on && !bk; $('#xm').classList.toggle('bk', bk); g.classList.toggle('mo', on); g.classList.toggle('bk', bk); }; // 滑到底就換成往回的箭頭
    $('#xg').onscroll = more; new ResizeObserver(more).observe($('#xg')); $('#xm').onclick = () => { const g = $('#xg'); g.scrollTo({ left: g.classList.contains('bk') ? 0 : Math.min(g.scrollLeft + g.clientWidth - 90, g.scrollWidth - g.clientWidth), behavior: 'smooth' }); /* iPhone 不會自己停在底 */ };
    const grid = () => { $('#xls').classList.toggle('all', open_); if (!open_) return wheel(); $('#xg').classList.remove('ezw'); const L = income ? tab ? [...myOf(i => i.cat === 'income' && i.g === tab), ...INCOME[tab].k] : incFavs().slice(0, FAV()) : tab ? [...myOf(i => i.cat === tab), ...Object.keys(ITEMS).filter(k => !ITEMS[k].my && (ITEMS[k].cat === tab || (tab === 'other' && ['sub', 'debt'].includes(k))))] : favorites().slice(0, FAV()); if (!tab && !L.includes(item)) L[L.length - 1] = item;
      // 三排以內全部看得到；真的放不下（自訂很多、螢幕很矮）才往右滑，旁邊要有箭頭
      const n = L.length + 1, c = landOn ? n > 20 ? 6 : n > 8 ? 5 : n > 6 ? 4 : 3 : (n === 11 || n === 12 || n > 15) && !document.querySelector('[data-wide]') && screen_.clientWidth > 350 ? 6 : 5, rows = Math.ceil(n / c); $('#xg').classList.toggle('r1', rows < 2); $('#xg').classList.toggle('r3', rows > 2); $('#xg').classList.toggle('many', rows > 3); $('#xg').style.setProperty('--c', c); $('#xg').classList.toggle('c3', c === 3); $('#xg').classList.toggle('c4', c === 4);
      $('#xg').innerHTML = L.map((k, i) => `<button type="button" data-k="${k}" style="--i:${i}" aria-pressed="${k === item}">${tile(k)}<span>${ITEMS[k].n}</span></button>`).join('') + `<button type="button" class="ad" style="--i:${L.length}"><span class="tile">${I.plus}</span><span>${$t`自訂`}</span></button>`; const at = $('#xg').children[L.indexOf(item)]; $('#xg').scrollLeft = at && at.offsetLeft > 250 ? at.offsetLeft - 130 : 0; more();
      $('#xg .ad').onclick = () => mine(); $('#xg').querySelectorAll('[data-k]').forEach(q => q.onclick = () => { item = q.dataset.k; if (ez) { spin(); return; } $('#xg').querySelectorAll('[data-k]').forEach(z => z.setAttribute('aria-pressed', z === q)); face(); Mascot.poke(); reps(); pays_(); show(); }); };
    // 簡單畫面的五個：選中的在中間放大，點旁邊的就跟中間對調；從「全部」選好會收回來
    const spin = () => { const i = W.indexOf(item); if (i >= 0) W[i] = W[2]; W[2] = item; open_ = false; face(); Mascot.poke(); grid(); pays_(); show(); };
    const wheel = () => { if (landOn) { const g = $('#xg'), L = (income ? incFavs() : favorites()).slice(0, 8); if (!L.includes(item)) L[7] = item; g.className = 'c3'; g.style.setProperty('--c', 3); g.scrollLeft = 0; $('#xm').hidden = true;
        g.innerHTML = L.map((k, i) => `<button type="button" data-k="${k}" style="--i:${i}" aria-pressed="${k === item}">${tile(k)}<span>${ITEMS[k].n}</span></button>`).join('') + `<button type="button" class="al" style="--i:8"><span class="tile">${DOTS4}</span><span>${$t`全部`}</span></button>`;
        g.querySelector('.al').onclick = () => { open_ = true; grid(); }; g.querySelectorAll('[data-k]').forEach(q => q.onclick = () => { item = q.dataset.k; W = []; g.querySelectorAll('[data-k]').forEach(z => z.setAttribute('aria-pressed', z === q)); face(); Mascot.poke(); pays_(); show(); }); return; } if (!W.length) { const L = (income ? incFavs() : favorites()).filter(k => k !== item).slice(0, 4); W = [L[0], L[1], item, L[2], L[3]]; } W[2] = item; const g = $('#xg'); g.className = 'ezw'; g.scrollLeft = 0; $('#xm').hidden = true;
      g.innerHTML = W.map((k, i) => k ? `<button type="button" data-k="${k}" style="--i:${i}" aria-pressed="${i === 2}">${tile(k)}<span>${ITEMS[k].n}</span></button>` : '').join('') + `<button type="button" class="al" style="--i:5"><span class="tile">${DOTS4}</span><span>${$t`全部`}</span></button>`;
      g.querySelector('.al').onclick = () => { open_ = true; grid(); }; g.querySelectorAll('[data-k]').forEach(q => q.onclick = () => { if (q.dataset.k === item) return Mascot.poke(); item = q.dataset.k; spin(); }); };
    // 自訂項目：加好或改好就直接選它，刪掉就換回那一類的其他
    const mine = k => sheetOver(back => itemEdit({ k, income, cat: income ? '' : tab, g: income ? tab : '', done: r => { const c = k && ITEMS[k]?.cat || (income ? 'income' : tab || 'other'); back(); if (r) { item = r; if (tab && !k) tab = income ? ITEMS[r].g : ITEMS[r].cat; $('#xt').querySelectorAll('button').forEach(z => z.classList.toggle('on', z.dataset.t === tab)); } else if (r === '') item = ITEMS[c] ? c : income ? 'income' : 'other'; W = W.filter(q => ITEMS[q]).length < 5 ? [] : W; if (ez && r !== undefined) open_ = false; hold(''); face(); reps(); grid(); pays_(); show(); } }));
    // 用什麼付：沒自己選過就照這個項目上次的；收入只能進帳戶，不能進信用卡
    const okPay = k => wals.some(w => w.id === k) || !income && cards.some(c => c.id === k), pays_ = () => { if (!picked) { const L = st().tx.filter(t => !t.sub && !t.debt && !t.inc && t.amt > 0 === income), q = L.findLast(t => itemOf(t).k === item) || (income ? null : L.at(-1)); pay = q?.card || q?.wal || ''; } b.querySelectorAll('[data-cd]').forEach(z => { const k = z.dataset.cd; z.setAttribute('aria-pressed', k === (okPay(pay) ? pay : '')); z.hidden = !!k && !okPay(k); }); const q = $('[data-pn=p]'); if (q) { q.hidden = income && !wals.length; q.firstElementChild.textContent = income ? $t`存到` : $t`付款`; tkSay('p', (okPay(pay) && pays.find(c => c.id === pay)?.name) || walName('')); } };
    // 固定收支：訂閱和還款有自己的頁面，不在這裡設
    const own = () => ['sub', 'debt'].includes(item), rp = () => own() ? 0 : rep, reps = () => { if (edit || ez) return; if (income && rep === 7) rep = 0; /* 上班日只有支出能選 */ const m = b.querySelector('button.mg'); $('[data-pn=r]').hidden = own(); m.hidden = !repList(!income).length; m.innerHTML = (income ? $t`固定收入` : $t`固定支出`) + I.next; b.querySelectorAll('[data-rp]').forEach(z => { z.setAttribute('aria-pressed', +z.dataset.rp === rep); if (z.dataset.rp === '7') z.hidden = income; }); tkSay('r', rep ? repN(rep) : $t`只這一次`); };
    const kind = () => { b.querySelectorAll('[data-i]').forEach(q => q.setAttribute('aria-pressed', !!q.dataset.i === income)); tab = ''; tabs(); open(''); $('#tf').classList.toggle('in', income); face(); reps(); grid(); pays_(); show(); };
    if (!edit) b.querySelector('[data-mv]').onclick = () => moveSheet({ amt: total(v) || undefined, date }); b.querySelectorAll('[data-i]').forEach(q => q.onclick = () => { if (!!q.dataset.i === income) return; income = !income; W = []; open_ = !ez; item = edit && income === wasIncome ? itemOf(x).k : first(); kind(); });
    const tabs = () => { $('#xt').innerHTML = [['', $t`常用`], ...(income ? Object.keys(INCOME).map(k => [k, INCOME[k].n]) : ['food', 'move', 'shop', 'home', 'fun', 'health', 'other'].map(k => [k, CATS[k].n]))].map(([k, n]) => `<button type="button" data-t="${k}" class="${k ? '' : 'on'}">${n}</button>`).join('');
    $('#xt').querySelectorAll('button').forEach(q => q.onclick = () => { tab = q.dataset.t; $('#xt').querySelectorAll('button').forEach(z => z.classList.toggle('on', z === q)); grid(); }); $('#xt').scrollLeft = 0; };
    b.querySelectorAll('[data-rp]').forEach(q => q.onclick = () => { rep = +q.dataset.rp; reps(); show(); open(''); }); b.querySelectorAll('[data-mg]').forEach(q => q.onclick = () => incSheet(!income));
    cur.onchange = () => show(); tkDate(b, () => date, d => { date = d; show(); open(''); });
    // 金額變大時麻糬會有反應，同一級只反應一次
    let mood_ = ''; const react = () => { const a = total(v), n = a > 0 ? inBase(a, cur.value, income) : 0, j = !n ? '' : income ? Rates.conv(n, st().cur, 'TWD') >= 1e4 ? 'inc' : '' : jabKind(item, -n); if (j === mood_) return; mood_ = j; if (['inc', 'x', 'h', 'g'].includes(j)) Mascot.setFace(jabFace[j], 1500); };
    padWire(b, () => v, (n, pop) => { v = n; show(pop); react(); });
    $('#xn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!e.isComposing) e.target.blur(); } };
    $('#tf').onsubmit = e => { e.preventDefault(); const a = total(v), c = cur.value; if (!(a > 0)) { hint.textContent = $t`先按金額`; hint.classList.add('bad'); Mascot.poke(); return; }
      const same = edit && a === amt0 && c === cur0 && income === wasIncome, base = same ? Math.abs(x.amt) : inBase(a, c, income), n = { amt: income ? base : -base, cat: ITEMS[item].cat, item, note: $('#xn').value.trim() || ITEMS[item].n, date, org: c === st().cur ? undefined : { cur: c, amt: a }, ...payOf(okPay(pay) ? pay : '') };
      if (!income) lastCur = c;
      if (edit) { const undo = snapshot(); Object.assign(st().tx.find(t => t.id === x.id), n); Store.save(); shut(); toast($t`已更新`, undo); }
      else if (rp()) { const p = box($('#xic')), [undo, q] = addInc({ item, name: n.note, amt: a, cur: c, ...repO(rep), ...payPick(n) }, date); shut(); if (date <= today()) setTimeout(() => fly(item, n.amt, { x: p.x + p.w / 2, y: p.y + p.h / 2 }), 120); toast($t`${nameText(repTx(q))}會自動加，下次 ${soonDay(dueDate(q.next, q.day))}`, undo); }
      else { const p = box($('#xic')), t = Store.addTx(n); shut(); x.done?.(t); setTimeout(() => fly(item, n.amt, { x: p.x + p.w / 2, y: p.y + p.h / 2 }), 120); toast([$t`記好了：${nameText(n)} ${money(base)}`, income ? '' : capNote(item)].filter(Boolean).join(ZH ? '，' : ' · '), () => { Store.delTx(t.id); refresh(); x.undo?.(); toast($t`已復原`); }); } };
    if ($('#xx')) $('#xx').onclick = () => { const undo = snapshot(); Store.delTx(x.id); shut(); toast($t`已刪除`, undo); };
    b.querySelectorAll('[data-cd]').forEach(q => q.onclick = () => { pay = q.dataset.cd; picked = true; pays_(); open(''); });
    kind();
  } });
}
async function copy(t) { try { await navigator.clipboard.writeText(t); toast($t`已複製`); } catch { toast($t`無法複製，請手動選取`); } }

const EVERY = { 1: $t`每月`, 3: $t`每季`, 6: $t`每半年`, 12: $t`每年` }, per = { 1: $t`月@@每`, 3: $t`季@@每`, 6: $t`半年@@每`, 12: $t`年@@每` };
// 訂閱從開始到現在，一個點是一個月：綠色有在用，橘色是很久沒用還在扣的
const usedDots = b => { const now = ym(new Date()), end = b.end && b.end < now ? b.end : now, M = []; for (let m = b.start; m <= end && M.length < 60; m = addMonths(m, 1)) M.push(m); if (M.length < 2 || b.trial || b.every > 1) return ''; const last = (b.lastUsed || today()).slice(0, 7), idle = b.end || Store.idle().includes(b), L = M.slice(-12), w = idle ? M.filter(m => m > last).length : 0; return `<span class="uds" role="img" aria-label="${w ? $t`沒用之後又扣了 ${w} 個月` : $t`有在用的月份`}">${L.map(m => `<i class="${idle && m > last ? 'dot-w' : 'dot-u'}"></i>`).join('')}</span>`; };
const ring = p => `<svg class="rng" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="#33406b26" stroke-width="4"/><circle cx="10" cy="10" r="7.5" fill="none" stroke="${p > .25 ? '#1f9e8f' : '#f0653f'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(Math.max(.02, Math.min(1, p)) * 47.1).toFixed(1)} 60" transform="rotate(-90 10 10)"/></svg>`;
// 接下來 30 天的餘額線，圓點是最低的那天
const dipLine = q => { const V = q.line, a = Math.min(...V), b = Math.max(...V), W = 300, H = 62, X = i => 6 + i / (V.length - 1) * (W - 12), Y = v => 8 + (b - v) / (b - a || 1) * (H - 20), P = V.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L'); return `<svg class="dip" viewBox="0 0 ${W} ${H}" role="img" aria-label="${$t`餘額最低會剩 ${money(q.low)}`}"><path d="M${P}L${X(V.length - 1)} ${H}L6 ${H}Z" fill="#c9c6f6" opacity=".55"/><path d="M${P}" fill="none" stroke="#2d3860" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(q.lowI)}" cy="${Y(q.low)}" r="4.5" fill="#f0653f" stroke="#fff" stroke-width="2"/></svg>`; };
const svcOf = b => SERVICES.find(s => s.id === b.svc) || findSvc(b.name);
const subNote = b => { const due = dueDate(b.next, b.day);
  return b.end ? (b.todo ? $t`已停記，還沒確認退訂` : $t`已取消`) : b.trial ? $t`試用到 ${md(due)}，之後開始扣款` : Store.idle().includes(b) ? $t`上次使用是 ${dayDiff(b.lastUsed, today())} 天前` : b.every === 1 ? $t`每月 ${b.day} 號扣款` : $t`${EVERY[b.every]}繳，下次 ${fullDate(due)}`; };
const subPrice = b => `<strong>${money(b.price, b.cur)}<small>${b.cur !== st().cur || b.every > 1 ? $t`約 ${money(fix(Store.toBase(b.price, b.cur) / b.every, st().cur))}／月` : ''}</small></strong>`;
let subWay = 'list', subM = '', subDay = '';
const subMove = (v, m = subM) => { const n = addMonths(m, v), now = ym(new Date()); return n < Stat.first() || n > addMonths(now, 12) ? '' : n; };
// 訂閱的代表色：格子用淡的，上面那條用濃一點的
const subHue = q => { const c = q.b ? svcOf(q.b)?.color || q.b.color : q.d ? q.d.c || '#8982ec' : q.fix ? itemOf(q.x).c : ''; if (!/^#[\da-f]{6}$/i.test(c || '')) return '#8a83e8'; const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) < 40 ? '#7d8cc0' : c; }; // 黑灰色的品牌換成灰藍，不然格子像不能按
const calIcon = q => q.d ? evIcon({ d: q.d }) : q.b ? ic(q.b) : txIcon(q.x), calSum = Q => fix(Q.reduce((a, q) => a + q.v, 0), st().cur);
// 訂閱和還款共用的月曆：上面是月份和這個月的進度，下面是正方形的格子
function monthCal(m, L, on, move) {
  const n = mDays(m), lead = lead0(m + '-01'), D = {}; for (const q of L) (D[q.date] ||= []).push(q);
  const left = L.filter(q => !q.paid), paid = L.filter(q => q.paid), mn = +m.slice(0, 4) === new Date().getFullYear() ? moName(+m.slice(5)) : ymName(m), all = calSum(L), t = today();
  // 一天只放一個圖示，同一天有好幾個就在角落寫數量
  const cell = i => { const d = `${m}-${pad(i + 1)}`, Q = D[d] || [], q = Q.find(z => !z.paid) || Q[0]; return `<button type="button" data-d="${d}" class="${d === t ? 'now ' : ''}${d < t ? 'past ' : ''}${q ? 'has' : ''}" ${q ? `style="--k:${shMix(subHue(q), '#ffffff', .19)}" aria-pressed="${d === on}"` : 'disabled'} aria-label="${md(d)}${q ? ' ' + Q.map(z => esc(z.name)).join(LIST) + (Q.every(z => z.paid) ? COMMA + $t`已扣款` : '') : ''}"><em>${i + 1}</em>${q ? calIcon(q) + (Q.length > 1 ? `<small>${Q.length}</small>` : '') + (Q.every(z => z.paid) ? '<u><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 6.3l2.3 2.3 4.5-5"/></svg></u>' : '') : ''}</button>`; };
  return `<div class="scal"><div class="sc-h"><div><h3>${mn}</h3>${L.length ? `<small>${$t`${L.length} 筆，共 ${money(all)}`}</small>` : ''}</div>${[[-1, $t`上個月`, I.prev], [1, $t`下個月`, I.next]].map(([v, a, i]) => `<button data-mv="${v}" aria-label="${a}" ${move(v) ? '' : 'disabled'}>${i}</button>`).join('')}</div>
  ${L.length ? `<div class="sc-b" aria-hidden="true">${[...paid, ...left].map(q => `<u style="flex:${Math.max(q.v, all * .05) || 1};--k:${shMix(subHue(q), '#ffffff', q.paid ? .74 : .27)}"></u>`).join('')}</div><div class="sc-l"><span>${$t`已扣 ${money(calSum(paid))}`}</span><span>${left.length ? $t`還沒扣 ${money(calSum(left))}` : $t`這個月都扣完了`}</span></div>` : ''}
  <div class="sc-g">${weekRow(WEEK).map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: n }, (_, i) => cell(i)).join('')}</div></div>`;
}
function subCal() {
  const m = subM, L = Stat.charges(m), D = subDay ? L.filter(q => q.date === subDay) : [], left = L.filter(q => !q.paid), paid = L.filter(q => q.paid), t = today(), next = left[0];
  const note = q => q.paid ? $t`已扣款` : q.trial ? $t`試用到期，開始扣款` : q.date === t ? $t`今天扣款` : $t`${dayDiff(t, q.date)} 天後扣款`;
  const row = q => `<button class="row" ${q.b ? `data-id="${q.b.id}"` : `data-x="${q.x.id}"`}>${calIcon(q)}<div><b>${esc(q.name)}</b><small class="${q.paid ? 'ok' : ''}">${subDay ? note(q) : q === next && q.date >= t ? $t`下一筆，${note(q)}` : md(q.date) + COMMA + note(q)}</small></div><strong>${money(fix(q.v, st().cur))}${q.b && !q.paid && q.b.cur !== st().cur ? `<small>${money(q.b.price, q.b.cur)}</small>` : ''}</strong></button>`;
  const part = (a, b, Q) => Q.length ? `<div class="day"><b>${a}</b><span>${b}</span></div>${Q.map(row).join('')}` : '';
  return `${monthCal(m, L, subDay, subMove)}
  ${subDay ? part(md(subDay), money(calSum(D)), D) : L.length ? part($t`還沒扣`, $t`${left.length} 筆`, left) + part($t`已扣款`, $t`${paid.length} 筆`, paid) : `<p class="sub" style="padding:14px 0 6px">${$t`這個月沒有訂閱要扣款。`}</p>`}`;
}
function subsSheet() {
  const a = Store.active().sort((x, y) => Store.mon(y) - Store.mon(x)), ended = st().subs.filter(b => b.end), idle = Store.idle(); subM ||= ym(new Date());
  const row = b => `<button class="row" data-id="${b.id}">${ic(b, b.end)}<div><b>${esc(b.name)}</b><small>${subNote(b)}</small>${usedDots(b)}</div>${subPrice(b)}</button>`;
  const list = () => `${(a.map(row).join('') && a.map(row).join('') + (a.some(b => usedDots(b)) ? `<p class="dtk"><i class="dot-u"></i>${$t`有在用的月份`}<i class="dot-w"></i>${$t`沒用還在扣`}</p>` : '')) || `<p class="sub">${$t`選一個你在用的服務，扣款日我會自動記帳。`}</p>`}\n  ${idle.length ? `<button class="cta lite" id="sr">${$t`檢查沒在用的 ${idle.length} 個`}</button>` : ''}${ended.length ? `<h3>${$t`已取消`}</h3>` + ended.map(row).join('') : ''}`;
  sheet(`<h2 style="--c:var(--blue)">${$t`平均每月訂閱`}<em>${money(Store.subNow())}</em></h2>${a.length ? `<p class="sub">${$t`${a.length} 個訂閱，一年約 ${money(fix(Store.subNow() * 12, st().cur))}`}</p>` : ''}\n  <div class="sbar">${a.length + ended.length ? pickRow('sw', subWay, [['list', $t`清單`], ['cal', $t`月曆`]]) : ''}<button class="pill" id="sa">${$t`＋ 新增訂閱`}</button></div>${PIN}<div id="sbody"></div>`, { face: idle.length ? 'sad' : 'normal', init(b) {
    const box = $('#sbody'), draw = () => { box.innerHTML = landOn && a.length + ended.length ? `<div>${list()}</div><div>${subCal()}</div>` : subWay === 'cal' && a.length + ended.length ? subCal() : list();
      box.querySelectorAll('[data-id]').forEach(r => r.onclick = () => subEdit(st().subs.find(q => q.id === r.dataset.id))); box.querySelectorAll('[data-x]').forEach(r => r.onclick = () => txSheet(st().tx.find(q => q.id === r.dataset.x)));
      box.querySelectorAll('[data-mv]').forEach(r => r.onclick = () => { subM = subMove(+r.dataset.mv) || subM; subDay = ''; draw(); }); box.querySelectorAll('[data-d]').forEach(r => r.onclick = () => { subDay = subDay === r.dataset.d ? '' : r.dataset.d; draw(); if (subDay) box.lastElementChild.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }); if ($('#sr')) $('#sr').onclick = review; };
    b.querySelectorAll('[data-sw]').forEach(q => q.onclick = () => { subWay = q.dataset.sw; subM = ym(new Date()); subDay = ''; b.querySelectorAll('[data-sw]').forEach(z => z.ariaPressed = z === q); draw(); b.scrollTop = 0; }); $('#sa').onclick = pickSheet; draw(); let was = landOn; new ResizeObserver(() => { if (was !== landOn && box.isConnected) { was = landOn; draw(); } }).observe(box); } });
}
function pickSheet() {
  let cat = ''; const have = new Set(Store.active().map(b => svcOf(b)));
  sheet(`<h2>${$t`你訂了哪個？`}</h2>${field('kq', '', `type="search" placeholder="${$t`搜尋 Netflix、Spotify…`}" aria-label="${$t`搜尋服務`}" autocomplete="off"`)}<div class="picks one">${['', ...SVC_CATS].map(c => `<button data-c="${c}" class="${c ? '' : 'on'}">${c ? tr(c) : $t`全部`}</button>`).join('')}</div>${PIN}<div id="kl" style="min-height:300px;margin-top:6px"></div>`, { init(b) {
    const up = () => { const q = $('#kq').value.trim(), l = q.toLowerCase(), L = SERVICES.map((s, i) => [s, i]).filter(([s]) => (l || !s.far) && (!cat || s.cat === cat) && (!l || s.name.toLowerCase().includes(l) || s.re?.test(q) || LEX?.svc?.[s.id]?.test(q))).sort((a, b) => a[0].pop - b[0].pop || a[1] - b[1]);
      $('#kl').innerHTML = `<button class="row" data-n="-1"><span class="ic">＋</span><div><b>${q ? $t`自訂「${esc(q)}」` : $t`自訂訂閱`}</b><small>${$t`清單裡沒有的，自己填`}</small></div></button>` + L.map(([s, i], i0) => { const p = s.plans.filter(p => p.price), hd = l || (L[0][0].pop === 99) || (i0 && (L[i0 - 1][0].pop < 99) === (s.pop < 99)) ? '' : `<div class="day"><b>${s.pop < 99 ? $t`大家常用` : $t`其他服務`}</b></div>`, lo = p.length && p.reduce((a, b) => a.every < b.every || (a.every === b.every && a.price <= b.price) ? a : b);
        return `${hd}<button class="row" data-n="${i}">${ic(s)}<div><b>${esc(s.name)}</b><small class="${have.has(s) ? 'ok' : ''}">${have.has(s) ? $t`已加入` : tr(s.cat)}</small></div>${lo ? `<strong>${money(lo.price, lo.cur)}<small>${p.length > 1 ? $t`起／${per[lo.every]}` : SLASH + per[lo.every]}</small></strong>` : ''}</button>`; }).join('');
      $('#kl').querySelectorAll('.row').forEach(r => r.onclick = () => +r.dataset.n < 0 ? subEdit(null, null, { name: q }) : subEdit(null, SERVICES[r.dataset.n])); };
    $('#kq').oninput = () => { up(); b.scrollTop = 0; }; b.querySelectorAll('[data-c]').forEach(p => p.onclick = () => { cat = p.dataset.c; b.querySelectorAll('[data-c]').forEach(q => q.classList.toggle('on', q === p)); up(); b.scrollTop = 0; }); up(); } });
}
const COLORS = ['#e0457b', '#7c7df2', '#19a7f5', '#2bb3a3', '#ff8a3d', '#30343c'];
// 訂閱：先問是退訂了還是加錯了，兩個都可以復原
function subDrop(b) {
  sheet(`<h2>${$t`要刪除「${esc(b.name)}」嗎？`}</h2><p class="sub">${$t`以前扣過的紀錄都會留著。`}</p>${b.end ? '' : `<button type="button" class="cta lite" id="dq">${$t`我退訂了，留在「已取消」`}</button>`}<button type="button" class="cta bad" id="dx">${b.end ? $t`刪除` : $t`加錯了，刪除`}</button><button type="button" class="cta lite" id="db">${$t`返回`}</button>`, { init() {
    const go = f => { const undo = snapshot(), t = f(); Store.save(); subsSheet(); toast(t, () => { undo(); if (stage === 'sheet') subsSheet(); }); };
    if ($('#dq')) $('#dq').onclick = () => go(() => { Store.cancel([b.id]); return $t`已停止記帳，記得到平台退訂`; }); $('#dx').onclick = () => go(() => { st().subs = st().subs.filter(q => q.id !== b.id); return $t`已刪除`; }); $('#db').onclick = () => subEdit(b);
  } });
}
function subEdit(b, svc = b && svcOf(b), pre = {}) {
  const color = b?.color || svc?.color || COLORS[st().subs.length % COLORS.length], plans = (svc?.plans || []), first = !b && !pre.price && plans.find(p => p.price), v = b || { name: svc?.name || pre.name || '', price: pre.price || first?.price || '', cur: pre.cur || first?.cur || st().cur, every: first?.every || 1 };
  const next = b ? dueDate(b.next, b.day) : '', min = ymd(new Date(Date.now() + 864e5));
  sheet(`<h2>${b || svc ? esc(v.name) : $t`自訂訂閱`}</h2><form>${amtRow('sp', $t`每次扣款金額`, v.price, v.cur)}\n  ${plans.length ? `<div class="picks one">${plans.map((p, i) => `<button type="button" data-p="${i}" class="${p === first || (b && p.price === b.price && p.cur === b.cur && p.every === b.every) ? 'on' : ''}">${p.n}</button>`).join('')}</div>` : ''}${plans.some(p => p.price) ? `<p class="sub">${$t`2026 年 12 月查到的參考價，請對照你的帳單。`}</p>` : svc && !b ? `<p class="sub">${$t`這個服務沒有可靠的公開價，請照帳單填。`}</p>` : ''}\n  ${field('sn', $t`名稱`, `maxlength="24" required placeholder="${$t`例如：影音平台`}" value="${esc(v.name)}"`)}\n  ${svc ? '' : `<div class="f">${$t`圖示`}</div><div class="picks one gen" role="group" aria-label="${$t`圖示`}">${GEN.map((q, i) => `<button type="button" data-g="${q.k}" aria-label="${q.n}">${svIcon(SERVICES.length + i)}<small>${q.n}</small></button>`).join('')}</div>`}\n  <div class="two"><label class="f">${$t`多久扣一次`}<select id="se">${Object.keys(EVERY).map(k => `<option value="${k}" ${+k === v.every ? 'selected' : ''}>${EVERY[k]}</option>`).join('')}</select></label>${field('sd', `<span id="sdl">${$t`下次扣款日`}</span>`, `type="date" required ${b?.end ? '' : `min="${b && next < min ? next : today()}"`} value="${next}"`)}</div>\n  ${field('su', $t`上次使用日期`, `type="date" max="${today()}" value="${b?.lastUsed || today()}"`)}\n  ${payOpts(true).length ? `<label class="f">${$t`從哪裡扣`}${paySel('scd', payOpts(true), b)}</label>` : ''}
  ${b?.end ? '' : `<label class="chk"><input type="checkbox" id="str" ${b?.trial ? 'checked' : ''}><span>${$t`還在免費試用`}<small>${$t`到期前 3 天提醒你，要不要留`}</small></span></label>`}\n  <p class="err" role="alert"></p><button class="cta">${b ? $t`儲存` : $t`加入`}</button>${b ? (b.end ? `${b.todo ? `<button type="button" class="cta lite" id="st">${$t`我已在平台退訂`}</button>` : ''}<button type="button" class="cta lite" id="so">${$t`恢復這個訂閱`}</button>` : `<button type="button" class="cta lite" id="su2">${$t`今天有用到`}</button><button type="button" class="cta bad" id="sc">${$t`標記為取消`}</button>`) + (svc?.url ? `<div class="links"><a href="${svc.url}" target="_blank" rel="noopener noreferrer">${$t`到官網管理訂閱`}</a></div>` : '') + delBtn('sx', $t`刪除這個訂閱`) : ''}</form>`, { init(r) {
    const hint = wireAmt('sp', (a, c) => a && +$('#se').value > 1 ? $t`平均每月 ${cash(fix(Store.toBase(a, c) / $('#se').value, st().cur))}` : ''); $('#se').onchange = hint;
    const tr = () => $('#sdl').textContent = $('#str')?.checked ? $t`試用到期日` : $t`下次扣款日`; if ($('#str')) $('#str').onchange = tr; tr();
    r.querySelectorAll('[data-p]').forEach(q => q.onclick = () => { const p = plans[q.dataset.p]; $('#sp').value = dec(p.price || ''); $('#spc').value = p.cur; $('#se').value = p.every; r.querySelectorAll('[data-p]').forEach(z => z.classList.toggle('on', z === q)); hint(); if (!p.price) $('#sp').focus(); });
    let icon = b?.icon; const gen = () => { if (svc) return; r.querySelectorAll('[data-g]').forEach(z => z.classList.toggle('on', z.dataset.g === (icon || genOf({ name: $('#sn').value }).k))); }; r.querySelectorAll('[data-g]').forEach(z => z.onclick = () => { icon = z.dataset.g; gen(); }); $('#sn').oninput = gen; gen();
    r.querySelector('form').noValidate = true;
    r.querySelector('form').onsubmit = e => { e.preventDefault(); const price = num($('#sp').value), d = $('#sd').value, err = t => r.querySelector('.err').textContent = t; if (!(price > 0)) return err($t`請輸入每次扣款的金額。`); if (!d) return err($('#str')?.checked ? $t`請選試用到期日。` : $t`請選下次扣款日，看帳單或扣款通知就知道。`); if (!b?.end && d !== next && d < today()) return err($t`下次扣款日要選今天或之後。`);
      const o = { name: $('#sn').value.trim() || $t`訂閱`, price, cur: $('#spc').value, every: +$('#se').value, trial: !!$('#str')?.checked, lastUsed: $('#su').value || today(), color, ...payOf($('#scd')?.value) }; if (d !== next) { o.day = +d.slice(8); o.next = d.slice(0, 7); }
      if (!svc && icon) o.icon = icon; if (b) Object.assign(b, o); else st().subs.push({ id: uid(), ...o, svc: svc?.id, start: ym(new Date()), end: null, todo: false });
      Store.sync(); Store.save(); subsSheet(); if (!b) toast($t`已加入 ${o.name}`); };
    const on = (id, f) => { if ($(id)) $(id).onclick = () => { const undo = snapshot(); const t = f(); Store.save(); subsSheet(); if (t) toast(t, () => { undo(); if (stage === 'sheet') subsSheet(); }); }; };
    on('#su2', () => { b.lastUsed = today(); }); on('#sc', () => { Store.cancel([b.id]); return $t`已停止記帳，記得到平台退訂`; }); on('#st', () => { b.todo = false; }); if ($('#sx')) $('#sx').onclick = () => subDrop(b);
    on('#so', () => { b.end = null; b.todo = false; b.lastUsed = today(); while (dueDate(b.next, b.day) < today()) b.next = addMonths(b.next, b.every); });
  } });
}

/* ---------- 清掉沒在用的訂閱 ---------- */
let chartCard = null, reviewCard = null;
function review() {
  const L = Store.idle(); if (!L.length) return toast($t`目前沒有閒置的訂閱`);
  const sum = Store.sumMon(L);
  sheet(`<h2>${$t`你早就沒在用了，`}<em>${$t`它們還在扣錢。`}</em></h2><div style="margin-top:12px">${L.map(b => `<div class="row" data-id="${b.id}">${ic(b)}<div><b>${esc(b.name)}</b><small>${$t`上次使用：${md(b.lastUsed)}`}</small>${usedDots(b)}</div><strong>${money(fix(Store.mon(b), st().cur))}</strong></div>`).join('')}</div>\n  <button class="cta">${L.length > 1 ? $t`${L.length} 個全部取消` : $t`取消它`}</button><p class="sub">${$t`我會停止記帳並提醒你；實際退訂要到各平台完成。`}</p>`, { face: 'sad', init(b) {
    b.querySelectorAll('.row>strong').forEach(s => { const t = s.textContent; s.textContent = ''; roll(s, t); });
    const c = b.querySelector('.cta'); c.onclick = async () => {
      c.disabled = true; Mascot.setFace('wow'); $('#dim').onclick = null;
      Store.cancel(L.map(q => q.id));
      for (const r of b.querySelectorAll('.row')) { const p = box(r); r.querySelector('.sv').classList.add('off'); const s = r.querySelector('small'); s.className = 'ok'; s.textContent = $t`已標記取消`; roll(r.querySelector('strong'), money(0)); coin({ x: p.x + p.w - 30, y: p.y }); await wait(300); }
      await wait(350); c.classList.add('done'); c.textContent = $t`✓ 都處理好了`; burst(); Mascot.setFace('happy'); await wait(1100);
      $('#dim').onclick = shut; if (view !== 'chat') go('chat'); body.classList.remove('sh'); sheetEnd?.focus?.({ preventScroll: true }); await island(sum, L.length); refresh(); await afterCancel(L, sum);
    }; } });
}
async function island(sum, n) {
  const i = $('#island'), [a, b, c] = [i.querySelector('small'), i.querySelector('strong'), i.querySelector('p')];
  stage = 'island'; i.classList.add('on'); reposition(); Mascot.place(screen_.clientWidth / 2, 80, .4, 1); Mascot.setFace('happy');
  a.textContent = $t`每個月省下`; b.dataset.v = ''; roll(b, money(sum)); c.textContent = $t`已取消 ${n} 個訂閱`; await wait(1700); a.textContent = $t`一年省下`; roll(b, money(sum * 12)); await wait(1700);
  i.classList.remove('on'); stage = null; reposition(); Mascot.setFace('normal');
}
async function afterCancel(L, sum) {
  if (view !== 'chat') return; $('#log').classList.add('go'); chips([]);
  if (chartCard?.isConnected) chartCard.update(true);
  const html = reviewRow(L, true); if (reviewCard?.isConnected) { reviewCard.innerHTML = html; } else add(el('div', 'card review', html)); reviewCard = null;
  await bot($t`這樣每個月多出 ${money(sum)}，想拿來做什麼？\n記得到各平台按下退訂，我放在右上角的提醒裡了。`);
  chips([[$t`存起來`, () => saving(sum, $t`存錢計畫`)], [$t`旅遊基金`, () => saving(sum, $t`旅遊基金`)], [$t`先留著花`, () => bot($t`好，那就留在可花用裡。`)]]);
}
const reviewRow = (L, done) => `<div class="row"><div class="stack">${L.slice(0, 4).map(b => ic(b, done)).join('')}</div><div><b>${done ? $t`已取消 ${L.length} 個` : $t`${L.length} 個很久沒用`}</b></div>${done ? `<strong style="color:var(--blue)">${money(-Store.sumMon(L))}</strong>` : `<button class="pill">${$t`看看`}</button>`}</div>`;

/* ---------- 聊天 ---------- */
const log = $('#log'), logEnd = () => { const e = log.lastElementChild; return e?.classList.contains('mb') ? e.offsetTop - parseFloat(getComputedStyle(log).paddingTop) : log.scrollHeight; }; // 早安卡很高，最後一則是它就從卡片的開頭看起
// 聊天停在最下面時，鍵盤開關、卡片長高之後還是停在最下面。只有人自己捲的才算離開，程式捲到一半不算
{ let end = true, hand = false; const down = b => { if (end && log.classList.contains('go')) log.scrollTo({ top: logEnd(), behavior: b }); };
  for (const t of ['touchmove', 'wheel']) log.addEventListener(t, () => { hand = true; }, { passive: true });
  log.addEventListener('scroll', () => { if (hand) end = log.scrollHeight - log.scrollTop - log.clientHeight < 40; }, { passive: true });
  new ResizeObserver(() => { if (end) hand = false; const f = () => down('instant'); f(); setTimeout(f, 350); }).observe(log);
  new MutationObserver(L => { if (L.some(m => m.target === log && m.addedNodes.length)) { end = true; hand = false; } down(calm ? 'instant' : 'smooth'); }).observe(log, { childList: true, subtree: true }); }
$('#asks').innerHTML = [['salary', $t`今天還能花多少？`, IN], ['shop', $t`錢都花去哪了？`, '#ff8bb6'], ['pocket', $t`怎麼省比較有感？`, '#e8aa47'], ['rent', $t`接下來要付什麼？`, '#8982ec']].map(([k, t, c]) => `<button type="button" class="fd" style="--k:${c}">${art(k)}<b>${t}</b></button>`).join(''); $('#asks').onclick = e => { const b = e.target.closest('button'); if (b) ask(b.querySelector('b').textContent); };
// 大螢幕的聊天還沒開始講話時，四個問題各自畫出現在的樣子，中間才不會空一大塊
function askPics() {
  const B = $('#asks').children, on = bigOn || body.classList.contains('xr'); if (!on) { document.querySelectorAll('#asks .aq').forEach(e => e.remove()); return; }
  const m = nowM(), q = Stat.plan(), per = q ? q.now + q.vt : 0, G = easyCuts(m), D = week7(), hi = Math.max(...D.map(d => d[1]), 1e-9), E = Stat.coming().E.filter(e => e.v < 0).slice(0, 5);
  [q ? `<strong>${money(whole(Math.max(0, q.now)))}</strong><u class="aq-b"><s style="width:${per > 0 ? Math.max(0, Math.min(1, q.now / per)) * 100 : 0}%"></s></u>` : `<strong>${money(Store.spendable())}</strong>`,
    `<span class="aq-d">${easyPie(G)}</span><span class="aq-l">${G.slice(0, 5).map(g => `<span style="--k:${g.c}"><i></i>${g.n}<em>${g.pct < 1 ? '<1' : Math.round(g.pct)}%</em></span>`).join('')}</span>`,
    `<span class="aq-w">${D.map(([w, v]) => `<span><i style="height:${v ? Math.max(6, v / hi * 100) : 3}%"></i><small>${w}</small></span>`).join('')}</span>`,
    E.length ? `<span class="aq-n">${E.map(e => `<span>${evIcon(e)}<b>${evName(e)}</b><small>${md(e.date)}</small></span>`).join('')}</span>` : ''].forEach((h, i) => { const b = B[i]; let e = b.querySelector('.aq'); if (!e) b.append(e = el('div', 'aq')); e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; });
}
const stamp = () => { const d = new Date(); $('#stamp').textContent = $t`今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
let endT; const toEnd = () => log.scrollTo({ top: logEnd(), behavior: 'smooth' }), endSoon = () => { clearTimeout(endT); endT = setTimeout(toEnd, 350); }; // 卡片放進去之後還會長高，按鈕出來也會佔位置，等一下再捲一次
function add(e) { log.append(e); toEnd(); endSoon(); return e; }
function chips(a) { const c = $('#chips'); c.replaceChildren(...a.map((x, i) => { const [t, f] = Array.isArray(x) ? x : [x], b = el('button', 'chip'); b.type = 'button'; b.textContent = t; b.style.animationDelay = i * 60 + 200 + 'ms'; b.onclick = () => { if (f) { say(t); chips([]); f(); } else ask(t); }; return b; })); c.scrollLeft = 0; if (a.length) endSoon(); }
const say = t => { log.classList.add('go'); const e = el('div', 'me'); e.textContent = t; add(e); };
async function bot(t) { log.classList.add('go'); const d = add(el('div', 'bot typing', '<i></i><i></i><i></i>')); Mascot.look(-.25, -.2); await wait(650); d.remove(); Mascot.look(0, 0); const e = el('div', 'bot'); e.textContent = t; add(e); await wait(200); return e; }
let queue = Promise.resolve();
function ask(t, q) { say(t); chips([]); queue = queue.then(() => { AI.hear(t); return q ? answer(q) : talk(t); }).catch(e => { console.error(e); return bot($t`我卡住了，請換個說法再試一次。`); }); }
const MORE = [$t`今天還能花多少？`, $t`錢都花去哪了？`, $t`怎麼省比較有感？`, $t`接下來要付什麼？`];
const helpText = $t`這個我還不會。你可以這樣跟我說：\n・午餐 120、昨天計程車 250\n・剛剛那筆改成 150\n・上個月咖啡花了多少？\n・這個月為什麼花這麼多？\n・上次剪髮是什麼時候？\n・可以買 3000 的鞋嗎？\n・存到 50000 要多久？\n・晚餐 1200 四個人分\n・拉麵 1200 日圓\n・每月預算 20000`;
const openStats = t => { statAll = 2; statTab = t; statM = nowM(); statP = 'm'; go('stats'); };
const nice = n => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.max(1, Math.round(n / p) * p); };
const rateNote = () => Rates.time ? $t`匯率更新於 ${md(ymd(new Date(Rates.time)))}` : $t`用的是內建匯率，連上網會更新`;
async function reply(o) {
  const now = nowM(), base = st().cur; if (!CUR[o.cur]) o.cur = base; const org = o.cur !== base && o.amt ? { cur: o.cur, amt: o.amt } : undefined;
  if (org && !['log', 'conv', 'addsub'].includes(o.intent)) o.amt = inBase(o.amt, o.cur);
  switch (o.intent) {
    case 'conv': { const to = o.to || (o.cur === base ? otherCur(base) : base); rateBy(await bot($t`${money(o.amt, o.cur)} 大約是 ${money(fix(Rates.conv(o.amt, o.cur, to), to), to)}。\n${rateNote()}`), true, '<br>'); return chips(MORE.slice(0, 2)); }
    case 'budget': { if (o.amt) { st().budget = o.amt; Store.save(); } const g = budget(); if (!g) { await bot($t`還沒設定預算。跟我說「每月預算 20000」就可以。`); return; } if (g.left < 0) Mascot.setFace('mad', 2500); await bot($t`${o.amt ? $t`設好了。` : ''}每月預算 ${money(g.b)}，這個月用了 ${money(g.spent)}（${g.pct}%），${g.left >= 0 ? $t`還剩 ${money(g.left)}` : $t`超出 ${money(-g.left)}`}。`); { const d = Stat.days(now); add(askCard({ card: { k: 'pay', title: $t`每月預算`, big: g.pct + '%', html: meter(g.pct, d.past / d.n * 100, OUT, $t`用了 ${g.pct}%`) + `<div class="mtk"><span>${$t`用了 ${money(g.spent)}`}</span><span>${money(g.b)}</span></div>` } })); } return chips([$t`錢都花去哪了？`, $t`今天還能花多少？`]); }
    case 'addsub': { const have = o.svc && Store.active().find(b => svcOf(b) === o.svc); if (have) { await bot($t`${o.svc.name} 已經在清單裡了。`); return subEdit(have); } await bot(o.svc ? $t`好，來加 ${o.svc.name}。確認一下金額和扣款日。` : $t`好，選一個服務。`); return o.svc ? subEdit(null, o.svc, o.amt ? { price: o.amt, cur: o.cur } : {}) : pickSheet(); }
    case 'cancelsub': { const b = Store.active().find(b => svcOf(b) === o.svc); if (!b) return bot($t`你的清單裡沒有 ${o.svc.name}。`); const undo = snapshot(); Store.cancel([b.id]); refresh(); Mascot.setFace('happy', 1800); await bot($t`已停止記 ${b.name}，${b.trial ? $t`試用到期（${md(dueDate(b.next, b.day))}）前退訂就不會被扣款` : $t`每月省下 ${money(fix(Store.mon(b), base))}`}。\n實際退訂要到平台完成，我放進提醒了。`); return chips([[$t`復原`, () => { undo(); bot($t`好，加回來了。`); }], $t`檢查訂閱`]); }
    case 'log': { const inc = o.cat === 'income', v = inBase(o.amt, o.cur, inc), sw = swiped(o), x = Store.addTx({ org, amt: inc ? v : -v, cat: o.cat, item: o.item, note: (o.note || ITEMS[o.item].n).slice(0, 40), date: o.date, ...sw });
      if (!(o.amt > 0)) { Store.delTx(x.id); return bot($t`金額要大於 0 喔。`); } Brain.remember({ tx: x.id }); FX.play(inc ? 'in' : 'out');
      await bot(inc ? $t`入帳！記好了。` : (q => q ? $t`記好了，${q}。` : $t`記好了。`)(capNote(o.item))); const c = add(el('div', 'card review', `<div class="row">${tile(o.item, 'm-' + ITEMS[o.item].m)}<div><b>${nameHtml(x)}</b><small>${CATS[o.cat].n}${DOT}${o.day || $t`今天`}${org ? DOT + money(org.amt, org.cur) : ''}${payName(x) ? DOT + esc(payName(x)) : ''}</small></div><strong>${money(x.amt)}</strong><button class="pill lite">${$t`復原`}</button></div>`));
      c.querySelector('.pill').onclick = e => { Store.delTx(x.id); c.style.opacity = .45; e.target.replaceWith($t`已復原`); c.querySelector('.ctx')?.remove(); refresh(); };
      { const k = o.item, L = Stat.tx(now, z => z.amt < 0 && itemOf(z).k === k); if (!inc && L.length > 1) c.append(el('div', 'ctx', `<span>${$t`這個月第 ${L.length} 次${ITEMS[k].n}，一共 ${money(Stat.add(L))}`}</span>${spark(half(z => z.amt < 0 && itemOf(z).k === k), ITEMS[k].c)}`)); }
      Mascot.setFace('happy', 1500); refresh(); return chips([...(!inc && !st().wals.some(w => w.t === 'pass') && walRe(o.raw || '').top.test(walLow(o.raw || '')) && ITEMS[o.item].cat === 'move' ? [[$t`分開記${WALT.pass[0]}`, () => walEdit(null, { t: 'pass' })]] : []), $t`今天花了多少？`, $t`今天還能花多少？`]); }
    case 'split': { if (!o.amt) { await bot($t`總共多少錢、幾個人？`); return splitSheet(); } const n = Math.min(50, Math.max(2, o.people || 2)), each = share(o.amt, n), mine = Math.max(0, fix(o.amt - each * (n - 1), base)) || each;
      await bot($t`${n} 個人分，算好了。`); const c = add(el('div', 'card', `<div class="t">${$t`每人`}</div><div class="big"></div><div class="s">${$t`總共 ${money(o.amt)}，向其他 ${n - 1} 人收 ${money(each * (n - 1))}`}</div><button class="cta">${$t`記下我的那份`}</button><button class="cta lite">${$t`我先付的，記誰還沒還`}</button><button class="cta lite">${$t`複製分帳訊息`}</button>`)); c.style.setProperty('--c', 'var(--blue)'); roll(c.querySelector('.big'), money(each));
      const [a, w, b] = c.querySelectorAll('button'); w.onclick = () => { splitMe = true; splitSheet(o.amt, n, o.note || ''); }; a.onclick = () => { Store.addTx({ amt: -mine, cat: 'food', note: $t`${o.note || $t`分帳`}（${n} 人分）` }); a.disabled = true; a.classList.add('done'); a.textContent = $t`✓ 已記下 ${money(mine)}`; Mascot.setFace('happy', 1500); refresh(); };
      b.onclick = () => copy($t`這次一共 ${cash(o.amt)}，${n} 個人分，每人 ${cash(each)}，謝謝！`); return chips(MORE.slice(0, 2)); }
    case 'insight': { const m = now, h = Stat.health(m), F = Stat.finds(m).slice(0, 3); if (!h.inc && !h.out) return bot($t`這個月還沒有紀錄，記幾筆之後我就能分析。`); await bot($t`這個月收入 ${money(h.inc)}，支出 ${money(h.out)}${h.save === null ? '' : $t`，儲蓄率 ${Math.round(h.save)}%`}。${h.fund === null ? '' : `\n${$t`照平常的花法，餘額大約能撐 ${h.fund.toFixed(1)} 個月。`}`}`);
      if (F.length) add(el('div', 'card', F.map(q => `<div class="row">${tile(q.k)}<div><b class="wrap">${q.t}</b>${q.c ? pairRows(q.c.map(([n, v, on]) => [n, v, on ? ITEMS[q.k].c : REST])) : `<small>${q.s}</small>`}</div></div>`).join(''))); return chips([[$t`看完整分析`, () => { statView = 'do'; openStats('health'); }], [$t`看收支圖表`, () => { statView = 'chart'; openStats('health'); }], $t`錢都花去哪了？`, $t`今天還能花多少？`]); }
    case 'coming': { const q = Stat.coming(), L = q.E.filter(e => e.v < 0).slice(0, 5), K = Debt.due(st(), moFrom(now), dayAdd(today(), 30)).filter(e => e.card); await bot($t`${L.length ? $t`接下來 30 天要付 ${money(q.out)}。` : $t`接下來 30 天沒有已知要付的。`}\n餘額最低會剩 ${money(q.low)}${q.lowI ? $t`，在 ${md(q.at)}` : ''}。`); if (q.low < 0) Mascot.setFace('sad', 2500); if (L.length) add(el('div', 'card', `<div class="t">${$t`帳戶餘額`}${DOT}${$t`接下來 30 天`}</div>${dipLine(q)}` + L.map(e => `<div class="row">${evIcon(e)}<div><b>${evName(e)}</b><small>${$t`${md(e.date)}，${dayDiff(today(), e.date)} 天後`}</small></div><strong>${money(fix(-e.v, base))}</strong></div>`).join(''))); if (K.length) add(el('div', 'card', `<div class="t">${$t`還要繳卡費，刷的那天已經算過支出`}</div>` + K.map(e => `<div class="row">${evIcon(e)}<div><b>${esc(e.d.name)}</b><small>${md(e.date)}${COMMA}${inDays(e.date)}</small></div><strong>${money(e.v)}</strong></div>`).join(''))); return chips([[$t`看餘額變化`, () => { statView = 'do'; openStats('health'); }], $t`今天還能花多少？`]); }
    case 'cuts': { const L = Stat.cuts().slice(0, 3), I = Store.idle(); if (!L.length && !I.length) { await bot($t`目前沒看到明顯可以省的，多記幾週我再幫你看。`); return chips(MORE.slice(0, 2)); } await bot($t`這幾項最有感，後面是一年能多出來的錢。`);
      add(el('div', 'card', [...(I.length ? [['sub', $t`停掉 ${I.length} 個沒在用的訂閱`, $t`一個月 ${money(Store.sumMon(I))}`, Store.sumMon(I) * 12, x => x.cat === 'sub']] : []), ...L.map(q => [q.k, $t`${ITEMS[q.k].n}少三成`, $t`現在一個月約 ${money(whole(q.v))}`, q.v * .3 * 12, x => itemOf(x).k === q.k])].map(([k, t, s, v, f]) => `<div class="row">${tile(k)}<div><b>${t}</b><small>${s}</small></div>${spark(half(x => x.amt < 0 && f(x)), ITEMS[k].c)}<strong class="ok">+${money(whole(v))}</strong></div>`).join(''))); return chips([[$t`設定上限`, () => { statView = 'do'; openStats('health'); }], ...(I.length ? [[$t`看看是哪些`, review]] : [])]); }
    case 'where': { const a = Store.subMonth(addMonths(now, -11)), b = Store.subNow(); if (Store.idle().length && b > a * 1.3) return subsReply($t`是訂閱。這一年它們悄悄變多了。`); return cats(); }
    case 'subs': return st().subs.length ? subsReply(Store.idle().length ? $t`有幾個你很久沒用了。` : $t`目前的訂閱都有在用，很好。`) : (await bot($t`你還沒有加入訂閱，加進來我會幫你盯著。`), chips([[$t`新增訂閱`, pickSheet]]));
    case 'balance': { const left = Store.spendable(), d = Stat.days(now), days = d.n - d.past + 1; const q = Stat.plan(); await bot(left <= 0 ? $t`可花用是 ${money(left)}，已經超支了，先緩一緩。` : q ? (q.now > 0 ? `${$t`今天還能花 ${money(whole(q.now))}。`}\n` : `${$t`今天的份已經用完了${q.per > 0 ? $t`，接下來一天 ${money(whole(q.per))}` : ''}。`}\n`) + $t`${q.byBudget ? $t`照每月預算 ${money(q.limit)} 算的` : $t`這樣月底可以存下 ${money(q.goal)}`}，帳戶裡可花用是 ${money(left)}。` : $t`可花用還有 ${money(left)}，到月底還有 ${days} 天。\n記下收入或設定預算，我就能算出一天能花多少。`); if (q && q.pool > 0) add(askCard({ card: { k: 'salary', title: $t`這個月能花的`, big: money(whole(q.pool)), html: meter(q.used, q.time, '#ffb648', $t`用了 ${Math.round(q.used)}%`) + `<div class="mtk"><span>${$t`用了 ${money(q.va)}`}</span><span>${$t`這個月過了 ${Math.round(q.time)}%`}</span></div>` } })); if (q && left > 0) return chips([[$t`調整想存的錢`, () => { statView = 'do'; openStats('health'); }], $t`接下來要付什麼？`, $t`怎麼省比較有感？`]); if (left <= 0) Mascot.setFace('sad', 2500); return chips([$t`這個月花了多少？`, $t`錢都花去哪了？`]); }
    case 'afford': { const left = Store.spendable() - o.amt; if (left < 0) Mascot.setFace('sad', 2500); await bot(left < 0 ? $t`現在買會超出 ${money(-left)}，建議再等等。` : $t`付得起。買完可花用剩 ${money(left)}，用掉現在的 ${Math.round(o.amt / Store.spendable() * 100)}%。`); { const s = Store.spendable(); if (s > 0) add(askCard({ card: { k: 'shop', title: $t`可花用`, big: money(s), html: pairRows([[$t`這次要買`, o.amt, OUT], [left < 0 ? $t`不夠` : $t`買完還剩`, Math.abs(left), left < 0 ? '#cf3f2a' : IN]]) } })); } return chips(MORE.slice(0, 2)); }
    case 'sum': { let from = moFrom(now), to = today(), n = $t`這個月`; if (o.span === 'last') { const m = addMonths(now, -1); from = moFrom(m); to = moTo(m); n = $t`上個月`; } else if (o.span === 'year') { from = pFrom(now.slice(0, 4)); n = $t`今年`; } else if (o.span === 'week') { from = daysAgo(6); n = $t`最近 7 天`; } else if (o.day) { from = to = o.date; n = o.day || $t`今天`; }
      if (o.earn) { const s = st().tx.reduce((a, x) => a + (x.amt > 0 && x.date >= from && x.date <= to ? x.amt : 0), 0); return bot($t`${n}收入 ${money(s)}。`); }
      const cat = Object.keys(CATS).find(k => o.raw.toLowerCase().includes(CATS[k].n.toLowerCase())) || (['food', 'move', 'home', 'fun', 'health', 'sub'].includes(o.cat) ? o.cat : ''); await bot((v => cat ? $t`${n}在${CATS[cat].n}上花了 ${v}。` : $t`${n}一共花了 ${v}。`)(money(Store.spent(from, to, cat)))); return chips([$t`錢都花去哪了？`, $t`今天還能花多少？`]); }
    case 'save': return saving(o.amt || nice(Store.income(addMonths(now, -1)) * .1 || Rates.conv(1000, 'TWD', base)), o.trip ? $t`旅遊基金` : $t`存錢計畫`);
    case 'hi': await bot(hello() + GAP + $t`今天想看什麼？`); return chips(MORE);
    case 'thanks': Mascot.setFace('happy', 2000); return bot($t`不客氣，這是我的工作。`);
    default: await bot(helpText); return chips(MORE);
  }
}
async function subsReply(text) {
  await bot(text); chartCard = dotCard(); add(chartCard); const L = Store.idle(); await wait(900);
  if (L.length) { reviewCard = add(el('div', 'card review', reviewRow(L))); reviewCard.querySelector('.pill').onclick = review; chips([[$t`看看是哪些`, review], $t`其他花費呢，哪類最多？`].map(x => x === $t`其他花費呢，哪類最多？` ? [$t`看其他花費`, cats] : x)); } else chips(MORE.slice(1, 3));
}
async function cats() { const now = nowM(); await bot($t`這個月的錢，花在這些地方。`); const c = add(el('div', 'card', `<div class="t">${$t`這個月支出`}</div><div class="big"></div>${catBars(now)}`)); c.style.setProperty('--c', 'var(--blue)'); roll(c.querySelector('.big'), money(Store.spent(moFrom(now), moTo(now)))); chips([$t`這個月花了多少？`, $t`今天還能花多少？`]); }
/* ---------- 點陣圖（可拖曳看每個月） ---------- */
function dotCard() {
  const now = ym(new Date()), months = Array.from({ length: 12 }, (_, i) => addMonths(now, i - 11)), R = 8;
  const c = el('div', 'card', `<div class="t">${$t`訂閱`}</div><div class="big"></div><div class="s"></div><div class="dots">${Array.from({ length: 24 }, (_, x) => `<i style="--x:${x}">${Array.from({ length: R }, (_, y) => `<b style="--y:${y}"></b>`).join('')}</i>`).join('')}<div class="lens"></div></div><div class="ax"><span>${moName(+months[0].slice(5))}</span><span>${moName(+months[5].slice(5))}</span><span>${moName(+now.slice(5))}</span></div>`);
  const D = c.querySelector('.dots'), big = c.querySelector('.big'), s = c.querySelector('.s'), cols = [...D.querySelectorAll('i')]; let vals, cut = false, max = 0;
  const rest = () => { roll(big, money(vals[11])); const k = vals[0] ? vals[11] / vals[0] : 0; s.textContent = cut ? $t`每月，從現在起` : k >= 1.3 ? $t`每月，是 ${moName(+months[0].slice(5))}的 ${k.toFixed(1).replace('.0', '')} 倍` : $t`每月`; };
  c.update = done => { cut = done; vals = months.map(m => Store.subMonth(m)); max = Math.max(max, ...vals, 1); c.style.setProperty('--c', cut ? 'var(--blue)' : 'var(--pink)');
    cols.forEach((col, x) => { const m = x >> 1, n = vals[m] ? Math.max(1, Math.round(vals[m] / max * R)) : 0; [...col.children].forEach((b, y) => { b.classList.toggle('on', y < n); b.style.setProperty('--k', y >= n ? '#f3e3d9' : cut && m === 11 ? '#37bba2' : `color-mix(in srgb,#f0653f ${45 + m * 5}%,#ffe3d6)`); }); }); rest(); };
  const at = e => { const r = D.getBoundingClientRect(), m = Math.max(0, Math.min(11, Math.floor((e.clientX - r.left) / r.width * 12))); D.classList.add('scrub'); D.querySelector('.lens').style.left = m / 12 * 100 + '%'; cols.forEach((q, x) => q.classList.toggle('dot-on', x >> 1 === m)); roll(big, money(vals[m])); s.textContent = ymName(months[m]); };
  const off = () => { D.classList.remove('scrub'); cols.forEach(q => q.classList.remove('dot-on')); rest(); };
  D.onpointerdown = e => { D.setPointerCapture(e.pointerId); at(e); }; D.onpointermove = e => (e.pointerType === 'mouse' || e.buttons) && at(e); D.onpointerup = e => e.pointerType !== 'mouse' && off(); D.onpointerleave = D.onpointercancel = off;
  vals = months.map(() => 0); roll(big, money(0)); setTimeout(() => c.update(false), 250); return c;
}

/* ---------- 存錢試算 ---------- */
async function saving(monthly, name) {
  await bot($t`每個月存 ${money(monthly)}，拖拖看會變多少。`); const rate = st().rate, N = 16;
  const c = add(el('div', 'card', `<div class="t">${$t`${esc(name)}${DOT}假設年利率 ${rate}%`}</div><div class="big"></div><div class="s"></div><div class="bars">${Array.from({ length: N }, (_, i) => `<i style="--x:${i};height:${12 + 88 * i / (N - 1)}%"></i>`).join('')}</div><input type="range" min="1" max="10" value="1" step="1" aria-label="${$t`存幾年`}"><button class="cta">${$t`開始存`}</button>`));
  c.style.setProperty('--c', 'var(--blue)'); const r = c.querySelector('input'), b = c.querySelector('.cta');
  const up = () => { const y = +r.value; r.style.setProperty('--p', (y - 1) / 9 * 100 + '%'); r.setAttribute('aria-valuetext', y + ` ${$t`年`}`); roll(c.querySelector('.big'), money(Math.round(fv(monthly, y * 12, rate)))); c.querySelector('.s').textContent = $t`${y} 年後`; c.querySelectorAll('.bars i').forEach((e, i) => e.classList.toggle('on', i / (N - 1) <= (y - 1) / 9 + .001)); };
  r.oninput = () => { up(); Mascot.setFace('happy', 900); }; up();
  b.onclick = async () => { b.disabled = r.disabled = true; st().plans.push({ id: uid(), name, monthly, start: ym(new Date()), months: r.value * 12 }); Store.save(); b.classList.add('done'); b.textContent = $t`✓ 交給我`; chips([]); await wait(650); const p = box(b); go('home'); await coin({ x: p.x + p.w / 2, y: p.y }, 150); FX.play('in'); burst(); Mascot.setFace('happy', 2600); bubble($t`每月先幫你留 ${money(monthly)}！`, 4500); };
}

/* ---------- 明細、搜尋、提醒、選單（統計頁在 stats.js） ---------- */
const txIcon = x => { const d = x.debt && findDebt(x.debt); if (d) return evIcon({ d }); const b = x.sub && st().subs.find(q => q.id === x.sub); return b ? ic(b) : tile(itemOf(x).k); };
const txRow = (x, day = true) => `<button class="row" data-tx="${x.id}">${txIcon(x)}<div><b>${nameHtml(x)}</b><small>${day === false ? '' : (day === 'n' ? dayName(x.date) : md(x.date)) + DOT}${CATS[x.cat].n}${x.inc || x.wk ? DOT + $t`自動加` : ''}${payName(x) ? DOT + esc(payName(x)) : ''}${x.org ? DOT + money(x.org.amt, x.org.cur) : ''}</small></div><strong style="${x.amt > 0 ? 'color:var(--green)' : ''}">${x.amt > 0 ? '+' : ''}${money(x.amt)}</strong></button>`;
const wireTx = r => r.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => { const x = st().tx.find(x => x.id === b.dataset.tx); x ? txSheet(x) : toast($t`找不到這筆紀錄。`); }) || r.querySelectorAll('[data-mo]').forEach(b => b.onclick = () => { const m = findMove(b.dataset.mo); m ? moveSheet(m) : toast($t`找不到這筆紀錄。`); }) || r.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const m = findMove(b.dataset.cp); m ? cardPaySheet(m) : toast($t`找不到這筆紀錄。`); }) || r.querySelectorAll('[data-le]').forEach(b => b.onclick = () => { const l = lendOf(b.dataset.le); l ? lendEdit(l) : toast($t`找不到這筆紀錄。`); });
// 單筆紀錄往左滑出現「刪除」，點了才刪，刪完可以復原。所有用 txRow 的列表都有
const SLIDE = 84; let slidRow = null;
const slideOff = r => { r.classList.remove('sl', 'drag'); r.style.removeProperty('--sx'); r.querySelector('.sdel')?.remove(); };
function slideBack(r = slidRow) { if (!r) return; if (r === slidRow) slidRow = null; r.classList.remove('drag'); r.style.setProperty('--sx', '0px'); setTimeout(() => r !== slidRow && !r.classList.contains('drag') && slideOff(r), 260); }
async function slideDel(r) {
  const id = r.dataset.tx, mo = r.dataset.mo, le = r.dataset.le, log = r.closest('#log'), det = !!r.closest('details'); slidRow = null; if (le ? !lendOf(le) : mo ? !findMove(mo) : !st().tx.some(x => x.id === id)) { slideOff(r); return toast($t`找不到這筆紀錄。`); }
  const again = () => { refresh(); if (det) document.querySelector('#debtBody details')?.setAttribute('open', ''); $('#fq')?.dispatchEvent(new Event('input')); if (stage === 'sheet') sheetAgain?.(); };
  if (!log && !calm) { r.style.pointerEvents = 'none'; const h = r.offsetHeight; await r.animate([{ height: h + 'px', opacity: 1 }, { height: 0, paddingBlock: 0, marginTop: 0, opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).finished; }
  FX.play('del'); const undo = snapshot(); le ? Store.delLend(le) : mo ? Store.delMove(mo) : Store.delTx(id); if (log) { slideOff(r); r.style.opacity = .45; r.disabled = true; } again();
  toast($t`已刪除`, () => { undo(); again(); if (log) { r.style.opacity = ''; r.disabled = false; } });
}
{ let r = null, pid, x0, y0, from, v = 0, on = false, eat = false;
  const drop = ok => { if (r && on) { const q = r; q.classList.remove('drag'); if (ok && v > SLIDE * (from ? .6 : .4)) { if (!from) FX.play('tap'); slidRow = q; q.style.setProperty('--sx', SLIDE + 'px'); localStorage.setItem('mochi-sw', 1); } else slideBack(q); eat = true; } r = null; on = false; setTimeout(() => eat = false, 60); };
  screen_.addEventListener('pointerdown', e => { if (r) return; eat = false; const q = e.target.closest('.row[data-tx],.row[data-mo],.row[data-le]'); if (slidRow && q !== slidRow) { slideBack(); eat = !!q; return; } if (!q || q.disabled || e.button) return; r = q; pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; from = q === slidRow ? SLIDE : 0; on = false; });
  screen_.addEventListener('pointermove', e => { if (!r || e.pointerId !== pid) return; const dx = (e.clientX - x0) / PHONE_SCALE, dy = Math.abs(e.clientY - y0) / PHONE_SCALE;
    if (!on) { if (dy > 10 && dy > Math.abs(dx) || dx > 8 && !from) { r = null; return; } if (Math.abs(dx) < 8) return; on = true; try { r.setPointerCapture(pid); } catch {} r.classList.add('sl', 'drag'); if (!r.querySelector('.sdel')) { const d = el('span', 'sdel', `<b>${$t`刪除`}</b>`); d.setAttribute('aria-hidden', 'true'); r.append(d); } }
    v = Math.max(0, from - dx); if (v > SLIDE) v = SLIDE + (v - SLIDE) * .25; r.style.setProperty('--sx', v + 'px'); });
  screen_.addEventListener('pointerup', e => { if (!r || e.pointerId === pid) drop(true); }); screen_.addEventListener('pointercancel', e => { if (!r || e.pointerId === pid) drop(false); });
  screen_.addEventListener('click', e => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); return; } if (slidRow?.contains(e.target)) { e.stopPropagation(); e.preventDefault(); e.target.closest('.sdel') ? slideDel(slidRow) : slideBack(); } }, true); }
const anyRow = (x, day = true) => 'who' in x ? lendRow(x, day) : 'from' in x ? moveRow(x, day) : txRow(x, day);
/* 首頁：最近記的三筆，放不下就少放，麻糬才不會太小 */
const madeAt = x => { const n = parseInt(String(x.id || '').slice(0, 8), 36); return n > 15e11 && n < Date.now() + 864e5 ? Math.floor(n / 1000) : 0; }; // 編號前 8 個字是記下來的時間；同一秒的看日期
// 最近輸入的排最前面，首頁和「全部」都用這個。自動補記的（房貸、訂閱、固定收支）不是自己輸入的，照它的日期排，才不會一次塞滿最上面
const newest = L => L.map((x, i) => { const m = madeAt(x), d = new Date(x.date + 'T12:00'); return [x, !m || (x.sub || x.debt || x.inc || x.wk) && x.date < ymd(new Date(m * 1000)) ? d / 1000 : m, i]; }).sort((a, b) => b[1] - a[1] || byDate(a[0], b[0]) || b[2] - a[2]).map(q => q[0]);
// 帳戶頁在寬的畫面：單子短的時候，合計上面放最近記的幾筆。合起來的 Duo 先畫好藏著，展開就看得到
const lately = n => { const L = [...st().tx, ...st().moves].filter(x => x.date <= today()).sort(byDate).slice(0, n); return n > 1 && L.length ? `<div class="wv-l"><h3>${$t`最近記的`}</h3>${L.map(x => anyRow(x, 'n')).join('')}</div>` : ''; };
function recent() {
  const t = today(), e = $('#rec'), L = newest([...st().tx, ...st().moves, ...st().lends].filter(x => x.date <= t)).slice(0, bigOn ? 12 : 3);
  if (slidRow && e.contains(slidRow)) slidRow = null; e.hidden = !L.length; if (!L.length) { e.innerHTML = ''; return; } e.innerHTML = `<div class="rh"><b>${$t`最近記的`}</b><button type="button">${$t`全部`}${I.next}</button></div>${L.map(x => anyRow(x, 'n')).join('')}`; e.querySelector('button').onclick = () => findSheet(true); wireTx(e); recFit();
}
// 大螢幕的分析和還款：卡片排兩欄，下一張放在比較短的那一欄。位置自己算，因為 Safari 的分欄遇到很長的明細會空掉一欄
let pairEye = null, pairKid = null; // pairKid：後來才加進來的（iPhone App 在設定多放的說明）也要排
// 還款清單的月曆很高，照順序放會讓另一欄空一大塊：試過所有分法，挑兩欄最平均的。打開時決定一次，之後不會跳來跳去
function evenly(L) {
  const U = []; let stay = false; for (const e of L) { const h = e.offsetHeight; if (!h) continue; if (e.matches('.pk,.seg,.ttl,.sd')) return null; if (U.length && (stay || e.matches('p,.nt,.links'))) U.at(-1).h += h + 14; else U.push({ e, h: h + 14 }); stay = e.matches('h3'); }
  if (U.length < 3 || U.length > 12) return null; const all = U.reduce((a, u) => a + u.h, 0); let best = 0, low = Infinity; for (let m = 0; m < 1 << U.length; m += 2) { const r = U.reduce((a, u, i) => m >> i & 1 ? a + u.h : a, 0), top = Math.max(r, all - r); if (top < low - 8) { low = top; best = m; } }
  return new Map(U.map((u, i) => [u.e, best >> i & 1]));
}
function pair() {
  pairEye?.disconnect(); pairKid?.disconnect(); for (const p of document.querySelectorAll('#statBody>.pane,#debtBody>.pane,#sheetBody>.set')) { const L = [...p.children], on = (p.matches('.set') ? landOn : bigOn) && !p.querySelector('.ez-p') && L.filter(e => e.offsetHeight).length > 1 && !p.querySelector('form'); p.classList.toggle('pr_', on); for (const e of L) e.style.gridColumn = e.style.gridRow = ''; if (!on) continue;
    const even = p.parentElement.id === 'debtBody' ? evenly(L) : null, one = L.filter(e => e.offsetHeight && !e.matches('.pk,.seg,.ttl,.sd,p,.nt,.links')).length === 1, put = () => { const y = [0, 0]; let c = 0, stay = false; for (const e of L) { const h = Math.ceil(e.offsetHeight); if (!h) continue; const all = e.matches('.pk,.seg,.ttl,.sd') || one && e.matches('.none'), note = e.matches('p,.nt,.links'); // 切換鈕佔一整排；說明跟著上一張，標題跟著下一張
      if (!stay && !note) c = even?.get(e) ?? (y[0] <= y[1] ? 0 : 1); const at = all ? Math.max(...y) : y[c]; e.style.gridColumn = all ? '1/-1' : c + 1; e.style.gridRow = `${at + 1}/span ${h}`; const gap = e.matches('.set>h3') ? 7 : 14; if (all) y[0] = y[1] = at + h + gap; else y[c] = at + h + gap; stay = e.matches('h3'); } };
    put(); pairEye ||= new ResizeObserver(L => { for (const q of new Set(L.map(z => z.target.parentElement))) q?.pair_?.(); }); p.pair_ = put; L.forEach(e => pairEye.observe(e)); pairKid ||= new MutationObserver(() => pair()); pairKid.observe(p, { childList: true }); }
}
// 大螢幕首頁多出來的地方：這個月花在哪（點了看分析）、四格重點。手機沒有這兩塊
function bigSide() {
  const e = $('#hsum'), g = $('#hgl'); $('#hwk').hidden = $('#hnx').hidden = !dockOn; if (!bigOn) { e.hidden = g.hidden = true; e.innerHTML = g.innerHTML = ''; return; }
  const m = nowM(), L = easyCuts(m), out = Stat.out(m), T4 = easy() || body.classList.contains('xm') || dockOn ? [] : glance(m); e.hidden = false;
  e.style.setProperty('--n', Math.max(3, Math.min(5, L.length))); e.innerHTML = `<span class="hs-d">${easyPie(L)}</span><span class="hs-l"><small>${$t`本月支出 <b>${money(out)}</b>`}</small>${L.length ? L.slice(0, 5).map(q => `<span style="--k:${q.c}"><i></i>${q.n}<em>${q.pct < 1 ? '<1' : Math.round(q.pct)}%</em></span>`).join('') : `<span>${$t`還沒有支出，記一筆就會出現在這裡。`}</span>`}</span>${I.next}`;
  e.onclick = () => { statM = m; statP = 'm'; statTab = 'sum'; statSel = ''; statAll = 0; go('stats'); };
  if (dockOn) dockHome();
  g.hidden = !T4.length; g.innerHTML = T4.length ? glHtml(T4) : ''; g.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => { statM = m; statP = 'm'; statTab = 'sum'; statSel = ''; if (b.dataset.gl !== 'set' && !b.dataset.gl.startsWith('tx:')) go('stats'); glGo(b.dataset.gl); });
}
// iPad 首頁多的兩張卡：最近 7 天花多少、接下來要付什麼。放得下幾筆就放幾筆
function dockHome() {
  const D = week7(), hi = Math.max(...D.map(d => d[1]), 1e-9), w = $('#hwk'), n = $('#hnx'), E = Stat.coming().E.filter(e => e.v < 0);
  w.innerHTML = `<span class="dkh"><b>${$t`最近 7 天`}</b><strong>${money(fix(D.reduce((a, d) => a + d[1], 0), st().cur))}</strong></span><span class="dkw">${D.map(([d, v]) => `<span><i style="height:${v ? Math.max(5, v / hi * 100) : 3}%"></i><small>${d}</small></span>`).join('')}</span>`;
  w.onclick = () => { statM = nowM(); statP = 'm'; statTab = easy() ? 'sum' : 'trend'; statSel = ''; statAll = 0; go('stats'); };
  n.innerHTML = `<span class="dkh"><b>${$t`接下來要付`}</b>${E.length ? I.next : ''}</span>${E.length ? E.slice(0, 10).map(e => `<span class="dkn">${evIcon(e)}<b>${evName(e)}<small>${md(e.date)}</small></b><strong>${money(-e.v)}</strong></span>`).join('') : `<span class="hs-0">${$t`接下來 30 天沒有已知要付的。`}</span>`}`;
  n.onclick = () => openDebt('all');
}
// 每一天花了多少（固定支出不算），最後一個是今天
const week7 = () => [6, 5, 4, 3, 2, 1, 0].map(n => { const d = daysAgo(n); return [WEEKSHORT[new Date(d + 'T12:00').getDay()], fix(st().tx.reduce((a, t) => t.date === d && t.amt < 0 && !Stat.fixed(t) ? a - t.amt : a, 0), st().cur)]; });
function recFit() { // 三筆、兩筆、一筆、只有一筆不要標題，都放不下就整個收起來
  const e = $('#rec'), a = $('#aHome'), R = [...e.querySelectorAll('.row')]; if (!R.length) return; e.hidden = false; const put = (n, one) => { R.forEach((r, i) => r.hidden = i >= n); e.classList.toggle('one', one); };
  if (body.classList.contains('xm') && !landOn) return put(3, false); // 直放的 Duo：排在圓餅旁邊，三筆剛好一樣高
  if (dockOn) { const fit_ = (box, Q, more) => { let n = Q.length; Q.forEach(r => r.hidden = false); while (n > 1 && Q[n - 1].offsetTop + Q[n - 1].offsetHeight > box.clientHeight - 8) Q[--n].hidden = true; }; e.classList.remove('one'); fit_(e, R); return fit_($('#hnx'), [...$('#hnx').querySelectorAll('.dkn')]); }
  if (landOn) { // 右邊那一欄放得下幾筆就幾筆；連兩筆都放不下（展開的 Duo），四格重點就讓位
    const s = $('#side'), g = $('#hgl'), fits = () => s.scrollHeight <= s.clientHeight; g.hidden = !g.innerHTML; for (let n = R.length; n > 0; n--) { put(n, false); if (fits()) return; if (n <= 2 && !g.hidden) { g.hidden = true; n = R.length + 1; } } return e.hidden = true; }
  for (let n = R.length; n > 0; n--) { put(n, false); if (a.offsetHeight >= (bigOn ? 215 : n > 1 ? 158 : 130)) return; } put(1, true); if (a.offsetHeight < 112) e.hidden = true;
}
const byDate = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : madeAt(b) - madeAt(a); // 同一天的，後輸入的在上面
// 明細照日期分組，每天一個小計
const byDay = L => { const D = new Map(); for (const x of L) D.set(x.date, [...(D.get(x.date) || []), x]); return [...D].map(([d, X]) => `<div class="day"><b>${dayName(d) === md(d) ? '' : dayName(d) + (ZH || LANG === 'ja' ? '　' : ' ')}${md(d)}${(w => ZH || LANG === 'ja' ? `（${w}）` : ` (${w})`)(WEEKSHORT[new Date(d + 'T12:00').getDay()])}</b><span>${money(fix(X.reduce((a, x) => a + x.amt, 0), st().cur))}</span></div>` + X.map(x => txRow(x, false)).join('')).join(''); };
// look：從「全部」進來是要看清單，不跳鍵盤；按放大鏡才直接打字
function findSheet(look) {
  sheet(`<h2>${$t`找一筆`}</h2>${field('fq', '', `type="search" placeholder="${$t`午餐、交通、120…`}" aria-label="${$t`搜尋`}" autocomplete="off"`)}${PIN}<div id="fr" style="min-height:300px;margin-top:8px"></div>`, { init(b) {
    const up = () => { const q = $('#fq').value.trim().toLowerCase(), L = st().tx.filter(x => !q || x.note.toLowerCase().includes(q) || CATS[x.cat].n.includes(q) || itemOf(x).n.toLowerCase().includes(q) || String(Math.abs(x.amt)).includes(q) || (x.org && (String(x.org.amt).includes(q) || CUR[x.org.cur][1].includes(q) || x.org.cur.toLowerCase() === q)) || x.date.includes(q) || payName(x).toLowerCase().includes(q)), M = st().moves.filter(m => !q || [walName(m.from), walName(m.to), $t`轉帳`, moveKind(m), String(m.amt), m.date].some(z => z.toLowerCase().includes(q))), B = st().lends.filter(l => !q || [whoName(l.who), l.note, $t`誰欠我`, String(l.amt), l.date].some(z => z.toLowerCase().includes(q))), A = newest([...L, ...M, ...B]); $('#fr').innerHTML = (q && L.length ? `<div class="fsm"><span>${$t`${L.length} 筆，支出 ${money(L.reduce((a, x) => a + (x.amt < 0 ? -x.amt : 0), 0))}`}</span>${L.length > 2 ? spark(half(x => x.amt < 0 && L.includes(x), 12), OUT, $t`最近 12 個月`) : ''}</div>` : '') + (A.length && !localStorage.getItem('mochi-sw') ? `<p class="sub">${$t`往左滑可以刪除`}</p>` : '') + (A.slice(0, 60).map(x => anyRow(x)).join('') || `<p class="sub">${$t`找不到符合的紀錄。`}</p>`) + (A.length > 60 ? `<p class="sub">${$t`只顯示最近 60 筆，再多打幾個字縮小範圍。`}</p>` : ''); wireTx($('#fr')); };
    $('#fq').oninput = e => { up(); if (e.isTrusted) b.scrollTop = 0; }; up(); // 刪除後重畫也走這裡，那時留在原位
    if (look !== true) setTimeout(() => $('#fq')?.focus({ preventScroll: true }), 350); } });
}
// 20 筆以上、30 天沒備份就提醒。按了又沒存的話，紅點和首頁提醒先收起來 7 天，鈴鐺裡還是看得到
const needBackup = all => { const s = st(); return !s.demo && !Cloud.fresh && s.tx.length >= 20 && (!s.backup || dayDiff(s.backup, today()) >= 30) && (all || !(s.later > today())); };
async function saveFile(name, text, type) { // iPhone 用分享選單存到「檔案」；取消就回 false
  const file = new File([text], name, { type }); if (IOS && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
let saving_ = false; async function backup() {
  if (saving_) return; saving_ = true; const ok = await saveFile($t`麻糬記帳備份-${today()}.json`, JSON.stringify({ ...st(), backup: today(), later: '' }, null, 1), 'application/json').finally(() => saving_ = false);
  if (ok) { st().backup = today(); st().later = ''; } else st().later = dayAdd(today(), 7); Store.save(); refresh(); if (ok) Mascot.setFace('happy', 1800); toast(ok ? $t`備份好了` : $t`這次沒有存，7 天後再提醒你`); return ok;
}
function freshStart(t, undo) { shut(); clearChat(); lastCur = null; statM = nowM(); statP = 'm'; statTab = 'sum'; statSel = statDay = statPick = ''; go('home'); refresh(); mood(); toast(t, undo); } // 整份資料換掉之後，畫面回到起點
// 選了檔案先說裡面有幾筆，確認了才換；換完可以復原
async function restore(file, then) { // then：真的換了之後要做的事
  const text = await file.text(); let o; try { o = JSON.parse(text); } catch {} const no = () => toast($t`這個檔案不是麻糬記帳的備份`);
  if (!(file instanceof Blob)) { const undo = st().demo ? null : snapshot(); if (!o || !Store.load(o)) return no(); then?.(); return freshStart($t`已還原備份`, undo); }
  if (!Array.isArray(o?.tx) || !Array.isArray(o.subs)) return no();
  const last = o.tx.map(x => String(x?.date)).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort().at(-1), n = st().demo ? 0 : st().tx.length;
  sheet(`<h2>${$t`換成備份裡的帳？`}</h2><p class="sub">${last ? $t`備份裡有 ${o.tx.length} 筆，最後一筆是 ${fullDate(last)}。` : $t`備份裡有 ${o.tx.length} 筆。`}</p>${n ? `<p class="sub">${$t`現在的 ${n} 筆會換掉。換完會出現「復原」，按了就換回來。`}</p>` : ''}<button class="cta" id="iy">${$t`換成備份`}</button><button class="cta lite" id="in_">${$t`先不要`}</button>`, { face: 'happy', init() { $('#iy').onclick = () => restore({ text: async () => text }, then); $('#in_').onclick = shut; } });
}
// 第一次打開：先說清楚這是示範資料，問要不要開始記自己的帳
function startSheet() {
  const n = Store.mine()?.tx.length || 0; sheet(`<h2>${$t`嗨，我是麻糬！`}<em>${$t`現在看到的是示範資料。`}</em></h2><form id="sf"><p class="sub">${$t`開始之後，示範的帳會清掉，換成你自己的。`}</p>
  ${n ? `<label class="chk"><input type="checkbox" id="sk" checked><span>${$t`留下我自己記的 ${n} 筆`}<small>${$t`示範的帳會清掉`}</small></span></label>` : ''}<button class="cta">${$t`開始記我的帳`}</button><button type="button" class="cta lite" id="sd">${$t`先看看示範`}</button><div class="links"><button type="button" class="ink" id="sb">${$t`我有備份，要還原`}</button><button type="button" class="ink" id="sr_">${$t`我有救援碼`}</button></div><input type="file" id="mf" accept=".json,application/json" hidden></form>`, { face: 'happy', init(b) {
    const undo = snapshot(); $('#sr_').onclick = cloudEnter; $('#sd').onclick = shut; $('#sb').onclick = () => $('#mf').click(); $('#mf').onchange = e => e.target.files[0] && restore(e.target.files[0]);
    $('#sf').onsubmit = e => { e.preventDefault(); whereSheet({ keep: !!$('#sk')?.checked, undo }); }; } });
}
function bellSheet() {
  const pays = Debt.due(st(), addMonths(ym(new Date()), -1) + '-01', dayAdd(today(), 7)).filter(q => !q.open || q.date <= dayAdd(today(), 7)), idle = Store.idle(), todo = st().subs.filter(b => b.todo), back = needBackup(true), owes = debtors(), soon = Store.active().map(b => [b, dayDiff(today(), dueDate(b.next, b.day))]).filter(x => x[1] <= (x[0].every >= 6 ? 30 : 7)).sort((a, b) => a[1] - b[1]);
  sheet(`<h2>${$t`提醒`}</h2>${idle.length ? `<div class="card review" style="margin-top:12px">${reviewRow(idle)}</div>` : ''}${todo.length ? `<h3>${$t`記得到平台退訂`}</h3>` + todo.map(b => `<div class="row">${ic(b)}<div><b>${esc(b.name)}</b><small>${svcOf(b)?.url ? `<a href="${svcOf(b).url}" target="_blank" rel="noopener noreferrer">${$t`到官網退訂`}</a>` : $t`我已停止記帳`}</small></div><button class="pill lite" data-t="${b.id}">${$t`已退訂`}</button></div>`).join('') : ''}${pays.length ? `<h3>${$t`要還的錢`}</h3>` + pays.map(q => `<button class="row" data-debt="${q.d.id}">${evIcon({ d: q.d })}<div><b>${esc(q.d.name)}</b><small>${dueSay(q)}</small></div><strong>${money(q.v)}</strong></button>`).join('') : ''}${owes.length ? `<h3>${$t`還沒還你的`}</h3>` + owes.map((g, i) => `<button class="row" data-ow="${i}">${face_(g.who)}<div><b>${esc(whoName(g.who))}</b><small>${lendSay(g)}</small></div><strong>${money(g.v)}</strong></button>`).join('') : ''}${soon.length ? `<h3>${$t`快扣款了`}</h3>` + soon.map(([b, d]) => `<button class="row" data-e="${b.id}">${ic(b)}<div><b>${esc(b.name)}</b><small>${(q => b.trial ? $t`${q}試用到期，不留就先退訂` : b.every > 1 ? $t`${q}${DOT}${EVERY[b.every]}繳` : q)(d ? $t`${d} 天後` : $t`今天`)}</small></div><strong>${money(b.price, b.cur)}</strong></button>`).join('') : ''}${back ? `<h3>${$t`備份`}</h3><div class="row"><div><b>${$t`該備份了`}</b><small>${$t`帳目只在這台裝置上`}</small></div><button class="pill lite" id="bk">${$t`備份`}</button></div>` : ''}${idle.length + todo.length + soon.length + pays.length + owes.length + back ? '' : `<p class="sub">${$t`沒有要處理的事。`}</p>`}<h3>${$t`手機通知`}</h3>${calRow()}`, { face: idle.length || todo.length ? 'normal' : 'happy', init(r) {
    if (idle.length) r.querySelector('.pill').onclick = review; $('#cal_').onclick = () => calSheet(); if ($('#bk')) $('#bk').onclick = async () => { await backup() && stage === 'sheet' && bellSheet(); }; r.querySelectorAll('[data-debt]').forEach(q => q.onclick = () => openDebt(q.dataset.debt)); r.querySelectorAll('[data-ow]').forEach(q => q.onclick = () => lendWho(owes[q.dataset.ow].who)); r.querySelectorAll('[data-e]').forEach(q => q.onclick = () => subEdit(st().subs.find(b => b.id === q.dataset.e))); r.querySelectorAll('[data-t]').forEach(q => q.onclick = () => { st().subs.find(b => b.id === q.dataset.t).todo = false; Store.save(); bellSheet(); refresh(); }); } });
}
const rateLine = () => { const c = st().cur, a = otherCur(c); return c === 'USD' ? `1 ${CUR.USD[1]} ≈ ${+Rates.of(a).toFixed(2)} ${CUR[a][1]}` : `1 ${CUR[a][1]} ≈ ${+(1 / Rates.conv(1, c, a)).toPrecision(5)} ${CUR[c][1]}`; };
function clearChat(keep) { if (!keep) Morn.drop(); /* keep：帳本沒換，麻糬記得講過哪些發現 */ chartCard = reviewCard = null; log.querySelectorAll('.me,.bot,.card').forEach(e => e.remove()); log.classList.remove('go'); }
// 設定：一組一張卡，左邊手繪圖示和名稱、右邊內容，改了就存。圖示 set.webp 的順序和 tools/set.html 一樣
const SETIC = 'name lang cur open bud fee rate fx bell isl exp imp csv pic demo wipe my hide lock snd hap cloud ai unit acc text hc still'.split(' ');
const setIc = k => { const n = SETIC.indexOf(k); return `<i class="si" style="--x:${n % 8 / 7 * 100}%;--y:${(n >> 3) / 3 * 100}%" aria-hidden="true"></i>`; };
const setTx = (label, small) => `<div class="st">${label}${small ? `<small>${small}</small>` : ''}</div>`;
const setPut = (k, label, ctl, small, cls = '') => `<label class="sr ${cls}">${setIc(k)}${setTx(label, small)}${ctl}</label>`; // 右邊是欄位
const setGo = (k, id, label, small) => `<button type="button" class="sr" id="${id}">${setIc(k)}${setTx(label, small)}${I.next}</button>`; // 點了到別的面板
const setSw = (k, id, label, small, on) => `<button type="button" class="sr" id="${id}" role="switch" aria-checked="${!!on}">${setIc(k)}${setTx(label, small)}<i class="sw"></i></button>`;
const setAct = (k, label, small) => `<div class="sr ${k === 'wipe' ? 'bad' : ''}">${setIc(k)}${setTx(`<button type="button" class="go" data-a="${k}">${label}</button>`, small)}${k === 'wipe' ? '' : I.next}</div>`;
const setBox = (g, title, rows, foot) => `${title ? `<h3>${title}</h3>` : ''}<div class="sg" data-g="${g}">${rows}</div>${foot ? `<p class="ft">${foot}</p>` : ''}`;
const setBack = () => { const b = el('button', 'sback', I.back + $t`設定`); b.type = 'button'; b.onclick = () => menuSheet(); const t = $('#sheetBody .hdtop'); if (!t) return; t.prepend(b); const g = document.createRange(); g.selectNodeContents(t.querySelector('h2')); if (g.getBoundingClientRect().left < b.getBoundingClientRect().right + 6) b.classList.add('own'); }; // 從設定點進去的面板，左上角可以回來；標題太長就自己一行
let skyOld = false; // 換了天空，但狀態列還是舊的顏色
const unitName = k => k === 'word' ? $t`文字` : k || ZH ? $t`符號` : $t`自動`;
function menuSheet() {
  const s = st(), at = sheetBody.querySelector('.set') ? sheetBody.scrollTop : 0, o = otherCur(s.cur), rl = document.querySelector('[data-wide]') ? rateLine().replace(CUR[o][1], o).replace(CUR[s.cur][1], s.cur) : rateLine(), inp = (id, v, more = 'inputmode="decimal"') => `<input id="${id}" value="${v}" enterkeyhint="done" autocomplete="off" ${more}>`;
  sheet(`<h2>${$t`設定`}</h2><div class="set">${s.demo ? `<div class="sd"><p>${$t`現在看到的是示範資料。`}</p><button type="button" class="cta" data-a="wipe">${$t`開始記我的帳`}</button></div>` : ''}
  ${setBox('base', $t`基本@@設定`, setPut('name', $t`怎麼稱呼你`, inp('mn', esc(s.name), `maxlength="12" placeholder="${$t`不設定`}"`)) + setPut('lang', $t`語言`, `<select id="lg">${Object.entries(LANGS).map(([k, n]) => `<option value="${k}" lang="${k}" ${k === LANG ? 'selected' : ''}>${n}</option>`).join('')}</select>`, LANG === 'en' ? '' : 'Language') + setPut('cur', $t`主要貨幣`, `<span class="sv_">${s.cur}</span><select id="mc">${curOptions(s.cur)}</select>`, CUR[s.cur][1], 'pick') + (WORDS ? setPut('unit', $t`金額單位`, `<span class="sv_">${unitName(UNIT.m)}</span><select id="mu">${(ZH ? ['', 'word'] : ['', 'sym', 'word']).map(k => `<option value="${k}" ${k === UNIT.m ? 'selected' : ''}>${unitName(k)}</option>`).join('')}</select>`, `${cash(1200)}${DOT}${cash(50, o)}`, 'pick') : ''))}
  ${setBox('view', $t`畫面`, `<div id="ezp" role="group" aria-label="${$t`畫面`}">${[[true, $t`簡單`, $t`只留最常用的`], [false, $t`完整`, $t`功能都擺出來`]].map(([v, a, q]) => `<button type="button" data-ez="${v ? 1 : ''}" aria-pressed="${v === easy()}">${ezPic(v)}<b>${a}</b><small>${q}</small></button>`).join('')}</div>`)}
  ${setBox('acc', '', setGo('acc', 'acc_', $t`輔助功能`, $t`文字大小、對比和動畫`))}
  ${setBox('money', $t`錢怎麼算`, setPut('open', $t`起始餘額`, inp('mo', dec(s.opening))) + setPut('bud', $t`每月預算`, inp('mb', dec(s.budget || ''), `inputmode="decimal" placeholder="${$t`不設定`}"`)) + setPut('fee', $t`海外刷卡手續費 %`, inp('mfee', dec(s.fee))) + setPut('rate', $t`試算年利率 %`, inp('mr', dec(s.rate))), $t`起始餘額是開始記帳時手上有的錢。`)}
  ${setBox('fx', $t`匯率`, `<div class="sr">${setIc('fx')}<div class="st"><b id="rt">${rl}</b><small>${rateNote()}</small></div><button type="button" class="pill lite" id="rr">${$t`更新`}</button></div>`, RATE_BY)}
  ${setBox('log', $t`記帳`, setGo('my', 'my_', $t`自訂項目`, s.items.length ? $t`${s.items.length} 個` : $t`自己取名字、挑圖示`))}
  ${setBox('priv', $t`隱私`, setSw('hide', 'mhide', $t`隱藏金額`, $t`首頁、統計和明細的金額變成圓點，首頁的眼睛也能切換`, hidden()))}
  ${setBox('snd', FX.can ? $t`聲音和震動` : $t`聲音`, setSw('snd', 'msnd', $t`音效`, $t`按數字、記好、刪掉、打卡時有小小的聲音`, FX.on('snd')) + (FX.can ? setSw('hap', 'mhap', $t`震動`, $t`按數字、切換和記好時輕輕震一下`, FX.on('hap')) : ''))}
  ${setBox('bell', $t`手機通知`, setGo('bell', 'cal_', $t`扣款日加進行事曆`, calLine()))}
  ${setBox('sky', $t`首頁天空`, `<div id="skp">${[['', $t`自動`], ...Object.entries(SKIES).map(([k, v]) => [k, v[0]])].map(([k, n]) => `<button type="button" data-sky="${k}" class="${skyPick() === k ? 'on' : ''}"><i></i>${n}</button>`).join('')}</div>`)}
  ${setBox('cloud', $t`自動備份`, setGo('cloud', 'cl_', $t`存到伺服器`, Cloud.on ? cloudSay() : $t`換手機、誤刪，帳都找得回來`).replace(I.next, `<span class="sv_">${Cloud.on ? $t`開` : $t`關`}</span>${I.next}`))}
  ${setBox('ai', $t`聊天`, setGo('ai', 'ai_', $t`AI 幫忙聽懂`, $t`說得複雜一點也沒關係`).replace(I.next, `<span class="sv_">${AI.on ? $t`開` : $t`關`}</span>${I.next}`) + setGo('ai', 'mn_', $t`每天早安`, $t`每天早上寫一張小卡給你`).replace(setIc('ai'), mornIc()).replace(I.next, `<span class="sv_">${Morn.on ? $t`開` : $t`關`}</span>${I.next}`))}
  ${setBox('data', $t`資料`, setAct('exp', $t`備份`, $t`點一下存一份，換手機也能還原`) + setAct('imp', $t`還原備份`, $t`整份換成備份裡的帳`) + setAct('csv', $t`匯出 CSV`, $t`可以用 Numbers 或 Excel 打開`) + setAct('pic', $t`分享成圖片`), Cloud.on ? '' : $t`帳目只存在這個瀏覽器。清除瀏覽資料會一起刪掉，請定期備份。`)}
  ${s.demo ? '' : setBox('wipe', '', setAct('demo', $t`載入示範`, $t`會蓋掉現在的帳`) + setAct('wipe', $t`清空所有資料`))}</div><input type="file" id="mf" accept=".json,application/json" hidden>`, { init(b) {
    $('#sheet').classList.add('tall'); pair(); b.scrollTop = at;
    b.querySelectorAll('.set input').forEach(i => i.onkeydown = e => e.key === 'Enter' && i.blur());
    b.querySelector('.set').onchange = e => { // 看不懂或超出範圍的數字就放回原來的
      const i = e.target, n = num(i.value), k = i.id; if (k === 'mc') return i.value !== s.cur && curSheet(i.value); if (k === 'mu') { UNIT.m = s.unit = i.value; Store.save(); refresh(); return menuSheet(); } if (!['mn', 'mo', 'mb', 'mfee', 'mr'].includes(k)) return;
      if (k === 'mn') s.name = i.value.trim(); if (k === 'mo' && isFinite(n)) s.opening = n; if (k === 'mb') s.budget = n > 0 ? n : 0; if (k === 'mfee' && n >= 0 && n <= 10) s.fee = n; if (k === 'mr' && n >= 0 && n <= 30) s.rate = n;
      i.value = { mn: s.name, mo: dec(s.opening), mb: dec(s.budget || ''), mfee: dec(s.fee), mr: dec(s.rate) }[k]; Store.save(); refresh(); };
    $('#lg').onchange = e => { const v = e.target.value; Store.forLang(); try { localStorage.setItem('mochi-lang', v); } catch {} location.reload(); };
    $('#rr').onclick = async e => { const q = e.currentTarget; q.disabled = true; q.textContent = $t`更新中`; try { await Rates.refresh(true); menuSheet(); toast($t`匯率已更新`); } catch { q.disabled = false; q.textContent = $t`更新`; toast($t`連不上匯率服務，先用上次的`); } };
    const flip = (id, now, set) => { const q = $(id); if (q) q.onclick = () => { set(!now()); q.ariaChecked = now(); }; };
    flip('#mhide', hidden, hideMoney); flip('#msnd', () => FX.on('snd'), v => { FX.set('snd', v); FX.play('ok'); }); flip('#mhap', () => FX.on('hap'), v => { FX.set('hap', v); FX.play('tap'); });
    $('#acc_').onclick = accSheet; $('#cl_').onclick = cloudSheet; $('#ai_').onclick = aiSheet; $('#mn_').onclick = mornSheet; $('#cal_').onclick = () => { calSheet(); setBack(); }; $('#my_').onclick = () => { itemsSheet(); setBack(); };
    const safe = t => '"' + (/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""') + '"';
    const arm = (q, f) => { if (q.dataset.ok) return f(); const t = q.textContent; q.dataset.ok = 1; q.textContent = $t`再按一次：會覆蓋目前所有資料`; setTimeout(() => { delete q.dataset.ok; q.textContent = t; }, 3500); };
    b.querySelectorAll('[data-ez]').forEach(q => q.onclick = () => setEasy(!!q.dataset.ez));
    $('#skp').onclick = e => { const z = e.target.closest('[data-sky]'); if (!z) return; try { localStorage.setItem('mochi-sky', z.dataset.sky); } catch {} $('#skp').querySelectorAll('button').forEach(q => q.classList.toggle('on', q === z)); setSky(); skyOld = APP; };
    const A = { exp: backup, pic: () => shareSheet('d', today()), csv: () => saveFile($t`麻糬記帳-${today()}.csv`, `﻿${$t`日期,類別,項目,備註,金額,幣別,原幣金額,原幣,帳戶`}\n` + [...st().tx, ...st().moves, ...st().lends].sort(byDate).flatMap(x => 'who' in x ? [[x.date, -x.amt, x.card || x.wal, $t`借出去`], ...x.back.map(b => [b.date, b.amt, b.wal, $t`還回來`])].map(([d, v, w, k]) => [d, $t`誰欠我`, k, safe([whoName(x.who), x.note].filter(Boolean).join(' ')), v, st().cur, '', '', safe(findDebt(w)?.name || walName(w || ''))].join()) : 'from' in x ? [[x.from, -x.amt], ...(x.card ? [] : [[x.to, x.amt]])].map(([w, v]) => [x.date, $t`轉帳`, moveKind(x), safe(`${walName(x.from)} → ${moveTo(x)}`), v, st().cur, '', '', safe(walName(w))].join()) : [x.date, CATS[x.cat].n, itemOf(x).n, safe(x.note), x.amt, st().cur, x.org ? x.org.amt : '', x.org ? x.org.cur : '', safe(payName(x) || walName(''))].join()).join('\n'), 'text/csv'),
      imp: () => $('#mf').click(), demo: q => arm(q, () => { Store.reset('demo'); freshStart($t`已載入示範資料`); }), wipe: q => st().demo ? startSheet() : arm(q, () => { Store.reset(); freshStart($t`已清空，從零開始`); whereSheet({}); }) };
    b.querySelectorAll('[data-a]').forEach(q => q.onclick = () => A[q.dataset.a](q));
    $('#mf').onchange = e => e.target.files[0] && restore(e.target.files[0]);
  } });
}
function accSheet() {
  const sys = Acc.mq.matches, z = Acc.s.text || 0, at = sheetBody.scrollTop;
  sheet(`<h2>${$t`輔助功能`}<em>${$t`看得更清楚，用得更順手。`}</em></h2><div class="sg azs"><div class="sr azr">${setIc('text')}${setTx($t`文字大小`, $t`清單、統計和面板的字一起變大`)}${pickRow('az', z, [[0, $t`標準`], [1, $t`大@@文字`], [2, $t`特大`]])}</div>${setSw('hc', 'achc', $t`加強對比`, $t`文字和框線的顏色更深`, Acc.s.hc)}${setSw('still', 'acst', $t`減少動畫`, sys ? $t`手機的設定已經打開了` : $t`畫面直接切換，圖表和麻糬不再動`, calm)}</div><p class="ft acf">${$t`只改這台裝置，帳不受影響。`}</p>`, { init(b) { setBack(); b.scrollTop = at;
    b.querySelectorAll('[data-az]').forEach(q => q.onclick = () => { if (+q.dataset.az === z) return; Acc.set('text', +q.dataset.az); refresh(); accSheet(); });
    $('#achc').onclick = e => { Acc.set('hc', !Acc.s.hc); e.currentTarget.ariaChecked = !!Acc.s.hc; };
    $('#acst').onclick = e => { if (sys) return; Acc.set('still', !Acc.s.still); e.currentTarget.ariaChecked = calm; }; } });
}
function curSheet(c) {
  const old = st().cur, one = Rates.conv(1, old, c), big = one < .1;
  sheet(`<h2 style="--c:var(--blue)">${$t`改用${CUR[c][1]}`}<em>${$t`舊的帳怎麼處理？`}</em></h2><p class="sub">${big ? `1 ${CUR[c][1]} ≈ ${+(1 / one).toPrecision(4)} ${CUR[old][1]}` : `1 ${CUR[old][1]} ≈ ${+one.toPrecision(4)} ${CUR[c][1]}`}${DOT}${rateNote()}<br>${RATE_BY}</p>\n  <button class="cta" data-v="1">${$t`照匯率換算`}</button><p class="sub">${$t`可花用會從 ${money(Store.spendable())} 變成約 ${money(fix(Rates.conv(Store.spendable(), old, c), c), c)}，每筆都保留原本的金額。`}</p>\n  <button class="cta lite" data-v="">${$t`數字不變，只換幣別`}</button><p class="sub">${$t`適合一開始就選錯幣別的時候。`}</p><button class="cta lite" id="cx">${$t`先不換`}</button>`, { init(b) {
    b.querySelectorAll('[data-v]').forEach(q => q.onclick = () => { const undo = snapshot(); Store.setCur(c, !!q.dataset.v); lastCur = null; clearChat(); shut(); toast($t`已改用${CUR[c][1]}`, undo); }); $('#cx').onclick = shut; } });
}
/* ---------- iPhone 安裝提示 ---------- */
const IOS = PAD || /iPhone|iPad|iPod/.test(navigator.userAgent), APP = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
function installSheet() { sheet(`<h2 style="--c:var(--blue)">${$t`先把我放到主畫面，`}<em>${$t`再開始記帳。`}</em></h2><div style="margin-top:12px"><div class="row"><span class="ic">1</span><div><b>${$t`點 Safari 的「分享」`}</b><small>${$t`看不到的話，先點「⋯」或網址列左邊的圖示`}</small></div></div><div class="row"><span class="ic">2</span><div><b>${$t`選「加入主畫面」`}</b><small>${$t`在清單下面，或點「顯示更多」`}</small></div></div><div class="row"><span class="ic">3</span><div><b>${$t`從主畫面的圖示打開`}</b></div></div></div><p class="sub">${$t`Safari 和主畫面的帳目是分開的，從圖示開始記才不會分兩邊。`}</p><button class="cta">${$t`知道了`}</button>`, { face: 'happy', init: b => b.querySelector('.cta').onclick = shut }); }
if (IOS && !APP) setTimeout(() => { // 同一個分頁只提醒一次，換語言或更新後重新載入不再跳
  if (stage) return; try { if (sessionStorage.getItem('mochi-tip')) return; sessionStorage.setItem('mochi-tip', 1); } catch {} installSheet(); }, 2600);
else if (st().demo) setTimeout(() => { // 看過一次就好，之後首頁一直有入口
  if (stage || view !== 'home') return; try { if (localStorage.getItem('mochi-hi')) return; localStorage.setItem('mochi-hi', 1); } catch {} startSheet(); }, 1500);
if (APP) navigator.storage?.persist?.().catch(() => {});

/* ---------- 啟動 ---------- */
function drawActs() {
  const e = $('#acts'); body.classList.toggle('ez', easy()); e.innerHTML = easy() ? easyActs() : [['pay', $t`支出`], ['income', $t`收入`], ['split', $t`分帳`], ['sub', $t`訂閱@@按鈕`], ['debt', $t`還款@@按鈕`]].map(([i, n], k) => `<button class="b" style="--i:${k}"><i>${art(i)}</i>${n}</button>`).join('');
  (easy() ? [() => txSheet({}, false), moreSheet] : [() => txSheet({}, false), () => txSheet({}, true), () => splitSheet(), subsSheet, () => openDebt('all')]).forEach((f, i) => e.children[i].onclick = f);
}
drawActs();
$('nav').insertAdjacentHTML('beforeend', [['home', 'home', $t`首頁`], ['chat', 'face', $t`和麻糬聊天`], ['stats', 'stats', $t`統計`]].map(([v, i, n]) => `<button data-v="${v}" aria-label="${n}"${v === view ? ' aria-current="page"' : ''}>${I[i]}<span>${v === 'chat' ? NAME : n}</span></button>`).join(''));
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { const v = b.dataset.v; if (view !== v) { statAll = 0; return go(v); } navPop(v, false); if (v === 'stats' && easy() && statAll) easyBack(); });
menuKey(); $('#bell').innerHTML = I.bell; $('#find').innerHTML = I.find; $('#send').innerHTML = I.mic;
$('#menu').onclick = () => menuGear() ? menuSheet() : view === 'debt' ? debtBack() : view === 'stats' && easy() && statAll === 1 ? easyBack() : go('home'); $('#aTop').onclick = () => go('home'); $('#bell').onclick = bellSheet; $('#share').innerHTML = I.share; $('#share').onclick = () => shareHere(); $('#find').onclick = findSheet; $('#balance').onclick = balSheet; $('#eyw span').textContent = $('#balance>span').textContent; $('#eye').onclick = () => hideMoney(!hidden()); veiled(); $('#gm').onclick = () => gameSheet('day'); $('#dress').innerHTML = I.hanger; $('#dress').onclick = () => gameSheet('look'); $('#mini').onclick = () => { if (easy()) { statAll = 0; statM = nowM(); statP = 'm'; return go('stats'); } statView = 'do'; openStats(Stat.plan() ? 'health' : 'sum'); };
$('#aHome').onclick = () => { FX.play('poke'); Mascot.poke(); Mascot.setFace(tapFace(), 1800); const d = Store.spent(today(), today()); bubble([$t`呵呵，好癢！`, d ? $t`今天花了 ${money(d)}。` : $t`今天還沒花錢，厲害！`, $t`要不要記一筆？`, $t`戳我也不會變有錢喔。`, d ? roast(Shot.data('d', today()), Math.floor(Math.random() * 60)).say : $t`要不要記一筆？`][Math.floor(Math.random() * 5)], 2800); };
// 一直戳會癢，再戳就生氣；放著不管就睡著，一碰就嚇醒
let taps = [], tapN = 0; function tapFace() { const n = Date.now(); taps = [...taps.filter(t => n - t < 2600), n]; return taps.length > 6 ? 'mad' : taps.length > 3 ? 'tick' : ['happy', 'wink', 'tick', 'smug', 'love'][tapN++ % 5]; }
// 上面的按鈕和放大鏡（在面板上面）點了會動：滑桿滑、鈴鐺和衣架晃、箭頭往前探一下。面板打開時背景馬上變模糊，所以先疊一個一樣的在上面播完再淡掉
// 設定的滑桿：兩個圓鈕各往一邊滑一下再回來，兩旁的線跟著伸縮。六段依序是上面的左線、圓鈕、右線，再來是下面的
const knobs = (g, duration) => [[[0, -4.5, .7, 0], 7, 3], [[0, 4.5, -.7, 0], 3, 7]].forEach(([X, a, b], i) => [x => `scaleX(${(a + x) / a})`, x => `translateX(${x}px)`, x => `scaleX(${(b - x) / b})`].forEach((f, j) => g.children[i * 3 + j].animate(X.map(x => ({ transform: f(x) })), { duration, delay: i * 60, easing: 'ease-in-out' })));
const swing = (...d) => d.map(q => ({ transform: `rotate(${q}deg)` })), TAPS = {
  menu: () => menuGear() ? [[{ transform: 'none' }, { transform: 'none' }], 620, 'ease-in-out', knobs] : [[0, -5, 0].map(x => ({ transform: `translateX(${x}px)` })), 320],
  bell: () => [swing(0, 22, -18, 13, -8, 4, 0), 760], dress: () => [swing(0, 16, -13, 9, -5, 0), 700], share: () => [[0, -6, 1.5, 0].map(y => ({ transform: `translateY(${y}px)` })), 420],
  find: () => [[[0, 0, 0], [4, -3, 10], [-1, -6, -4], [-4, -1, -12], [0, 0, 0]].map(([x, y, a]) => ({ transform: `translate(${x}px,${y}px) rotate(${a}deg)` })), 480] };
document.addEventListener('click', e => { const b = e.target.closest?.('#menu,#bell,#dress,#share,#find'); if (!b || calm) return; let q = b; const [K, duration, easing = 'ease-in-out', parts] = TAPS[b.id]();
  if (stage === 'sheet') { const r = box(b); q = b.cloneNode(true); q.inert = true; q.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;margin:0;z-index:${b.id === 'find' ? 31 : 21}`; b.parentElement.id === 'play' && (q.style.background = 'none'); screen_.append(q); q.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: duration - 160, fill: 'forwards' }).onfinish = () => q.remove(); }
  const g = q.querySelector('svg'); g?.animate(K, { duration, easing }); parts?.(g, duration); });
let napT, nap = false; function awake() { clearTimeout(napT); if (nap) { nap = false; if (Mascot.face() === 'sleep') Mascot.setFace('wow', 700); } napT = setTimeout(() => { if (view === 'home' && !stage && !document.hidden && Mascot.face() === 'normal') { nap = true; Mascot.setFace('sleep'); } }, 45000); }
for (const k of ['pointerdown', 'keydown']) addEventListener(k, awake, { capture: true, passive: true }); awake();
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = screen_.getBoundingClientRect(), p = Mascot.pos(), x = (e.clientX - b.left) / PHONE_SCALE - p.x, y = (e.clientY - b.top) / PHONE_SCALE - p.y; Mascot.look(Math.max(-.5, Math.min(.5, -x / 420)), Math.max(-.35, Math.min(.35, y / 700))); });
// 天空該換色時，在首頁閒著才換；主畫面 App 要重開頁面，狀態列才會一起變
const reSky = () => { if (skyNow() === document.documentElement.dataset.sky && !skyOld || stage || view !== 'home') return; skyOld = false; APP ? location.reload() : setSky(); };
const tick = () => { const d = new Date(); $('#clock').textContent = d.getHours() + ':' + pad(d.getMinutes()); reSky(); }; setSky(); tick(); setInterval(tick, 3000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { freshRates(); Store.sync(); Store.save(); refresh(); reSky(); wkSay(); } });
// iPhone 剛打開時瀏海和底部橫條的邊距會晚一點才來，而且不會有 resize；金額縮字也可能慢一步。所以盯著首頁和裡面幾塊的大小重算，不然先放三筆、之後又變兩筆
const refit = () => { miniFit(); fit(); setTimeout(() => { bubPut?.(); reposition(true); }, 60); }, homeEye = new ResizeObserver(L => { if (L.some(q => q.target.id === 'home')) refit(); else { recFit(); if (view === 'home' && !stage) reposition(); } });
for (const q of ['#home', '#balance', '#mini', '#acts', '#due']) homeEye.observe($(q));
addEventListener('resize', refit); visualViewport?.addEventListener('resize', fit); addEventListener('focusin', e => { if (e.target.matches('#df input,#df select,#sheetBody input,#sheetBody select')) setTimeout(showField, 80); }); visualViewport?.addEventListener('scroll', () => body.classList.contains('kb') && fit()); dress(); fit(); stamp(); refresh(); setTimeout(() => mood(true), 500); setTimeout(wkSay, 2600);
const freshRates = () => Rates.refresh().then(ok => { if (ok) refresh(); }).catch(() => {}); freshRates();
if ('serviceWorker' in navigator) {
  if (location.protocol === 'https:') { // 有新版就在首頁閒著時換上，不打斷正在做的事
    const had = !!navigator.serviceWorker.controller; let fresh = false; const swap = () => { if (fresh && !stage && view === 'home') location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !fresh) { fresh = true; swap(); setInterval(swap, 3000); } });
    navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  } else navigator.serviceWorker.getRegistrations().then(L => L.forEach(r => r.unregister())).catch(() => {}); // 本機開發不快取
}
