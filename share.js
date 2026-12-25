// 分享成圖片：一天、一週、一個月、一年。圖在手機裡用 canvas 畫好，交給系統的分享選單，不經過伺服器
let shP = 'd', shD = '', shHide = false; // 哪種期間、期間裡的某一天、要不要藏金額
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
// 圖片只載一次。線條圖（SVGA）先變成圖片，顆粒在這裡沒有，省略不影響
const shImg = {}, shLoad = u => shImg[u] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete shImg[u]; no(Error(u)); }; i.src = u; });
const shArt = async k => { if (SVGA[k]) { const i = await shLoad('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 60 60">${SVGA[k].replace(/<[a-z]+ [^>]*url\(#grain\)[^>]*\/>/g, '')}</svg>`)); return [i, 0, 0, i.width, i.height]; } const i = await shLoad('art.webp'), w = i.width / 15, n = Math.max(0, SHEET.indexOf(k)); return [i, n % 15 * w, Math.floor(n / 15) * w, w, w]; };
const shMix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');

async function drawShot(o, hide) {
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
  text(Shot.title(o.k, o.d), SHW / 2, 116, 52, { w: 680, a: 'center', max: SHW - M * 2 });
  { g.save(); g.translate(SHW / 2, 602); g.scale(1, .1); const r = g.createRadialGradient(0, 0, 0, 0, 0, 200); r.addColorStop(0, '#33406b47'); r.addColorStop(1, '#33406b00'); g.fillStyle = r; g.fillRect(-200, -200, 400, 400); g.restore(); }
  const me = Mascot.photo(640, o.left >= 0 ? 'happy' : 'normal'); if (me) g.drawImage(me, SHW / 2 - 320, 392 - 320, 640, 640);
  // 支出、收入、留下。沒有收入、或收入不夠花時（一天一週很常見），改寫筆數，不寫「留下 −」
  const n = o.L.length, earn = !o.out && o.inc > 0; text(hide ? $t`記了` : earn ? $t`收入` : $t`支出`, SHW / 2, 672, 34, { a: 'center' }); text(hide ? $t`${n} 筆` : money(earn ? o.inc : o.out), SHW / 2, 772, 100, { w: 680, a: 'center', max: SHW - M * 2 });
  if (!hide && (!o.inc || earn)) text($t`${n} 筆`, SHW / 2, 824, 32, { a: 'center', w: 540, c: MUTE });
  else if (!hide) { const P = [[$t`收入`, money(o.inc)], o.left < 0 ? ['', $t`${n} 筆`] : [$t`留下`, money(o.left)]]; let s = 32; const W = () => P.map(([a, b]) => { g.font = `540 ${s}px ${font}`; const x = g.measureText(a).width; g.font = `660 ${s}px ${font}`; return [x && x + 12, (x && x + 12) + g.measureText(b).width]; }); let q = W(); while (q[0][1] + q[1][1] + 64 > SHW - M * 2 && s > SHF) { s -= 1; q = W(); }
    let x = (SHW - q[0][1] - q[1][1] - 64) / 2; P.forEach(([a, b], i) => { text(a, x, 824, s, { w: 540, c: MUTE }); text(b, x + q[i][0], 824, s, { w: 660 }); x += q[i][1] + 32; if (!i) { g.fillStyle = '#33406b40'; g.fillRect(x - 1, 800, 2, 28); x += 32; } }); }
  // 白色卡片
  g.save(); g.shadowColor = '#33406b1f'; g.shadowBlur = 40; g.shadowOffsetY = 12; box(M, top + 8, SHW - M * 2, cardH, 48, '#fff'); g.restore(); let y = top + 48;
  if (o.k === 'm') { const cw = IW / 7, D = {}; for (const x of o.L) if (x.amt < 0) D[x.date] = (D[x.date] || 0) - x.amt; const mx = capOf(D); WEEK.forEach((w, i) => text(w, IX + cw * (i + .5), y + 28, 26, { a: 'center', w: 560, c: MUTE, max: cw - 8 }));
    for (let i = 1; i <= +o.to.slice(8); i++) { const d = `${o.from.slice(0, 7)}-${pad(i)}`, q = lead + i - 1, x = IX + q % 7 * cw + 5, z = y + 54 + Math.floor(q / 7) * 80, v = D[d], late = d > today(), t = v ? .14 + .72 * Math.min(1, v / mx) ** .7 : 0; (v ? slabs : box)(x, z, cw - 10, 70, 20, v ? shMix(OUT, PAPER, t) : late ? '#fdf9f5' : '#faf1ea'); text(String(i), x + (cw - 10) / 2, z + 45, 28, { a: 'center', w: 600, c: t > .66 ? '#fff' : late ? '#b9bdd0' : INK }); } y += chartH; }
  if (o.bars.length) { const two = o.k === 'y', bw = IW / o.bars.length, base = y + 318, H = 262, V = o.bars.flatMap(b => two ? [b.inc, b.out] : [b.out]).sort((a, b) => b - a), cap = V[1] && V[0] > V[1] * 3 ? V[1] * 1.7 : V[0] || 1, best = Math.max(...o.bars.map(b => b.out)); // 有一根特別高（房租那天），就截短它，其他天才看得清楚
    const bar = (x, w, v, c) => { if (!v) return; const h = Math.max(12, Math.min(1, v / cap) * H); slabs(x, base - h, w, h, 14, c); if (v > cap) { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 4, base - h + 54); g.lineTo(x + w + 4, base - h + 36); g.stroke(); } return h; };
    g.fillStyle = '#33406b1a'; g.fillRect(IX, base + 2, IW, 3);
    o.bars.forEach((b, i) => { const x = IX + bw * i, mid = x + bw / 2; if (two) { bar(mid - 27, 25, b.inc, IN); bar(mid + 2, 25, b.out, OUT); } else { const w = Math.min(78, bw - 26), h = bar(mid - w / 2, w, b.out, b.out === best ? OUT : '#f9b596') || 0; if (!hide && b.out) text(short(b.out), mid, base - h - 14, 26, { a: 'center', w: 620, max: bw - 4 }); } text(b.n, mid, base + 44, 28, { a: 'center', w: 560, c: b.off ? '#b9bdd0' : MUTE, max: bw - 4 }); }); 
    if (two) { let x = SHW - IX; for (const [c, t] of [[OUT, $t`支出`], [IN, $t`收入`]]) { x -= text(t, x, y + 12, 26, { a: 'right', w: 560, c: MUTE }) + 14; g.beginPath(); g.arc(x - 6, y + 3, 9, 0, 7); g.fillStyle = c; g.fill(); x -= 40; } } y += chartH; }
  if (chartH && rows.length) { g.fillStyle = '#33406b14'; g.fillRect(IX, y + 12, IW, 2); y += 34; }
  rows.forEach((r, i) => { const z = y + i * rowH, day = o.k === 'd', s = 76; g.drawImage(...pics[i], IX, z + (rowH - s) / 2, s, s); const x = IX + s + 24, right = SHW - IX;
    if (day) { const up = r.amt > 0, w = hide ? 0 : text((up ? '+' : '') + money(r.amt), right, z + 64, 36, { a: 'right', w: 640, c: up ? '#12806f' : INK, max: 380 }); const own = r.note || itemOf(r).n, cat = CATS[r.cat].n; text(own, x, z + 50, 36, { max: right - x - w - 28 }); text(cat, x, z + 86, 26, { w: 520, c: MUTE, max: right - x - w - 28 }); }
    else { const pc = `${r.pct < 1 ? '<1' : Math.round(r.pct)}%`, w = text(hide ? pc : money(r.v), right, z + 52, 36, { a: 'right', w: 640, max: 380 }), nw = text(r.n, x, z + 52, 36, { max: right - x - w - 130 }); if (!hide) text(pc, x + nw + 16, z + 52, 28, { w: 540, c: MUTE }); box(x, z + 74, right - x, 14, 7, '#f6ede6'); slabs(x, z + 74, Math.max(14, (right - x) * r.v / rows[0].v), 14, 7, r.c); } });
  if (more) text($t`還有 ${more} 筆`, SHW / 2, y + rows.length * rowH + 38, 28, { a: 'center', w: 540, c: MUTE });
  { const t = $t`麻糬記帳`, z = cv.height - 66; g.font = `640 30px ${font}`; const w = g.measureText(t).width, x = (SHW - w - 60) / 2; g.save(); g.beginPath(); g.arc(x + 23, z, 23, 0, 7); g.clip(); g.drawImage(logo, x - 3, z - 26, 52, 52); g.restore(); text(t, x + 60, z + 11, 30, { w: 640, c: MUTE }); }
  return cv;
}

const canShare = () => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [new File(['a'], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
function shareSheet(k, d) {
  if (k) shP = k; shD = d || shD || today(); if (shD > today()) shD = today(); let file = null, turn = 0, url = '';
  const go = canShare();
  sheet(`<h2>${$t`分享成圖片`}</h2>${pickRow('sh', shP, [['d', $t`天`], ['w', $t`週`], ['m', $t`月`], ['y', $t`年`]])}<div class="mon shm"><button class="round" type="button" aria-label="${$t`往前`}">${I.prev}</button><b></b><button class="round" type="button" aria-label="${$t`往後`}">${I.next}</button></div>${PIN}<div class="shv"><img alt="" hidden><p class="sub" hidden></p></div><label class="chk shc"><input type="checkbox" id="shh" ${shHide ? 'checked' : ''}><span>${$t`不顯示金額`}</span></label><button class="cta" type="button" id="shg">${go ? $t`分享` : $t`下載圖片`}</button>`, { init(b) {
    $('#sheet').classList.add('tall'); const img = b.querySelector('.shv img'), none = b.querySelector('.shv p'), name = b.querySelector('.shm b'), [p, n] = b.querySelectorAll('.shm .round'), cta = $('#shg');
    const show = async () => { const me = ++turn, o = Shot.data(shP, shD), t = Shot.title(shP, shD); file = null; cta.disabled = true; name.textContent = t; n.disabled = o.to >= today(); p.disabled = o.from <= Stat.begin(); none.hidden = !!o.L.length; if (!o.L.length) { img.hidden = true; none.textContent = $t`這段時間沒有記帳。`; return; }
      try { const cv = await drawShot(o, shHide), blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (me !== turn || !img.isConnected) return; if (!blob) throw Error('blob'); file = new File([blob], `${$t`麻糬記帳-${shP === 'y' ? shD.slice(0, 4) : shP === 'm' ? shD.slice(0, 7) : o.from}`}.png`, { type: 'image/png' }); const old = url; url = URL.createObjectURL(blob); img.src = url; img.alt = `${t}${DOT}${shHide ? $t`${o.L.length} 筆` : `${$t`支出`} ${money(o.out)}`}`; img.hidden = false; cta.disabled = false; if (old) setTimeout(() => URL.revokeObjectURL(old), 1000); }
      catch (e) { if (me === turn && img.isConnected) { img.hidden = true; none.hidden = false; none.textContent = $t`圖片沒有畫好，請再試一次。`; } } };
    b.querySelectorAll('[data-sh]').forEach(q => q.onclick = () => { if (q.dataset.sh === shP) return; shP = q.dataset.sh; shD = today(); shareSheet(); }); const step = i => { shD = Shot.step(shP, shD, i); if (shD > today()) shD = today(); show(); }; p.onclick = () => step(-1); n.onclick = () => step(1);
    $('#shh').onchange = e => { shHide = e.target.checked; show(); };
    cta.onclick = async () => { if (!file) return; if (go) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') toast($t`這次沒有分享成功，請再試一次`); } return; } const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); toast($t`圖片已下載`); };
    show();
  } });
}
// 從統計頁打開：看哪個月、哪一年就分享哪個；日曆上點了某一天就分享那天
const shareHere = () => statP === 'y' ? shareSheet('y', statM + '-01') : statTab === 'cal' && statDay.length === 10 ? shareSheet('d', statDay) : shareSheet('m', statM + '-01');
