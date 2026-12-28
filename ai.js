/* ---------- 聊天的 AI：規則聽不懂的那句話才拿去問。伺服器的程式在 ../mochi-sync/ai.py，鑰匙在那邊，這裡只有通行碼 ----------
   送出去的只有：這句話、前幾句對話、幾個加總好的數字、類別和項目的名稱。單筆紀錄不送。
   數字都是這裡算的：AI 要提到金額只能寫代號 {out_now}，由 fill() 換成真的數字；自己編的數字一律不採用。AI 整理的帳要按確認才會記。
   localStorage 的 mochi-ai：on 開著嗎、code 通行碼 */
const AI = (() => {
  const AT = 'https://sync.oldhunterzhangsan.com/v1/ai', KEY = 'mochi-ai'; let c = {}; try { c = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const keep = o => { c = o; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} }, H = []; // H：前幾句對話，只留在記憶體
  const read = s => { const t = String(s).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return t.length === 10 ? t : ''; };
  // 成功回傳內容；不成功丟代號：code 通行碼不對、wait 太快、day 今天用完、key / money / off 伺服器那邊要處理、busy 這次沒答好、net 沒網路
  async function call(o, code = c.code) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 24e3); let r, b;
    try { r = await fetch(AT, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + code }, body: JSON.stringify(o) }); b = await r.json(); } catch { throw r ? 'busy' : 'net'; } finally { clearTimeout(t); } if (r.ok) return b; throw b?.err || 'busy'; }
  // 給 AI 看的數字，全部是加總
  function facts() {
    const m = today().slice(0, 7), l = addMonths(m, -1), $ = v => money(fix(v, st().cur)), F = [], put = (k, n, v) => F.push({ k, n, v: String(v) }), h = Stat.health(m), g = budget(), p = Stat.plan(), f = Stat.forecast(m), q = Stat.coming(), I = Store.idle();
    put('out_now', 'spent this month so far', $(h.out)); put('in_now', 'income this month so far', $(h.inc)); put('out_last', 'spent last month, whole month', $(Stat.out(l))); put('out_last_same', 'spent last month up to the same day', $(Stat.prevOut(m))); if (h.save !== null) put('save_rate', 'saving rate this month', Math.round(h.save) + '%');
    put('fixed_now', 'fixed costs this month (rent, bills, subscriptions)', $(h.fx)); put('balance', 'money available now', $(Store.spendable())); if (f) put('out_guess', 'estimated spending by month end', $(f.out)); if (p) put('per_day', 'can still spend today', $(Math.max(0, p.now)));
    if (g) { put('budget', 'monthly budget', $(g.b)); put(g.left < 0 ? 'budget_over' : 'budget_left', g.left < 0 ? 'over budget by' : 'budget left', $(Math.abs(g.left))); } put('due_30', 'known payments in the next 30 days', $(q.out)); put('subs', 'subscriptions per month', $(Store.subNow())); if (I.length) put('subs_idle', `${I.length} unused subscriptions cost per month`, $(Store.sumMon(I)));
    const now = k => Stat.add(Stat.tx(m, x => x.amt < 0 && x.cat === k)), was = k => Stat.add(Stat.tx(l, x => x.amt < 0 && x.cat === k)); for (const k of Object.keys(CATS)) { if (k === 'income') continue; const a = now(k), b = was(k); if (a) put(k + '_now', CATS[k].n + ', this month', $(a)); if (b) put(k + '_last', CATS[k].n + ', last month', $(b)); }
    const N = {}; for (const x of Stat.tx(m, x => x.amt < 0)) { const k = itemOf(x).k; (N[k] ||= [0, 0])[0] -= x.amt; N[k][1]++; } Object.entries(N).filter(([k]) => !CATS[k]).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).forEach(([k, [v, n]], i) => put('top' + (i + 1), `${ITEMS[k].n}, ${n} times this month`, $(v))); return F.slice(0, 40);
  }
  // 代號換成真的數字。編了金額、百分比，或用了沒有的代號，就整句不用
  function fill(say, F, raw) {
    const s = String(say || '').replace(/\*\*|^#+ /gm, '').trim(), own = Brain.nx(raw).replace(/,/g, ''), M = new Map(F.map(f => [f.k, f.v])), bare = Brain.nx(s.replace(/\{[^}]*\}/g, ' ')).replace(/(\d)[,.](?=\d{3}(?!\d))/g, '$1');
    if (!s || [...s.matchAll(/\{([^}]*)\}/g)].some(q => !M.has(q[1])) || /[一二兩三四五六七八九十][百千萬万]/.test(bare) && !/[百千萬万]/.test(own)) return ''; for (const q of bare.matchAll(/([$€£¥₩￥]\s*)?(\d+(?:\.\d+)?)(\s*%)?/g)) if ((q[1] || q[3] || q[2].length > 2) && !own.includes(q[2]) && q[2] !== today().slice(0, 4)) return ''; return s.replace(/\{([^}]*)\}/g, (_, k) => M.get(k));
  }
  // AI 給的帳：每一欄都檢查，項目不認得就放「其他」，日期怪怪的就用今天
  const tidy = L => L.map(t => { const amt = +t.amount, inc = t.way === 'in', cur = CUR[t.cur] ? t.cur : st().cur, own = Object.hasOwn(ITEMS, t.item) && ITEMS[t.item], k = own && (own.cat === 'income') === inc ? t.item : inc ? 'income' : 'other', date = /^\d{4}-\d\d-\d\d$/.test(t.date) && !isNaN(new Date(t.date + 'T12:00')) && ymd(new Date(t.date + 'T12:00')) === t.date && t.date <= today() && dayDiff(t.date, today()) < 800 ? t.date : today(), note = String(t.note || '').replace(/\s+/g, ' ').trim().slice(0, 40); return amt > 0 && amt < 1e12 && { amt: fix(amt, cur), cat: ITEMS[k].cat, item: k, cur, date, note: note === ITEMS[k].n ? '' : note }; }).filter(q => q && q.amt > 0);
  const what = k => Object.hasOwn(CATS, k) && k !== 'other' ? { cat: k } : Object.hasOwn(ITEMS, k) ? { item: k } : null;
  function query(l, raw) { const P = /^(?:[dw][0-2]|m\d{1,2}|y[0-2]|[DWM][1-9]\d{0,2}|all)$/.test(l?.period) && Brain.period(l.period), T = what(l?.item); return P && /^(?:sum|rank|cnt|avg|big|last|list|why|cmp|day|trend|fore|left)$/.test(l.kind) ? { kind: l.kind, P: l.kind === 'fore' ? Brain.period('m0') : P, P2: null, T: ['fore', 'left'].includes(l.kind) ? null : T, T2: null, earn: T?.cat === 'income' || !!T?.item && ITEMS[T.item].cat === 'income', left: '', unit: '', rest: raw, given: { kind: true, P: true, T: !!T } } : null; }
  // 要不要問：規則完全聽不懂，或是一句話裡有好幾件事（規則只會抓到其中一件）
  const long = raw => { const t = raw.trim(), P = t.split(/[，,。.；;！!？?、\n]+(?!\d)/).filter(p => cjkText(p) ? p.replace(/\s/g, '').length > 2 : p.trim().split(/\s+/).length > 1); return P.length > 1 || (cjkText(t) ? t.replace(/\s/g, '').length > (LANG === 'ja' || LANG === 'ko' ? 34 : 24) : t.split(/\s+/).length > 16); };
  const mull = /是不是|會不會|該不該|怎麼辦|覺得|建議|should i\b|am i\b|too (?:much|often)|advice|べき|すぎ(?:かな|てる|だよ?ね)|너무 (?:자주|많이)|어떡|어떻게 (?:하면|해야)|demasiad|debería/i; // 想聽意見，不是只要一個數字
  const want = (raw, r) => { const k = r.do === 'reply' && r.o.intent; return k === 'help' || k === 'log' && !(r.o.amt > 0) || !!live && r.do === 'amend' || r.do === 'many' && r.O.some(o => /\d/.test(o.note || '') || (o.note || '').length > (cjkText(o.note || '') ? 12 : 36)) || (r.do === 'answer' || ['log', 'sum', 'where', 'insight', 'cuts', 'save', 'balance'].includes(k)) && (long(raw) || r.do === 'answer' && mull.test(Brain.nx(raw))); };
  let live = null; // 還沒按確認的那張卡
  return { get on() { return !!c.on && !!c.code; }, get live() { return live; }, set live(v) { live = v; }, read, want, long, facts, fill, tidy, query, H,
    async start(code) { await call({ ping: 1 }, code); keep({ on: 1, code }); }, stop() { keep({ ...c, on: 0 }); H.length = 0; live = null; }, hear(q) { if (this.on) { H.push({ q: q.slice(0, 200), a: '' }); if (H.length > 4) H.shift(); } },
    async ask(raw) { const F = facts(), o = await call({ q: raw.slice(0, 400), lang: LANG, today: today(), weekday: new Date(today() + 'T12:00').toLocaleDateString('en', { weekday: 'long' }), cur: st().cur, hist: H.slice(0, -1), facts: F, cats: Object.keys(CATS).map(k => ({ k, n: CATS[k].n })), items: Object.values(ITEMS).map(i => ({ k: i.k, n: i.n, ...(i.cat === 'income' ? { i: 1 } : {}) })) }); return { ...o, F }; } };
})();
const aiBad = e => e === 'code' ? $t`AI 通行碼不對，到設定裡重新輸入。` : e === 'wait' ? $t`問得太快了，等一下再試。` : e === 'day' ? $t`今天的 AI 用完了，明天再問。` : e === 'money' ? $t`Gemini 的額度用完了，要到 Google 那邊加值。` : e === 'key' || e === 'off' ? $t`伺服器上的 AI 還沒準備好。` : e === 'net' ? $t`連不上 AI，先用平常的方式回答。` : $t`AI 這次沒答好，先用平常的方式回答。`;
// 正在等確認時，回「對」「好」就記下來，「不要」就算了。這裡只寫繁體，簡體先用 Brain.nx 轉過來再比（規則裡寫簡體字會讓轉換表漏字）
const AI_YES = /^(?:對啊?|好的?|可以|嗯+|是的?|沒錯|確認|記下來|記吧|ok|okay|yes|yep|yeah|sure|right|correct|はい|うん|いいよ|お願い(?:します)?|ok(?:です)?|네|예|응|좋아요?|맞아요?|sí|si|vale|claro|correcto|dale)[\s!！。.~～]*$/i, AI_NO = /^(?:不用了?|不要了?|不是|不對|取消|算了|no|nope|cancel|いいえ|いらない|キャンセル|やめ(?:る|て)|아니요?|아뇨|취소|cancelar)[\s!！。.~～]*$/i;
async function aiBot(t) { const e = await bot(airy(t)); e.classList.add('ai'); return e; }
// 回傳 true：已經回答了。false：照平常的規則回答
async function aiTalk(raw) {
  log.classList.add('go'); const d = add(el('div', 'bot typing', '<i></i><i></i><i></i>')), me = AI.H.at(-1); Mascot.look(-.25, -.2); let o; try { o = await AI.ask(raw); } catch (e) { toast(aiBad(e)); return false; } finally { d.remove(); Mascot.look(0, 0); } if (!AI.on) return false;
  if (o.do === 'look') { const q = AI.query(o.look, raw); if (!q) return false; await answer(q); return true; }
  if (o.do === 'log') { const L = AI.tidy(o.tx); if (!L.length) return false; if (me) me.a = `[waiting for the user to confirm] ${L.map(x => `${x.item} ${x.amt} ${x.cur} ${x.date} ${x.note}`).join('; ')}`; await aiBot($t`我這樣記對嗎？`); aiCard(L, raw, me); return true; }
  const t = AI.fill(o.say, o.F, raw); if (!t) return false; if (me) me.a = t.slice(0, 300); await aiBot(t); chips(/\{/.test(o.say) ? [$t`錢都花去哪了？`, $t`今天還能花多少？`] : []); return true; // 沒提到數字的（像在訴苦），就不要接著推銷查帳
}
function aiCard(L, raw, me) {
  AI.live?.off(); const c = add(el('div', 'card aic', `${L.map((x, i) => `<button type="button" class="row" data-i="${i}" aria-pressed="true" ${L.length > 1 ? '' : 'disabled'}>${tile(x.item)}<div><b>${esc(ITEMS[x.item].n)}${x.note ? ` <i>${esc(x.note)}</i>` : ''}</b><small>${dayName(x.date)}${DOT}${CATS[x.cat].n}</small></div><strong style="${x.cat === 'income' ? 'color:var(--green)' : ''}">${x.cat === 'income' ? '+' : '−'}${money(x.amt, x.cur)}</strong>${L.length > 1 ? '<u></u>' : ''}</button>`).join('')}<div class="two"><button type="button" class="cta lite">${$t`不用記`}</button><button type="button" class="cta"></button></div>`)), [no, yes] = c.querySelectorAll('.cta'), R = [...c.querySelectorAll('.row')], on = () => L.filter((_, i) => R[i].ariaPressed === 'true');
  const up = () => { const n = on().length; yes.textContent = n > 1 ? $t`記下這 ${n} 筆` : $t`記下來`; yes.disabled = !n; }; R.forEach(r => r.onclick = () => { r.ariaPressed = r.ariaPressed !== 'true'; up(); }); up(); chips([]);
  const off = () => { c.classList.add('off'); c.querySelectorAll('button').forEach(b => b.disabled = true); if (AI.live === me_) AI.live = null; }, me_ = AI.live = { off, async yes() { const X = on(); if (!X.length || c.classList.contains('off')) return; off(); c.remove(); if (me) me.a = me.a.replace(/^\[.*?\]/, '[saved]'); await logMany(X.map(x => ({ ...x, raw: X.length > 1 ? '' : raw }))); }, async no() { if (c.classList.contains('off')) return; off(); if (me) me.a = me.a.replace(/^\[.*?\]/, '[user said no, not saved]'); await bot($t`好，這次不記。`); chips(MORE.slice(0, 2)); } };
  yes.onclick = () => { queue = queue.then(me_.yes); }; no.onclick = () => { queue = queue.then(me_.no); };
}
/* ---------- 設定：先說清楚會送出什麼，輸入通行碼才打開 ---------- */
function aiSheet() {
  const row = (k, a, b) => `<div class="row">${setIc(k)}<div><b>${a}</b><small>${b}</small></div></div>`, what = row('ai', $t`聽不懂的才問 AI`, $t`簡單的記帳和查帳照舊，不用連網`) + row('exp', $t`只送出需要的`, $t`那句話、前幾句對話、花費的總數、類別和項目的名稱。單筆紀錄不會送`) + row('lock', $t`經過伺服器交給 Google Gemini`, $t`我們不保存。Google 不拿去訓練，可能短暫留存來防止濫用`) + row('csv', $t`記帳一定先問你`, $t`按了才會記，加總都由麻糬自己算`);
  if (AI.on) return sheet(`<h2>${$t`AI 幫忙聽懂`}</h2><div class="cdw">${what}</div><div class="sg">${setGo('lock', 'ak', $t`換通行碼`)}${setGo('hide', 'ax', $t`關掉 AI`)}</div>`, { face: 'happy', init() { setBack(); $('#ax').onclick = () => { AI.stop(); aiSheet(); toast($t`AI 關掉了`); }; $('#ak').onclick = () => { AI.stop(); aiSheet(); }; } });
  sheet(`<h2>${$t`AI 幫忙聽懂`}<em>${$t`說得亂一點也沒關係。`}</em></h2><div class="cdw">${what}</div><form id="aq"><label class="f">${$t`AI 通行碼`}<input id="av" maxlength="20" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><p class="err" role="alert"></p><button class="cta">${$t`打開 AI`}</button></form>`, { init(b) { setBack();
    const err = t => b.querySelector('.err').textContent = t, q = b.querySelector('.cta'); $('#av').oninput = () => err(''); $('#aq').onsubmit = async e => { e.preventDefault(); const code = AI.read($('#av').value); if (!code) return err($t`通行碼是 10 個字，看看有沒有打錯。`); q.disabled = true; q.textContent = $t`正在確認…`;
      try { await AI.start(code); } catch (x) { q.disabled = false; q.textContent = $t`打開 AI`; return err(x === 'code' ? $t`這組通行碼不對，看看有沒有打錯。` : x === 'net' ? $t`連不上，等有網路再試一次。` : aiBad(x)); } if (stage === 'sheet' && q.isConnected) aiSheet(); Mascot.setFace('happy', 1800); toast($t`AI 打開了`); }; } });
}
