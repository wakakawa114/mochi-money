// 分享成圖片：一天、一週、一個月、一年。圖在手機裡用 canvas 畫好，交給系統的分享選單，不經過伺服器
let shP = 'd', shD = '', shHide = false, shOwn = false; // 哪種期間、期間裡的某一天、要不要藏金額
const SHW = 1080, SHF = 24; // 圖的寬度；字最小多大
const Shot = {
  range(k, d) { if (k === 'd') return [d, d]; if (k === 'm') return [d.slice(0, 7) + '-01', endDay(d.slice(0, 7))]; if (k === 'y') return [d.slice(0, 4) + '-01-01', d.slice(0, 4) + '-12-31']; const a = dayAdd(d, -new Date(d + 'T12:00').getDay()); return [a, dayAdd(a, 6)]; }, // 一週從星期日開始，和日曆一樣
  step(k, d, n) { return k === 'd' ? dayAdd(d, n) : k === 'w' ? dayAdd(d, n * 7) : addMonths(d.slice(0, 7), k === 'y' ? n * 12 : n) + '-01'; },
  title(k, d) { const [a, b] = Shot.range(k, d), y = a.slice(0, 4) === today().slice(0, 4); if (k === 'm') return ymName(d); if (k === 'y') return yName(d.slice(0, 4)); if (k === 'w') return a.slice(0, 4) === b.slice(0, 4) && y ? `${md(a)} – ${md(b)}` : `${fullDate(a)} – ${fullDate(b)}`;
    return dayTitle(d, y); },
  // 圖上要用的數字
  data(k, d) {
    const [from, to] = Shot.range(k, d), c = st().cur, L = st().tx.filter(x => x.date >= from && x.date <= to && x.date <= today()), sum = f => Stat.add(L.filter(f)), out = sum(x => x.amt < 0), inc = sum(x => x.amt > 0), N = {}; for (const x of L) if (x.amt < 0) N[x.cat] = (N[x.cat] || 0) - x.amt;
    const top = Object.entries(N).sort((a, b) => b[1] - a[1]).map(([q, v]) => ({ k: q, n: CATS[q].n, c: ITEMS[q].c, v: fix(v, c), pct: v / out * 100 })), at = q => ({ out: Stat.add(L.filter(x => x.amt < 0 && x.date.startsWith(q))), inc: Stat.add(L.filter(x => x.amt > 0 && x.date.startsWith(q))) });
    const bars = k === 'w' ? Array.from({ length: 7 }, (_, i) => { const q = dayAdd(from, i); return { n: WEEKSHORT[i], off: q > today(), ...at(q) }; }) : k === 'y' ? Array.from({ length: 12 }, (_, i) => { const q = `${from.slice(0, 4)}-${pad(i + 1)}`; return { n: ZH || LANG === 'ja' || LANG === 'ko' ? String(i + 1) : dtf({ month: 'narrow' }, new Date(2026, i, 15)), off: q > today().slice(0, 7), ...at(q) }; }) : [];
    return { k, d, from, to, L, out, inc, left: fix(inc - out, c), top, bars };
  },
};
/* ---------- 麻糬的吐槽 ---------- */
// 記一筆：看金額大小，用台幣的感覺分級，別的貨幣先換算。看醫生、還款、房租、保險這些該花的不吐槽，只打氣
const JAB = {
  s: [$t`這點小錢，我假裝沒看到。`, $t`省到我都想幫你鼓掌。`, $t`錢包說它沒感覺。`, $t`這點錢還傷不了你，放心揮霍。`, $t`小錢不算錢，是你說的，不是我。`],
  m: [$t`嗯，正常發揮。`, $t`還行，錢包還沒醒。`, $t`記下來了，我都看在眼裡。`, $t`不多，但加起來會嚇死你。`, $t`你管這個叫「隨便花花」？`, $t`積少成多，說的是花掉的錢。`],
  l: [$t`錢包抖了一下。`, $t`有風聲，是錢飛走的聲音。`, $t`這筆有點份量喔。`, $t`說好的省錢呢？我記性很好喔。`, $t`錢包剛瘦了一圈，你沒發現嗎？`, $t`你的自制力今天請假了吧。`],
  x: [$t`等等，你認真的嗎？`, $t`錢包說它需要一個擁抱。`, $t`我要坐下來緩一緩。`, $t`你花錢的手速，拿去賺錢多好。`, $t`想要和需要，你又搞混了？`, $t`這筆夠我笑你一個禮拜。`],
  h: [$t`我好像聽到存款在哭。`, $t`這筆有幾個零，我數了兩次。`, $t`錢包已經下班了。`, $t`刷的時候很帥，看帳單的時候別哭。`, $t`你的存款看到這筆，連夜搬走了。`, $t`理智線斷掉的聲音，我聽到了。`],
  g: [$t`我先躺平，你慢慢解釋。`, $t`這不是花錢，是放生。`, $t`存款剛剛跟我道別了。`, $t`你是在花錢，還是在跟錢分手？`, $t`存款走得很安詳。`, $t`我建議你先坐下，再看餘額。`],
  ok: [$t`該花的還是要花，沒關係。`, $t`這筆不吐槽，辛苦了。`],
  inc: [$t`錢回家了，歡迎歡迎！`, $t`先別急著花，讓我抱一下。`, $t`進來容易，留住才難，我看好戲。`],
};
// 針對買的東西，跟上面的混著說
const NAG = {}; for (const [k, ...L] of [
  ['coffee', $t`咖啡提的是神，不是存款。`, $t`沒有咖啡你撐不住，有咖啡錢包撐不住。`],
  ['drink', $t`水是免費的，我只是提一下。`, $t`你喝的不是飲料，是存款。`],
  ['snack', $t`嘴巴很開心，錢包沒被問過意見。`, $t`你說只吃一口，帳單不信。`],
  ['lunch dinner', $t`吃得很飽，換錢包餓了。`, $t`家裡的鍋子說，它想你了。`],
  ['taxi', $t`你趕的是時間，跑掉的是錢。`, $t`早十分鐘出門，就能省下這筆。`],
  ['clothes shoes', $t`衣櫃說它快關不起來了。`, $t`上次買的，吊牌拆了嗎？`],
  ['ship', $t`寄這一趟的錢，夠你自己送過去了。`, $t`東西坐車去玩，車票是你出的。`],
  ['parcel', $t`快遞員比你朋友還常見到你。`, $t`放進購物車，不等於一定要買喔。`],
  ['gadget', $t`舊的那個還能用，它剛剛跟我說的。`, $t`新的過三天，也會變成舊的。`],
  ['beauty', $t`上一瓶用完了嗎？我只是問問。`, $t`會發光的是你，變暗的是存款。`],
  ['game', $t`遊戲裡變強了，現實裡變窮了。`, $t`角色升級了，存款降級了。`],
  ['fun movie sing party ticket', $t`快樂是真的，帳單也是真的。`, $t`玩得開心嗎？錢包沒有。`],
  ['travel', $t`你會回來，錢不會。`, $t`存款也去旅行了，單程票。`],
  ['sub', $t`每個月都付，上次打開是什麼時候？`],
]) for (const i of k.split(' ')) NAG[i] = L;
const jabKind = (item, amt) => { if (amt > 0) return 'inc'; const i = ITEMS[item]; if (!i || ['health', 'debt'].includes(i.cat) || FIXED.includes(i.k)) return 'ok'; const v = Rates.conv(-amt, st().cur, 'TWD'); return v < 50 ? 's' : v < 250 ? 'm' : v < 1000 ? 'l' : v < 5000 ? 'x' : v < 30000 ? 'h' : 'g'; };
let jabWas = ''; const jabLine = (item, amt) => { const k = jabKind(item, amt), own = k !== 'ok' && k !== 'inc' && NAG[item], L = (own && Math.random() < .5 ? own : JAB[k]).filter(q => q !== jabWas); if (!L.length) L.push(...JAB[k]); return jabWas = L[Math.floor(Math.random() * L.length)]; };
// 一段時間：跟自己平常比（一天一週跟前 30 天的平均，一個月跟前幾個月的同一天，一年跟去年的同一天）；記得還不夠久就看一天平均花多少
const ROAST = {
  inc: [$t`只進不出，最愛你了。`, $t`錢包胖了，我也想胖。`],
  low: [$t`花這麼少，是忍住了還是忘了記？`, $t`省成這樣，我有點不習慣。`, $t`錢包在放假。`, $t`這真的是你的帳嗎？我不信。`, $t`省成這樣，是錢包先投降了吧。`],
  less: [$t`比平常省，值得摸摸頭。`, $t`有進步，我差點認不出你。`, $t`錢包偷偷鬆了一口氣。`, $t`居然有自制力，你是誰？`, $t`先別得意，我會一直盯著你。`],
  same: [$t`跟平常差不多，穩穩地花掉。`, $t`一如往常，錢包都背起來了。`, $t`不多不少，剛好讓我念一句。`, $t`花錢的實力很穩定，可惜不是存錢。`, $t`老樣子，錢包都看膩了。`],
  over: [p => $t`比平常多了 ${p}%，錢包想靜一靜。`, () => $t`手有點滑喔，我都看到了。`, p => $t`多花了 ${p}%，我先不說話。`, p => $t`多花 ${p}%，你的計畫是裝飾品吧。`, () => $t`說要省錢的那個人，請出來面對。`],
  far: [(p, x) => $t`是平常的 ${x} 倍，你跟錢有仇嗎？`, () => $t`錢走得比我滾得還快。`, (p, x) => $t`平常的 ${x} 倍！我眼睛都睜大了。`, (p, x) => $t`平常的 ${x} 倍，你是在花錢還是在倒水？`, () => $t`你的自制力去哪了？我幫你報失蹤。`],
  minus: [$t`花的比賺的多，我不敢看了。`, $t`這樣下去，換我去打工了。`, $t`賺錢像烏龜，花錢像火箭。`, $t`你負責花，那誰負責賺？`],
  fixed: [$t`碰上大帳單，哭一下就好。`, $t`都是該付的，這次不怪你。`],
  a0: [$t`花得很收斂，我差點沒發現。`, $t`錢包說它很輕鬆。`, $t`花這麼少？我連吐槽都沒東西講。`], a1: [$t`不多不少，剛好讓我念一句。`, $t`錢包有在動，我有在看。`, $t`不算誇張，但我會記在心裡。`], a2: [$t`錢走得比我滾得還快。`, $t`手有點滑喔，我都看到了。`, $t`你的錢包說，它想申請離職。`], a3: [$t`我先假裝不認識你。`, $t`錢包已經下班了。`, $t`看到數字，我把眼睛閉起來了。`],
};
const roastFace = { inc: 'love', low: 'smug', less: 'wink', a0: 'happy', same: 'meh', a1: 'meh', over: 'mad', a2: 'meh', far: 'wow', minus: 'cry', a3: 'cry', fixed: 'sad' }, jabFace = { inc: 'love', m: 'smug', l: 'meh', x: 'wow', h: 'mad', g: 'cry' };
function roast(o, turn = 0) {
  const t = today(), end = o.to > t ? t : o.to, n = dayDiff(o.from, end) + 1, plain = Stat.add(o.L.filter(x => x.amt < 0 && !Stat.fixed(x))), fx = o.out - plain; let k, r = null;
  if (o.k === 'd' || o.k === 'w') { const a = [dayAdd(o.from, -30), Stat.start()].sort()[1], m = dayDiff(a, o.from); if (m >= Stat.WEEK) { const u = Stat.add(st().tx.filter(x => x.amt < 0 && x.date >= a && x.date < o.from && !Stat.fixed(x))) / m; if (u > 0) r = plain / (u * n); } }
  else if (o.k === 'm') { const p = o.from.slice(0, 7), L = Stat.past(p, 3).filter(Stat.whole), cut = Stat.now(p) ? t.slice(7) : '~', u = L.length ? L.reduce((a, q) => a + Stat.add(st().tx.filter(x => x.amt < 0 && x.date.startsWith(q) && x.date <= q + cut)), 0) / L.length : 0; if (u > 0) r = o.out / u; }
  else { const p = o.from.slice(0, 4); if (Stat.start() <= `${p - 1}-01-07`) { const u = Stat.prevOut(p); if (u > 0) r = o.out / u; } }
  if (!o.out) k = o.inc ? 'inc' : 'low'; else if ('my'.includes(o.k) && o.inc > 0 && o.left < 0) k = 'minus'; else if ('dw'.includes(o.k) && fx > plain * 1.5) k = 'fixed';
  else if (r !== null) k = r < .5 ? 'low' : r < .85 ? 'less' : r <= 1.2 ? 'same' : r < 2 ? 'over' : 'far'; else { const v = Rates.conv(o.out / n, st().cur, 'TWD'); k = v < 200 ? 'a0' : v < 1000 ? 'a1' : v < 4000 ? 'a2' : 'a3'; }
  const L = ROAST[k], q = L[((+o.from.slice(8) + o.L.length + turn) % L.length + L.length) % L.length]; return { k, face: roastFace[k] || 'normal', say: typeof q === 'function' ? q(Math.round((r - 1) * 100), r >= 10 ? Math.round(r) : +r.toFixed(1)) : q };
}

// 圖片只載一次。線條圖（SVGA）先變成圖片，顆粒在這裡沒有，省略不影響
const shImg = {}, shLoad = u => shImg[u] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete shImg[u]; no(Error(u)); }; i.src = u; });
const shArt = async k => { k = ITEMS[k]?.i || k; if (SVGA[k]) { const i = await shLoad('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 60 60">${SVGA[k].replace(/<[a-z]+ [^>]*url\(#grain\)[^>]*\/>/g, '')}</svg>`)); return [i, 0, 0, i.width, i.height]; } const i = await shLoad('art.webp'), w = i.width / 15, n = Math.max(0, SHEET.indexOf(k)); return [i, n % 15 * w, Math.floor(n / 15) * w, w, w]; };
const shMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');

async function drawShot(o, hide, talk = roast(o)) {
  const big6 = new Set([...o.L].sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt)).slice(0, 6)), rows = o.k === 'd' ? o.L.filter(x => big6.has(x)).reverse() : o.top.slice(0, 4), more = o.k === 'd' ? o.L.length - rows.length : 0, icons = o.k === 'd' ? rows.map(x => itemOf(x).k) : rows.map(g => g.k);
  const [sky, grain, logo, ...pics] = await Promise.all([shLoad(`sky-${skyNow()}.webp`), shLoad('grain.webp'), shLoad('icon-512.png'), ...icons.map(shArt)]);
  const INK = '#2d3860', MUTE = '#565e84', PAPER = '#fffaf5', cv = document.createElement('canvas'), g = cv.getContext('2d'), font = getComputedStyle(document.body).fontFamily, M = 56, IX = M + 44, IW = SHW - IX * 2;
  // 日曆有幾列、卡片多高，先算好才知道圖多長
  const lead = new Date(o.from + 'T12:00').getDay(), weeks = o.k === 'm' ? Math.ceil((lead + +o.to.slice(8)) / 7) : 0, chartH = o.k === 'm' ? 62 + weeks * 80 : o.k === 'd' ? 0 : 380, rowH = o.k === 'd' ? 104 : 116, listH = rows.length * rowH + (more ? 56 : 0), top = 846, cardH = 40 + chartH + (chartH && rows.length ? 34 : 0) + listH + 28;
  cv.width = SHW; cv.height = top + cardH + 136;
  const text = (t, x, y, size, { w = 600, c = INK, a = 'left', max = 0 } = {}) => { const set = () => g.font = `${w} ${size}px ${font}`; g.textAlign = a; g.fillStyle = c; set(); while (max && g.measureText(t).width > max && size > SHF) { size -= 2; set(); } if (max && g.measureText(t).width > max) { let q = [...t]; while (q.length > 1 && g.measureText(q.join('') + '…').width > max) q.pop(); t = q.join('').trimEnd() + '…'; } g.fillText(t, x, y); return g.measureText(t).width; };
  const box = (x, y, w, h, r, c) => { g.beginPath(); r = Math.max(0, Math.min(r, w / 2, h / 2)); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = c; g.fill(); };
  const dust = g.createPattern(grain, 'repeat'), slabs = (x, y, w, h, r, c) => { box(x, y, w, h, r, c); if (dust) { g.fillStyle = dust; g.fill(); } };
  g.fillStyle = PAPER; g.fillRect(0, 0, SHW, cv.height); { const h = sky.height * SHW / sky.width; g.fillStyle = SKIES[skyNow()][1]; g.fillRect(0, 0, SHW, 60); g.drawImage(sky, 0, -76, SHW, h); }
  text(Shot.title(o.k, o.d), SHW / 2, 104, 50, { w: 680, a: 'center', max: SHW - M * 2 });
  { g.save(); g.translate(SHW / 2, 602); g.scale(1, .1); const r = g.createRadialGradient(0, 0, 0, 0, 0, 200); r.addColorStop(0, '#33406b47'); r.addColorStop(1, '#33406b00'); g.fillStyle = r; g.fillRect(-200, -200, 400, 400); g.restore(); }
  { const tall = Mascot.tall(), S = tall ? 424 : 540, cy = 588 - S * .285, me = Mascot.photo(S, talk.face); if (me) g.drawImage(me, (SHW - S) / 2, cy - S / 2, S, S);
    // 頭上的泡泡：一行放不下就分成兩行
    let s = 36, L = [talk.say]; g.font = `620 ${s}px ${font}`; const wide = q => g.measureText(q).width, room = 860; if (wide(talk.say) > room) { const A = ZH || LANG === 'ja' ? [...talk.say] : talk.say.match(/\S+\s*/g); let best = null; for (let i = 1; i < A.length; i++) { if (/^[，。、！？…%倍]/.test(A[i])) continue; const q = [A.slice(0, i).join('').trim(), A.slice(i).join('').trim()], w = Math.max(...q.map(wide)) - (/[，。、,.?？!！]$/.test(q[0]) ? 80 : 0); if (!best || w < best[0]) best = [w, q]; } L = best[1]; if (L.length > 1) s = 32; g.font = `620 ${s}px ${font}`; }
    const w = Math.max(...L.map(wide)) + 72, lh = s * 1.32, h = L.length * lh + 36, y0 = 152, x0 = (SHW - w) / 2; g.save(); g.shadowColor = '#33406b24'; g.shadowBlur = 28; g.shadowOffsetY = 8; box(x0, y0, w, h, 38, '#fff'); g.restore(); for (const [dx, dy, r] of [[52, 16, 11], [70, 38, 6]]) { g.beginPath(); g.arc(SHW / 2 + dx + (tall ? 40 : 0), y0 + h + dy, r, 0, 7); g.fillStyle = '#fff'; g.fill(); }
    L.forEach((q, i) => text(q, SHW / 2, y0 + 18 + lh * (i + .5) + s * .36, s, { a: 'center', w: 620 })); }
  // 支出、收入、留下。沒有收入、或收入不夠花時（一天一週很常見），改寫筆數，不寫「留下 −」
  const n = o.L.length, earn = !o.out && o.inc > 0; text(hide ? $t`記了` : earn ? $t`收入` : $t`支出`, SHW / 2, 672, 34, { a: 'center' }); text(hide ? $t`${n} 筆` : cash(earn ? o.inc : o.out), SHW / 2, 772, 100, { w: 680, a: 'center', max: SHW - M * 2 });
  if (!hide && (!o.inc || earn)) text($t`${n} 筆`, SHW / 2, 824, 32, { a: 'center', w: 540, c: MUTE });
  else if (!hide) { const P = [[$t`收入`, cash(o.inc)], o.left < 0 ? ['', $t`${n} 筆`] : [$t`留下`, cash(o.left)]]; let s = 32; const W = () => P.map(([a, b]) => { g.font = `540 ${s}px ${font}`; const x = g.measureText(a).width; g.font = `660 ${s}px ${font}`; return [x && x + 12, (x && x + 12) + g.measureText(b).width]; }); let q = W(); while (q[0][1] + q[1][1] + 64 > SHW - M * 2 && s > SHF) { s -= 1; q = W(); }
    let x = (SHW - q[0][1] - q[1][1] - 64) / 2; P.forEach(([a, b], i) => { text(a, x, 824, s, { w: 540, c: MUTE }); text(b, x + q[i][0], 824, s, { w: 660 }); x += q[i][1] + 32; if (!i) { g.fillStyle = '#33406b40'; g.fillRect(x - 1, 800, 2, 28); x += 32; } }); }
  // 白色卡片
  g.save(); g.shadowColor = '#33406b1f'; g.shadowBlur = 40; g.shadowOffsetY = 12; box(M, top + 8, SHW - M * 2, cardH, 48, '#fff'); g.restore(); let y = top + 48;
  if (o.k === 'm') { const cw = IW / 7, D = {}; for (const x of o.L) if (x.amt < 0) D[x.date] = (D[x.date] || 0) - x.amt; const mx = capOf(D); WEEK.forEach((w, i) => text(w, IX + cw * (i + .5), y + 28, 26, { a: 'center', w: 560, c: MUTE, max: cw - 8 }));
    for (let i = 1; i <= +o.to.slice(8); i++) { const d = `${o.from.slice(0, 7)}-${pad(i)}`, q = lead + i - 1, x = IX + q % 7 * cw + 5, z = y + 54 + Math.floor(q / 7) * 80, v = D[d], late = d > today(), t = v ? .14 + .72 * Math.min(1, v / mx) ** .7 : 0; (v ? slabs : box)(x, z, cw - 10, 70, 20, v ? shMix(OUT, PAPER, t) : late ? '#fdf9f5' : '#faf1ea'); text(String(i), x + (cw - 10) / 2, z + 45, 28, { a: 'center', w: 600, c: t > .66 ? '#fff' : late ? '#b9bdd0' : INK }); } y += chartH; }
  if (o.bars.length) { const two = o.k === 'y', bw = IW / o.bars.length, base = y + 318, H = 262, V = o.bars.flatMap(b => two ? [b.inc, b.out] : [b.out]).sort((a, b) => b - a), cap = V[1] && V[0] > V[1] * 3 ? V[1] * 1.7 : V[0] || 1, best = Math.max(...o.bars.map(b => b.out)); // 有一根特別高（房租那天），就截短它，其他天才看得清楚
    const bar = (x, w, v, c) => { if (!v) return; const h = Math.max(12, Math.min(1, v / cap) * H); slabs(x, base - h, w, h, 14, c); if (v > cap) { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 4, base - h + 54); g.lineTo(x + w + 4, base - h + 36); g.stroke(); } return h; };
    g.fillStyle = '#33406b1a'; g.fillRect(IX, base + 2, IW, 3);
    o.bars.forEach((b, i) => { const x = IX + bw * i, mid = x + bw / 2; if (two) { bar(mid - 27, 25, b.inc, IN); bar(mid + 2, 25, b.out, OUT); } else { const w = Math.min(78, bw - 26), h = bar(mid - w / 2, w, b.out, b.out === best ? OUT : '#f9b596') || 0; if (!hide && b.out) text(short(b.out, true), mid, base - h - 14, 26, { a: 'center', w: 620, max: bw - 4 }); } text(b.n, mid, base + 44, 28, { a: 'center', w: 560, c: b.off ? '#b9bdd0' : MUTE, max: bw - 4 }); }); 
    if (two) { let x = SHW - IX; for (const [c, t] of [[OUT, $t`支出`], [IN, $t`收入`]]) { x -= text(t, x, y + 12, 26, { a: 'right', w: 560, c: MUTE }) + 14; g.beginPath(); g.arc(x - 6, y + 3, 9, 0, 7); g.fillStyle = c; g.fill(); x -= 40; } } y += chartH; }
  if (chartH && rows.length) { g.fillStyle = '#33406b14'; g.fillRect(IX, y + 12, IW, 2); y += 34; }
  rows.forEach((r, i) => { const z = y + i * rowH, day = o.k === 'd', s = 76; g.drawImage(...pics[i], IX, z + (rowH - s) / 2, s, s); const x = IX + s + 24, right = SHW - IX;
    if (day) { const up = r.amt > 0, w = hide ? 0 : text((up ? '+' : '') + cash(r.amt), right, z + 64, 36, { a: 'right', w: 640, c: up ? '#12806f' : INK, max: 380 }); const own = r.note || itemOf(r).n, cat = CATS[r.cat].n; text(own, x, z + 50, 36, { max: right - x - w - 28 }); text(cat, x, z + 86, 26, { w: 520, c: MUTE, max: right - x - w - 28 }); }
    else { const pc = `${r.pct < 1 ? '<1' : Math.round(r.pct)}%`, w = text(hide ? pc : cash(r.v), right, z + 52, 36, { a: 'right', w: 640, max: 380 }), nw = text(r.n, x, z + 52, 36, { max: right - x - w - 130 }); if (!hide) text(pc, x + nw + 16, z + 52, 28, { w: 540, c: MUTE }); box(x, z + 74, right - x, 14, 7, '#f6ede6'); slabs(x, z + 74, Math.max(14, (right - x) * r.v / rows[0].v), 14, 7, r.c); } });
  if (more) text($t`還有 ${more} 筆`, SHW / 2, y + rows.length * rowH + 38, 28, { a: 'center', w: 540, c: MUTE });
  { const t = $t`麻糬記帳`, z = cv.height - 66; g.font = `640 30px ${font}`; const w = g.measureText(t).width, x = (SHW - w - 60) / 2; g.save(); g.beginPath(); g.arc(x + 23, z, 23, 0, 7); g.clip(); g.drawImage(logo, x - 3, z - 26, 52, 52); g.restore(); text(t, x + 60, z + 11, 30, { w: 640, c: MUTE }); }
  return cv;
}

const canShare = () => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [new File(['a'], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
function shareSheet(k, d) {
  if (k) { shP = k; shHide = hidden() || shOwn; } shD = d || shD || today(); if (shD > today()) shD = today(); let file = null, turn = 0, url = '', talkN = 0;
  const go = canShare();
  sheet(`<h2>${$t`分享成圖片`}</h2>${pickRow('sh', shP, [['d', $t`天`], ['w', $t`週`], ['m', $t`月`], ['y', $t`年`]])}<div class="mon shm"><button class="round" type="button" aria-label="${$t`往前`}">${I.prev}</button><b></b><button class="round" type="button" aria-label="${$t`往後`}">${I.next}</button></div>${PIN}<div class="shv"><img alt="" hidden><p class="sub" hidden></p></div><label class="chk shc"><input type="checkbox" id="shh" ${shHide ? 'checked' : ''}><span>${$t`不顯示金額`}</span><button class="pill lite" type="button" id="shj">${$t`換一句`}</button></label><button class="cta" type="button" id="shg">${go ? $t`分享` : $t`下載圖片`}</button>`, { init(b) {
    $('#sheet').classList.add('tall'); const img = b.querySelector('.shv img'), none = b.querySelector('.shv p'), name = b.querySelector('.shm b'), [p, n] = b.querySelectorAll('.shm .round'), cta = $('#shg');
    const show = async () => { const me = ++turn, o = Shot.data(shP, shD), t = Shot.title(shP, shD); file = null; cta.disabled = true; $('#shj').disabled = !o.L.length; name.textContent = t; n.disabled = o.to >= today(); p.disabled = o.from <= Stat.begin(); none.hidden = !!o.L.length; if (!o.L.length) { img.hidden = true; none.textContent = $t`這段時間沒有記帳。`; return; }
      try { const talk = roast(o, talkN), cv = await drawShot(o, shHide, talk), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (me !== turn || !img.isConnected) return; if (!blob) throw Error('blob'); file = new File([blob], `${$t`麻糬記帳-${shP === 'y' ? shD.slice(0, 4) : shP === 'm' ? shD.slice(0, 7) : o.from}`}.png`, { type: 'image/png' }); const old = url; url = URL.createObjectURL(blob); img.src = url; img.alt = `${t}${DOT}${shHide ? $t`${o.L.length} 筆` : `${$t`支出`} ${cash(o.out)}`}${DOT}${talk.say}`; img.hidden = false; cta.disabled = false; if (old) setTimeout(() => URL.revokeObjectURL(old), 1000); }
      catch (e) { if (me === turn && img.isConnected) { img.hidden = true; none.hidden = false; none.textContent = $t`圖片沒有畫好，請再試一次。`; } } };
    b.querySelectorAll('[data-sh]').forEach(q => q.onclick = () => { if (q.dataset.sh === shP) return; shP = q.dataset.sh; shD = today(); shareSheet(); }); const step = i => { shD = Shot.step(shP, shD, i); if (shD > today()) shD = today(); show(); }; p.onclick = () => step(-1); n.onclick = () => step(1);
    $('#shj').onclick = e => { e.preventDefault(); talkN++; Mascot.poke(); show(); }; $('#shh').onchange = e => { shHide = e.target.checked; if (!hidden()) shOwn = shHide; show(); };
    cta.onclick = async () => { if (!file) return; if (go) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast($t`這次沒有分享成功，請再試一次`); } return; } const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); toast($t`圖片已下載`); };
    show();
  } });
}
// 從統計頁打開：看哪個月、哪一年就分享哪個；日曆上點了某一天就分享那天
const shareHere = () => statP === 'y' ? shareSheet('y', statM + '-01') : statTab === 'cal' && statDay.length === 10 ? shareSheet('d', statDay) : shareSheet('m', statM + '-01');
