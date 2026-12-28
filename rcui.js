// 聊天裡傳收據照片記帳。照片在手機裡辨識，不留下來；判讀在 receipt.js
// 使用者打開「收據照片給 AI 看」時，先把縮小的照片送給 AI（ai.js 的 AI.photo），AI 不行才由手機認；關著就完全不送
// iPhone App 用系統內建的辨識：把 rcScan 換成自己的就好，回傳的每一行格式見 receipt.js 開頭
const OCR = 'ocr/', RC_PIC = 2000, CUR_LANG = { TWD: 'chi_tra', HKD: 'chi_tra', MOP: 'chi_tra', CNY: 'chi_sim', JPY: 'jpn', KRW: 'kor', EUR: 'spa', MXN: 'spa' }, UI_LANG = { 'zh-Hant': 'chi_tra', 'zh-Hans': 'chi_sim', ja: 'jpn', ko: 'kor', es: 'spa', en: 'eng' };
// 收據多半是人在哪裡就是哪裡的字，所以也看手機的時區。中日韓的資料本來就認得英文和數字，多加英文反而會把中文讀成英文
const TZ_LANG = { 'Asia/Taipei': 'chi_tra', 'Asia/Hong_Kong': 'chi_tra', 'Asia/Macau': 'chi_tra', 'Asia/Shanghai': 'chi_sim', 'Asia/Tokyo': 'jpn', 'Asia/Seoul': 'kor', 'Europe/Madrid': 'spa', 'America/Mexico_City': 'spa' };
const rcLangs = () => { const L = [...new Set([UI_LANG[LANG], CUR_LANG[st().cur], TZ_LANG[Intl.DateTimeFormat().resolvedOptions().timeZone]].filter(Boolean))], K = L.filter(k => k !== 'eng'); return (K.length ? K : ['eng']).slice(0, 3); };
let rcWork = null, rcKey = '', rcBusy = Promise.resolve();
// 工具有好幾 MB，第一次用才下載，自己存一份，之後離線也能用。換工具時改 OCR_V 的數字，舊的會刪掉
// 不能讓瀏覽器直接從網址開 Worker：重開網頁又斷網時會失敗，所以讀進來再組成一個
const OCR_V = 'mochi-ocr-1', OCR_F = ['tesseract.min.js', 'tesseract-core-simd-lstm.wasm.js', 'worker.min.js'], ocrPack = L => [...OCR_F, ...L.map(l => l + '.traineddata.gz')];
async function ocrGet(L, say) {
  const box_ = await (self.caches?.open(OCR_V) ?? Promise.resolve()).catch(() => null), N = ocrPack(L), got = {}, part = {}; if (box_) caches.keys().then(k => k.filter(n => n.startsWith('mochi-ocr-') && n !== OCR_V).forEach(n => caches.delete(n)));
  await Promise.all(N.map(async f => { const u = new URL(OCR + f, location.href).href, had = await box_?.match(u); if (had) { got[f] = await had.blob(); part[f] = 1; return; }
    part[f] = 0; let r; try { r = await fetch(u); if (!r.ok) throw 0; const all = +r.headers.get('content-length') || 25e5, C = [], R = r.body.getReader(); for (let n = 0, q; !(q = await R.read()).done;) { C.push(q.value); n += q.value.length; part[f] = Math.min(.98, n / all); say('load', Object.values(part).reduce((a, b) => a + b, 0) / N.length); } got[f] = new Blob(C); part[f] = 1; } catch { throw Error('offline'); }
    await box_?.put(u, new Response(got[f])).catch(() => {}); }));
  return got;
}
// 去掉陰影：每一點跟附近的平均比，比較暗的才是字
function rcClean(cv) {
  const c = cv.getContext('2d', { willReadFrequently: true }), { width: W, height: H } = cv, im = c.getImageData(0, 0, W, H), d = im.data, g = new Uint8Array(W * H), I2 = new Float64Array((W + 1) * (H + 1)), r = Math.max(12, Math.round(Math.min(W, H) / 40));
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += g[y * W + x]; I2[(y + 1) * (W + 1) + x + 1] = I2[y * (W + 1) + x + 1] + s; } }
  for (let y = 0; y < H; y++) { const a = Math.max(0, y - r), b = Math.min(H, y + r + 1); for (let x = 0; x < W; x++) { const l = Math.max(0, x - r), q = Math.min(W, x + r + 1), m = (I2[b * (W + 1) + q] - I2[a * (W + 1) + q] - I2[b * (W + 1) + l] + I2[a * (W + 1) + l]) / ((b - a) * (q - l)), v = Math.max(0, Math.min(255, (g[y * W + x] / Math.max(m, 1) - .62) * 760)), i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; } }
  c.putImageData(im, 0, 0); return cv;
}
// 出國拿到的收據：看起來不像猜的那幾種字，就換別的語言再認一次，明顯比較準才換。上次換成功的先試
// 語言不對時，認不準的字（low）大多超過三成，文字的把握度（word）也低；對的話大多不到兩成
const RC_ALL = ['kor', 'jpn', 'chi_tra', 'chi_sim', 'spa'], rcPoor = q => q.n > 12 && (q.low > 28 || q.word < 53), rcFine = q => q.low <= 33 && q.word >= 65; let rcLast = '';
let rcScan = async (cv, say) => {
  const Ls = rcLangs(); rcClean(cv); const first = await rcWith(Ls, cv, say); let best = first; if (!rcPoor(first)) return first.out;
  for (const l of RC_ALL.filter(l => !Ls.includes(l)).sort((a, b) => (b === rcLast) - (a === rcLast)).slice(0, 3)) {
    say('again', 0); let r; try { r = await rcWith([l], cv, (s, p) => say('again', p)); } catch { break; } // 沒網路下載不了，就用第一次的
    if (r.word - r.low > best.word - best.low + (best === first ? 15 : 0)) { best = r; rcLast = l; } if (best !== first && rcFine(best)) break;
  }
  return best.out;
};
async function rcWith(Ls, cv, say) {
  const key = Ls.join('+'); if (rcKey !== key) { rcWork?.terminate(); rcWork = null; }
  if (!rcWork) {
    const F = await ocrGet(Ls, say), js = b => URL.createObjectURL(new Blob(b, { type: 'text/javascript' })); if (!window.Tesseract) await new Promise((ok, no) => { const s = el('script'); s.src = js([F[OCR_F[0]]]); s.onload = ok; s.onerror = no; document.head.append(s); });
    // 文字資料也用存好的那份：它要下載時改給它這個（直接把資料傳進去的話，它會弄丟語言名稱）
    const own = `{const U=${JSON.stringify(Object.fromEntries(Ls.map(l => [l, URL.createObjectURL(F[l + '.traineddata.gz'])])))},f=self.fetch.bind(self);self.fetch=(u,o)=>f(U[(String(u).match(/(\\w+)\\.traineddata/)||[])[1]]||u,o)}`;
    rcWork = await Tesseract.createWorker(Ls, 1, { workerPath: js([own, F[OCR_F[1]], '\n;', F[OCR_F[2]]]), corePath: 'x.js', langPath: 'ocr', workerBlobURL: false, cacheMethod: 'none', gzip: true, logger: m => m.status.startsWith('recogniz') && say('read', m.progress), errorHandler: () => {} }); rcKey = key; await rcWork.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
  }
  const { data } = await rcWork.recognize(cv, { rotateAuto: true }, { blocks: true, text: false }), out = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) { let q = null; const h = l.bbox.y1 - l.bbox.y0;
    for (const w of l.words) { if (w.confidence < 12 || !w.text.trim()) continue; const y = (w.bbox.y0 + w.bbox.y1) / 2; if (q && w.bbox.x0 - q.x1 < h * 1.3) { q.t += ' ' + w.text; q.x1 = w.bbox.x1; q.y1 = y; } else out.push(q = { t: w.text, x0: w.bbox.x0, y0: y, x1: w.bbox.x1, y1: y, h }); } }
  for (const q of out) q.y0 = q.y1 = (q.y0 + q.y1) / 2;
  const W = (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).filter(w => w.text.trim()), T = W.filter(w => /\p{L}/u.test(w.text) && !/\d/.test(w.text)), n = T.reduce((a, w) => a + w.text.length, 0);
  return { out, n, low: W.filter(w => w.confidence < 50).length / (W.length || 1) * 100, word: T.reduce((a, w) => a + w.confidence * w.text.length, 0) / (n || 1) };
}
async function rcCanvas(src, max) { // 照片轉成合適的大小，也順便照拍攝方向轉正
  const u = typeof src === 'string' ? src : URL.createObjectURL(src), i = new Image(); try { i.src = u; await i.decode(); const k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), cv = el('canvas'); cv.width = Math.max(1, Math.round(i.naturalWidth * k)); cv.height = Math.max(1, Math.round(i.naturalHeight * k)); cv.getContext('2d').drawImage(i, 0, 0, cv.width, cv.height); return cv; } finally { if (u !== src) URL.revokeObjectURL(u); }
}
// 給 AI 看的那份：縮小、壓縮成 JPEG，最多 40 萬 byte。要在 rcScan 之前做，那邊會把圖改成黑白
async function rcSmall(cv) {
  let k = Math.min(1, (Math.max(cv.width, cv.height) > Math.min(cv.width, cv.height) * 2.2 ? RC_PIC : 1600) / Math.max(cv.width, cv.height));
  for (let i = 0; i < 6; i++, k *= .85) { const s = el('canvas'); s.width = Math.max(1, Math.round(cv.width * k)); s.height = Math.max(1, Math.round(cv.height * k)); const g = s.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, s.width, s.height); const b = s.toDataURL('image/jpeg', i ? .5 : .7).split(',')[1]; if (b.length < 53e4) return b; } return '';
}
async function rcAsk(pic) { // 不行就回傳 null，原因用小字說，接著由手機認
  const w = add(el('div', 'bot rcw', `<span>${$t`我請 AI 看看…`}</span>`)); Mascot.look(-.25, -.2); let o = null; const t = Date.now(); try { o = await AI.photo(pic).catch(e => { if (e !== 'busy' || Date.now() - t > 8e3) throw e; return AI.photo(pic); }) || { none: true }; } catch (e) { toast(e === 'net' ? $t`連不上 AI，改由手機認。` : e === 'busy' ? $t`AI 沒看出來，改由手機認。` : aiBad(e)); } finally { w.remove(); Mascot.look(0, 0); } return AI.pic ? o : null;
}
function rcPick() { const f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.hidden = true; f.onchange = () => { for (const p of [...f.files].slice(0, 6)) rcRead(p); f.remove(); }; f.oncancel = () => f.remove(); document.body.append(f); f.click(); }
// 一張一張看，不會同時跑
function rcRead(src) { rcBusy = rcBusy.then(() => rcOne(src)).catch(e => { console.error(e); return rcFail(e); }); return rcBusy; }
const rcAgain = () => chips([[$t`再拍一張`, rcPick], ...(AI.on && !AI.pic ? [[$t`讓 AI 看照片`, () => aiSheet()]] : []), [$t`自己記一筆`, () => txSheet()]]);
async function rcFail(e) { log.querySelectorAll('.bot.rcw').forEach(q => q.remove()); Mascot.look(0, 0); await bot(e?.message === 'offline' || navigator.onLine === false ? $t`辨識工具沒有下載成功，連上網路再試一次。` : $t`這張照片我打不開，換一張試試。`); rcAgain(); }
async function rcOne(src) {
  if (view !== 'chat') go('chat'); log.classList.add('go'); chips([]); let cv; cv = await rcCanvas(src, RC_PIC);
  const tk = Math.min(1, 420 / Math.max(cv.width, cv.height)), th = el('canvas'); th.width = Math.max(1, Math.round(cv.width * tk)); th.height = Math.max(1, Math.round(cv.height * tk)); th.getContext('2d').drawImage(cv, 0, 0, th.width, th.height); const ph = el('img', 'ph'); ph.alt = $t`收據照片`; ph.src = th.toDataURL('image/jpeg', .8); add(ph); const pic = AI.pic ? await rcSmall(cv) : '', r = pic && await rcAsk(pic), a = r?.o; if (r?.L) return rcMany(r.L); if (a) return rcShow(a, true); if (r?.none) return rcNone(); // AI 有回答就用它的。它看不清楚的，手機一種語言一種語言試也不會比較好，只是讓人多等
  const w = add(el('div', 'bot rcw', `<span>${$t`我看看…`}</span><i></i>`)), bar = w.querySelector('i'); Mascot.look(.2, .25); w.style.setProperty('--p', 0);
  const L = await rcScan(cv, (s, p) => { w.firstChild.textContent = s === 'load' ? $t`第一次要先下載辨識工具，之後就很快。` : s === 'again' ? $t`好像是別國的字，換一種語言再看看…` : $t`我看看…`; w.style.setProperty('--p', p || 0); });
  w.remove(); Mascot.look(0, 0); const o = Rcpt.read(L, { cur: st().cur, now: today(), mdy: LANG === 'en' && !['GBP', 'EUR', 'AUD', 'NZD'].includes(st().cur) });
  if (!o.total && !o.shop || o.n < 2) return rcNone();
  return rcShow(o);
}
async function rcNone() { Mascot.setFace('sad', 1800); await bot($t`看不出這是什麼收據。拍近一點、亮一點，整張都拍到比較好認。`); rcAgain(); }
// 付款紀錄截圖：一張圖好幾筆。同一天同金額已經有的，先不勾
async function rcMany(L) {
  const had = x => st().tx.some(y => y.date === x.date && y.amt < 0 === (x.cat !== 'income') && Math.abs((y.org?.cur === x.cur ? y.org.amt : x.cur === st().cur ? Math.abs(y.amt) : 0) - x.amt) < .01), D = L.map(had), n = D.filter(Boolean).length;
  await aiBot(n && L.length > 1 ? $t`AI 看到 ${L.length} 筆。已經記過的先不勾，其他對一下再記。` : n ? $t`這筆好像已經記過了，沒記過再按。` : $t`AI 看到 ${L.length} 筆，對一下再記。`); const R = aiCard(L, '', null); if (L.length > 1) D.forEach((d, i) => d && R[i].click()); chips([[$t`再拍一張`, rcPick]]);
}
// ai：這是 AI 看的（再糊它也會說得很肯定，所以一律請人對一下）
async function rcShow(o, ai) {
  const cur = CUR[o.cur] ? o.cur : st().cur, name = o.shop || $t`收據`, amt = money(o.total, cur), dup = o.total && st().tx.find(x => x.date === (o.date || today()) && x.amt < 0 && Math.abs((x.org?.cur === cur ? x.org.amt : cur === st().cur ? -x.amt : 0) - o.total) < .01);
  await bot(!o.total ? $t`是${name}的收據，可是我看不清楚總共多少，幫我填一下。` : dup ? $t`${name}，一共 ${amt}。那天已經有一筆一樣的金額了，沒記過再按。` : ai && o.sure ? $t`AI 看到的是${name}，一共 ${amt}。跟收據對一下，一樣再按記下來。` : o.sure ? $t`${name}，一共 ${amt}。對的話按記下來。` : $t`${name}，好像是 ${amt}，總額我不太確定，看一下對不對。`);
  const c = rcCard(o, cur); if (ai) c.previousElementSibling?.classList.add('ai');
  chips([[$t`再拍一張`, rcPick], $t`今天花了多少？`]);
}
function rcPay(o) { const C = Debt.cards(st()), W = st().wals.find(w => w.t === o.pay)?.id || ''; if (o.pay !== 'card') return W; return (o.last4 && C.find(c => c.name.includes(o.last4)) || C.find(c => c.id === st().tx.findLast(x => x.card)?.card) || C[0])?.id || ''; }
function rcCard(o, cur) {
  let item = ITEMS[o.kind] ? o.kind : 'other', pay = rcPay(o), date = o.date || today(), tx = null; const P = payOpts(true), opt = (v, n, on) => `<option value="${v}"${on ? ' selected' : ''}>${esc(n)}</option>`, few = o.items.slice(0, 5), more = o.items.length - few.length, li = q => `<li><span>${esc(q[0])}</span><b>${veil ? '•••' : numf(q[1])}</b></li>`;
  const c = add(el('div', 'card rc', `<div class="rc-h"></div>${few.length ? `<ul>${few.map(li).join('')}</ul>${more > 0 ? `<button type="button" class="rc-m">${$t`還有 ${more} 樣`}</button>` : ''}` : ''}<div class="rc-p"><label><span>${$t`分類`}</span><b></b>${I.next}<select aria-label="${$t`分類`}">${Object.keys(CATS).filter(k => !['income', 'sub', 'debt'].includes(k)).map(k => `<optgroup label="${CATS[k].n}">${Object.keys(ITEMS).filter(i => ITEMS[i].cat === k).map(i => opt(i, ITEMS[i].n, i === item)).join('')}</optgroup>`).join('')}</select></label>${P.length ? `<label><span>${$t`付款`}</span><b></b>${I.next}<select aria-label="${$t`用什麼付`}">${[{ id: '', name: walName('') }, ...P].map(q => opt(q.id, q.name, q.id === pay)).join('')}</select></label>` : ''}</div><div class="rc-b"><button type="button" class="cta lite">${o.total ? $t`改一下` : $t`填金額`}</button>${o.total ? `<button type="button" class="cta">${$t`記下來`}</button>` : ''}</div>`));
  const S = c.querySelectorAll('select'), [edit, ok] = c.querySelectorAll('.rc-b button'), when = () => (o.date ? (y => y === today().slice(0, 4) ? md(date) : LANG === 'es' ? md(date) + '/' + y : y + '/' + md(date))(date.slice(0, 4)) : $t`今天`) + (o.time && o.date ? ' ' + o.time : '');
  const show = () => { c.querySelector('.rc-h').innerHTML = `${tile(item)}<b>${esc(o.shop || ITEMS[item].n)}</b><strong${o.total && money(o.total, cur).length > 9 ? ' class="long"' : ''}>${o.total ? money(o.total, cur) : '?'}</strong><small>${when()}</small>${cur !== st().cur && o.total ? `<small class="rc-x">${$t`約 ${cash(inBase(o.total, cur))}`}</small>` : ''}`; c.querySelector('.rc-h').classList.toggle('fx', cur !== st().cur && !!o.total); S[0].previousElementSibling.previousElementSibling.textContent = ITEMS[item].n; if (S[1]) S[1].previousElementSibling.previousElementSibling.textContent = walName(pay) && (Debt.cards(st()).find(q => q.id === pay)?.name || walName(pay)); };
  const saved = x => { tx = x; c.classList.add('ok'); S.forEach(s => s.disabled = true); const b = c.querySelector('.rc-b'); b.innerHTML = `<span>${$t`✓ 已記下 ${money(-x.amt)}`}</span><button type="button" class="pill lite">${$t`復原`}</button>`; b.querySelector('button').onclick = () => { Store.delTx(x.id); refresh(); back(); }; }, back = () => { tx = null; c.classList.remove('ok'); S.forEach(s => s.disabled = false); c.querySelector('.rc-b').replaceChildren(...[edit, ok].filter(Boolean)); };
  S[0].onchange = () => { item = S[0].value; show(); }; if (S[1]) S[1].onchange = () => { pay = S[1].value; show(); }; const m = c.querySelector('.rc-m'); if (m) m.onclick = () => { m.remove(); c.querySelector('ul').innerHTML = o.items.map(li).join(''); };
  edit.onclick = () => txSheet({ draft: true, amt: -o.total, cur, item, note: o.shop, date, ...payOf(pay), done: saved, undo: back }, false);
  if (ok) ok.onclick = () => { if (tx) return; const v = inBase(o.total, cur), x = Store.addTx({ amt: -v, cat: ITEMS[item].cat, item, note: (o.shop || ITEMS[item].n).slice(0, 40), date, org: cur === st().cur ? undefined : { cur, amt: o.total }, ...payOf(pay) }); saved(x); FX.play('out'); Mascot.setFace('happy', 1500); refresh(); const n = capNote(item); if (n) bot($t`記好了，${n}。`); };
  show(); return c;
}
$('#cam').innerHTML = I.cam;
