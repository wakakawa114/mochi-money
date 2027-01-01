/* ---------- 打開時的動畫：穿著現在這套裝扮的麻糬從正中間跳到首頁的位置，山升起來、太陽出來，字和按鈕再跳出來 ----------
   天空的每一塊都是從同一張天空圖剪下來的，座標和 tools/sky.html 一樣，最後會剛好拼回原圖。約 1.5 秒，點一下就跳過。
   同一次打開只演一次（換語言、更新後重新載入不再演）；iPhone App 有自己的開場，會先把 mochiIn 記起來，這裡就不演 */
const introNew = () => { try { return !sessionStorage.mochiIn; } catch { return false; } };
if (!calm && !stage && view === 'home' && introNew()) {
  const sky = document.documentElement.dataset.sky, W = 900, n = v => +v.toFixed(2), ball = (x, y, r, q = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(q)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(q)} 0 1 1 ${n(-2 * r)} 0z`;
  const cloud = (x, y, z) => ball(x, y, 120 * z, 34 * z) + ball(x - 46 * z, y - 22 * z, 42 * z) + ball(x + 14 * z, y - 44 * z, 58 * z) + ball(x + 70 * z, y - 14 * z, 36 * z), star = (x, y, r) => `M${n(x)} ${n(y - 10 * r)}Q${n(x + 1.5 * r)} ${n(y - 1.5 * r)} ${n(x + 10 * r)} ${n(y)}Q${n(x + 1.5 * r)} ${n(y + 1.5 * r)} ${n(x)} ${n(y + 10 * r)}Q${n(x - 1.5 * r)} ${n(y + 1.5 * r)} ${n(x - 10 * r)} ${n(y)}Q${n(x - 1.5 * r)} ${n(y - 1.5 * r)} ${n(x)} ${n(y - 10 * r)}z`;
  const back = `M0 ${n(590)}C${n(140)} ${n(480)} ${n(260)} ${n(480)} ${n(400)} ${n(570)}S${n(720)} ${n(620)} ${n(W)} ${n(480)}`, front = `M0 ${n(715)}C${n(200)} ${n(615)} ${n(330)} ${n(675)} ${n(480)} ${n(715)}S${n(760)} ${n(735)} ${n(W)} ${n(635)}`;
  // 一塊：範圍 x y 寬 高、形狀、怎麼進場。都用天空圖原本的座標（900×1500），放到畫面上的大小由 lay 算
  const bit = (cls, x, y, w, h, d) => `<i class="${cls}" data-b="${[x, y, w, h].map(n)}" data-d="${d}"></i>`;
  const C = (x, y, z, c) => bit('cl ' + c, x - 124 * z, y - 106 * z, 248 * z, 144 * z, cloud(x, y, z)), S = (x, y, r) => bit('st', x - 11 * r, y - 11 * r, 22 * r, 22 * r, star(x, y, r)), O = (x, y, r) => bit('su', x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4, ball(x, y, r));
  const M = `M${n(640)} ${n(215)}a${n(92)} ${n(92)} 0 1 0 ${n(66)} ${n(150)}A${n(92)} ${n(92)} 0 0 1 ${n(640)} ${n(215)}z`;
  const art_ = { dawn: O(625, 330, 112) + C(215, 300, .72, 'l') + C(745, 492, .5, 'r'), day: O(640, 225, 76) + C(225, 270, .95, 'l') + C(680, 420, .8, 'r'), dusk: O(280, 480, 122) + C(640, 280, .72, 'r') + C(235, 260, .46, 'l'), night: bit('su', 530, 205, 185, 205, M) + S(230, 230, 1.7) + S(330, 330, .9) + S(205, 440, 1.1) + S(480, 200, 1) + S(740, 480, 1.3) + S(560, 470, .7) }[sky] ?? SKIES[sky][5](O, C, S);
  const mid = { dawn: ['#ffe6d3', '#fff2e6'], day: ['#dcf2fc', '#f2fafc'], dusk: ['#ffcfc4', '#ffe6c6'], night: ['#dfddfc', '#f1ecfc'] }[sky] ?? SKIES[sky][6], low = `V${n(1500)}H0z`;
  const rise = el('div', '', `<div class="sk" style="background:linear-gradient(var(--sky) 4%,${mid[0]} 30%,${mid[1]} 50%,#fffaf5 64%) 0 var(--yo) no-repeat,linear-gradient(var(--sky) 50%,#fffaf5 50%);background-size:100% calc(1500px*var(--k)),auto"></div><div class="dw"><div class="up" data-d="${back}V-999H0z">${art_}</div>${bit('h1', 0, 470, W, 1030, back + low)}${bit('h2', 0, 625, W, 875, front + low)}</div>`);
  rise.id = 'rise'; if (bigOn) rise.style.display = 'none'; // 大螢幕的天空比較寬，山和太陽直接在那裡，只演麻糬跳上去
  // iPhone 剛打開時瀏海高度會晚一點才來，畫面大小會在演到一半時變，所以每一塊都要能重新剪。path() 用自己那一塊的座標，整個形狀要往左上移
  let k = 0; const lay = () => { const q = +screen_.style.getPropertyValue('--k'); if (q === k) return; k = q; const px = v => +(v * k).toFixed(2);
    for (const e of rise.querySelectorAll('[data-d]')) { const [x, y, w, h] = (e.dataset.b || '0,0').split(',').map(Number), z = e.style; if (e.dataset.b) { z.left = px(x) + 'px'; z.top = px(y) + 'px'; z.width = px(w) + 'px'; z.height = px(h) + 'px'; z.backgroundPosition = `${px(-x)}px ${px(-y)}px`; }
      z.clipPath = `path('${e.dataset.d.replace(/([MCSQVHAaz])([^MCSQVHAaz]*)/g, (_, c, a) => { const v = a.trim().split(/[\s,]+/).filter(Boolean).map(Number); return c + (c === 'V' ? px(v[0] - y) : c === 'H' ? px(v[0] - x) : c === 'A' ? [px(v[0]), px(v[1]), ...v.slice(2, 5), px(v[5] - x), px(v[6] - y)].join(' ') : c === 'a' ? [px(v[0]), px(v[1]), ...v.slice(2, 5), px(v[5]), px(v[6])].join(' ') : v.map((q, j) => px(q - (j % 2 ? y : x))).join(' ')); })}')`; } };
  $('#sky').append(rise); lay(); body.classList.add('intro');
  const old = { re: reposition, mood }, mix = (a, b, p) => a + (b - a) * p, ease = p => p < 0 ? 0 : p > 1 ? 1 : p * p * (3 - 2 * p), L = st().game.look, to = SKIES[sky][2], from = getComputedStyle(document.documentElement).getPropertyValue('--in0') ? SKIES.dawn[2] : to; let t0 = 0, on = true, did = {}, late = null;
  const once = (q, f) => { if (!did[q]) { did[q] = 1; f(); } };
  const put = () => { lay(); const t = t0 ? performance.now() - t0 : 0, q = spot(), x = homeX, y = screen_.clientHeight / 2, p = Math.max(0, Math.min(1, (t - 260) / 620)), dip = Math.sin(Math.PI * Math.min(1, t / 260)) * 12; // 先蹲一下再跳
    Mascot.place(x, mix(y + dip, q.y, p) - 95 * Math.sin(Math.PI * p), mix(1, q.s, ease(p))); Mascot.snap(); Mascot.tint(from.map((v, i) => mix(v, to[i], ease((t - 200) / 500)))); return t; };
  const step = () => { if (!on) return; const t = put(); if (t0) {
    once('crouch', () => Mascot.poke());
    if (t > 260) once('jump', () => { rise.classList.add('go'); Mascot.place(0, 0, 1, 1); put(); });
    if (t > 880) once('land', () => { Mascot.poke(); Mascot.setFace('happy', 1100); body.classList.remove('intro'); });
    if (t > 1500) return end(); } requestAnimationFrame(step); };
  const end = () => { if (!on) return; on = false; reposition = old.re; Mascot.wear(L); Mascot.tint(to); body.classList.remove('intro'); if (rise.isConnected) rise.remove(); reposition(true); if (late && !$('#bubble').classList.contains('on')) mood(true); }; // 正在說拿到徽章的話就不插嘴
  reposition = s => { if (stage || view !== 'home') { end(); return old.re(s); } old.re(s); put(); }; // 有面板打開或換頁就不演了
  mood = f => { if (on) late = 1; else old.mood(f); }; // 打招呼等落地再說
  try { sessionStorage.mochiIn = 1; } catch {} Mascot.wear(L, true); put(); requestAnimationFrame(step);
  addEventListener('pointerdown', end, { capture: true, once: true }); document.addEventListener('visibilitychange', () => document.hidden && end());
  // 天空圖拿到了才開始，太慢就不等
  const pic = new Image(); pic.src = getComputedStyle(document.documentElement).getPropertyValue('--skyi').match(/url\("?([^")]+)/)?.[1] || ''; Promise.race([pic.decode().catch(() => {}), new Promise(f => setTimeout(f, 1200))]).then(() => requestAnimationFrame(() => { body.classList.remove('pre'); t0 = performance.now() + 60; }));
}
if (!body.classList.contains('intro')) body.classList.remove('pre');
