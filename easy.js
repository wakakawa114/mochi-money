/* ---------- 簡單模式 ----------
   設定裡選「簡單」或「完整」，只換畫面，帳是同一份。localStorage 的 mochi-easy 是 1 就是簡單。
   簡單：首頁只有「記一筆」，其他功能收在「更多」；記帳是大金額加一排項目；統計是一張圓餅圖 */
let easyOn = (() => { try { return localStorage.getItem('mochi-easy') === '1'; } catch { return false; } })();
let statAll = 0; // 簡單模式裡正在看完整的統計：1 從圓餅圖下面點進來的（返回回到圓餅圖），2 從別的地方直接打開的
const easy = () => easyOn;
const DOTS4 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" aria-hidden="true"><circle cx="7" cy="7" r="2.600"/><circle cx="17" cy="7" r="2.600"/><circle cx="7" cy="17" r="2.600"/><circle cx="17" cy="17" r="2.600"/></svg>';
const easyActs = () => `<button class="b go" style="--i:1">${I.plus}${$t`記一筆`}</button><button class="b mo" style="--i:3" aria-label="${$t`更多`}"><span class="fo">${['split', 'sub', 'debt', 'wbank'].map(k => art(k)).join('')}</span></button>`;
function setEasy(on) {
  if (on === easyOn) return; easyOn = on; statAll = 0; try { on ? localStorage.setItem('mochi-easy', '1') : localStorage.removeItem('mochi-easy'); } catch {}
  drawActs(); shut(); go('home'); refresh(); refit(); toast(on ? $t`已換成簡單畫面` : $t`已換成完整畫面`, () => setEasy(!on));
}
// 首頁沒放的都在這裡
function moreSheet() {
  const s = st(), n = v => v ? $t`${v} 筆` : '', L = [
    ['split', $t`分帳`, n(s.lends.filter(l => Lend.left(l)).length), () => splitSheet()],
    ['sub', $t`訂閱@@按鈕`, Store.active().length ? $t`${Store.active().length} 個` : '', subsSheet],
    ['debt', $t`還款@@按鈕`, n(Debt.loans(s).filter(d => !seeDebt(d).done).length + Debt.cards(s).length), () => openDebt('all')],
    ['pay', $t`固定支出`, n(repList(true).length), () => incSheet(true)],
    ['income', $t`固定收入`, n(repList(false).length), () => incSheet(false)],
    ['wbank', $t`帳戶`, $t`${s.wals.length + 1} 個`, balSheet]];
  sheet(`<h2>${$t`更多`}</h2><div class="mog">${L.map(([i, a, b], k) => `<button type="button" data-k="${k}">${art(i)}<b>${a}</b>${b ? `<small>${b}</small>` : ''}</button>`).join('')}</div>`, { init: b => b.querySelectorAll('.mog button').forEach(q => q.onclick = () => L[q.dataset.k][3]()) });
}

// 設定裡的兩個小畫面，看圖就知道差在哪
const ezPic = v => `<svg viewBox="0 0 64 76" aria-hidden="true"><rect x="7" y="2" width="50" height="72" rx="10" fill="#fff" stroke="#33406b30" stroke-width="1.500"/><circle cx="32" cy="17" r="7" fill="#ffd9a0"/><rect x="21" y="29" width="22" height="5" rx="2.500" fill="#33406b"/>${v ? '<rect x="13" y="42" width="27" height="11" rx="5.500" fill="#f0653f"/><circle cx="47" cy="47.500" r="5.500" fill="#f6ded0"/>' : ['#f0653f', '#37bba2', '#ffb648', '#8982ec', '#5f93d8'].map((c, i) => `<circle cx="${15 + i * 8.500}" cy="47" r="3.300" fill="${c}"/>`).join('')}${(v ? [61] : [57, 64]).map(y => `<rect x="13" y="${y}" width="38" height="${v ? 6 : 4}" rx="2.500" fill="#f3e6dc"/>`).join('')}</svg>`;

/* ---------- 簡單的記帳：大金額在中間 ---------- */
const PURSE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8V6.500A2 2 0 0 0 16 4.500H6A2.500 2.500 0 0 0 3.500 7v9.500A3 3 0 0 0 6.500 19.500h11a3 3 0 0 0 3-3V11a3 3 0 0 0-3-3H6"/><path d="M16.500 13.700h.1"/></svg>';
const easyTk = (amt, line) => `<div class="ezt"><i id="xic" aria-hidden="true"></i><b id="xin" class="vh"></b><div class="ez1">${amt}</div>${line}</div>`;
const easyRow = (note, pays, more = '') => `<div class="ezc">${note}${[['d', $t`日期`, I.cal], pays && ['p', '', PURSE]].filter(Boolean).map(([k, n, i]) => `<button type="button" data-pn="${k}" aria-expanded="false"><small class="vh">${n}</small>${i}<b></b></button>`).join('')}${more}</div>`;
// 金額太長就縮小，永遠在正中間
function easyFit(out) { const r = out.closest('.ez1'); out.style.fontSize = ''; const room = r.clientWidth - r.querySelector('.cur').offsetWidth - 16, w = out.offsetWidth; if (w > room) out.style.fontSize = Math.max(16, Math.floor(parseFloat(getComputedStyle(out).fontSize) * room / w)) + 'px'; }

/* ---------- 簡單的統計：一張圓餅圖 ---------- */
const easyBack = () => { statAll = 0; statSel = ''; Mascot.poke(); renderStats(2); };
const EZ = { S: 236, R: 114, r: 76, c: 6 }; // 圖多大、外圈、內圈、圓角
// 前四大各一塊，剩下的合成「其他」
function easyCuts(p) {
  const G = groups(p, false); if (G.length < 6) return G; const top = G.filter(g => g.k !== 'other').slice(0, 4), rest = G.filter(g => !top.includes(g));
  return [...top, { k: 'other', n: $t`其他`, c: '#a9a0b5', v: fix(rest.reduce((a, g) => a + g.v, 0), st().cur), pct: rest.reduce((a, g) => a + g.pct, 0), rest: rest.map(g => g.k) }];
}
const easyAng = L => { const w = L.map(g => Math.max(4, g.pct)), t = w.reduce((a, b) => a + b, 0); let at = 0; return L.map((g, i) => { const a = at; at += w[i] / t * Math.PI * 2; return { g, a, b: at, m: (a + at) / 2 }; }); }; // 太小的一塊至少看得到
function easyPie(L, sel, k = 1) {
  const { S, R, r, c } = EZ, C = S / 2, P = (a, q) => `${(C + Math.sin(a) * q).toFixed(2)} ${(C - Math.cos(a) * q).toFixed(2)}`, ring = (f, o = '') => `<circle cx="${C}" cy="${C}" r="${(R + r) / 2}" fill="none" stroke="${f}" stroke-width="${R - r}"${o}/>`;
  if (!L.length) return `<svg viewBox="0 0 ${S} ${S}" aria-hidden="true">${ring('#f5e9de')}</svg>`;
  return `<svg viewBox="0 0 ${S} ${S}" aria-hidden="true">${L.length < 2 ? `<g data-e="${L[0].k}">${ring(L[0].c)}${ring('url(#grain)')}</g>` : easyAng(L).map(s => {
    const a = s.a * k, b = s.b * k, o = R - c + (sel === s.g.k ? 3 : 0), i = r + c, x = (c + 2.2) / o, y = (c + 2.2) / i, m = (a + b) / 2, a1 = Math.min(m, a + x), b1 = Math.max(m, b - x), a2 = Math.min(m, a + y), b2 = Math.max(m, b - y);
    const d = `M${P(a1, o)}A${o} ${o} 0 ${b1 - a1 > Math.PI ? 1 : 0} 1 ${P(b1, o)}L${P(b2, i)}A${i} ${i} 0 ${b2 - a2 > Math.PI ? 1 : 0} 0 ${P(a2, i)}Z`;
    return `<g data-e="${s.g.k}" opacity="${sel && sel !== s.g.k ? .32 : 1}">${[s.g.c, 'url(#grain)'].map(f => `<path d="${d}" fill="${f}" stroke="${f}" stroke-width="${2 * c}" stroke-linejoin="round"/>`).join('')}</g>`; }).join('')}</svg>`;
}
function easyPane(p) {
  const L = easyCuts(p), { S, R, r } = EZ, out = Stat.out(p), inc = Stat.in(p), left = fix(inc - out, st().cur); if (!L.some(g => g.k === statSel)) statSel = ''; const sel = L.find(g => g.k === statSel);
  const prev = Stat.prevOut(p), d = prev ? Math.round((out / prev - 1) * 100) : 0, y = p.length === 4, vs = !out || !d || Math.abs(d) > 999 ? '' : d > 0 ? y ? $t`比前一年多 ${d}%` : $t`比上個月多 ${d}%` : y ? $t`比前一年少 ${-d}%` : $t`比上個月少 ${-d}%`;
  const pins = easyAng(L).filter(s => s.g.pct >= 5).map((s, i) => `<i class="pn" style="left:${((.5 + Math.sin(s.m) * (R + r) / 2 / S) * 100).toFixed(2)}%;top:${((.5 - Math.cos(s.m) * (R + r) / 2 / S) * 100).toFixed(2)}%;--i:${i}">${art(s.g.k)}</i>`).join('');
  const kids = g => { const n = {}; for (const x of Stat.tx(p)) if (x.amt < 0 && (g.rest || [g.k]).includes(x.cat)) { const q = itemOf(x).k; n[q] = (n[q] || 0) - x.amt; } return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<div class="eks"><span>${ITEMS[k].n}</span><b>${money(fix(v, st().cur))}</b></div>`).join(''); };
  return `<div class="card ez-p"><div class="ez-d"><div id="ezd">${easyPie(L, statSel)}</div>${sel ? '' : pins}<div class="ez-m" role="status">${sel ? `${art(sel.k)}<small>${sel.n} ${Math.round(sel.pct)}%</small><b>${money(sel.v)}</b>` : `<small>${$t`${pname()}花了@@圓餅圖`}</small><b>${money(out)}</b>${vs ? `<em class="${d > 0 ? 'no' : ''}">${vs}</em>` : ''}`}</div></div>
  ${L.length ? L.map(g => `<button type="button" class="ezr" data-e="${g.k}" aria-pressed="${g.k === statSel}" style="--k:${g.c}"><span class="tile">${art(g.k)}</span><span>${g.n}<small>${g.pct < 1 ? '<1' : Math.round(g.pct)}%</small></span><b>${money(g.v)}</b></button>${g.k === statSel ? `<div class="ekb" style="--k:${g.c}">${kids(g)}</div>` : ''}`).join('') : `<p class="sub">${$t`還沒有支出，記一筆就會出現在這裡。`}</p>`}</div>
  <div class="card ez-io"><span><small>${$t`收入`}</small><b class="ok">${money(inc)}</b></span><span><small>${left < 0 ? $t`多花了` : $t`留下`}</small><b class="${left < 0 ? 'no' : ''}">${money(Math.abs(left))}</b></span><button type="button" id="ezgo" aria-label="${$t`看走勢、日曆和分析`}">${I.stats}<small>${$t`更多圖表`}</small></button></div>`;
}
function wireEasy(r, p, anim) {
  const L = easyCuts(p), box_ = r.querySelector('#ezd'), mid = r.querySelector('.ez-m b'), room = 2 * Math.sqrt((EZ.r - 2) ** 2 - 14 ** 2) * box_.offsetWidth / EZ.S - 10, w = mid.offsetWidth; if (w > room) mid.style.fontSize = Math.max(13, Math.floor(parseFloat(getComputedStyle(mid).fontSize) * room / w)) + 'px';
  r.querySelectorAll('[data-e]').forEach(q => q.onclick = () => { statSel = statSel === q.dataset.e ? '' : q.dataset.e; FX.play('tap'); renderStats(); });
  r.querySelector('#ezgo').onclick = () => { statAll = 1; statTab = 'trend'; statSel = ''; Mascot.poke(); renderStats(2); };
  r.querySelectorAll('.ez-io b').forEach(q => { const m = q.parentElement.clientWidth - 12, n = q.offsetWidth; if (n > m) q.style.fontSize = Math.max(11, Math.floor(18 * m / n)) + 'px'; });
  cancelAnimationFrame(drawT); if (!anim || calm || L.length < 2) return; const t0 = performance.now() + 60, step = t => { const q = Math.min(1, Math.max(.02, (t - t0) / 620)), k = 1 - (1 - q) ** 3; box_.innerHTML = easyPie(L, '', k); if (q < 1) return drawT = requestAnimationFrame(step); box_.querySelectorAll('[data-e]').forEach(g => g.onclick = () => { statSel = g.dataset.e; FX.play('tap'); renderStats(); }); }; box_.innerHTML = easyPie(L, '', .02); drawT = requestAnimationFrame(step);
}
