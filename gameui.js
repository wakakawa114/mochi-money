// 打卡、換裝、小窩、徽章的面板，首頁的小太陽、衣架和擺設，還有聊天裡的說法。規則在 game.js，造型和擺設在 looks.js
const SUN = s => `<svg class="sol" width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><path fill="#f9a13e" d="${Array.from({ length: 20 }, (_, i) => { const a = Math.PI * i / 10, r = i % 2 ? 14 : 19; return `${i ? 'L' : 'M'}${(20 + Math.sin(a) * r).toFixed(1)} ${(20 - Math.cos(a) * r).toFixed(1)}`; }).join('')}Z" stroke="#f9a13e" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="12.500" fill="#ffd45c"/><path d="M29 28.700A12.500 12.500 0 0 1 9.500 26.800a14 14 0 0 0 19.500 1.900z" fill="#f7b13c" opacity=".7"/><g fill="#33406b"><ellipse cx="16" cy="19.500" rx="1.500" ry="2.300"/><ellipse cx="24" cy="19.500" rx="1.500" ry="2.300"/></g><g fill="#ff8f7a" opacity=".7"><ellipse cx="12.500" cy="23" rx="2" ry="1.200"/><ellipse cx="27.500" cy="23" rx="2" ry="1.200"/></g></svg>`;
const CLOUD = '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#b9dcf5" d="M11 31a7.500 7.500 0 0 1-.8-15A10.500 10.500 0 0 1 30 14.500 8.500 8.500 0 0 1 30 31z"/><path fill="#7fb8e3" opacity=".6" d="M11 31a7.500 7.500 0 0 1-6.500-4c6 2.500 23 2.500 33.500-3.500A8.500 8.500 0 0 1 30 31z"/><g fill="#33406b"><ellipse cx="16.500" cy="21" rx="1.400" ry="2.200"/><ellipse cx="24" cy="21" rx="1.400" ry="2.200"/></g></svg>';
const SLOTS = [['fla', $t`口味`], ['ear', $t`耳朵`], ['hat', $t`頭上`], ['fac', $t`臉上`], ['bod', $t`身上`], ['eye', $t`眼睛`]], lookAt = Object.keys(LOOKS).flatMap(s => Object.keys(LOOKS[s]).map(k => s + '.' + k));
const yardAt = Object.keys(YARD).flatMap(s => Object.keys(YARD[s]).map(k => s + '.' + k)), yardXY = (s, k) => { const n = yardAt.indexOf(s + '.' + k); return [n % 8 / 7 * 100 + '%', Math.floor(n / 8) / 3 * 100 + '%']; };
const thumb = (s, k) => { const n = lookAt.indexOf(s + '.' + k), [x, y] = YARD[s] ? yardXY(s, k) : [n % 8 / 7 * 100 + '%', Math.floor(n / 8) / 11 * 100 + '%']; return `<i class="lk-i ${YARD[s] ? 'yd' : ''}" style="--x:${x};--y:${y}" aria-hidden="true"></i>`; };
let gameTab = 'day', lookTab = 'fla', gameM = '', gameDay = '', prizes = [];
const dress = () => { Mascot.wear(st().game.look); drawYard(); };

/* ---------- 首頁 ---------- */
function gamePill(bump) {
  const e = $('#gm'), t = today(), on = st().game.days[t] !== undefined, n = Game.streak(); e.classList.toggle('todo', !on);
  e.innerHTML = on ? `${SUN(24)}<b>${st().game.sun}</b>` : `${SUN(24)}<b>${$t`打卡`}</b>`; e.ariaLabel = on ? $t`${st().game.sun} 個小太陽，連續打卡 ${n} 天` : $t`今天還沒打卡`;
  if (bump && !calm) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
}
// 小太陽從 from 飛到 to
function suns(n, from, to, done) {
  if (calm || !from.w || !to.w) return done?.(); const k = Math.min(8, Math.max(2, Math.round(n / 5))); let left = k;
  for (let i = 0; i < k; i++) { const s = el('div', 'fsun', SUN(26)), a = Math.PI * (1 + (i + .5) / k), x = from.x + from.w / 2, y = from.y + from.h / 2, X = to.x + Math.min(24, to.w / 2), Y = to.y + to.h / 2; screen_.append(s);
    s.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x + Math.cos(a) * 62}px,${y + Math.sin(a) * 52}px) scale(1.15)`, opacity: 1, offset: .35 }, { transform: `translate(${X}px,${Y}px) scale(.5)`, opacity: 1 }], { duration: 820, delay: i * 55, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' }).onfinish = () => { s.remove(); if (!--left) done?.(); }; }
}
const lookName = id => { const [s, k] = id.split('.'); const q = Game.item(s, k); return q.v > 1 ? $t`${tr(q.n)} 第 ${q.v} 款` : tr(q.n); };
const sayPrize = q => q.looks.length ? (({ id, q: z }) => z.mon ? $t`${moName(z.mon)}打卡滿 ${Game.FULL} 天！「${lookName(id)}」送你！` : z.all ? $t`一共打卡 ${z.all} 天！「${lookName(id)}」送你！` : $t`連續 ${z.day} 天！「${lookName(id)}」送你！`)(q.looks[0]) : q.miles.length ? $t`連續 ${q.miles.at(-1)[0]} 天！多送你 ${q.miles.reduce((a, m) => a + m[1], 0)} 個小太陽！` : q.badges.length ? $t`拿到徽章「${q.badges.at(-1).n}」！` : '';
// 紀錄變動之後，看有沒有新的獎勵；在首頁就讓小太陽飛上去，在別的頁面先記著，回首頁再說
function reward() {
  const q = Game.sync(); if (q) prizes.push(q); if (view !== 'home' || stage) return; gamePill(); if (!prizes.length) return;
  const L = prizes; prizes = []; const n = L.reduce((a, z) => a + z.sun, 0), all = { looks: L.flatMap(z => z.looks), miles: L.flatMap(z => z.miles), badges: L.flatMap(z => z.badges) }, text = sayPrize(all);
  setTimeout(() => { if (view !== 'home' || stage) return; const m = Mascot.pos(); suns(n, { x: m.x - 5, y: m.y - 5, w: 10, h: 10 }, box($('#gm')), () => gamePill(true)); if (text) { clearTimeout(moodT); Mascot.setFace('happy', 2600); bubble(text, 5200); } }, 1000);
}

/* ---------- 面板 ---------- */
const gameHead = () => `<div class="gh"><h2>${{ day: $t`打卡`, look: $t`換裝`, yard: $t`小窩`, badge: $t`徽章` }[gameTab]}</h2><span class="gsun" id="gs" aria-label="${$t`${st().game.sun} 個小太陽`}">${SUN(24)}<b>${st().game.sun}</b></span></div>${pickRow('gt', gameTab, [['day', $t`打卡@@分頁`], ['look', $t`換裝`], ['yard', $t`小窩`], ['badge', $t`徽章`]])}`;
const gameWire = b => b.querySelectorAll('[data-gt]').forEach(q => q.onclick = () => q.dataset.gt !== gameTab && gameSheet(q.dataset.gt));
const setSuns = quiet => { const e = $('#gs'); if (quiet && e?.textContent === String(st().game.sun)) return; if (e) { e.querySelector('b').textContent = st().game.sun; e.ariaLabel = $t`${st().game.sun} 個小太陽`; if (!calm) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 380 }); } };
function gameSheet(tab = gameTab) { gameTab = tab; ({ day: daySheet, look: lookSheet, yard: yardSheet, badge: badgeSheet })[tab](); }

// 打卡：這一輪走到哪、月曆、怎麼拿小太陽
function daySheet() {
  gameM = ym(new Date()); gameDay = '';
  sheet(`${gameHead()}${PIN}<div id="gb"></div>`, { init(b) { gameWire(b); dayDraw(); sheetAgain = dayDraw; } });
}
function dayDraw() {
  const t = today(), G = st().game, on = G.days[t] !== undefined, n = Game.streak(), rec = G.days[t] || 0, base = Math.floor(Math.max(0, n - (on ? 1 : 0)) / 7) * 7, nx = Game.next(n), look = Game.LOCKED.find(q => q.q.day > G.best), gift = Game.GIFTS.find(q => q.q.all > Game.total());
  const m = gameM, N = Stat.days(m).n, lead = new Date(m + '-01T12:00').getDay(), first = Object.keys(G.days).sort()[0]?.slice(0, 7) || ym(new Date());
  const cell = d => { const k = G.days[d], q = k > 0 ? $t`有記帳` : k === 0 ? $t`有打卡` : Game.open(d) ? $t`可以補打卡` : ''; return `<button type="button" data-d="${d}" class="${d === t ? 'now' : ''} ${k === undefined && Game.open(d) && d !== t ? 'mk' : ''}" aria-pressed="${d === gameDay}" aria-label="${md(d)} ${q}" ${d > t ? 'disabled' : ''}><em>${+d.slice(8)}</em>${k > 0 ? SUN(30) : k === 0 ? CLOUD : ''}</button>`; };
  const road = Array.from({ length: 7 }, (_, i) => { const d = base + i + 1, v = Game.mile(d); return `<li class="${d <= n ? 'on' : ''} ${v ? 'gift' : ''}" ${d === n + 1 && !on ? 'aria-current="step"' : ''}>${d <= n ? SUN(34) : `<u>${v ? '+' + v : ''}</u>`}<small>${d}</small></li>`; }).join('');
  const D = gameDay, L = D ? st().tx.filter(x => x.date === D && !x.sub && !x.debt && !x.inc && !x.wk).sort(byDate) : [], can = D && D !== t && Game.open(D);
  $('#gb').innerHTML = `<div class="gday ${on ? 'on' : ''}"><strong>${n}</strong><span><b>${$t`天連續打卡`}</b><small>${$t`再 ${nx - n} 天，多拿 ${Game.mile(nx)} 個小太陽`}</small></span></div><ol class="road">${road}</ol>
  ${on ? rec ? `<p class="gok">${$t`今天記了 ${rec >= Game.MAX ? rec + '+' : rec} 筆，做得好！`}</p>` : `<button class="cta" id="gr">${$t`記一筆，再拿 ${Game.REC} 個小太陽`}</button>` : `<button class="cta" id="gc">${$t`打卡，拿 ${Game.STAMP} 個小太陽`}</button>`}
  ${monCard()}
  <div class="mon"><button class="round" data-mv="-1" aria-label="${$t`上個月`}" ${m > first ? '' : 'disabled'}>${I.prev}</button><b>${$t`${+m.slice(0, 4) === new Date().getFullYear() ? moName(+m.slice(5)) : ymName(m)}打卡 ${Game.inMonth(m)} 天`}</b><button class="round" data-mv="1" aria-label="${$t`下個月`}" ${m < ym(new Date()) ? '' : 'disabled'}>${I.next}</button></div>
  <div class="cal gcal">${WEEK.map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: N }, (_, i) => cell(`${m}-${pad(i + 1)}`)).join('')}</div>
  ${D ? `<div class="gsel"><div class="day"><b>${dayName(D) === md(D) ? '' : dayName(D) + GAP}${dayName(D) === md(D) ? '' : ' '}${md(D)}</b></div>${can ? `<div class="gfix"><button class="pill" id="gf">${$t`補記一筆`}</button><button class="pill lite" id="gz">${L.length ? $t`補打卡` : $t`這天沒花錢`}</button></div>` : ''}${L.slice(0, 5).map(x => txRow(x, false)).join('') || `<p class="sub">${can ? $t`這天沒有打卡，還可以補。` : G.days[D] === 0 ? $t`這天有打卡，沒有記帳。` : $t`這天沒有紀錄。`}</p>`}</div>` : `<p class="dtk gk">${SUN(18)}${$t`有記帳`}${CLOUD}${$t`有打卡`}</p>`}
  <h3>${$t`怎麼拿小太陽`}</h3><ul class="earn"><li><b>+${Game.STAMP}</b><span>${$t`每天打卡，記一筆就算打卡`}</span></li><li><b>+${Game.REC}</b><span>${$t`每記一筆，一天最多算 ${Game.MAX} 筆`}</span></li><li><b>+30</b><span>${$t`連續打卡每滿 7 天，滿 30 天多拿 100`}</span></li>${look ? `<li><b>${thumb(look.s, look.k)}</b><span>${$t`連續打卡 ${look.q.day} 天，送你「${lookName(look.id)}」`}</span></li>` : ''}${gift ? `<li><b>${thumb(gift.s, gift.k)}</b><span>${$t`一共打卡 ${gift.q.all} 天，送你「${lookName(gift.id)}」，現在 ${Game.total()} 天`}</span></li>` : ''}</ul><p class="sub">${$t`漏掉的日子，${Game.BACK} 天內都可以補。`}<br>${$t`小太陽只能換造型和佈置小窩，不是錢。`}</p>`;
  const b = $('#gb'); if ($('#gm1')) $('#gm1').onclick = () => { lookTab = 'mon'; gameSheet('look'); }; if ($('#gc')) $('#gc').onclick = e => stampDay(t, e.currentTarget); if ($('#gr')) $('#gr').onclick = () => txSheet({}, false); if ($('#gz')) $('#gz').onclick = e => stampDay(D, e.currentTarget); if ($('#gf')) $('#gf').onclick = () => txSheet({ date: D }, false);
  b.querySelectorAll('[data-mv]').forEach(q => q.onclick = () => { gameM = addMonths(gameM, +q.dataset.mv); gameDay = ''; dayDraw(); }); wireTx(b);
  b.querySelectorAll('[data-d]').forEach(q => q.onclick = () => { gameDay = gameDay === q.dataset.d ? '' : q.dataset.d; dayDraw(); if (gameDay) b.querySelector('.gsel').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
}
// 這個月的限定：還差幾天、拿到了、或是來不及了就先看下個月的
function monCard() {
  const M = Game.month(), n = +M.m.slice(5), nx = n % 12 + 1, later = Game.monItem(nx), z = M.got ? M.got !== 'sun' && (([s, k]) => ({ s, k, id: M.got }))(M.got.split('.')) : M.item, w = Math.min(100, M.n / Game.FULL * 100);
  const next = later ? $t`${moName(nx)}是「${lookName(later.id)}」` : '';
  return `<button type="button" class="mgift ${M.got ? 'got' : ''}" id="gm1">${z ? thumb(z.s, z.k) : `<i class="lk-i sun">${SUN(40)}</i>`}<span><small>${$t`${moName(n)}限定`}</small><b>${z ? lookName(z.id) : $t`${Game.AGAIN} 個小太陽`}</b>${M.got ? `<em>${$t`拿到了`}${next ? DOT + next : ''}</em>` : `<u style="--w:${w}%" role="img" aria-label="${M.n} / ${Game.FULL}"></u><em>${M.can ? $t`再打卡 ${M.left} 天就送你` : $t`這個月來不及了，明年還有` + (next ? DOT + next : '')}</em>`}</span>${I.next}</button>`;
}
function stampDay(d, btn) {
  const from = box(btn), q = Game.check(d); if (!q) return; FX.play('party'); Mascot.setFace('love', 2200); Mascot.poke(); burst(); dayDraw();
  $(`#gb [data-d="${d}"] svg`)?.animate([{ transform: 'scale(2.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.86)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: calm ? 1 : 460, easing: 'cubic-bezier(.3,1.3,.5,1)' }); const old = $('#gs b'); old.textContent = st().game.sun - q.sun;
  suns(q.sun, from, box($('#gs')), setSuns); if (calm) setSuns(); toast(sayPrize(q) || $t`打卡好了，拿到 ${q.sun} 個小太陽`);
}

// 換裝和小窩共用的格子：點一下就看得到，還沒換到的可以先試，離開就換回來。
// o.L 是要列的 [地方, 代號]（代號空的是不戴），now 是那個地方現在放什麼，use 正式換上，show 是先看看，small 是小字，bar 是還沒拿到時下面說什麼，mix 是隨便搭
function lookGrid(b, o) {
  let on = null; const G = st().game, id = z => z.join('.');
  const draw = () => { $('#lg').innerHTML = o.L.map(([s, k]) => { const q = k && Game.item(s, k), have = !k || Game.has(s, k), worn = k && o.now(s) === k, cur = on ? id(on) === s + '.' + k : (k || o.L.length && !o.mon) ? o.now(s) === k : false;
      return `<button type="button" data-k="${k}" data-in="${s}" aria-pressed="${cur}" class="${have ? 'have' : ''} ${worn ? 'worn' : ''}">${k ? thumb(s, k) : o.none}<b>${k ? tr(q.n) : o.noneN}</b><small>${!k ? '' : o.small?.(s, k, q, worn, have) || (worn ? o.wornN : have ? $t`已有` : q.day ? $t`連續 ${q.day} 天` : q.all ? $t`一共 ${q.all} 天` : `${SUN(16)}${q.p}`)}</small></button>`; }).join('');
    $('#lg').querySelectorAll('button').forEach(z => z.onclick = () => pick(z.dataset.in, z.dataset.k)); bar(); };
  const bar = () => { const e = $('#lb'), q = on && Game.item(...on); e.classList.toggle('on', !!q); if (!q) { e.innerHTML = `<button type="button" class="cta lite" id="lr">${o.mixN}</button>`; $('#lr').onclick = () => { o.mix(); draw(); }; return; }
    const n = q.p - G.sun; e.innerHTML = q.day ? `<p>${$t`連續打卡 ${q.day} 天就送你，最長 ${G.best} 天`}</p>` : q.all ? `<p>${$t`一共打卡 ${q.all} 天就送你，現在 ${Game.total()} 天`}</p>` : q.mon ? `<p>${monSay(q)}</p>` : n > 0 ? `<p>${YARD[on[0]] ? $t`先看看，還差 ${n} 個小太陽` : $t`試穿中，還差 ${n} 個小太陽`}</p>` : `<button type="button" class="cta" id="ly">${$t`用 ${q.p} 個小太陽換`}</button>`;
    if ($('#ly')) $('#ly').onclick = () => { const [s, k] = on; if (!Game.buy(s, k)) return; o.use(s, k); on = null; prizes.push(...[Game.sync()].filter(Boolean)); setSuns(); draw(); FX.play('party'); Mascot.setFace('happy', 2200); Mascot.poke(); burst(); toast($t`「${lookName(s + '.' + k)}」是你的了！`); }; };
  const pick = (s, k) => { const y = b.scrollTop; if (!k || Game.has(s, k)) { on = null; o.use(s, o.mon && o.now(s) === k ? '' : k); prizes.push(...[Game.sync()].filter(Boolean)); setSuns(true); } else { on = [s, k]; o.show(s, k); } draw(); b.scrollTop = y; };
  draw();
}
const monSay = q => { const M = Game.month(); return q.mon === +M.m.slice(5) && !M.got ? $t`${moName(q.mon)}打卡滿 ${Game.FULL} 天就送你，現在 ${M.n} 天` : $t`${moName(q.mon)}打卡滿 ${Game.FULL} 天就送你`; };
const chipRow = (L, on) => `<div class="picks one" id="ls">${L.map(([k, n]) => `<button type="button" data-s="${k}" class="${k === on ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const chipWire = (b, go) => { b.querySelectorAll('[data-s]').forEach(q => q.onclick = () => go(q.dataset.s)); const q = b.querySelector('#ls .on'); q.parentNode.scrollLeft = q.offsetLeft - q.parentNode.offsetLeft - 90; };
// 隨便搭：每個地方從已經有的裡面挑，也可能空著
const anyOf = (L, s, bare) => { const K = Object.keys(L[s]).filter(k => Game.has(s, k)); if (bare) K.push('', ''); return K[Math.floor(Math.random() * K.length)] || ''; };

// 換裝：每月限定從這個月排起，拿到一款才看得到下一款；別的分類只列已經拿到的限定
function lookSheet() {
  const G = st().game, s = lookTab, mon = s === 'mon', m0 = +today().slice(5, 7);
  const L = mon ? Array.from({ length: 12 }, (_, i) => (m0 + i - 1) % 12 + 1).flatMap(m => { const A = Game.MONS.filter(z => z.q.mon === m), n = A.filter(z => Game.has(z.s, z.k)).length; return A.slice(0, n + 1).reverse().map(z => [z.s, z.k]); }) : [...(LOOKS[s].plain ? [] : [[s, '']]), ...Object.entries(LOOKS[s]).filter(([k, q]) => !q.mon || Game.has(s, k)).map(([k]) => [s, k])];
  sheet(`${gameHead()}${chipRow([['mon', $t`每月限定`], ...SLOTS], s)}${PIN}${mon ? `<p class="sub">${$t`當月打卡滿 ${Game.FULL} 天就送。錯過了明年還有，再拿一次會換新顏色。`}</p>` : ''}<div class="looks" id="lg"></div><div class="lbar" id="lb"></div>`, { init(b) {
    gameWire(b); chipWire(b, k => { lookTab = k; lookSheet(); });
    lookGrid(b, { L, mon, none: thumb('fla', 'plain'), noneN: $t`不戴`, wornN: $t`穿著`, now: z => G.look[z] || (LOOKS[z].plain ? 'plain' : ''), show(z, k) { Mascot.wear({ ...G.look, [z]: k }); Mascot.poke(); }, use(z, k) { Game.wear(z, k); Mascot.wear(G.look); Mascot.poke(); },
      small: mon ? (z, k, q, worn, have) => { const M = Game.month(); return `${moName(q.mon)}${worn ? `${DOT}${$t`穿著`}` : have ? `${DOT}${$t`已有`}` : q.mon === m0 && !M.got ? `${DOT}${M.n} / ${Game.FULL}` : ''}`; } : null,
      mixN: $t`隨便搭一套`, mix() { for (const [z] of SLOTS) if (z !== 'eye') Game.wear(z, anyOf(LOOKS, z, z !== 'fla')); Mascot.wear(G.look); Mascot.poke(); Mascot.setFace('happy', 1200); } }); } });
}

/* ---------- 小窩 ---------- */
// 首頁的擺設跟著天空圖的位置放（--k 是天空圖一格等於幾 px，reposition 算好）。佈置的時候天空和擺設一起移到面板上面，直接看得到
const PLACES = [['hut', $t`房子`], ['big', $t`大樹`], ['air', $t`天上`], ['bit', $t`小東西`]];
let yardTab = 'hut', yardWas = {};
document.querySelector('#ridge').style.clipPath = `polygon(${RIDGE.map(([x, y]) => `${x}% ${y}%`).join()},100% 100%,0 100%)`;
// 大樹那邊的草一叢一叢沿著坡長，不是排成一條水平線
function slope(e, y) { const [x, , w] = YPOS.big, L = x - w / 2, T = y - w, A = [656, 680, 728, 752, 777], t = ridgeY(A.at(-1)) - 26, b = ridgeY(A[0]) + 8;
  const d = ['M0 0Q1-9-2-13q6 4 7 13zM6 0Q7-12 11-16q-2 9 0 16z', 'M0 0q0-8-4-11 6 2 8 11zM5 0q1-9 6-13-3 7-1 13z', 'M0 0q0-9-5-13 7 3 9 13zM6 0q1-8 5-11-2 6 0 11z'];
  const m = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${L} ${t} ${w} ${b - t}">${A.map((q, i) => `<path transform="translate(${q - 5} ${(ridgeY(q) + 5).toFixed(1)}) scale(1.35 1.4)" d="${d[i % 3]}"/>`).join('')}</svg>`)}") 0 0/100% 100% no-repeat`;
  e.style.cssText = `left:0;right:0;top:${(t - T) / w * 100}%;height:${(b - t) / w * 100}%;-webkit-mask:${m};mask:${m}`; }
function drawYard(Y = st().game.yard, pop) {
  for (const [s, [x, y, w]] of Object.entries(YPOS)) { const k = Y[s] || ''; if ((yardWas[s] || '') === k) continue; yardWas[s] = k; $(`#yard [data-at=${s}]`)?.remove(); if (!k) continue;
    const e = el('div', 'yd-i', `${s === 'bit' ? '<u></u>' : ''}<i style="--x:${yardXY(s, k)[0]};--y:${yardXY(s, k)[1]}"><b></b><s></s></i>${s === 'air' ? '' : '<em></em>'}`); e.dataset.at = s; const Y0 = s === 'big' ? sink(YARD.big[k].f) : y; e.style.cssText = `--px:${x};--py:${Y0};--w:${w};z-index:${Object.keys(YPOS).indexOf(s)}`; if (s === 'big') slope(e.querySelector('em'), Y0); $('#yard').append(e);
    if (pop && !calm) e.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
}
// 天空和擺設一起跟著金額上下移（--yo），山坡永遠在金額那裡，擺設不會壓到字、也不會被麻糬擋住；天上的讓開選單按鈕，小東西往左讓開「可花用」。回傳移了多少
let yardUp = 0;
function yardFit(k, X0) { // X0：景色的中心在哪
  const e = screen_; e.style.setProperty('--k', k); e.style.setProperty('--cx', X0 + 'px'); e.style.setProperty('--bg', (bigOn ? 2400 : 900) * k + 'px auto'); // 大螢幕換成加寬的天空（sky-*-w.webp）
  if (view !== 'home') return yardUp;
  let t = 5; for (let q = $('#bal'); q && q !== screen_; q = q.offsetParent) t += q.offsetTop; yardUp = dockOn && landOn && body.classList.contains('yd') ? Math.round(screen_.clientHeight * .7 - 606 * k) : Math.min(150, Math.round(t - 602 * k)); e.style.setProperty('--yo', yardUp + 'px');
  const [x, y, w] = YPOS.air, b = $('#menu'), top = (y - w) * k + yardUp, left = X0 + (x - 450 - w / 2) * k, bot = $('header').offsetTop + b.offsetHeight, over = $('header').offsetLeft + b.offsetWidth - 4 - left;
  const pad = dockOn && !body.classList.contains('yd'), Z = pad ? .8 : 1, low = Math.max(0, Math.round(bot - 4 - top)), dip = pad || low <= 16; e.style.setProperty('--ay', dip ? low + 'px' : '0px'); // 差一點就往下移，差很多才往右
  e.style.setProperty('--ax', !dip && over > 0 ? Math.round(Math.min(over, X0 - 24 - left - w * k)) + 'px' : '0px');
  const [X, , w2] = YPOS.bit; e.style.setProperty('--bx', Math.min(0, Math.round(X0 - $('#balance>span').offsetWidth / 2 - 3 - (X0 + (X - 450 + w2 * Z / 2) * k))) + 'px');
  // iPad 橫著拿，兩旁是卡片：擺設縮小一點、往中間靠，腳還是踩在坡上
  const c = $('#hsum'), half = pad && landOn && c.offsetWidth ? X0 - $('#side').offsetLeft - c.offsetLeft - c.offsetWidth - 6 : 1e4;
  for (const [s, v] of [['hut', 'h'], ['big', 't'], ['air', 'a']]) { const [x, , w] = YPOS[s], m = (x - 450) * k, r = w * k * Z / 2, d = !pad ? 0 : m < 0 ? Math.max(0, r - half - m) : Math.min(0, half - m - r); if (s === 'air') { if (pad) e.style.setProperty('--ax', d + 'px'); continue; } e.style.setProperty(`--${v}x`, d + 'px'); e.style.setProperty(`--${v}y`, d ? (ridgeY(x + d / k) - ridgeY(x)) * k + 'px' : '0px'); }
  return yardUp;
}
function yardSheet() {
  const G = st().game, s = yardTab;
  sheet(`${gameHead()}${chipRow(PLACES, s)}${PIN}<div class="looks yl" id="lg"></div><div class="lbar" id="lb"></div>`, { init(b) {
    gameWire(b); chipWire(b, k => { yardTab = k; yardSheet(); });
    lookGrid(b, { L: [[s, ''], ...Object.keys(YARD[s]).map(k => [s, k])], none: '<i class="lk-i no" aria-hidden="true"></i>', noneN: $t`不擺`, wornN: $t`擺著`, now: z => G.yard[z] || '', show(z, k) { drawYard({ ...G.yard, [z]: k }, true); }, use(z, k) { Game.put(z, k); drawYard(G.yard, true); Mascot.poke(); },
      mixN: $t`隨便佈置`, mix() { for (const [z] of PLACES) Game.put(z, anyOf(YARD, z, true)); drawYard(G.yard, true); Mascot.setFace('happy', 1200); } }); } });
}

// 徽章：拿到的有顏色，還沒的看得到做到哪
const medal = (b, on) => `<span class="mdl ${on ? '' : 'off'}" style="--k:${b.c}"><svg viewBox="0 0 80 80" aria-hidden="true"><path fill="var(--k)" d="${Array.from({ length: 48 }, (_, i) => { const a = Math.PI * i / 24, r = 35 + 3 * Math.cos(12 * a); return `${i ? 'L' : 'M'}${(40 + Math.sin(a) * r).toFixed(1)} ${(40 - Math.cos(a) * r).toFixed(1)}`; }).join('')}Z"/><circle cx="40" cy="40" r="28" fill="#fffaf5"/></svg>${art(b.i)}</span>`;
function badgeSheet() {
  const G = st().game, L = Game.mine(), B = Game.BADGES.map(b => ({ b, on: G.done.includes(b.id), v: Math.min(b.to, b.v(L)) })).sort((x, y) => y.on - x.on);
  sheet(`${gameHead()}<p class="sub">${$t`拿到 ${G.done.length} 個，一共 ${B.length} 個`}</p>${PIN}<div class="bdg">${B.map(({ b, on, v }) => `<div class="${on ? 'on' : ''}">${medal(b, on)}<b>${b.n}</b><small>${b.s}</small><u style="--w:${on ? 100 : b.to > 1 ? v / b.to * 100 : 0}%" aria-hidden="true"></u><em>${on ? $t`拿到了` : b.to > 1 ? `${v} / ${b.to}` : `${SUN(15)}+${b.sun}`}</em></div>`).join('')}</div>`, { init: gameWire });
}

/* ---------- 聊天 ---------- */
const GAME_RE = { zh: { yard: /小[窩窝]|[佈布]置|裝飾|擺設/, mon: /限定/, day: /打卡|簽到/, look: /換[裝装]|換衣服|換造型|造型|衣櫃|打扮/, sun: /小太陽|徽章/ }, en: { yard: /\bdecorat\w*|\bmochi'?s home\b/, mon: /\blimited (?:edition|look|item|outfit)s?\b|\bmonthly (?:look|gift|outfit)s?\b/, day: /\bcheck[- ]?in\b/, look: /\b(?:outfits?|dress up|wardrobe|costumes?|change (?:your|mochi'?s) (?:look|clothes|outfit))\b/, sun: /\b(?:little )?suns\b|\bbadges?\b/ }, ja: { yard: /おうち|飾り|模様替え/, mon: /限定/, day: /チェックイン|出席/, look: /着替え|着せ替え|衣装|コーデ/, sun: /おひさま|バッジ/ }, ko: { yard: /집\s?꾸미|장식/, mon: /한정/, day: /출석|체크인/, look: /옷장|갈아\s?입|꾸미기|의상/, sun: /해님|햇님|배지/ }, es: { yard: /\bdecora\w*|\bcasita\b/, mon: /\bedici[oó]n limitada\b/, day: /\bfichar\b|\bcheck[- ]?in\b/, look: /\b(?:disfra\w*|vestuario|c[aá]mbia(?:te|r) (?:de )?(?:ropa|look))\b/, sun: /\bsol(?:ecitos|es)\b|\binsignias?\b/ } };
async function gameTalk(raw) { // 句子裡有金額就是在記帳，不攔
  const q = GAME_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || GAME_RE.en, t = ZH ? norm(raw) : raw.toLowerCase(); if (/\d/.test(t)) return false;
  if (q.yard.test(t)) { await bot($t`來佈置小窩吧！`); gameSheet('yard'); return true; }
  if (q.mon.test(t)) { const M = Game.month(); lookTab = 'mon'; await bot(M.got ? $t`這個月的限定拿到了！` : M.item ? $t`這個月的限定是「${lookName(M.item.id)}」，打卡 ${M.n} 天了，滿 ${Game.FULL} 天就送你。` : $t`這個月的限定你都有了，滿 ${Game.FULL} 天改送 ${Game.AGAIN} 個小太陽。`); chips([[$t`看每月限定`, () => gameSheet('look')], [$t`看打卡月曆`, () => gameSheet('day')]]); return true; }
  if (q.look.test(t)) { await bot($t`來換一套吧！`); gameSheet('look'); return true; }
  if (q.day.test(t)) { const r = Game.check(); if (r) { FX.play('party'); Mascot.setFace('happy', 2000); prizes.push({ ...r, sun: 0 }); } await bot(r ? $t`打卡好了，拿到 ${r.sun} 個小太陽。連續 ${Game.streak()} 天了！` : $t`今天打過卡了，連續 ${Game.streak()} 天。`); refresh(); chips([[$t`看打卡月曆`, () => gameSheet('day')], $t`今天花了多少？`]); return true; }
  if (q.sun.test(t)) { await bot($t`你有 ${st().game.sun} 個小太陽，拿到 ${st().game.done.length} 個徽章。`); chips([[$t`換裝`, () => gameSheet('look')], [$t`佈置小窩`, () => gameSheet('yard')], [$t`看徽章`, () => gameSheet('badge')]]); return true; }
  return false;
}
