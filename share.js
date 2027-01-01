// 分享成圖片：一天、一週、一個月、一年。圖在手機裡用 canvas 畫好，交給系統的分享選單，不經過伺服器
let shP = 'd', shD = '', shHide = false, shOwn = false; // 哪種期間、期間裡的某一天、要不要藏金額
let shV = localStorage.getItem('mochi-shot') || 'slip'; if (!['slip', 'note', 'road'].includes(shV)) shV = 'slip'; // 一天的圖用哪種樣式：收據、貼紙、小路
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

/* ---------- 圖上的封號和重點 ---------- */
// 封號看錢花在哪一類，房租、訂閱這些固定的不算；存很多、花超過收入的另外給
const NICK = { food: $t`美食贊助商`, move: $t`路上的金主`, shop: $t`包裹收藏家`, home: $t`居家改造王`, fun: $t`快樂投資人`, health: $t`養生派掌門`, sub: $t`訂閱收藏家`, debt: $t`還款勇者`, other: $t`神祕消費者` };
function nick(o) {
  if (!o.out) return o.inc ? $t`只進不出大師` : $t`錢包守護者`; if ('my'.includes(o.k) && o.inc) { if (o.left < 0) return $t`先花再說派`; if (o.left / o.inc >= .4) return $t`存錢高手`; }
  const N = {}; for (const x of o.L) if (x.amt < 0 && !Stat.fixed(x)) N[x.cat] = (N[x.cat] || 0) - x.amt; const k = Object.keys(N).sort((a, b) => N[b] - N[a])[0]; return k ? NICK[k] : $t`準時繳費模範生`;
}
// 三格重點：[圖示, 說明, 數字, 藏金額時改寫什麼, 顏色]；沒有第四個的，藏金額時就不放
function keyFacts(o, hide) {
  if (o.k === 'd') return []; // 一天的下面就是每一筆，不用再放重點
  const c = st().cur, D = {}; for (const x of o.L) if (x.amt < 0) D[x.date] = (D[x.date] || 0) - x.amt; const end = o.to > today() ? today() : o.to, from = o.from < Stat.start() ? Stat.start() : o.from, n = Math.max(1, dayDiff(from, end) + 1), days = Object.keys(D), hi = days.sort((a, b) => D[b] - D[a])[0], none = n - days.filter(d => d >= from).length, big = o.L.filter(x => x.amt < 0).sort((a, b) => a.amt - b.amt)[0], A = [], name = x => x.note || itemOf(x).n;
  if ('my'.includes(o.k) && o.inc > 0 && o.left >= 0) A.push(['pocket', $t`存下`, `${Math.round(o.left / o.inc * 100)}%`, `${Math.round(o.left / o.inc * 100)}%`, IN]);
  { if (o.k === 'y') { const i = o.bars.map(b => b.out).reduce((a, v, i, L) => v > L[a] ? i : a, 0); if (o.bars[i].out) A.push(['cal', $t`花最多的月份`, moName(i + 1), moName(i + 1), OUT]); } else if (hi) A.push(['cal', $t`花最多的一天`, md(hi), md(hi), OUT]);
    if (none > 0) A.push(['sun', $t`沒花錢`, $t`${none} 天`, $t`${none} 天`, '#e8aa47']); if (o.out) A.push(['pay', $t`平均一天`, cash(whole(o.out / n)), null, '#8a83e8']); if (big && o.k !== 'y') A.push([itemOf(big).k, $t`最大一筆`, cash(-big.amt), name(big), IN]); }
  // 藏了金額會少幾格，補上最常花在哪一類
  { const N = {}; for (const x of o.L) if (x.amt < 0) N[x.cat] = (N[x.cat] || 0) + 1; const k = Object.keys(N).sort((a, b) => N[b] - N[a])[0]; if (N[k] > 1) A.push([k, $t`最常花在`, CATS[k].n, CATS[k].n, '#e8aa47']); }
  return A.filter(q => !hide || q[3] !== null).map(q => hide ? [q[0], q[1], q[3], 0, q[4]] : q).slice(0, 3);
}

// 圖片只載一次。線條圖（SVGA）先變成圖片，顆粒在這裡沒有，省略不影響
const shImg = {}, shLoad = u => shImg[u] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete shImg[u]; no(Error(u)); }; i.src = u; });
const shArt = async k => { k = ITEMS[k]?.i || k; if (SVGA[k]) { const i = await shLoad('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 60 60">${SVGA[k].replace(/<[a-z]+ [^>]*url\(#grain\)[^>]*\/>/g, '')}</svg>`)); return [i, 0, 0, i.width, i.height]; } const i = await shLoad('art.webp'), w = i.width / 15, n = Math.max(0, SHEET.indexOf(k)); return [i, n % 15 * w, Math.floor(n / 15) * w, w, w]; };
const shMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');

// 一天的圖有三種樣式，先算下面要多高
const dayH = (V, n, more) => V === 'slip' ? 70+n*122+250+(more?50:0) : V === 'note' ? [0,515,490,870,880,1210,1210][n]+(more?60:0):n*214+80+(more?60:0);
function shDayDraw(V, E) { const {g,rows,pics,hide,text,named,box,slabs,dot,at,shade,spark,dust,more,top,CX,INK,MUTE,PAPER,font,H}=E;
 const A=rows.map((r,i)=>{const it=itemOf(r),up=r.amt>0;return {r,up,c:up?IN:it.c||CATS[r.cat].c,name:r.as||nameOf(r),kind:CATS[r.cat].n,amt:hide?'':(up?'+':'')+cash(Math.abs(r.amt)),ink:up?'#12806f':INK,pic:pics[i],v:hide?1:Math.abs(r.amt) /* 藏了金額，大小就都一樣，不讓人猜 */}});
  if (V === 'slip'){const x=112,w=SHW-224,y=top+30,h=dayH(V, A.length, more)-20,z=20,N=Math.round(w/(z*2));
  const paper=()=>{g.beginPath();g.moveTo(x,y);for(let i=0;i<N;i++){g.lineTo(x+(i+.5)*w/N,y+z*.8);g.lineTo(x+(i+1)*w/N,y)}g.lineTo(x+w,y+h);for(let i=N;i>0;i--){g.lineTo(x+(i-.5)*w/N,y+h-z*.8);g.lineTo(x+(i-1)*w/N,y+h)}g.closePath();g.fillStyle='#fffefb';g.fill()};
  shade(paper,36,14,'#33406b33');
  at(CX,y+2,-3,()=>{g.globalAlpha=.86;slabs(-95,-26,190,52,4,'#ffc65c')});
  let yy=y+62;const L=x+46,R=x+w-46;
  A.forEach((a,i)=>{const m=yy+61;g.drawImage(...a.pic,L-6,m-46,92,92);const aw=text(a.amt||a.kind,R,m+15,hide?32:42,{a:'right',w:hide?540:680,c:hide?MUTE:a.ink,max:300});const nw=named(a.name,L+106,m+13,38,{w:620,max:R-L-106-aw-70});
   g.fillStyle='#33406b38';for(let q=L+106+nw+22;q<R-aw-16;q+=17){g.beginPath();g.arc(q,m+8,2.6,0,7);g.fill()}yy+=122});
  if(more){text($t`還有 ${more} 筆`,CX,yy+26,28,{a:'center',w:540,c:MUTE});yy+=50}
  yy+=16;g.setLineDash([14,12]);g.lineWidth=3;g.strokeStyle='#33406b40';g.beginPath();g.moveTo(L,yy);g.lineTo(R,yy);g.stroke();g.setLineDash([]);
  // 條碼：每一段是一筆，越寬花越多
  const bx=L,bw=w-92-190,by=yy+34,bh=96,T=A.reduce((s,a)=>s+Math.sqrt(a.v),0);let px=bx;A.forEach((a,i)=>{const e=px+Math.sqrt(a.v)/T*bw;let q=px,k=i*7+3;while(q<e-3){k=(k*31+17)%97;const t=3+k%9;g.fillStyle=shMix(a.c,'#2d3860',.8);g.fillRect(q,by,Math.min(t,e-q),bh);q+=t+4+(k%3)*2}px=e});
  at(R-72,by+46,-13,()=>{g.strokeStyle=OUT;g.lineWidth=6;g.globalAlpha=.9;g.beginPath();g.arc(0,0,74,0,7);g.stroke();g.lineWidth=2.5;g.beginPath();g.arc(0,0,63,0,7);g.stroke();text($t`記好`,0,17,46,{a:'center',w:720,c:OUT,max:108});for(const q of [-1,1])spark(0,q*42,9,OUT)});
 }
 else if(V === 'note'){const x=56,w=SHW-112,y=top+16,h=dayH(V, A.length, more)+20;shade(()=>box(x,y,w,h,40,'#fffefb'),40,12,'#33406b1f');
  g.save();box(x,y,w,h,40,'#0000');g.clip();g.fillStyle='#33406b1c';for(let v=y+34;v<y+h;v+=36)for(let u=x+34;u<x+w;u+=36){g.beginPath();g.arc(u,v,2.4,0,7);g.fill()}g.restore();
  at(x+44,y+40,-42,()=>{g.globalAlpha=.85;slabs(-90,-24,180,48,3,'#9fd8c4')});at(x+w-44,y+40,42,()=>{g.globalAlpha=.85;slabs(-90,-24,180,48,3,'#ffc9a8')});
  const mx=Math.max(...A.map(a=>a.v)),P={1:[[540,200,330]],2:[[315,185,290],[765,185,290]],3:[[330,215,340],[770,175,250],[560,630,240]],4:[[320,215,350],[775,185,245],[300,650,220],[745,625,220]],5:[[320,215,350],[775,185,245],[300,650,220],[745,625,220],[540,980,205]],6:[[320,215,350],[775,185,245],[300,650,220],[745,625,220],[310,990,200],[755,965,200]]}[A.length];
  A.forEach((a,i)=>{const [u,v]=P[i],m=hide?230:P[i][2],k=m*(.72+.28*Math.sqrt(a.v/mx)),cx=u,cy=y+v,tilt=[-7,6,5,-6,-4,7][i];
   const s=document.createElement('canvas');s.width=s.height=Math.ceil(k+40);const q=s.getContext('2d');q.drawImage(...a.pic,20,20,k,k);q.globalCompositeOperation='source-in';q.fillStyle='#fff';q.fillRect(0,0,s.width,s.height);
   const d=document.createElement('canvas');d.width=d.height=s.width;const e=d.getContext('2d');for(let j=0;j<28;j++)e.drawImage(s,Math.cos(j/28*6.283)*13,Math.sin(j/28*6.283)*13);e.drawImage(...a.pic,20,20,k,k);
   at(cx,cy,tilt,()=>shade(()=>g.drawImage(d,-d.width/2,-d.width/2),14,7,'#33406b3d'));
   const ty=cy+k*.5+44;named(a.name,cx,ty,34,{a:'center',w:600,max:400});
   if(a.amt){const f=i?48:62;g.font=`720 ${f}px ${font}`;const aw=g.measureText(a.amt).width;g.save();g.globalAlpha=.55;at(cx,ty+f*.86,-1.2,()=>box(-aw/2-14,-f*.1,aw+28,f*.36,6,shMix(a.c,'#ffffff',.55)));g.restore();text(a.amt,cx,ty+f*1.02,f,{a:'center',w:720,c:a.ink})}else text(a.kind,cx,ty+42,28,{a:'center',w:540,c:MUTE})});
  if(more)text($t`還有 ${more} 筆`,CX,y+h-34,28,{a:'center',w:540,c:MUTE});
 }
 else{const S=SKIES[skyNow()],y0=top+72,n=A.length,E0=H,rowH=214;
  // 一層一層的山坡
  for(let i=0;i<=n;i++){const y=y0-40+i*rowH,c=i%2?shMix(S[3],'#ffffff',.5):shMix(S[4],'#ffffff',.55),f=i%2;g.beginPath();g.moveTo(0,y+(f?70:0));g.bezierCurveTo(300,y-50+(f?120:0),700,y+90-(f?110:0),SHW,y+(f?0:60));g.lineTo(SHW,E0);g.lineTo(0,E0);g.closePath();g.fillStyle=c;g.fill();if(dust){g.fillStyle=dust;g.fill()}}
  const X=i=>i%2?760:320,Y=i=>y0+100+i*rowH,path=()=>{g.beginPath();g.moveTo(CX,y0-18);g.bezierCurveTo(CX,y0+40,X(0),y0+20,X(0),Y(0));for(let i=1;i<n;i++)g.bezierCurveTo(X(i-1),Y(i-1)+130,X(i),Y(i)-130,X(i),Y(i));g.bezierCurveTo(X(n-1),Y(n-1)+130,CX,Y(n-1)+110,CX,Y(n-1)+230)};
  g.lineCap='round';path();g.lineWidth=74;g.strokeStyle='#fff6e6';g.stroke();path();g.lineWidth=5;g.setLineDash([16,22]);g.strokeStyle='#e7c79a';g.stroke();g.setLineDash([]);
  A.forEach((a,i)=>{const x=X(i),y=Y(i),q=i%2?-1:1,R=i?80:92;shade(()=>dot(x,y,R,'#fff'),24,9);dot(x,y,R-10,shMix(a.c,PAPER,.22));const k=R*1.24;g.drawImage(...a.pic,x-k/2,y-k/2,k,k);
   const tx=x+q*(R+30),al=q>0?'left':'right',f=i?50:60;named(a.name,tx,y-8,36,{a:al,w:620,max:430});text(a.amt||a.kind,tx,y+(a.amt?f*.95:36),a.amt?f:30,{a:al,w:a.amt?720:540,c:a.amt?a.ink:MUTE,max:430})});
  if(more)text($t`還有 ${more} 筆`,n%2?CX+60:CX-60,Y(n-1)+196,28,{a:n%2?'left':'right',w:560,c:INK});
 }
}
// o.slip：一週、一個月、一年也畫成收據，裡面是每一類一列（上架版用的，store/more.js）
async function drawShot(o, hide, talk = roast(o), V = shV) {
  const big6 = new Set([...o.L].sort((a, b) => Math.abs(b.amt) - Math.abs(a.amt)).slice(0, 6)), one = o.k === 'd' || !!o.slip, rows = o.slip || (one ? V === 'road' ? o.L.filter(x => big6.has(x)).reverse() : [...big6] : o.top.slice(0, 4)), more = o.k === 'd' ? o.L.length - rows.length : 0, icons = one ? rows.map(x => itemOf(x).k) : rows.map(g => g.k), FK = o.slip ? [] : keyFacts(o, hide), stick = (o.k === 'd' ? V === 'slip' ? [...new Set(o.L.map(x => itemOf(x).k))] : [] : o.top.map(g => g.k)).slice(0, 4), title = nick(o);
  const [sky, grain, logo, yard, ...pics] = await Promise.all([shLoad(`sky-${skyNow()}.webp`), shLoad('grain.webp'), shLoad('icon-512.png'), shLoad('yard.webp'), ...[...icons, ...stick, ...FK.map(q => q[0])].map(k => k === 'sun' ? null : shArt(k))]), badge = pics.slice(icons.length, icons.length + stick.length), fpic = pics.slice(icons.length + stick.length);
  const INK = '#2d3860', MUTE = '#565e84', PAPER = '#fffaf5', cv = document.createElement('canvas'), g = cv.getContext('2d'), font = getComputedStyle(document.body).fontFamily, M = 56, IX = M + 44, IW = SHW - IX * 2;
  // 日曆有幾列、卡片多高，先算好才知道圖多長
  const lead = new Date(o.from + 'T12:00').getDay(), weeks = o.k === 'm' ? Math.ceil((lead + +o.to.slice(8)) / 7) : 0, chartH = o.k === 'm' ? 62 + weeks * 80 : o.k === 'd' ? 0 : 380, rowH = 79, listH = rows.length * rowH, top = 1016, FH = FK.length ? 172 : 0, donutH = rows.length ? Math.max(listH, 316) : 0, cardH = one ? dayH(V, rows.length, more) : 36 + FH + chartH + (chartH && rows.length ? 34 : 0) + donutH + 40;
  cv.width = SHW; cv.height = top + cardH + 236;
  const text = (t, x, y, size, { w = 600, c = INK, a = 'left', max = 0 } = {}) => { const set = () => g.font = `${w} ${size}px ${font}`; g.textAlign = a; g.fillStyle = c; set(); while (max && g.measureText(t).width > max && size > SHF) { size -= 2; set(); } if (max && g.measureText(t).width > max) { let q = [...t]; while (q.length > 1 && g.measureText(q.join('') + '…').width > max) q.pop(); t = q.join('').trimEnd() + '…'; } g.fillText(t, x, y); return g.measureText(t).width; };
  // 項目和備註分開寫：項目的字每一筆都一樣大，備註小一號、淡一點，放不下就省略
  const named = ([n, note], x, y, size, { a = 'left', w = 600, max }) => {
    const wide = (t, z, k) => { g.font = `${k} ${z}px ${font}`; return g.measureText(t).width; }, cut = (t, z, k, m) => { if (wide(t, z, k) <= m) return t; const q = [...t]; while (q.length && wide(q.join('').trimEnd() + '…', z, k) > m) q.pop(); return q.length ? q.join('').trimEnd() + '…' : ''; };
    const z = Math.max(SHF, Math.round(size * .78)), gap = size * .28, A = cut(n, size, w, max), aw = wide(A, size, w), left = max - aw - gap; const B = note && left > z * 2 ? cut(note, z, 500, left) : ''; const all = B ? aw + gap + wide(B, z, 500) : aw, x0 = a === 'center' ? x - all / 2 : a === 'right' ? x - all : x;
    text(A, x0, y, size, { w }); if (B) text(B, x0 + aw + gap, y, z, { w: 500, c: MUTE }); return all; };
  const box = (x, y, w, h, r, c) => { g.beginPath(); r = Math.max(0, Math.min(r, w / 2, h / 2)); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = c; g.fill(); };
  const dust = g.createPattern(grain, 'repeat'), slabs = (x, y, w, h, r, c) => { box(x, y, w, h, r, c); if (dust) { g.fillStyle = dust; g.fill(); } };
  g.fillStyle = PAPER; g.fillRect(0, 0, SHW, cv.height); { const h = sky.height * SHW / sky.width; g.fillStyle = SKIES[skyNow()][1]; g.fillRect(0, 0, SHW, 60); g.drawImage(sky, 0, -76, SHW, h); }
  const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }, shade = (f, b = 28, y = 8, c = '#33406b2e') => { g.save(); g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetY = y; f(); g.restore(); }, at = (x, y, a, f, z = 1) => { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 180); g.scale(z, z); f(); g.restore(); };
  const sunny = (x, y, r) => { dot(x, y, r * 1.4, '#ffd98a66'); dot(x, y, r, '#ffb648'); if (dust) { g.fillStyle = dust; g.fill(); } };
  const spark = (x, y, r, c) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .34 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); };
  const heart = (x, y, z, c) => { g.beginPath(); g.moveTo(x, y + z * .9); g.bezierCurveTo(x - z * 1.5, y - z * .1, x - z * .8, y - z * 1.1, x, y - z * .35); g.bezierCurveTo(x + z * .8, y - z * 1.1, x + z * 1.5, y - z * .1, x, y + z * .9); g.fillStyle = c; g.fill(); };
  text(Shot.title(o.k, o.d), SHW / 2, 104, 50, { w: 680, a: 'center', max: SHW - M * 2 });
  // 麻糬是一朵雲，天氣跟著牠的心情
  const CX = SHW / 2, POP = ['#f0653f', '#ffb648', '#1f9e8f', '#8a83e8', '#ff8bb6', '#57a8ee'], F = talk.face;
  if (F === 'cry' || F === 'sad') for (let i = 0; i < 15; i++) { const x = CX - 190 + i * 27.5, y = 590 + (i * 37) % 62; g.beginPath(); g.moveTo(x, y - 20); g.bezierCurveTo(x + 13, y + 2, x + 9, y + 14, x, y + 14); g.bezierCurveTo(x - 9, y + 14, x - 13, y + 2, x, y - 20); g.fillStyle = i % 3 ? '#7fb8f2' : '#a9d3fa'; g.fill(); }
  else if (F === 'mad') for (const [x, y, z, a] of [[CX - 262, 470, 1, 14], [CX + 262, 460, 1.1, -10], [CX - 130, 610, .72, 6], [CX + 142, 612, .8, -8]]) at(x, y, a, () => { g.beginPath(); for (const [u, v] of [[8, -52], [-26, 6], [-3, 6], [-12, 50], [28, -14], [4, -14], [20, -52]]) g.lineTo(u, v); g.closePath(); g.fillStyle = '#ffb648'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke(); g.fill(); }, z);
  else if (F === 'love') [[-300, 330, 22], [-235, 470, 15], [285, 300, 17], [318, 440, 24], [-150, 300, 13], [205, 545, 15], [-330, 580, 14]].forEach(([x, y, z], i) => heart(CX + x, y, z, i % 2 ? '#ff8bb6' : '#ff6b72'));
  else if (F === 'wow') for (let i = 0; i < 13; i++) { const a = Math.PI * (1.06 + i * .88 / 12); g.beginPath(); g.moveTo(CX + Math.cos(a) * 226, 470 + Math.sin(a) * 190); g.lineTo(CX + Math.cos(a) * (i % 2 ? 262 : 286), 470 + Math.sin(a) * (i % 2 ? 220 : 240)); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#33406b'; g.stroke(); }
  else if (F === 'meh') { for (let i = 0; i < 3; i++) dot(CX + 214 + i * 34, 330 - i * 5, 9 + i, '#33406b'); g.beginPath(); g.moveTo(CX - 290, 372); for (let i = 0; i < 3; i++) g.quadraticCurveTo(CX - 277 + i * 28, i % 2 ? 392 : 352, CX - 262 + i * 28, 372); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#33406b66'; g.stroke(); }
  else for (let i = 0; i < 34; i++) { const x = 60 + (i * 331) % 960, y = 250 + (i * 173) % 390; if (Math.abs(x - CX) < 205 && y > 280) continue; i % 4 === 3 ? spark(x, y, 17, '#ffb648') : at(x, y, i * 47, () => i % 3 ? box(-6, -13, 12, 26, 5, POP[i % 6]) : dot(0, 0, 9, POP[i % 6])); }
  { g.save(); g.translate(CX, 634); g.scale(1, .1); const r = g.createRadialGradient(0, 0, 0, 0, 0, 220); r.addColorStop(0, '#33406b47'); r.addColorStop(1, '#33406b00'); g.fillStyle = r; g.fillRect(-220, -220, 440, 440); g.restore(); }
  // 錢花去哪裡，做成貼紙貼在旁邊
  stick.forEach((k, i) => { const [x, y, a, z] = [[158, 392, -9, 1.12], [922, 380, 8, 1], [228, 580, 7, .86], [856, 582, -7, .8]][i], q = o.k === 'd' ? null : o.top[i], c = q ? q.c : ITEMS[k].c; at(x, y, a, () => { shade(() => dot(0, 0, 66, '#fff'), 22, 8); dot(0, 0, 57, shMix(c, PAPER, .22)); g.drawImage(...badge[i], -43, -43, 86, 86); if (q) { const t = `${q.pct < 1 ? '<1' : Math.round(q.pct)}%`; g.font = `680 26px ${font}`; const w = g.measureText(t).width + 26; box(-w / 2, 40, w, 38, 19, c); text(t, 0, 68, 26, { a: 'center', w: 680, c: '#fff' }); } }, z); });
  { const tall = Mascot.tall(), S = tall ? 500 : 650, cy = 624 - S * .275, me = Mascot.photo(S, F); if (me) g.drawImage(me, (SHW - S) / 2, cy - S / 2, S, S);
    // 頭上的泡泡：一行放不下就分成兩行
    let s = 36, L = [talk.say]; g.font = `620 ${s}px ${font}`; const wide = q => g.measureText(q).width, room = 860; if (wide(talk.say) > room) { const A = ZH || LANG === 'ja' ? [...talk.say] : talk.say.match(/\S+\s*/g); let best = null; for (let i = 1; i < A.length; i++) { if (/^[，。、！？…%倍]/.test(A[i])) continue; const q = [A.slice(0, i).join('').trim(), A.slice(i).join('').trim()], w = Math.max(...q.map(wide)) - (/[，。、,.?？!！]$/.test(q[0]) ? 80 : 0); if (!best || w < best[0]) best = [w, q]; } L = best[1]; if (L.length > 1) s = 32; g.font = `620 ${s}px ${font}`; }
    const w = Math.max(...L.map(wide)) + 72, lh = s * 1.32, h = L.length * lh + 36, y0 = 146, x0 = (SHW - w) / 2; shade(() => box(x0, y0, w, h, 38, '#fff')); if (!tall) for (const [dx, dy, r] of [[52, 16, 11], [70, 38, 6]]) dot(CX + dx, y0 + h + dy, r, '#fff');
    L.forEach((q, i) => text(q, CX, y0 + 18 + lh * (i + .5) + s * .36, s, { a: 'center', w: 620 })); }
  // 封號緞帶
  { let s = 36; const set = () => g.font = `700 ${s}px ${font}`; set(); while (g.measureText(title).width > 560 && s > 26) { s--; set(); } const w = g.measureText(title).width + 150, x = CX - w / 2, y = 664, h = 66; for (const q of [-1, 1]) { const e = CX + q * (w / 2 - 26); g.beginPath(); for (const [u, v] of [[0, 14], [84, 14], [62, 47], [84, 80], [0, 80]]) g.lineTo(e + q * u, y + v); g.closePath(); g.fillStyle = '#c94a2b'; g.fill(); } shade(() => slabs(x, y, w, h, 14, OUT), 20, 8); spark(x + 40, y + h / 2, 15, '#ffe08a'); spark(x + w - 40, y + h / 2, 15, '#ffe08a'); text(title, CX, y + h / 2 + s * .36, s, { a: 'center', w: 700, c: '#fff' }); }
  // 支出、收入、留下。沒有收入、或收入不夠花時（一天一週很常見），改寫筆數，不寫「留下 −」
  const n = o.L.length, earn = !o.out && o.inc > 0; text(hide ? $t`記了` : earn ? $t`收入` : $t`支出`, CX, 794, 34, { a: 'center' });
  { const t = hide ? $t`${n} 筆` : cash(earn ? o.inc : o.out); g.font = `700 150px ${font}`; const s = Math.min(150, Math.floor(150 * (SHW - M * 2) / g.measureText(t).width)); text(t, CX, 936 - (150 - s) * .36, s, { w: 700, a: 'center', max: SHW - M * 2 }); } // 整張圖最大的字；金額很長就縮到剛好放得下
  if (!hide && (!o.inc || earn)) text($t`${n} 筆`, CX, 1002, 32, { a: 'center', w: 540, c: MUTE });
  else if (!hide) { const P = [[$t`收入`, cash(o.inc)], o.left < 0 ? ['', $t`${n} 筆`] : [$t`留下`, cash(o.left)]]; let s = 32; const W = () => P.map(([a, b]) => { g.font = `540 ${s}px ${font}`; const x = g.measureText(a).width; g.font = `660 ${s}px ${font}`; return [x && x + 12, (x && x + 12) + g.measureText(b).width]; }); let q = W(); while (q[0][1] + q[1][1] + 64 > SHW - M * 2 && s > SHF) { s -= 1; q = W(); }
    let x = (SHW - q[0][1] - q[1][1] - 64) / 2; P.forEach(([a, b], i) => { text(a, x, 1002, s, { w: 540, c: MUTE }); text(b, x + q[i][0], 1002, s, { w: 660 }); x += q[i][1] + 32; if (!i) { g.fillStyle = '#33406b40'; g.fillRect(x - 1, 978, 2, 28); x += 32; } }); }
  // 白色卡片：上面三格重點，撕線下面是圖和明細
  if (!one) shade(() => box(M, top + 16, SHW - M * 2, cardH, 48, '#fff'), 40, 12, '#33406b1f'); let y = top + 16 + 36;
  if (FK.length) { const w = (IW + 40 - 18 * (FK.length - 1)) / FK.length; FK.forEach(([k, a, b, , c], i) => { const x = IX - 20 + i * (w + 18); slabs(x, y, w, 118, 28, shMix(c, PAPER, .17)); if (k === 'sun') sunny(x + 48, y + 59, 21); else g.drawImage(...fpic[i], x + 16, y + 27, 64, 64); text(a, x + 90, y + 47, 25, { w: 560, c: MUTE, max: w - 102 }); text(b, x + 90, y + 91, 37, { w: 700, max: w - 102 }); });
    const z = y + 145; for (const q of [M, SHW - M]) { g.save(); box(M, top + 16, SHW - M * 2, cardH, 48, '#0000'); g.clip(); dot(q, z, 19, '#f6eee7'); g.restore(); } g.setLineDash([4, 15]); g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#e7dbd1'; g.beginPath(); g.moveTo(M + 44, z); g.lineTo(SHW - M - 44, z); g.stroke(); g.setLineDash([]); y += FH; }
  if (o.k === 'm' && !one) { const cw = IW / 7, D = {}; for (const x of o.L) if (x.amt < 0) D[x.date] = (D[x.date] || 0) - x.amt; const mx = capOf(D), hi = Object.keys(D).sort((a, b) => D[b] - D[a])[0]; WEEK.forEach((w, i) => text(w, IX + cw * (i + .5), y + 28, 26, { a: 'center', w: 560, c: MUTE, max: cw - 8 }));
    for (let i = 1; i <= +o.to.slice(8); i++) { const d = `${o.from.slice(0, 7)}-${pad(i)}`, q = lead + i - 1, x = IX + q % 7 * cw + 5, z = y + 54 + Math.floor(q / 7) * 80, v = D[d], late = d > today(), free = !v && !late && d >= Stat.start(), t = v ? .14 + .72 * Math.min(1, v / mx) ** .7 : 0; (v ? slabs : box)(x, z, cw - 10, 70, 20, v ? shMix(OUT, PAPER, t) : late ? '#fdf9f5' : free ? '#fff1d2' : '#faf1ea'); if (free) sunny(x + cw - 32, z + 21, 9); text(String(i), x + (cw - 10) / 2, z + 45, 28, { a: 'center', w: 600, c: t > .66 ? '#fff' : late ? '#b9bdd0' : INK }); if (d === hi) { g.lineWidth = 5; g.strokeStyle = INK; box(x, z, cw - 10, 70, 20, '#0000'); g.stroke(); } } y += chartH; }
  if (o.bars.length && !one) { const two = o.k === 'y', bw = IW / o.bars.length, base = y + 318, H = 262, V = o.bars.flatMap(b => two ? [b.inc, b.out] : [b.out]).sort((a, b) => b - a), cap = V[1] && V[0] > V[1] * 3 ? V[1] * 1.7 : V[0] || 1, bs = two ? o.bars.reduce((a, b, i) => b.inc > 0 && b.inc - b.out > (a < 0 ? 0 : o.bars[a].inc - o.bars[a].out) ? i : a, -1) : -1; // 有一根特別高（房租那天），就截短它，其他天才看得清楚
    const cut = (x, w, y0) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 4, y0 + 54); g.lineTo(x + w + 4, y0 + 36); g.stroke(); }, tallOf = v => Math.max(12, Math.min(1, v / cap) * H), bar = (x, w, v, c) => { if (!v) return 0; const h = tallOf(v); slabs(x, base - h, w, h, 14, c); if (v > cap) cut(x, w, base - h); return h; };
    // 一週的柱子照類別疊起來
    const pile = (x, w, i, v) => { const d = dayAdd(o.from, i), N = {}, h = tallOf(v); for (const q of o.L) if (q.amt < 0 && q.date === d) N[q.cat] = (N[q.cat] || 0) - q.amt; g.save(); box(x, base - h, w, h, 14, '#0000'); g.clip(); let z = base; for (const k of o.top.map(q => q.k).filter(k => N[k])) { const p = N[k] / v * h; g.fillStyle = CATS[k].c; g.fillRect(x, z - p, w, p); g.fillStyle = '#fff'; g.fillRect(x, z - p, w, 3); z -= p; } if (dust) { g.fillStyle = dust; g.fillRect(x, base - h, w, h); } g.restore(); if (v > cap) cut(x, w, base - h); return h; };
    g.fillStyle = '#33406b1a'; g.fillRect(IX, base + 2, IW, 3);
    o.bars.forEach((b, i) => { const x = IX + bw * i, mid = x + bw / 2; if (two) { const h = Math.max(bar(mid - 27, 25, b.inc, IN), bar(mid + 2, 25, b.out, OUT)); if (i === bs) sunny(mid - 14, base - h - 24, 13); } else { const w = Math.min(82, bw - 26), h = b.out ? pile(mid - w / 2, w, i, b.out) : 0; if (!b.out && !b.off && dayAdd(o.from, i) >= Stat.start()) sunny(mid, base - 30, 17); if (!hide && b.out) text(short(b.out, true), mid, base - h - 14, 26, { a: 'center', w: 620, max: bw - 4 }); } text(b.n, mid, base + 44, 28, { a: 'center', w: 560, c: b.off ? '#b9bdd0' : MUTE, max: bw - 4 }); });
    if (two) { let x = SHW - IX; for (const [c, t] of [[OUT, $t`支出`], [IN, $t`收入`]]) { x -= text(t, x, y + 12, 26, { a: 'right', w: 560, c: MUTE }) + 14; dot(x - 6, y + 3, 9, c); x -= 40; } } y += chartH; }
  if (chartH && rows.length && !one) { g.fillStyle = '#33406b14'; g.fillRect(IX, y + 12, IW, 2); y += 34; }
  if (one) shDayDraw(V, { g, rows, pics, hide, text, named, box, slabs, dot, at, shade, spark, dust, more, top, CX, INK, MUTE, PAPER, font, H: cv.height });
  else if (rows.length) { // 圓環：每一類占多少，中間是第一名。用填滿的，不用描線：iPhone 拿紙紋描線會變成一片白
    const ox = IX + 146, oy = y + donutH / 2, R = 118, all = o.top.reduce((a, q) => a + q.v, 0); let a0 = -Math.PI / 2; for (const q of o.top) { const a1 = a0 + q.v / all * Math.PI * 2, gap = o.top.length > 1 ? Math.min(.026, (a1 - a0) / 3) : 0; for (const c of [q.c, dust]) if (c) { g.beginPath(); g.arc(ox, oy, R + 25, a0 + gap, a1 - gap); g.arc(ox, oy, R - 25, a1 - gap, a0 + gap, true); g.closePath(); g.fillStyle = c; g.fill(); } a0 = a1; }
    g.drawImage(...pics[0], ox - 48, oy - 66, 96, 96); text(`${Math.round(o.top[0].pct)}%`, ox, oy + 64, 36, { a: 'center', w: 700 });
    const y1 = oy - listH / 2, x = IX + 330, right = SHW - IX; rows.forEach((r, i) => { const z = y1 + i * rowH, pc = `${r.pct < 1 ? '<1' : Math.round(r.pct)}%`; slabs(x, z + 14, 12, rowH - 28, 6, r.c); g.drawImage(...pics[i], x + 26, z + (rowH - 58) / 2, 58, 58); const w = text(hide ? pc : cash(r.v), right, z + rowH / 2 + 13, 35, { a: 'right', w: 660, max: 250 }), pw = hide ? 0 : (g.font = `540 26px ${font}`, g.measureText(pc).width + 14), nw = text(r.n, x + 98, z + rowH / 2 + 13, 34, { max: right - x - 98 - w - pw - 20 }); if (!hide) text(pc, x + 98 + nw + 12, z + rowH / 2 + 12, 26, { w: 540, c: MUTE }); }); }
  // 最下面的山坡，放上小窩裡擺的東西
  { const E = cv.height, S = SKIES[skyNow()], hill = (a, b, c, d, k) => { g.beginPath(); g.moveTo(0, E - a); g.bezierCurveTo(260, E - b, 420, E - c, 620, E - d); g.bezierCurveTo(800, E - d + 16, 920, E - b - 14, SHW, E - a - 12); g.lineTo(SHW, E); g.lineTo(0, E); g.closePath(); g.fillStyle = k; g.fill(); if (dust) { g.fillStyle = dust; g.fill(); } }, put = (z, x, y1, w) => { const Z = Object.keys(YARD), k = Object.hasOwn(YARD[z], st().game.yard?.[z] || '') ? st().game.yard[z] : { big: 'apple', bit: 'bed', hut: '' }[z]; if (!k) return; const q = yard.width / 8; g.drawImage(yard, Object.keys(YARD[z]).indexOf(k) * q, Z.indexOf(z) * q, q, q, x - w / 2, y1 - w * .93, w, w); };
    hill(118, 178, 150, 104, S[4]); put('hut', 210, E - 112, 128); put('big', 916, E - 104, 138); hill(66, 122, 96, 62, S[3]); put('bit', 776, E - 58, 74);
    const t = $t`麻糬記帳`, z = E - 62; g.font = `680 32px ${font}`; const w = g.measureText(t).width + 88, x = CX - w / 2; shade(() => box(x, z - 32, w, 64, 32, '#fff'), 18, 6); g.save(); g.beginPath(); g.arc(x + 36, z, 24, 0, 7); g.clip(); g.drawImage(logo, x + 9, z - 27, 54, 54); g.restore(); text(t, x + 68, z + 11, 32, { w: 680 }); }
  return cv;
}

const canShare = () => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [new File(['a'], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
function shareSheet(k, d) {
  if (k) { shP = k; shHide = hidden() || shOwn; } shD = d || shD || today(); if (shD > today()) shD = today(); let file = null, turn = 0, url = '', talkN = 0;
  const go = canShare();
  sheet(`<h2>${$t`分享成圖片`}</h2>${pickRow('sh', shP, [['d', $t`天`], ['w', $t`週`], ['m', $t`月`], ['y', $t`年`]])}<div class="mon shm"><button class="round" type="button" aria-label="${$t`往前`}">${I.prev}</button><b></b><button class="round" type="button" aria-label="${$t`往後`}">${I.next}</button></div>${PIN}<div class="shv${shP === 'd' ? ' d' : ''}"><img alt="" hidden><p class="sub" hidden></p></div>${shP === 'd' ? pickRow('sv', shV, [['slip', $t`收據`], ['note', $t`貼紙`], ['road', $t`小路`]]) : ''}<label class="chk shc"><input type="checkbox" id="shh" ${shHide ? 'checked' : ''}><span>${$t`不顯示金額`}</span><button class="pill lite" type="button" id="shj">${$t`換一句`}</button></label><button class="cta" type="button" id="shg">${go ? $t`分享` : $t`下載圖片`}</button>`, { init(b) {
    $('#sheet').classList.add('tall'); const img = b.querySelector('.shv img'), none = b.querySelector('.shv p'), name = b.querySelector('.shm b'), [p, n] = b.querySelectorAll('.shm .round'), cta = $('#shg');
    const show = async () => { const me = ++turn, o = Shot.data(shP, shD), t = Shot.title(shP, shD); file = null; cta.disabled = true; $('#shj').disabled = !o.L.length; name.textContent = t; n.disabled = o.to >= today(); p.disabled = o.from <= Stat.begin(); none.hidden = !!o.L.length; if (!o.L.length) { img.hidden = true; none.textContent = $t`這段時間沒有記帳。`; return; }
      try { const talk = roast(o, talkN), cv = await drawShot(o, shHide, talk), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (me !== turn || !img.isConnected) return; if (!blob) throw Error('blob'); file = new File([blob], `${$t`麻糬記帳-${shP === 'y' ? shD.slice(0, 4) : shP === 'm' ? shD.slice(0, 7) : o.from}`}.png`, { type: 'image/png' }); const old = url; url = URL.createObjectURL(blob); img.src = url; img.alt = `${t}${DOT}${shHide ? $t`${o.L.length} 筆` : `${$t`支出`} ${cash(o.out)}`}${DOT}${talk.say}`; img.hidden = false; cta.disabled = false; if (old) setTimeout(() => URL.revokeObjectURL(old), 1000); }
      catch (e) { if (me === turn && img.isConnected) { img.hidden = true; none.hidden = false; none.textContent = $t`圖片沒有畫好，請再試一次。`; } } };
    b.querySelectorAll('[data-sv]').forEach(q => q.onclick = () => { if (q.dataset.sv === shV) return; shV = q.dataset.sv; localStorage.setItem('mochi-shot', shV); b.querySelectorAll('[data-sv]').forEach(z => z.setAttribute('aria-pressed', z === q)); show(); });
    b.querySelectorAll('[data-sh]').forEach(q => q.onclick = () => { if (q.dataset.sh === shP) return; shP = q.dataset.sh; shD = today(); shareSheet(); }); const step = i => { shD = Shot.step(shP, shD, i); if (shD > today()) shD = today(); show(); }; p.onclick = () => step(-1); n.onclick = () => step(1);
    $('#shj').onclick = e => { e.preventDefault(); talkN++; Mascot.poke(); show(); }; $('#shh').onchange = e => { shHide = e.target.checked; if (!hidden()) shOwn = shHide; show(); };
    cta.onclick = async () => { if (!file) return; if (go) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast($t`這次沒有分享成功，請再試一次`); } return; } const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); toast($t`圖片已下載`); };
    show();
  } });
}
// 從統計頁打開：看哪個月、哪一年就分享哪個；日曆上點了某一天就分享那天
const shareHere = () => statP === 'y' ? shareSheet('y', statM + '-01') : !(easy() && !statAll) && statTab === 'cal' && statDay.length === 10 ? shareSheet('d', statDay) : shareSheet('m', statM + '-01');
