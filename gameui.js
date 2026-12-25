// 打卡、換裝、徽章的面板，首頁的小太陽和衣架，還有聊天裡的說法。規則在 game.js，造型在 looks.js
const SUN = s => `<svg class="sol" width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><path fill="#f9a13e" d="${Array.from({ length: 20 }, (_, i) => { const a = Math.PI * i / 10, r = i % 2 ? 14 : 19; return `${i ? 'L' : 'M'}${(20 + Math.sin(a) * r).toFixed(1)} ${(20 - Math.cos(a) * r).toFixed(1)}`; }).join('')}Z" stroke="#f9a13e" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="12.500" fill="#ffd45c"/><path d="M29 28.700A12.500 12.500 0 0 1 9.500 26.800a14 14 0 0 0 19.500 1.900z" fill="#f7b13c" opacity=".7"/><g fill="#33406b"><ellipse cx="16" cy="19.500" rx="1.500" ry="2.300"/><ellipse cx="24" cy="19.500" rx="1.500" ry="2.300"/></g><g fill="#ff8f7a" opacity=".7"><ellipse cx="12.500" cy="23" rx="2" ry="1.200"/><ellipse cx="27.500" cy="23" rx="2" ry="1.200"/></g></svg>`;
const CLOUD = '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#b9dcf5" d="M11 31a7.500 7.500 0 0 1-.8-15A10.500 10.500 0 0 1 30 14.500 8.500 8.500 0 0 1 30 31z"/><path fill="#7fb8e3" opacity=".6" d="M11 31a7.500 7.500 0 0 1-6.500-4c6 2.500 23 2.500 33.500-3.500A8.500 8.500 0 0 1 30 31z"/><g fill="#33406b"><ellipse cx="16.500" cy="21" rx="1.400" ry="2.200"/><ellipse cx="24" cy="21" rx="1.400" ry="2.200"/></g></svg>';
const SLOTS = [['fla', $t`口味`], ['ear', $t`耳朵`], ['hat', $t`頭上`], ['fac', $t`臉上`], ['bod', $t`身上`]], lookAt = Object.keys(LOOKS).flatMap(s => Object.keys(LOOKS[s]).map(k => s + '.' + k));
const thumb = (s, k) => { const n = lookAt.indexOf(s + '.' + k); return `<i class="lk-i" style="--x:${n % 8 / 7 * 100}%;--y:${Math.floor(n / 8) / 6 * 100}%" aria-hidden="true"></i>`; };
let gameTab = 'day', lookTab = 'fla', gameM = '', gameDay = '', prizes = [];
const dress = () => Mascot.wear(st().game.look);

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
const lookName = id => { const [s, k] = id.split('.'); return tr(LOOKS[s][k].n); };
const sayPrize = q => q.looks.length ? $t`連續 ${q.looks[0].q.day} 天！「${lookName(q.looks[0].id)}」送你！` : q.miles.length ? $t`連續 ${q.miles.at(-1)[0]} 天！多送你 ${q.miles.reduce((a, m) => a + m[1], 0)} 個小太陽！` : q.badges.length ? $t`拿到徽章「${q.badges.at(-1).n}」！` : '';
// 紀錄變動之後，看有沒有新的獎勵；在首頁就讓小太陽飛上去，在別的頁面先記著，回首頁再說
function reward() {
  const q = Game.sync(); if (q) prizes.push(q); if (view !== 'home' || stage) return; gamePill(); if (!prizes.length) return;
  const L = prizes; prizes = []; const n = L.reduce((a, z) => a + z.sun, 0), all = { looks: L.flatMap(z => z.looks), miles: L.flatMap(z => z.miles), badges: L.flatMap(z => z.badges) }, text = sayPrize(all);
  setTimeout(() => { if (view !== 'home' || stage) return; const m = Mascot.pos(); suns(n, { x: m.x - 5, y: m.y - 5, w: 10, h: 10 }, box($('#gm')), () => gamePill(true)); if (text) { clearTimeout(moodT); Mascot.setFace('happy', 2600); bubble(text, 5200); } }, 1000);
}

/* ---------- 面板 ---------- */
const gameHead = () => `<div class="gh"><h2>${{ day: $t`打卡`, look: $t`換裝`, badge: $t`徽章` }[gameTab]}</h2><span class="gsun" id="gs" aria-label="${$t`${st().game.sun} 個小太陽`}">${SUN(24)}<b>${st().game.sun}</b></span></div>${pickRow('gt', gameTab, [['day', $t`打卡`], ['look', $t`換裝`], ['badge', $t`徽章`]])}`;
const gameWire = b => b.querySelectorAll('[data-gt]').forEach(q => q.onclick = () => q.dataset.gt !== gameTab && gameSheet(q.dataset.gt));
const setSuns = () => { const e = $('#gs'); if (e) { e.querySelector('b').textContent = st().game.sun; e.ariaLabel = $t`${st().game.sun} 個小太陽`; if (!calm) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 380 }); } };
function gameSheet(tab = gameTab) { gameTab = tab; ({ day: daySheet, look: lookSheet, badge: badgeSheet })[tab](); }

// 打卡：這一輪走到哪、月曆、怎麼拿小太陽
function daySheet() {
  gameM = ym(new Date()); gameDay = '';
  sheet(`${gameHead()}${PIN}<div id="gb"></div>`, { init(b) { gameWire(b); dayDraw(); sheetAgain = dayDraw; } });
}
function dayDraw() {
  const t = today(), G = st().game, on = G.days[t] !== undefined, n = Game.streak(), rec = G.days[t] || 0, base = Math.floor(Math.max(0, n - (on ? 1 : 0)) / 7) * 7, nx = Game.next(n), look = Game.LOCKED.find(q => q.q.day > G.best);
  const m = gameM, N = Stat.days(m).n, lead = new Date(m + '-01T12:00').getDay(), first = Object.keys(G.days).sort()[0]?.slice(0, 7) || ym(new Date());
  const cell = d => { const k = G.days[d], q = k > 0 ? $t`有記帳` : k === 0 ? $t`有打卡` : Game.open(d) ? $t`可以補打卡` : ''; return `<button type="button" data-d="${d}" class="${d === t ? 'now' : ''} ${k === undefined && Game.open(d) && d !== t ? 'mk' : ''}" aria-pressed="${d === gameDay}" aria-label="${md(d)} ${q}" ${d > t ? 'disabled' : ''}><em>${+d.slice(8)}</em>${k > 0 ? SUN(30) : k === 0 ? CLOUD : ''}</button>`; };
  const road = Array.from({ length: 7 }, (_, i) => { const d = base + i + 1, v = Game.mile(d); return `<li class="${d <= n ? 'on' : ''} ${v ? 'gift' : ''}" ${d === n + 1 && !on ? 'aria-current="step"' : ''}>${d <= n ? SUN(34) : `<u>${v ? '+' + v : ''}</u>`}<small>${d}</small></li>`; }).join('');
  const D = gameDay, L = D ? st().tx.filter(x => x.date === D && !x.sub && !x.debt && !x.inc) : [], can = D && D !== t && Game.open(D);
  $('#gb').innerHTML = `<div class="gday ${on ? 'on' : ''}"><strong>${n}</strong><span><b>${$t`天連續打卡`}</b><small>${$t`再 ${nx - n} 天，多拿 ${Game.mile(nx)} 個小太陽`}</small></span></div><ol class="road">${road}</ol>
  ${on ? rec ? `<p class="gok">${$t`今天記了 ${rec >= Game.MAX ? rec + '+' : rec} 筆，做得好！`}</p>` : `<button class="cta" id="gr">${$t`記一筆，再拿 ${Game.REC} 個小太陽`}</button>` : `<button class="cta" id="gc">${$t`打卡，拿 ${Game.STAMP} 個小太陽`}</button>`}
  <div class="mon"><button class="round" data-mv="-1" aria-label="${$t`上個月`}" ${m > first ? '' : 'disabled'}>${I.prev}</button><b>${$t`${+m.slice(0, 4) === new Date().getFullYear() ? moName(+m.slice(5)) : ymName(m)}打卡 ${Game.inMonth(m)} 天`}</b><button class="round" data-mv="1" aria-label="${$t`下個月`}" ${m < ym(new Date()) ? '' : 'disabled'}>${I.next}</button></div>
  <div class="cal gcal">${WEEK.map(w => `<b>${w}</b>`).join('')}${'<s></s>'.repeat(lead)}${Array.from({ length: N }, (_, i) => cell(`${m}-${pad(i + 1)}`)).join('')}</div>
  ${D ? `<div class="gsel"><div class="day"><b>${dayName(D) === md(D) ? '' : dayName(D) + GAP}${dayName(D) === md(D) ? '' : ' '}${md(D)}</b></div>${can ? `<div class="gfix"><button class="pill" id="gf">${$t`補記一筆`}</button><button class="pill lite" id="gz">${L.length ? $t`補打卡` : $t`這天沒花錢`}</button></div>` : ''}${L.slice(0, 5).map(x => txRow(x, false)).join('') || `<p class="sub">${can ? $t`這天沒有打卡，還可以補。` : G.days[D] === 0 ? $t`這天有打卡，沒有記帳。` : $t`這天沒有紀錄。`}</p>`}</div>` : `<p class="dtk gk">${SUN(18)}${$t`有記帳`}${CLOUD}${$t`有打卡`}</p>`}
  <h3>${$t`怎麼拿小太陽`}</h3><ul class="how"><li><b>+${Game.STAMP}</b><span>${$t`每天打卡，記一筆就算打卡`}</span></li><li><b>+${Game.REC}</b><span>${$t`每記一筆，一天最多算 ${Game.MAX} 筆`}</span></li><li><b>+30</b><span>${$t`連續打卡每滿 7 天，滿 30 天多拿 100`}</span></li>${look ? `<li><b>${thumb(look.s, look.k)}</b><span>${$t`連續打卡 ${look.q.day} 天，送你「${lookName(look.id)}」`}</span></li>` : ''}</ul><p class="sub">${$t`漏掉的日子，${Game.BACK} 天內都可以補。`}<br>${$t`小太陽只能換造型，不是錢。`}</p>`;
  const b = $('#gb'); if ($('#gc')) $('#gc').onclick = e => stampDay(t, e.currentTarget); if ($('#gr')) $('#gr').onclick = () => txSheet({}, false); if ($('#gz')) $('#gz').onclick = e => stampDay(D, e.currentTarget); if ($('#gf')) $('#gf').onclick = () => txSheet({ date: D }, false);
  b.querySelectorAll('[data-mv]').forEach(q => q.onclick = () => { gameM = addMonths(gameM, +q.dataset.mv); gameDay = ''; dayDraw(); }); wireTx(b);
  b.querySelectorAll('[data-d]').forEach(q => q.onclick = () => { gameDay = gameDay === q.dataset.d ? '' : q.dataset.d; dayDraw(); if (gameDay) b.querySelector('.gsel').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
}
function stampDay(d, btn) {
  const from = box(btn), q = Game.check(d); if (!q) return; Mascot.setFace('happy', 2200); Mascot.poke(); burst(); dayDraw();
  $(`#gb [data-d="${d}"] svg`)?.animate([{ transform: 'scale(2.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.86)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: calm ? 1 : 460, easing: 'cubic-bezier(.3,1.3,.5,1)' }); const old = $('#gs b'); old.textContent = st().game.sun - q.sun;
  suns(q.sun, from, box($('#gs')), setSuns); if (calm) setSuns(); toast(sayPrize(q) || $t`打卡好了，拿到 ${q.sun} 個小太陽`);
}

// 換裝：點一下就穿在上面的麻糬身上；還沒換到的可以先試穿，離開就換回來
function lookSheet() {
  let tryK = null; const G = st().game, s = lookTab, now = () => G.look[s] || (s === 'fla' ? 'plain' : '');
  sheet(`${gameHead()}<div class="picks one" id="ls">${SLOTS.map(([k, n]) => `<button type="button" data-s="${k}" class="${k === s ? 'on' : ''}">${n}</button>`).join('')}</div>${PIN}<div class="looks" id="lg"></div><div class="lbar" id="lb"></div>`, { init(b) {
    gameWire(b); b.querySelectorAll('[data-s]').forEach(q => q.onclick = () => { lookTab = q.dataset.s; lookSheet(); }); { const q = b.querySelector('#ls .on'); q.parentNode.scrollLeft = q.offsetLeft - q.parentNode.offsetLeft - 90; }
    const L = [...(s === 'fla' ? [] : [['', { n: '' }]]), ...Object.entries(LOOKS[s])];
    const draw = () => { const cur = tryK ?? now(); $('#lg').innerHTML = L.map(([k, q]) => { const have = !k || Game.has(s, k), n = k ? tr(q.n) : $t`不戴`;
        return `<button type="button" data-k="${k}" aria-pressed="${k === cur}" class="${have ? 'have' : ''} ${k === now() ? 'worn' : ''}">${k ? thumb(s, k) : thumb('fla', 'plain')}<b>${n}</b><small>${!k ? '' : k === now() ? $t`穿著` : have ? $t`已有` : q.day ? $t`連續 ${q.day} 天` : `${SUN(16)}${q.p}`}</small></button>`; }).join('');
      $('#lg').querySelectorAll('button').forEach(z => z.onclick = () => pick(z.dataset.k)); bar(); };
    const bar = () => { const e = $('#lb'), q = tryK && LOOKS[s][tryK]; e.classList.toggle('on', !!q); if (!q) { e.innerHTML = `<button type="button" class="cta lite" id="lr">${$t`隨便搭一套`}</button>`; $('#lr').onclick = mix; return; }
      const n = q.p - G.sun; e.innerHTML = q.day ? `<p>${$t`連續打卡 ${q.day} 天就送你，最長 ${G.best} 天`}</p>` : n > 0 ? `<p>${$t`試穿中，還差 ${n} 個小太陽`}</p>` : `<button type="button" class="cta" id="ly">${$t`用 ${q.p} 個小太陽換`}</button>`;
      if ($('#ly')) $('#ly').onclick = () => { const k = tryK; if (!Game.buy(s, k)) return; Game.wear(s, k); tryK = null; prizes.push(...[Game.sync()].filter(Boolean)); setSuns(); draw(); Mascot.wear(G.look); Mascot.setFace('happy', 2200); Mascot.poke(); burst(); toast($t`「${lookName(s + '.' + k)}」是你的了！`); }; };
    const pick = k => { if (!k || Game.has(s, k)) { tryK = null; Game.wear(s, k); Mascot.wear(G.look); } else { tryK = k; Mascot.wear({ ...G.look, [s]: k }); } Mascot.poke(); const y = b.scrollTop; draw(); b.scrollTop = y; };
    const mix = () => { for (const [z] of SLOTS) { const K = Object.keys(LOOKS[z]).filter(k => Game.has(z, k)); if (z !== 'fla') K.push('', ''); Game.wear(z, K[Math.floor(Math.random() * K.length)]); } Mascot.wear(G.look); Mascot.poke(); Mascot.setFace('happy', 1200); draw(); };
    draw(); } });
}

// 徽章：拿到的有顏色，還沒的看得到做到哪
const medal = (b, on) => `<span class="mdl ${on ? '' : 'off'}" style="--k:${b.c}"><svg viewBox="0 0 80 80" aria-hidden="true"><path fill="var(--k)" d="${Array.from({ length: 48 }, (_, i) => { const a = Math.PI * i / 24, r = 35 + 3 * Math.cos(12 * a); return `${i ? 'L' : 'M'}${(40 + Math.sin(a) * r).toFixed(1)} ${(40 - Math.cos(a) * r).toFixed(1)}`; }).join('')}Z"/><circle cx="40" cy="40" r="28" fill="#fffaf5"/></svg>${art(b.i)}</span>`;
function badgeSheet() {
  const G = st().game, L = Game.mine(), B = Game.BADGES.map(b => ({ b, on: G.done.includes(b.id), v: Math.min(b.to, b.v(L)) })).sort((x, y) => y.on - x.on);
  sheet(`${gameHead()}<p class="sub">${$t`拿到 ${G.done.length} 個，一共 ${B.length} 個`}</p>${PIN}<div class="bdg">${B.map(({ b, on, v }) => `<div class="${on ? 'on' : ''}">${medal(b, on)}<b>${b.n}</b><small>${b.s}</small>${on ? `<em>${$t`拿到了`}</em>` : b.to > 1 ? `<u style="--w:${v / b.to * 100}%" role="img" aria-label="${v} / ${b.to}"></u><em>${v} / ${b.to}</em>` : `<em>${SUN(15)}+${b.sun}</em>`}</div>`).join('')}</div>`, { init: gameWire });
}

/* ---------- 聊天 ---------- */
const GAME_RE = { zh: { day: /打卡|簽到/, look: /換[裝装]|換衣服|換造型|造型|衣櫃|打扮/, sun: /小太陽|徽章/ }, en: { day: /\bcheck[- ]?in\b/, look: /\b(?:outfits?|dress up|wardrobe|costumes?|change (?:your|mochi'?s) (?:look|clothes|outfit))\b/, sun: /\b(?:little )?suns\b|\bbadges?\b/ }, ja: { day: /チェックイン|出席/, look: /着替え|着せ替え|衣装|コーデ/, sun: /おひさま|バッジ/ }, ko: { day: /출석|체크인/, look: /옷장|갈아\s?입|꾸미기|의상/, sun: /해님|햇님|배지/ }, es: { day: /\bfichar\b|\bcheck[- ]?in\b/, look: /\b(?:disfra\w*|vestuario|c[aá]mbia(?:te|r) (?:de )?(?:ropa|look))\b/, sun: /\bsol(?:ecitos|es)\b|\binsignias?\b/ } };
async function gameTalk(raw) { // 句子裡有金額就是在記帳，不攔
  const q = GAME_RE[ZH || LANG !== 'ja' && /[\u4e00-\u9fff]/.test(raw) ? 'zh' : LANG] || GAME_RE.en, t = ZH ? norm(raw) : raw.toLowerCase(); if (/\d/.test(t)) return false;
  if (q.look.test(t)) { await bot($t`來換一套吧！`); gameSheet('look'); return true; }
  if (q.day.test(t)) { const r = Game.check(); if (r) { Mascot.setFace('happy', 2000); prizes.push({ ...r, sun: 0 }); } await bot(r ? $t`打卡好了，拿到 ${r.sun} 個小太陽。連續 ${Game.streak()} 天了！` : $t`今天打過卡了，連續 ${Game.streak()} 天。`); refresh(); chips([[$t`看打卡月曆`, () => gameSheet('day')], $t`今天花了多少？`]); return true; }
  if (q.sun.test(t)) { await bot($t`你有 ${st().game.sun} 個小太陽，拿到 ${st().game.done.length} 個徽章。`); chips([[$t`換裝`, () => gameSheet('look')], [$t`看徽章`, () => gameSheet('badge')]]); return true; }
  return false;
}
