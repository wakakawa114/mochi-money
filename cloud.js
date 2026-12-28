/* ---------- 自動備份：帳在手機上先加密，再存到伺服器。伺服器的程式在 ../mochi-sync，只存看不懂的內容 ----------
   救援碼是唯一的鑰匙：箱子代號、通行碼、加密金鑰都由它算出來，伺服器拿不到它。關掉時代碼留著，再打開還是同一個箱子。
   localStorage 的 mochi-cloud：code 救援碼、lane 這台裝置的代號、on 開著嗎、at 上次成功的時間、sum 上次傳的內容、err 卡在哪裡 */
const Cloud = (() => {
  const AT = 'https://sync.oldhunterzhangsan.com/v1/', KEY = 'mochi-cloud', ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', te = new TextEncoder(), td = new TextDecoder();
  const hex = b => [...b].map(v => v.toString(16).padStart(2, '0')).join(''), sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b)), rnd = n => crypto.getRandomValues(new Uint8Array(n));
  const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), q => q.charCodeAt(0));
  let c = {}; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = o => { c = o; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }, raw_ = () => { try { return localStorage.getItem('mochi-money-v1') || ''; } catch { return ''; } };
  // 救援碼：25 個字是隨機的（125 位元），後面 3 個字用來檢查有沒有打錯。沒有 I L O U，打成 I L O 也看得懂
  const tail = async t => [...(await sha(te.encode('mochi-check' + t))).slice(0, 3)].map(v => ABC[v & 31]).join('');
  const make = async () => { const t = [...rnd(25)].map(v => ABC[v & 31]).join(''); return t + await tail(t); };
  const read = async s => { const t = String(s).normalize('NFKC').toUpperCase().replace(/[\s\-‐-―_.,·]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return t.length === 28 && [...t].every(q => ABC.includes(q)) && await tail(t.slice(0, 25)) === t.slice(25) ? t : ''; };
  const show = t => t.match(/.{4}/g) || [];
  let memo = {}; const keys = async code => { if (memo.code === code) return memo; const k = await crypto.subtle.importKey('raw', te.encode(code.slice(0, 25)), 'HKDF', false, ['deriveBits', 'deriveKey']), how = info => ({ name: 'HKDF', hash: 'SHA-256', salt: te.encode('mochi-sync-v1'), info: te.encode(info) }), bits = async (info, n) => new Uint8Array(await crypto.subtle.deriveBits(how(info), k, n * 8));
    return memo = { code, id: hex(await bits('id', 16)), auth: b64(await bits('auth', 32)), key: await crypto.subtle.deriveKey(how('enc'), k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }; };
  const pipe = async (b, s) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s)).arrayBuffer());
  const seal = async (k, text) => { let b = te.encode(text), f = 0; try { b = await pipe(b, new CompressionStream('deflate-raw')); f = 1; } catch {} const p = new Uint8Array(b.length + 1), iv = rnd(12); p[0] = f; p.set(b, 1);
    const e = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode('mochi1' + k.id) }, k.key, p)), out = new Uint8Array(13 + e.length); out[0] = 1; out.set(iv, 1); out.set(e, 13); return out; };
  const open = async (k, b) => { if (b[0] !== 1) throw Error('old'); const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(1, 13), additionalData: te.encode('mochi1' + k.id) }, k.key, b.slice(13))), t = p.slice(1); return td.decode(p[0] ? await pipe(t, new DecompressionStream('deflate-raw')) : t); };
  // 回傳 Response；連不上丟 'net'，其他丟狀態碼
  async function call(k, method, path = '', o = {}) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25e3); let r;
    try { r = await fetch(AT + k.id + path, { method, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop.signal, ...o, headers: { Authorization: 'Bearer ' + k.auth, ...o.headers } }); const b = new Uint8Array(await r.arrayBuffer()); if (r.ok) return b; } catch { throw 'net'; } finally { clearTimeout(t); } throw r.status; }
  let busy = null, clean = '', wait = 0, fails = 0;
  // 有改過才傳。now：不管多久前傳過，馬上傳
  function put(now) { if (busy) return busy; const raw = raw_(); if (!c.on || !raw || typeof st !== 'function' || st().demo || raw === clean || !now && Date.now() < wait) return Promise.resolve(raw === clean);
    return busy = (async () => { let at = c; try { const sum = hex((await sha(te.encode(raw))).slice(0, 8)); if (sum === c.sum && !c.err) { clean = raw; return true; }
      const k = await keys(c.code), s = JSON.parse(raw), last = s.tx.map(x => x.date).filter(d => d <= today()).sort().at(-1) || '', body = await seal(k, raw), meta = b64(await seal(k, JSON.stringify({ n: s.tx.length, d: last, w: IOS && location.protocol !== 'https:' ? 'app' : 'web' })));
      await call(k, 'PUT', '', { body, keepalive: body.length < 6e4, headers: { 'Content-Type': 'application/octet-stream', 'X-Lane': c.lane, 'X-Meta': meta } }); if (c !== at) return true; // 傳到一半關掉或換了碼，就不要寫回去
      clean = raw; fails = 0; wait = Date.now() + 6e4; keep(at = { ...c, at: Date.now(), sum, err: '' });
      if (st().backup !== today() && raw_() === raw) { st().backup = today(); st().later = ''; Store.save(); const r2 = raw_(), n2 = hex((await sha(te.encode(r2))).slice(0, 8)); if (c === at && raw_() === r2) { clean = r2; keep({ ...c, sum: n2 }); } } return true; // 只是記下「備份過了」，不用再傳一次
    } catch (e) { fails++; wait = Date.now() + Math.min(6e5, 3e4 * 2 ** fails); if (c === at) keep({ ...c, err: e === 507 || e === 413 ? 'full' : 'net' }); return false; } finally { busy = null; } })(); }
  return { get on() { return !!c.on; }, get code() { return c.code || ''; }, get at() { return c.at || 0; }, get err() { return c.err || ''; }, get busy() { return !!busy; }, make, read, show, put,
    // 七天內傳成功過、或傳完之後沒再改，就不用提醒備份
    get fresh() { return !!c.on && (Date.now() - (c.at || 0) < 7 * 864e5 || !!clean && raw_() === clean); },
    start(code) { clean = ''; wait = fails = 0; keep({ code, lane: c.lane || hex(rnd(4)), on: 1, at: 0, sum: '', err: '' }); return put(true); }, stop() { keep({ ...c, on: 0 }); },
    async list(code) { const k = await keys(code), L = JSON.parse(td.decode(await call(k, 'GET'))); return Promise.all(L.map(async q => { try { return { ...q, ...JSON.parse(await open(k, un64(q.meta))), at: q.at * 1e3, v: q.n }; } catch { return { at: q.at * 1e3, v: q.n }; } })); },
    async get(code, v) { const k = await keys(code), b = await call(k, 'GET', '/' + v); try { return await open(k, b); } catch { throw 'bad'; } },
    async drop() { await busy; const k = await keys(c.code); try { await call(k, 'DELETE'); } catch (e) { if (e !== 404) throw e; } clean = ''; keep({}); } };
})();
const cloudWhen = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${dayName(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`)} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const cloudSay = () => Cloud.err === 'full' ? $t`伺服器滿了，這次沒有存到` : Cloud.err ? $t`還沒傳上去，連上網路會自動再試` : Cloud.at ? $t`上次備份 ${cloudWhen(Cloud.at)}` : $t`第一份還沒傳`;
const cloudBad = e => e === 404 ? $t`找不到這組救援碼的備份。` : e === 'bad' ? $t`這份備份打不開，換一份試試。` : e === 429 ? $t`試太多次了，過一分鐘再試。` : $t`連不上，等有網路再試一次。`;
const cloudRow = (k, a, b) => `<div class="row">${setIc(k)}<div><b>${a}</b><small>${b}</small></div></div>`;
// 還沒打開：先說明。開著：看狀態、救援碼、拿回以前的帳
function cloudSheet() {
  if (!Cloud.on) return sheet(`<h2>${$t`自動備份`}<em>${$t`換手機、誤刪，帳都找得回來。`}</em></h2><div class="cdw">${cloudRow('cloud', $t`記完帳自動存一份`, $t`連上網路就會傳，不用自己按`)}${cloudRow('lock', $t`先加密才傳出去`, $t`伺服器只看得到亂碼，看不到你的帳`)}${cloudRow('imp', $t`用救援碼拿回來`, $t`沒有帳號密碼，救援碼要自己收好`)}</div>${st().demo ? `<p class="sub">${$t`現在是示範資料，開始記自己的帳之後就能打開。`}</p>` : `<button class="cta" id="cn">${$t`打開自動備份`}</button>`}<button class="cta lite" id="ci">${$t`我有救援碼`}</button>`, { face: 'happy', init() { setBack();
    if ($('#cn')) $('#cn').onclick = async () => cloudCode(Cloud.code || await Cloud.make(), true); $('#ci').onclick = cloudEnter; } });
  sheet(`<h2>${$t`自動備份`}</h2><div class="cdw"><div class="row" id="cst_" role="status">${setIc('cloud')}<div><b>${$t`開著`}</b><small class="${Cloud.err ? 'no' : ''}">${cloudSay()}</small></div><button type="button" class="pill lite" id="cp">${$t`立刻備份`}</button></div></div>
  <div class="sg">${setGo('lock', 'cc', $t`看救援碼`, $t`換手機時要用`)}${setGo('imp', 'cb', $t`拿回以前的帳`, $t`誤刪了可以回到前幾天`)}</div><div class="sg">${setGo('hide', 'cx', $t`關掉自動備份`, $t`已經傳上去的會留著`)}<div class="sr bad">${setIc('wipe')}<div class="st"><button type="button" class="go" id="cd">${$t`刪掉伺服器上的備份`}</button></div></div></div>`, { face: Cloud.err ? 'normal' : 'happy', init() { setBack();
    $('#cp').onclick = async e => { const q = e.currentTarget; q.disabled = true; q.textContent = $t`正在傳…`; const ok = await Cloud.put(true); if (stage === 'sheet' && $('#cst_')) { cloudSheet(); } toast(ok ? $t`備份好了` : cloudSay()); };
    $('#cc').onclick = () => cloudCode(Cloud.code); $('#cb').onclick = e => cloudPick(Cloud.code, e.currentTarget); $('#cx').onclick = () => { Cloud.stop(); cloudSheet(); toast($t`自動備份關掉了`); };
    $('#cd').onclick = async e => { const q = e.currentTarget; if (!q.dataset.ok) { q.dataset.ok = 1; q.textContent = $t`再按一次：全部刪掉，拿不回來`; return setTimeout(() => { delete q.dataset.ok; q.textContent = $t`刪掉伺服器上的備份`; }, 3500); } q.disabled = true;
      try { await Cloud.drop(); cloudSheet(); toast($t`伺服器上的備份刪掉了`); } catch (x) { q.disabled = false; toast(cloudBad(x)); } }; } });
}
// 救援碼。first：剛要打開，存好了才開始傳
function cloudCode(code, first) {
  const G = Cloud.show(code); sheet(`<h2>${$t`你的救援碼`}<em>${$t`弄丟了，帳就拿不回來。`}</em></h2><div class="cdx" translate="no">${G.map(g => `<span>${g}</span>`).join('')}</div><p class="sub">${$t`存在手機以外的地方也留一份。有這組碼的人看得到你的帳，不要傳給別人。`}</p><div class="two"><button type="button" class="cta lite" id="ce">${$t`存成圖片`}</button><button type="button" class="cta lite" id="cy">${$t`複製`}</button></div>
  ${first ? `<label class="chk"><input type="checkbox" id="ck_"><span>${$t`我把救援碼存好了`}</span></label><button class="cta" id="cg" disabled>${$t`打開自動備份`}</button>` : `<button class="cta" id="cg">${$t`好`}</button>`}`, { init() {
    $('#cy').onclick = () => copy(G.join('-')); $('#ce').onclick = async e => { const q = e.currentTarget; q.disabled = true; try { await saveFile($t`麻糬記帳救援碼.png`, await cloudCard(G), 'image/png'); } catch { toast($t`無法存圖片，請用複製`); } q.disabled = false; };
    if (first) $('#ck_').onchange = e => { $('#cg').disabled = !e.target.checked; if (e.target.checked) $('#cg').scrollIntoView({ block: 'end', behavior: 'smooth' }); }; $('#cg').onclick = async e => { if (!first) return cloudSheet(); const q = e.currentTarget; q.disabled = true; q.textContent = $t`正在傳…`; const ok = await Cloud.start(code); if (stage === 'sheet' && $('#cg') === q) cloudSheet(); if (ok) Mascot.setFace('happy', 1800); toast(ok ? $t`自動備份打開了` : $t`打開了，連上網路就會傳`); }; } });
}
async function cloudCard(G) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'), g = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily; cv.width = W; cv.height = H; const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#ffd9c4'); b.addColorStop(.6, '#fffaf5'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  const say = (t, y, size, w, c, m = 900) => { g.font = `${w} ${size}px ${F}`; while (g.measureText(t).width > m && size > 20) g.font = `${w} ${size -= 2}px ${F}`; g.fillStyle = c; g.textAlign = 'center'; g.fillText(t, W / 2, y); }, ic_ = new Image(); ic_.src = 'icon-512.png'; try { await ic_.decode(); g.save(); g.beginPath(); g.roundRect(W / 2 - 80, 90, 160, 160, 38); g.clip(); g.drawImage(ic_, W / 2 - 80, 90, 160, 160); g.restore(); } catch {}
  say($t`麻糬記帳的救援碼`, 350, 60, 700, '#2d3860'); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(110, 420, W - 220, 620, 48); g.fill(); g.font = '700 74px ui-monospace,Menlo,monospace'; g.fillStyle = '#2d3860'; G.forEach((t, i) => g.fillText(t, i === 6 ? W / 2 : i % 2 ? 735 : 345, 540 + (i >> 1) * 140));
  say($t`換手機時，在「自動備份」輸入這組碼就能拿回帳`, 1130, 34, 520, '#565e84'); say($t`不要傳給別人`, 1186, 34, 520, '#cf3f2a'); return new Promise((ok, no) => cv.toBlob(q => q ? ok(q) : no(Error('blob')), 'image/png'));
}
function cloudEnter() {
  sheet(`<h2>${$t`輸入救援碼`}</h2><form id="cq"><label class="f">${$t`28 個字，有沒有橫線都可以`}<textarea id="cv" rows="2" maxlength="60" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"></textarea></label><p class="err" role="alert"></p><button class="cta">${$t`找我的帳`}</button><button type="button" class="cta lite" id="cl">${$t`返回`}</button></form>`, { init(b) {
    const err = t => b.querySelector('.err').textContent = t; $('#cl').onclick = cloudSheet; $('#cv').oninput = () => err(''); $('#cv').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#cq').requestSubmit(); } };
    $('#cq').onsubmit = async e => { e.preventDefault(); const code = await Cloud.read($('#cv').value); if (!code) return err($t`這組碼不對，看看有沒有打錯。`); cloudPick(code, b.querySelector('.cta'), err); }; } });
}
// 選一份。用救援碼拿回來的，之後就接著用這組碼自動備份
async function cloudPick(code, btn, err = toast) {
  const txt = btn.querySelector('.st') ? null : btn.textContent; btn.disabled = true; if (txt) btn.textContent = $t`正在找…`; let L; try { L = await Cloud.list(code); if (!L.length) throw 404; } catch (e) { btn.disabled = false; if (txt) btn.textContent = txt; return err(cloudBad(e)); } if (!btn.isConnected || stage !== 'sheet') return;
  sheet(`<h2>${$t`要拿回哪一份？`}<em>${$t`選了還會再問一次才換。`}</em></h2><div id="cz">${L.map(q => `<button type="button" class="row" data-v="${+q.v}"><div><b>${cloudWhen(q.at)}</b><small>${q.w ? [$t`${+q.n} 筆`, /^\d{4}-\d\d-\d\d$/.test(q.d) ? $t`最後一筆 ${md(q.d)}` : '', q.w === 'app' ? 'iPhone App' : $t`網頁版`].filter(Boolean).join(DOT) : ''}</small></div>${I.next}</button>`).join('')}</div>`, { init(b) {
    $('#sheet').classList.add('tall'); b.querySelectorAll('[data-v]').forEach(q => q.onclick = async () => { b.querySelectorAll('[data-v]').forEach(z => z.disabled = true); let t; try { t = await Cloud.get(code, q.dataset.v); } catch (e) { b.querySelectorAll('[data-v]').forEach(z => z.disabled = false); return toast(cloudBad(e)); }
      if (q.isConnected && stage === 'sheet') restore(new File([t], 'mochi.json', { type: 'application/json' }), () => { if (Cloud.code !== code || !Cloud.on) Cloud.start(code); }); }); } });
}
setInterval(() => { if (!document.hidden) Cloud.put(); }, 15e3); setTimeout(() => Cloud.put(), 4e3); document.addEventListener('visibilitychange', () => { if (document.hidden) Cloud.put(true); }); addEventListener('online', () => Cloud.put(true));
