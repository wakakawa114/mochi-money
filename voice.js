// 聊天的語音輸入：按麥克風開始聽，那顆鍵變成停止，框裡只有時間和聲波；按停止才把聽到的字放進輸入框，看過再自己送出。按 ✕ 取消。
// 停頓不會自己結束；點輸入框就停下來出字、打開鍵盤。App 也走這裡，用原生的 SpeechRecognition 換掉瀏覽器的。
const VBARS = 34;
let vrec = null, vhow = '', vwas = '', vtext = '', vat = 0, vtick = 0, vlog = [], vsm = 0, vtry = 0, vlv = 0, vreal = false;
const vjoin = (a, b) => a && b ? a.replace(/[\s,，、]+$/, '') + (/[。.!?！？]$/.test(a) ? ZH || LANG === 'ja' ? '' : ' ' : COMMA) + b : a || b;
// 說完一段（isFinal）停一下再說的，中間用逗號隔開，「午餐一百二」「咖啡六十」才會記成兩筆；還沒定的那幾段本來就連在一起
const vread = R => { let a = '', now = ''; for (const x of R) if (x.isFinal) { a = vjoin(a, (now + x[0].transcript).trim()); now = ''; } else now += x[0].transcript; return vjoin(a, now.trim()); };
// 一行放得下就一行；放不下時字用整個寬度，按鍵移到字的下面，最多五行。聊天內容也往上讓
function msgFit() {
  const m = $('#msg'), k = body.classList; k.remove('mrow'); m.style.height = 'auto'; let h = 44, full = 44;
  if (m.value && m.scrollHeight > 30) { k.add('mrow'); full = m.scrollHeight + 53; h = Math.min(full, 163); } m.style.height = h + 'px'; m.style.overflowY = full > h + 1 ? 'auto' : 'hidden';
  const up = h - 44 + 'px'; if (body.style.getPropertyValue('--mh') !== up) { body.style.setProperty('--mh', up); if (log.classList.contains('go')) toEnd(); }
}
// 右邊的鍵：沒字是麥克風，正在聽是停止，有字是送出（旁邊多一顆麥克風可以接著說）
function msgKeys() {
  const m = $('#msg'), b = $('#send'), c = $('#cam'), on = body.classList.contains('hear'), t = !!m.value.trim();
  b.innerHTML = on ? I.stop : t ? I.up : I.mic; b.classList.toggle('go', on || t); b.ariaLabel = on ? $t`停止` : t ? $t`送出` : $t`語音輸入`; $('#mic').hidden = on || !t || !(window.SpeechRecognition || window.webkitSpeechRecognition);
  c.innerHTML = on ? I.x : I.cam; c.ariaLabel = on ? $t`取消語音輸入` : $t`拍收據記帳`; m.placeholder = on ? '' : $t`跟麻糬說…`; msgFit();
}
const hearLevel = v => { vreal = true; vlv = Math.max(0, Math.min(1, v)); }; // App 有真的音量就叫這個，0～1
// 聲波跟著螢幕更新率一格一格往左流，120 Hz 的螢幕就畫 120 次
function vwave(t) {
  vtick = requestAnimationFrame(vwave); const s = Math.floor((Date.now() - vat) / 1000), W = $('#wave'), B = W.querySelectorAll('i'), b = W.querySelector('b'), q = Math.floor(s / 60) + ':' + pad(s % 60), d = Math.min(100, t - (vlog.at(-1)?.[0] ?? t)); if (b.textContent !== q) b.textContent = q; if (calm) return;
  if (!vreal) vlv = vlv < .02 ? 0 : vlv * .5 ** (d / 410); vsm += (vlv - vsm) * (1 - Math.exp(-d / 55)); vlog.push([t, vsm * (vreal ? 1 : .35 + .65 * Math.abs(Math.sin(t / 83) * Math.cos(t / 131)))]);
  let k = vlog.length - 1; for (let i = B.length - 1; i >= 0; i--) { const w = t - (B.length - 1 - i) * 70; while (k > 0 && vlog[k][0] > w) k--; const a = vlog[k], c = vlog[k + 1] || a, v = a[0] > w ? 0 : a[1] + (c[1] - a[1]) * (c[0] > a[0] ? Math.min(1, (w - a[0]) / (c[0] - a[0])) : 0); B[i].style.height = (3 + 15 * v).toFixed(2) + 'px'; } while (vlog.length > 2 && vlog[1][0] < t - B.length * 70) vlog.shift();
}
function vstart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = vrec = new SR(), before = vjoin(vwas, vtext); vwas = before; vtext = ''; let got = false;
  r.lang = { 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', es: 'es-ES' }[LANG]; r.interimResults = true; r.continuous = !/Android.*Chrome/.test(navigator.userAgent) || 'mochi' in SR; // 安卓的 Chrome 連續聽會把同一句重複好幾次，改成一句一句接
  if ('onlevel' in r) r.onlevel = hearLevel;
  r.onspeechstart = () => { if (vrec === r) vlv = 1; };
  r.onresult = q => { if (vrec !== r || vhow === 'drop') return; got = true; vtry = 0; vlv = 1; vtext = vread(q.results); };
  r.onerror = q => { if (vrec !== r || vhow) return; if (q.error === 'aborted') { vhow = 'keep'; return; } // 來電話之類的被打斷：停下，字留著
    if (q.error === 'no-speech') { if (!vjoin(vwas, vtext)) { vhow = 'keep'; toast($t`沒聽清楚，再試一次`); } return; }
    vhow = 'keep'; toast(q.error === 'service-not-allowed' ? $t`這裡不能用語音，改按鍵盤上的麥克風` : q.error === 'not-allowed' ? $t`需要允許麥克風才能語音輸入` : $t`沒聽清楚，再試一次`); };
  // 瀏覽器聽久了會自己停，還沒按停止或取消就接著聽；接了兩次都沒聽到字才算結束
  r.onend = () => { if (vrec !== r) return; if (!vhow && 'abort' in r && (got || vtry++ < 1)) { try { return vstart(); } catch {} } hearDone(); };
  r.start();
}
function hearStart() {
  if (vrec) return; if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return toast($t`這個瀏覽器不支援語音輸入`);
  const m = $('#msg'); m.blur(); vwas = m.value.trim(); vback = vwas; vtext = ''; vhow = ''; vtry = 0; vlv = 0; vreal = false; vat = Date.now();
  try { vstart(); } catch { vrec = null; return toast($t`沒聽清楚，再試一次`); }
  m.value = ''; body.classList.add('hear'); $('#wave').innerHTML = '<b>0:00</b>' + '<i></i>'.repeat(VBARS); cancelAnimationFrame(vtick); vlog = []; vsm = 0; vtick = requestAnimationFrame(vwave); msgKeys();
}
let vback = '';
// how：stop 聽完剩下的再出字、keep 馬上停，出目前聽到的字、drop 取消
function hearEnd(how) {
  if (!vrec) return; if (vhow && how !== 'drop') return; vhow = how; const r = vrec;
  if (how === 'drop') { hearDone(); try { r.abort ? r.abort() : r.stop(); } catch {} return; }
  if (how === 'keep') { hearDone(); try { r.stop(); } catch {} return; }
  $('#send').disabled = true; body.classList.add('hearw'); try { r.stop(); } catch { return hearDone(); } setTimeout(() => { if (vrec === r) hearDone(); }, 1800); // 收尾卡住也要出字
}
function hearDone() {
  const how = vhow, m = $('#msg'), t = vjoin(vwas, vtext); vrec = null; vhow = ''; cancelAnimationFrame(vtick); body.classList.remove('hear', 'hearw'); $('#send').disabled = false;
  m.value = how === 'drop' ? vback : t; msgKeys(); m.scrollTop = m.scrollHeight; if (how === 'stop' && t === vback) toast($t`沒聽清楚，再試一次`);
}
function msgSend() { const m = $('#msg'), v = m.value.trim().replace(/\s*\n\s*/g, COMMA); if (!v) return false; m.value = ''; msgKeys(); ask(v); return true; }

{ const m = $('#msg'); m.oninput = msgKeys; $('#form').onsubmit = e => { e.preventDefault(); if (vrec) hearEnd('stop'); else if (!msgSend()) hearStart(); };
  m.onkeydown = e => { if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return; e.preventDefault(); if (vrec) hearEnd('stop'); else msgSend(); };
  for (const k of ['focus', 'click']) m.addEventListener(k, () => hearEnd('keep')); $('#mic').onclick = hearStart; $('#mic').innerHTML = I.mic; $('#cam').onclick = () => vrec ? hearEnd('drop') : rcPick();
  // 點框裡的字會聚焦，那時才停；按下去就先改版面的話，iPhone 的 Safari 會不開鍵盤
  document.addEventListener('visibilitychange', () => document.hidden && hearEnd('keep')); new MutationObserver(() => view !== 'chat' && hearEnd('keep')).observe(body, { attributeFilter: ['data-view'] });
  addEventListener('keydown', e => { if (e.key === 'Escape' && vrec) { e.stopImmediatePropagation(); hearEnd('drop'); } }, true); msgKeys(); }
