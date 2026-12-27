// 聊天的語音輸入：按麥克風開始聽，字邊說邊出現在輸入框裡，按箭頭才送出，按 ✕ 取消。
// 停頓不會自己送；點框裡的字就停下來，直接改。App 也走這裡，用原生的 SpeechRecognition 換掉瀏覽器的。
const VBARS = 26;
let vrec = null, vhow = '', vwas = '', vtext = '', vat = 0, vtick, vtry = 0, vlv = 0, vreal = false;
const vjoin = (a, b) => a && b ? a.replace(/[\s,，、]+$/, '') + (/[。.!?！？]$/.test(a) ? ZH || LANG === 'ja' ? '' : ' ' : COMMA) + b : a || b;
// 說完一段（isFinal）停一下再說的，中間用逗號隔開，「午餐一百二」「咖啡六十」才會記成兩筆；還沒定的那幾段本來就連在一起
const vread = R => { let a = '', now = ''; for (const x of R) if (x.isFinal) { a = vjoin(a, (now + x[0].transcript).trim()); now = ''; } else now += x[0].transcript; return vjoin(a, now.trim()); };
// 輸入框跟著字長高，最多五行；聊天內容也往上讓
function msgFit() {
  const m = $('#msg'), on = body.classList.contains('hear'), edge = on ? 53 : 22; m.style.height = 'auto'; const full = m.scrollHeight + edge, h = Math.min(full, 110 + edge); m.style.height = h + 'px'; m.style.overflowY = full > h + 1 ? 'auto' : 'hidden'; if (on) m.scrollTop = m.scrollHeight;
  body.classList.toggle('mrow', h > 44); const up = h - 44 + 'px'; if (body.style.getPropertyValue('--mh') !== up) { body.style.setProperty('--mh', up); if (log.classList.contains('go')) toEnd(); }
}
// 右邊的鍵：沒字是麥克風，有字或正在聽是送出
function msgKeys() {
  const m = $('#msg'), b = $('#send'), c = $('#cam'), on = body.classList.contains('hear'), t = on || !!m.value.trim();
  b.innerHTML = t ? I.up : I.mic; b.classList.toggle('go', t); b.ariaLabel = t ? $t`送出` : $t`語音輸入`; c.innerHTML = on ? I.x : I.cam; c.ariaLabel = on ? $t`取消語音輸入` : $t`拍收據記帳`; m.placeholder = on ? $t`正在聽，說完按 ↑` : $t`跟麻糬說…`; msgFit();
}
const hearLevel = v => { vreal = true; vlv = Math.max(0, Math.min(1, v)); }; // App 有真的音量就叫這個，0～1
function vwave() {
  const s = Math.floor((Date.now() - vat) / 1000), W = $('#wave'), B = W.querySelectorAll('i'); W.querySelector('b').textContent = Math.floor(s / 60) + ':' + pad(s % 60); if (calm) return;
  for (let i = 0; i < B.length - 1; i++) B[i].style.height = B[i + 1].style.height; B[B.length - 1].style.height = 3 + 15 * vlv * (vreal ? 1 : .35 + .65 * Math.random()) + 'px'; if (!vreal) vlv = vlv < .08 ? 0 : vlv * .86;
}
function vstart() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = vrec = new SR(), before = vjoin(vwas, vtext); vwas = before; vtext = ''; let got = false;
  r.lang = { 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', es: 'es-ES' }[LANG]; r.interimResults = true; r.continuous = !/Android.*Chrome/.test(navigator.userAgent) || 'mochi' in SR; // 安卓的 Chrome 連續聽會把同一句重複好幾次，改成一句一句接
 
  r.onspeechstart = () => { if (vrec === r) vlv = 1; };
  r.onresult = q => { if (vrec !== r || vhow === 'drop') return; got = true; vtry = 0; vlv = 1; vtext = vread(q.results); $('#msg').value = vjoin(vwas, vtext); msgFit(); };
  r.onerror = q => { if (vrec !== r || vhow) return; if (q.error === 'aborted') { vhow = 'keep'; return; } // 來電話之類的被打斷：停下，字留著
    if (q.error === 'no-speech') { if (!$('#msg').value) { vhow = 'keep'; toast($t`沒聽清楚，再試一次`); } return; }
    vhow = 'keep'; toast(q.error === 'service-not-allowed' ? $t`這裡不能用語音，改按鍵盤上的麥克風` : q.error === 'not-allowed' ? $t`需要允許麥克風才能語音輸入` : $t`沒聽清楚，再試一次`); };
  // 瀏覽器聽久了會自己停，還沒按送出或取消就接著聽；接了兩次都沒聽到字才算結束
  r.onend = () => { if (vrec !== r) return; if (!vhow && 'abort' in r && (got || vtry++ < 1)) { try { return vstart(); } catch {} } hearDone(); };
  r.start();
}
function hearStart() {
  if (vrec) return; if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return toast($t`這個瀏覽器不支援語音輸入`);
  const m = $('#msg'); m.blur(); vwas = m.value.trim(); vback = vwas; vtext = ''; vhow = ''; vtry = 0; vlv = 0; vreal = false; vat = Date.now();
  try { vstart(); } catch { vrec = null; return toast($t`沒聽清楚，再試一次`); }
  body.classList.add('hear'); $('#wave').innerHTML = '<b>0:00</b>' + '<i></i>'.repeat(VBARS); clearInterval(vtick); vtick = setInterval(vwave, 90); msgKeys();
}
let vback = '';
// how：send 聽完剩下的再送出、keep 停下但字留著、drop 取消
function hearEnd(how) {
  if (!vrec) return; if (vhow && how !== 'drop') return; vhow = how; const r = vrec;
  if (how === 'drop') { hearDone(); try { r.abort ? r.abort() : r.stop(); } catch {} return; }
  if (how === 'keep') { hearDone(); try { r.stop(); } catch {} return; }
  $('#send').disabled = true; try { r.stop(); } catch { return hearDone(); } setTimeout(() => { if (vrec === r) hearDone(); }, 1800); // 收尾卡住也要送出去
}
function hearDone() {
  const how = vhow, m = $('#msg'); vrec = null; vhow = ''; clearInterval(vtick); body.classList.remove('hear'); $('#send').disabled = false; if (how === 'drop') m.value = vback; msgKeys(); m.scrollTop = m.scrollHeight;
  if (how === 'send') msgSend();
}
function msgSend() { const m = $('#msg'), v = m.value.trim().replace(/\s*\n\s*/g, COMMA); if (!v) return false; m.value = ''; msgKeys(); ask(v); return true; }

{ const m = $('#msg'); m.oninput = msgKeys; $('#form').onsubmit = e => { e.preventDefault(); if (vrec) hearEnd('send'); else if (!msgSend()) hearStart(); };
  m.onkeydown = e => { if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return; e.preventDefault(); if (vrec) hearEnd('send'); else msgSend(); };
  for (const k of ['focus', 'click']) m.addEventListener(k, () => hearEnd('keep')); $('#cam').onclick = () => vrec ? hearEnd('drop') : rcPick();
  // 點框裡的字會聚焦，那時才停；按下去就先改版面的話，iPhone 的 Safari 會不開鍵盤
  document.addEventListener('visibilitychange', () => document.hidden && hearEnd('keep')); new MutationObserver(() => view !== 'chat' && hearEnd('keep')).observe(body, { attributeFilter: ['data-view'] });
  addEventListener('keydown', e => { if (e.key === 'Escape' && vrec) { e.stopImmediatePropagation(); hearEnd('drop'); } }, true); msgKeys(); }
