// 音效和震動。音效是當場算出來的（不用下載檔案），都很短、很小聲；手機開靜音時不會響，也不會打斷正在播的音樂。
// 震動：Android 的瀏覽器可以；iPhone 的網頁不開放，由 iPhone App 接手（把 FX.buzz 換掉、FX.can 設成 true）
/* ---------- 輔助功能 ---------- */
// 文字大小、加強對比、減少動畫：只記在這台裝置。calm：手機的設定或這裡關了動畫，每次要動之前都先看它
const Acc = {
  s: (() => { try { return JSON.parse(localStorage.getItem('mochi-acc')) || {}; } catch { return {}; } })(), mq: typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false },
  Z: [1, 1.1, 1.2],
  use() { calm = Acc.mq.matches || !!Acc.s.still; if (typeof document === 'undefined' || !document.documentElement) return; const h = document.documentElement, z = Math.max(1, Math.min(Acc.Z[Acc.s.text] || 1, innerWidth / 335)); /* 窄的手機放大太多會排不下 */
    h.classList.toggle('still', calm); h.classList.toggle('hc', !!Acc.s.hc); h.classList.toggle('tz', z > 1); h.style.setProperty('--tz', z.toFixed(3)); },
  set(k, v) { Acc.s[k] = v; try { localStorage.setItem('mochi-acc', JSON.stringify(Acc.s)); } catch {} Acc.use(); },
};
let calm = false; Acc.use(); Acc.mq.addEventListener?.('change', () => Acc.use());
const FX = {
  // [音高, 第幾秒開始, 多長, 音量]，兩個音高代表滑過去
  S: { out: [[784, 0, .16, .5], [659, .07, .22, .5]], in: [[1047, 0, .2, .4], [1319, .08, .22, .4], [1568, .16, .42, .45]], ok: [[659, 0, .16, .45], [880, .08, .26, .45]], party: [[523, 0, .16, .45], [659, .09, .16, .45], [784, .18, .18, .45], [1047, .28, .5, .5]], del: [[440, 0, .14, .4], [330, .08, .22, .4]], undo: [[392, 0, .13, .4], [523, .07, .2, .4]], no: [[196, 0, .1, .5], [185, .12, .16, .5]], poke: [[[300, 520], 0, .16, .5]] },
  // 震動多久（毫秒）：震、停、震
  H: { tap: 8, out: 14, in: [12, 45, 20], ok: 14, party: [12, 45, 12, 45, 26], del: 18, undo: 10, no: [22, 55, 22], poke: 12 },
  can: typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches,
  buzz: k => navigator.vibrate(FX.H[k]),
  on(k) { try { return localStorage.getItem('mochi-' + k) !== '0'; } catch { return true; } }, // k：snd 音效、hap 震動
  set(k, v) { try { localStorage.setItem('mochi-' + k, v ? '1' : '0'); } catch {} },
  ctx: null, idle: 0,
  // 瀏覽器規定要在手指點下去的當下才能打開聲音；沒聲音的時候讓它睡，省電
  wake() {
    if (!FX.on('snd')) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { if (!FX.ctx) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; FX.ctx = new C(); FX.out = FX.ctx.createGain(); FX.out.gain.value = .3; FX.out.connect(FX.ctx.destination); } if (FX.ctx.state !== 'running') FX.ctx.resume().catch(() => {}); } catch {}
    clearTimeout(FX.idle); FX.idle = setTimeout(() => FX.ctx?.suspend().catch(() => {}), 12000);
  },
  note([f, at, len, vol]) { // 木琴：主音加一點高音，敲一下就慢慢變小
    const c = FX.ctx, t = c.currentTime + .01 + at, [a, b] = Array.isArray(f) ? f : [f, f];
    for (const [m, v, l] of [[1, vol, len], [4, vol * .18, len * .35]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(a * m, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(b * m, t + l * .6);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(FX.out); o.start(t); o.stop(t + l + .02); }
  },
  // 數字鍵：每個數字一個音，越大越高，像敲木琴；很短很輕，按多快都跟得上
  K: { 0: 440, 1: 523, 2: 587, 3: 659, 4: 784, 5: 880, 6: 1047, 7: 1175, 8: 1319, 9: 1568, '.': 698, '+': [659, 988], del: [494, 330] },
  key(k) {
    if (FX.can && FX.on('hap')) try { FX.buzz('tap'); } catch {}
    if (!FX.on('snd')) return; FX.wake(); if (FX.ctx) try { (k === '00' ? [[FX.K[0], 0], [FX.K[0], .06]] : [[FX.K[k], 0]]).forEach(([f, at]) => FX.note([f, at, .11, .2])); } catch {}
  },
  last: 0,
  play(k) {
    if (typeof document === 'undefined' || document.hidden) return; const now = Date.now();
    if (FX.can && FX.on('hap')) try { FX.buzz(k); } catch {}
    if (!FX.S[k] || !FX.on('snd') || now - FX.last < 90) return; FX.last = now; FX.wake(); if (FX.ctx) try { FX.S[k].forEach(FX.note); } catch {} // 同時觸發兩個只響第一個
  },
};
// 切換、選項目只輕輕震一下，不出聲；真的記好、刪掉、出錯才有聲音。數字鍵另外走 FX.key
const FXTAP = '#xg button,.tkt button,.ezc button,#ezp button,.tkp button,#xm,.pk button,.tabs button,.seg button,.picks button,.step button,#nav button,#eye,#mp_ button,.gl button,.chk input';
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => { FX.wake(); if (e.target.closest?.('.del,#ddel')) FX.play('del'); else if (e.target.closest?.(FXTAP)) FX.play('tap'); }, true);
  new MutationObserver(L => { if (L.some(m => m.target.nodeType === 1 && m.target.matches('.err,.hint.bad') && m.target.textContent)) FX.play('no'); }).observe(document.querySelector('#sheetBody'), { childList: true, subtree: true });
}
