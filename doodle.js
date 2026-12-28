/* 手繪的圖：每天早安的卡片用（morn.js）。墨線加淡彩，全部用筆刷即時畫，沒有圖檔。
   會動的有插圖（make）和小圖（icon），每一筆有四個微微不同的版本輪流播，線就會像手繪動畫那樣輕輕抖；一秒 12 張。長條圖（week、rows）是靜止的，數字和字由 morn.js 用文字寫
   麻糬穿著現在的打扮：Mascot.photo 多拍一張「哪一塊是什麼」，沿著每塊的邊描墨線，再把顏色淡淡地疊上去，所以新加的裝扮不用另外畫 */
const Doodle = (() => {
  const W = 340, H = 150, N = 48, INK = '#2f3352', TAU = 2 * Math.PI; let B = 0, K = 1; // B：現在是第幾個版本；K：線多粗，縮小畫的時候要粗一點
  const rnd = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = (i, s) => { let x = Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263) | 0; x = Math.imul(x ^ x >>> 13, 1274126177); return ((x ^ x >>> 16) >>> 0) / 2147483648 - 1; };
  const nz = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = t => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2, ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const mem = new WeakMap(); // 不會變的點，曲線只算一次
  function curve(P, closed) {
    const had = mem.get(P); if (had) return had; const n = P.length, o = [], g = i => closed ? P[(i + n) % n] : P[cl(i, 0, n - 1)];
    for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], L = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.2)); for (let k = 0; k < L; k++) { const t = k / L, p = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); o.push([p(0), p(1)]); } }
    if (!closed) o.push(P[n - 1]); mem.set(P, o); return o;
  }
  const wob = (L, s, a, b) => L.map(([x, y], i) => [x + nz(i / 13, s) * a + nz(i / 9, s + B * 101 + 7) * b, y + nz(i / 13, s + 31) * a + nz(i / 9, s + B * 101 + 53) * b]);
  const path = (c, L) => { c.beginPath(); L.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  // 一筆墨線：粗細會變，頭尾收尖。a 是固定的歪、b 是每個版本不一樣的抖
  function ink(c, P, s, w = 2, { col = INK, a = .7, b = .42, closed, tip = .25 } = {}) {
    let L = wob(curve(P, closed), s, a, b); if (closed) L = [...L, ...L.slice(0, 5)]; const n = L.length, l = [], r = [];
    for (let i = 0; i < n; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(n - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, x = -(q[1] - p[1]) / d, y = (q[0] - p[0]) / d, k = w * K / 2 * Math.min(1, tip + (1 - tip) * Math.min(i, n - 1 - i) / 7) * (.86 + .42 * nz(i / 16, s + 77) + .12 * nz(i / 2.2, s + B * 13)), j = .1 * nz(i * 1.7, s + B * 7 + 3); l.push([L[i][0] + x * (k + j), L[i][1] + y * (k + j)]); r.push([L[i][0] - x * (k - j), L[i][1] - y * (k - j)]); }
    c.fillStyle = col; path(c, [...l, ...r.reverse()]); c.fill();
  }
  const flat = (c, P, s, col, a = .4, b = .4) => { c.fillStyle = col; path(c, wob(curve(P, 1), s, a, b)); c.fill(); };
  // 淡彩：一層薄的底、裡面深淺不均、邊緣積一點水；dx dy 是故意沒對準線
  function water(c, P, s, col, { al = 1, dx = 0, dy = 0, a = 1.6 } = {}) {
    const L = wob(curve(P, 1), s, a, .5).map(([x, y]) => [x + dx, y + dy]), X = L.map(p => p[0]), Y = L.map(p => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, h = Math.max(...Y) - y0, R = rnd(s * 91), g0 = c.globalAlpha; c.save(); c.fillStyle = c.strokeStyle = col; path(c, L); c.globalAlpha = g0 * al * .62; c.fill(); c.clip();
    for (let i = 0; i < 9; i++) { const x = x0 + R() * w, y = y0 + R() * h, r = Math.max(w, h) * (.16 + R() * .26), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = g0 * al * (.12 + R() * .3); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); } c.globalAlpha = g0 * al * .4; c.lineWidth = 1.7; path(c, L); c.stroke(); c.restore();
  }
  const oval = (x, y, rx, ry = rx, n = 12) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU + .4) * rx, y + Math.sin(i / n * TAU + .4) * ry]);
  const quad = (P, n = 7) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }), ray = (x, y, a, r0, r1) => [r0, (r0 + r1) / 2, r1].map(r => [x + Math.cos(a) * r, y + Math.sin(a) * r]);

  /* ---------- 旁邊的東西，都畫在 100×100 裡；T 是 0 到 1 的進度 ---------- */
  const line = (a, b) => [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], FLAP = quad([[15, 44], [50, 19], [85, 43]]), POCK = quad([[15, 44], [50, 67], [85, 43], [85, 84], [16, 84]]), ENV = [[[[15, 44], [32, 31], [49, 19]], 41], [[[50, 18.5], [67, 31], [85, 43]], 42]], ENV2 = [[line([15, 43], [16, 85]), 46], [line([14.5, 84], [86, 84.5]), 47], [line([85, 42], [85, 85.5]), 48], [[[15, 44], [33, 56], [50, 67], [67, 55.5], [85, 43]], 49], [line([18, 82], [38, 64]), 54, 1.5], [line([82, 82], [63, 64]), 55, 1.5]];
  function bill(c, T) { // 信跳出來、停一下、再縮回去
    flat(c, FLAP, 31, '#fff');
    const u = T < .18 ? back(T / .18) : T < .78 ? 1 : 1 - ease(cl((T - .78) / .16)), y = 44 - u * 24 - Math.sin(T * TAU * 2) * .8 * u; water(c, FLAP, 31, '#5fb59f', { dx: 1.5, dy: 1 }); for (const [P, s] of ENV) ink(c, P, s, 2.3);
    flat(c, quad([[27, y], [73, y - 1], [73, y + 47], [27, y + 47]]), 22, '#fff'); ink(c, line([27, y + 38], [26.5, y - 1]), 43, 2.3); ink(c, line([26, y], [74, y - 1]), 44, 2.3); ink(c, line([73.5, y - 2], [73.5, y + 38]), 45, 2.3); for (let i = 0; i < 3; i++) ink(c, [[34, y + 8 + i * 6], [48, y + 7.5 + i * 6], [65 - i * 7, y + 8 + i * 6]], 50 + i, 1.5, { col: i ? INK : '#e4552f' });
    flat(c, POCK, 23, '#fff', .3, .2); water(c, POCK, 23, '#7cc7b4', { al: .9, dx: 2, dy: 1.6 }); for (const [P, s, w = 2.4] of ENV2) ink(c, P, s, w); if (T > .12 && T < .8) [-2.35, -1.9, -1.25, -.8].forEach((a, i) => ink(c, ray(50, 44, a, 35, 35 + 7 * cl((T - .12) / .08)), 60 + i, 1.9, { col: '#e4552f' }));
  }
  const JAR = [[27, 36], [23, 43], [22, 60], [24, 78], [30, 86], [50, 87.5], [70, 86], [76, 78], [78, 60], [77, 43], [73, 36]], LID = oval(50, 33.5, 25, 4.6, 14), JAR2 = [[[[28, 38.5], [50, 41.5], [72, 38.5]], 66], [[[30, 47], [28.5, 57], [29.5, 66]], 64]], SOIL = [[14, 91], [36, 92], [62, 91.3], [88, 92]], PILE = [[34, 79], [47, 80], [61, 79], [69, 76], [40, 70], [54, 70.5], [64, 68], [31, 70], [47, 61]];
  function coin(c, x, y, r, spin, s) { const w = Math.max(1.3, Math.abs(Math.cos(spin)) * r), P = oval(x, y, w, r, 11); flat(c, P, s, '#fff', .2, .2); water(c, oval(x, y, w * .92, r * .92), s, '#f3b93f', { a: .4, dx: 1, dy: .8 }); ink(c, P, s + 2, 1.9, { closed: 1, a: .45, b: .32 }); if (w > r * .55) ink(c, [[x + .3, y - r * .42], [x - .2, y], [x + .2, y + r * .42]], s + 4, 1.5, { a: .2, b: .2 }); }
  function pay(c, T) { // 一輪掉三枚
    const u = T * 3, i = Math.floor(u) % 3, k = u % 1, f = cl(k / .62), hit = k > .62 ? (k - .62) / .38 : 0; water(c, JAR, 61, '#cfe6ec', { dx: 1.5, dy: 1 }); PILE.forEach(([x, y], j) => coin(c, x, y - (hit && j > 5 ? Math.abs(Math.sin(hit * 7)) * Math.exp(-hit * 5) * 2.5 : 0), 6.7, j * .7 % .8, 70 + j * 5));
    if (!hit) coin(c, 50 + [-5, 6, 0][i], 5 + f * f * 53, 6.9, k * 9 + i, 130 + i * 7); else if (hit < .75) [-2.5, -1.9, -1.25, -.65].forEach((a, j) => ink(c, ray(50, 40, a, 20 + hit * 7, 26 + hit), 90 + j, 1.9, { col: '#e08a1e' }));
    ink(c, JAR, 62, 2.5); ink(c, LID, 63, 2.2, { closed: 1 }); for (const [P, s] of JAR2) ink(c, P, s, 1.5); ink(c, SOIL, 65, 2.2);
  }
  const POT = [[18, 26], [14, 32], [13, 48], [15, 70], [21, 80], [41, 81.5], [61, 80], [67, 70], [69, 48], [68, 32], [64, 26]].map(([x, y]) => [x + 9, y + 6]), LIP = oval(50, 31, 23.5, 4.4, 14);
  function jar(c, T, v) { // 這個月能花的還剩多少：v 是 0 到 1
    const y = 85 - 48 * cl(v, .05, 1), w = Math.sin(T * TAU) * .8, L = [[23.5, y + w], [36, y + 1.4 - w], [50, y + w], [64, y + 1.4 - w], [76.6, y + w]]; flat(c, POT, 61, '#fffdf9'); water(c, POT, 61, '#cfe6ec', { dx: 1, dy: .8 });
    c.save(); path(c, wob(curve(POT, 1), 62, .7, 0)); c.clip(); water(c, [...L, [80, 92], [20, 92]], 64, '#f3b93f', { al: 1.25, a: .3 }); c.restore(); ink(c, L, 65, 1.6, { a: .3 }); ink(c, POT, 62, 2.2); ink(c, LIP, 63, 2, { closed: 1 });
  }
  function pair(c, T, v) { const m = Math.max(...v) || 1; v.forEach((q, i) => post(c, 22 + i * 32, 82, 23, Math.max(3, q / m * 62), i ? '#6fbfae' : '#e3dcd6', 520 + i * 6, 2.2)); ink(c, [[12, 82], [50, 82.6], [88, 82]], 540, 2.2); } // 之前的、現在的
  const THING = { bill, pay, jar, pair };

  /* ---------- 長條 ---------- */
  function post(c, x, y, w, h, col, s, lw = 1.9) { // 站著的：下緣切平，貼著地
    const r = Math.min(5, h / 2, w * .22), b = y + 3, t = y - h, P = [[x, b], [x, b - h * .33], [x, b - h * .66], [x, t + r], [x + r * .5, t + .6], [x + w * .35, t], [x + w * .65, t], [x + w - r * .5, t + .6], [x + w, t + r], [x + w, b - h * .66], [x + w, b - h * .33], [x + w, b]];
    c.save(); c.beginPath(); c.rect(x - 12, t - 20, w + 24, h + 20.6); c.clip(); flat(c, P, s, '#fffdf9', .4, .2); water(c, P, s, col, { dx: 1.4, dy: .4, a: .6 }); ink(c, P, s + 1, lw, { a: .45, b: .3 }); c.restore();
  }
  function beam(c, x, y, w, h, col, s, lw = 1.7) { // 躺著的：左邊切平
    const n = Math.max(3, Math.round(w / 16)), E = (a, b, q) => Array.from({ length: n + 1 }, (_, i) => [a + (b - a) * i / n, q]), P = [...E(x - 6, x + w - 4, y), [x + w - .8, y + 1.2], [x + w, y + 4], [x + w, y + h - 4], [x + w - .8, y + h - 1.2], ...E(x + w - 4, x - 6, y + h)];
    c.save(); c.beginPath(); c.rect(x, y - 6, w + 20, h + 12); c.clip(); flat(c, P, s, '#fffdf9', .3, .2); water(c, P, s, col, { dx: 1.2, dy: .6, a: .5 }); ink(c, P, s + 1, lw, { a: .35, b: .25 }); c.restore();
  }
  const HOT = '#f0653f', CALM = '#f6c9a8', dpr = () => Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  const sheet_ = (w, h) => { const e = document.createElement('canvas'), z = dpr(); e.width = Math.round(w * z); e.height = Math.round(h * z); e.style.width = w + 'px'; e.style.height = h + 'px'; e.setAttribute('aria-hidden', 'true'); const c = e.getContext('2d'); c.scale(z, z); B = 0; K = 1; return [e, c]; };
  // 最近幾天，最後一根是昨天
  function week(V) { const w = 140, h = 53, [e, c] = sheet_(w, h), m = Math.max(...V) || 1, g = (w - 5) / V.length; V.forEach((v, i) => v > 0 && post(c, 4 + i * g, h - 3, 13, Math.max(3, v / m * 42), i === V.length - 1 ? HOT : CALM, 700 + i * 4, 1.6)); ink(c, [[0, h - 3], [w / 2, h - 2.4], [w - 1, h - 3]], 760, 1.9); return e; }
  // 一樣一條，w 是最長那條的寬、g 是一排多高
  function rows(V, w, g) { const [e, c] = sheet_(w + 6, V.length * g + 2), b = Math.min(13, g - 6), m = Math.max(...V) || 1, h = V.length * g + 2; V.forEach((v, i) => beam(c, 2, i * g + 1 + (g - b) / 2, Math.max(4, v / m * w), b, i ? CALM : HOT, 800 + i * 5)); ink(c, [[2, 1], [2.4, h / 2], [2, h - 1]], 880, 1.9); return e; }

  /* ---------- 麻糬：從拍下來的照片描線 ---------- */
  const U = 420 / 149.6; // 照片 420 點寬等於 149.6 格，中心在 (50, 50)
  function loops(on, n) { // 沿著格線走一圈圈的邊
    const go = new Map(), put = (a, b) => { const L = go.get(a); L ? L.push(b) : go.set(a, [b]); }, M = n + 1, O = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) { const a = y * M + x; if (!on(x, y - 1)) put(a, a + 1); if (!on(x + 1, y)) put(a + 1, a + 1 + M); if (!on(x, y + 1)) put(a + 1 + M, a + M); if (!on(x - 1, y)) put(a + M, a); }
    for (const s of [...go.keys()]) while (go.get(s)?.length) { const L = []; let a = s; do { L.push([a % M, a / M | 0]); a = go.get(a)?.pop(); } while (a !== undefined && a !== s); O.push(L); } return O;
  }
  const soft = (L, closed) => { for (let k = 0; k < 2; k++) L = L.map((_, i) => { let x = 0, y = 0, m = 0; for (let j = -2; j < 3; j++) { const p = L[closed ? (i + j + L.length) % L.length : cl(i + j, 0, L.length - 1)]; x += p[0]; y += p[1]; m++; } return [x / m, y / m]; }); return L; };
  function sit(face) {
    const n = 168, id = Mascot.photo(n, face, { ids: 1 }); if (!id) return null; const D = id.getContext('2d').getImageData(0, 0, n, n).data, at = (x, y) => x < 0 || y < 0 || x >= n || y >= n || D[(y * n + x) * 4 + 3] < 128 ? -1 : Math.round(D[(y * n + x) * 4] / 16);
    const near = new Uint8Array(n * n), seen = p => near[cl(Math.round(p[1]), 0, n - 1) * n + cl(Math.round(p[0]), 0, n - 1)], mark = L => { for (const [x, y] of L) for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (X >= 0 && Y >= 0 && X < n && Y < n && i * i + j * j < 10) near[Y * n + X] = 1; } };
    const unit = ([x, y]) => [(x / n * 420 - 210) / U + 50, (y / n * 420 - 210) / U + 50], thin = L => L.filter((_, i) => i % 4 === 0 || i === L.length - 1).map(unit), O = { edge: [], line: [] }, ids = new Set(), area = {}; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = at(x, y); if (v > 0) { ids.add(v); area[v] = (area[v] || 0) + 1; } }
    for (const L of loops((x, y) => at(x, y) >= 0, n)) if (L.length > 22) { let S = soft(L, 1); mark(S); if (!ids.size) { const m = S.length, F = S.map((_, i) => { let x = 0, y = 0; for (let j = -16; j < 17; j++) { const p = S[(i + j + m) % m]; x += p[0]; y += p[1]; } return [x / 33, y / 33]; }), D = i => { let x = 0, y = 0; for (let j = -4; j < 5; j++) { const q = (i + j + m) % m; x += S[q][0] - F[q][0]; y += S[q][1] - F[q][1]; } return [x / 9, y / 9]; }; S = S.map((p, i) => { const d = D(i), k = 1.3 * cl((76 - p[1]) / 20); return [p[0] + d[0] * k, p[1] + d[1] * k]; }); } /* 沒戴東西時，把頭頂的三個小鼓包畫誇張一點 */ O.edge.push(S.filter((_, i) => i % 4 === 0).map(unit)); }
    for (const v of [...ids].sort((a, b) => b - a)) { const R = loops((x, y) => at(x, y) === v, n), len = R.reduce((a, L) => a + L.length, 0); if (area[v] / len < 1.6) continue; /* 太細的，像眼鏡框，只留顏色 */ const mine = []; for (let L of R) if (L.length > 22) { L = soft(L, 1); const k = L.findIndex(seen); if (k < 0) { O.line.push([thin(L), 1]); mine.push(L); continue; } L = [...L.slice(k), ...L.slice(0, k)]; let run = []; for (const p of [...L, null]) if (p && !seen(p)) run.push(p); else { if (run.length > 9) { O.line.push([thin(run), 0]); mine.push(run); } run = []; } } mine.forEach(mark); }
    // 顏色：整張縮小再放大，像顏料暈開；臉的地方留清楚的
    const tone = q => { let a = q; for (const s of [210, 118]) { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, s, s); a = c; } const f = document.createElement('canvas'); f.width = f.height = 420; let g = f.getContext('2d'); g.drawImage(q, 0, 0); g.globalCompositeOperation = 'destination-in'; g.translate(204, 212); g.scale(1, .66); const r = g.createRadialGradient(0, 0, 62, 0, 0, 104); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(-210, -330, 420, 660); const c = document.createElement('canvas'); c.width = c.height = 420; g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, 420, 420); g.drawImage(f, 0, 0); return c; };
    O.a = tone(Mascot.photo(420, face)); O.b = tone(Mascot.photo(420, face, { blink: 1 })); return O;
  }
  const PLAIN = [[50, 11.9], [61, 14], [67.5, 20.5], [72, 25.5], [80, 24.6], [88.5, 31], [92.8, 42.5], [93.9, 57.7], [88, 71.9], [76.6, 81.7], [63.3, 86.5], [50, 87.8], [36.7, 86.5], [23.4, 81.7], [11.7, 72.1], [6.1, 57.7], [7.2, 42.5], [11.5, 31], [20, 24.6], [28, 25.5], [32.5, 20.5], [39, 14]]; // 手機畫不出 3D 時用的
  function mochi(c, T, me) {
    const k = 1 + Math.sin(T * TAU + 1) * .018, shut = T > .44 && T < .49 || T > .53 && T < .56; c.save(); c.translate(50, 90 + Math.sin(T * TAU) * 1.8); c.scale(1 / k, k); c.translate(-50, -90);
    if (me) { c.fillStyle = '#fff'; me.edge.forEach((P, i) => flat(c, P, 101 + i, '#fffdf9', .5)); c.drawImage(shut ? me.b : me.a, 50 - 74.8 + 1.1, 50 - 74.8 + .7, 149.6, 149.6); me.line.forEach(([P, o], i) => ink(c, P, 140 + i * 3, 1.9, { closed: o, a: .4, b: .36 })); me.edge.forEach((P, i) => ink(c, P, 101 + i, 2.4, { closed: 1, a: .4, b: .36 })); }
    else { flat(c, PLAIN, 101, '#fff', .7); ink(c, PLAIN, 101, 2.4, { closed: 1 }); for (const x of [40, 60]) shut ? ink(c, [[x - 3.5, 51.5], [x, 53], [x + 3.5, 51.5]], 110 + x, 2.2) : flat(c, oval(x, 50.5, 2.9, 4.7), 114 + x, INK, .25, .2); } c.restore();
  }

  /* ---------- 整張 ---------- */
  const AIRY = [[18, 70], [30, 34], [78, 18], [150, 24], [228, 14], [292, 28], [322, 62], [312, 104], [250, 118], [150, 122], [60, 116]], LAND = [[-8, 132], [60, 126], [150, 130], [240, 125], [348, 131], [348, 158], [170, 160], [-8, 158]], LOW = [[26, 92], [60, 78], [130, 84], [210, 76], [300, 84], [316, 100], [260, 119], [150, 123], [62, 117]], HILL = [[6, 131], [70, 127], [150, 130], [240, 126], [334, 130]], CLOUD = [[-22, 47.5], [-28, 43], [-25, 36], [-17, 34.5], [-12, 35.5], [-9, 29], [-1, 25], [8, 27.5], [13, 35], [22, 35], [28, 41], [24, 47], [8, 48], [-12, 47.5]];
  let paper; const grain = c => { if (!paper) { paper = document.createElement('canvas'); paper.width = paper.height = 256; const g = paper.getContext('2d'), d = g.createImageData(256, 256), R = rnd(9); for (let i = 0; i < d.data.length; i += 4) { const v = 200 + R() * 55; d.data[i] = d.data[i + 1] = v; d.data[i + 2] = v - 4; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .22; c.fillStyle = c.createPattern(paper, 'repeat'); c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };
  // 天色跟首頁一樣（sky.js 的 skyNow，設定裡固定了就照固定的）：上面、下面、地、太陽、太陽在哪
  const AIR = { dawn: ['#f8c8c4', '#fddca6', '#a9dccf', '#f58f56', 46, 113, 21], day: ['#bfe1f1', '#e3f1ea', '#b3d99b', '#f7c04a', 62, 42, 17], dusk: ['#d3bdec', '#fcbd97', '#bfaee0', '#f0704a', 306, 108, 21], night: ['#a3a8ea', '#c3cbf6', '#9cc4dc', '#f6cf6a', 62, 42, 17] };
  const arc = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }), TIP = [77.6, 48.8], TOP = [65, 25.3], MOON0 = [TOP, TOP, ...arc(62, 42, 17, -1.7, -5.55, 10), TIP, TIP, ...arc(69.5, 38, 13.5, 1.25, 4.05, 6)], STAR = [[108, 32, 6], [152, 40, 4], [198, 28, 5.5], [226, 50, 3.6], [308, 72, 5], [36, 84, 4]];
  const drop = h => (H - h) * .8, high = (y, h) => y < 90 ? y + drop(h) : y; // 圖變矮的時候，天上的東西往下挪
  const ground = (c, sky, h) => { const [a, b, land, sun, x, y0, z] = AIR[sky], y = high(y0, h), top = H - h + 5, SKY = AIRY.map(([x, y]) => [x, 122 - (122 - y) * (122 - top) / 108]), MOON = MOON0.map(([x, q]) => [x, q + drop(h)]); c.fillStyle = '#fff8ee'; c.fillRect(0, 0, W, H); water(c, SKY, 201, a, { al: .85, a: 3 }); water(c, LOW, 206, b, { al: .8, a: 3 }); if (sky === 'night') { water(c, MOON, 202, sun, { dx: 1.6, dy: 1.6, a: .5 }); ink(c, MOON, 203, 2.1, { closed: 1, a: .3, b: .3 }); } else { water(c, oval(x, y, z), 202, sun, { dx: 2, dy: 2 }); ink(c, oval(x, y, z + .5), 203, 2.1, { closed: 1 }); }
    if (y > 90) flat(c, LAND, 230, '#fff8ee', 1); /* 低低的太陽有一半在山後面 */ water(c, LAND, 230, land, { a: 1 }); ink(c, HILL, 231, 2.2); for (const x of [24, 40, 306, 320]) ink(c, [[x, 129], [x + 1.5, 125], [x + 4, 121]], 240 + x, 1.5); };
  function air(c, sky, T, h) { // 會動的：太陽的光、晚上的星星
    const [, , , , x, y0, z] = AIR[sky], y = high(y0, h); if (sky === 'night') return STAR.forEach(([x, q, r], i) => { const y = q + drop(h); const k = r * (.72 + .28 * Math.sin(T * TAU * 2 + i * 2.1)); for (const a of [0, TAU / 4]) ink(c, [[x - Math.cos(a) * k, y - Math.sin(a) * k], [x, y], [x + Math.cos(a) * k, y + Math.sin(a) * k]], 260 + i * 5 + a, 2.6, { a: .2, b: .25, tip: .1, col: '#fff6cf' }); });
    const n = y0 > 90 ? 6 : 9; for (let j = 0; j < n; j++) ink(c, ray(x, y, y0 > 90 ? -Math.PI + (j + .35) / n * Math.PI + Math.sin(T * TAU) * .05 : j / n * TAU + T * TAU / n, z + 6 + j % 2 * 1.5, z + 13), 210 + j, 1.9);
  }
  // 會動的共用：看得到、在聊天頁、沒退到背景才畫；開了「減少動態效果」就只畫一張
  function run(cv, draw) {
    let seen = true, i = 12; const go = () => { B = (i >> 1) % 4; K = 1; draw(i % N / N); }; cv.again = go; go(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const eye = new IntersectionObserver(L => seen = L.at(-1).isIntersecting); eye.observe(cv); const tick = () => { if (!cv.isConnected) return eye.disconnect(); const on = seen && view === 'chat' && !document.hidden; if (on) { i++; go(); } setTimeout(tick, on ? 83 : 400); }; setTimeout(tick, 83);
  }
  function play(cv, face) {
    const c = cv.getContext('2d'), G = {}, me = (() => { try { return sit(face); } catch { return null; } })();
    run(cv, T => {
      const s = cv.width / W, h = cv.height / s, sky = AIR[skyNow()] ? skyNow() : 'day', g0 = sky + B + '.' + cv.height, z = cl(.62 + (h - 84) * .0071, .5, .92); // z：麻糬多大
      if (!G[g0]) { if (!Object.keys(G).some(q => q.startsWith(sky) && q.endsWith('.' + cv.height))) for (const q in G) delete G[q]; const g = document.createElement('canvas'); g.width = cv.width; g.height = cv.height; const q = g.getContext('2d'); q.scale(s, s); q.translate(0, h - H); ground(q, sky, h); G[g0] = g; } /* 不動的背景四個版本各畫一次就好，天色或高度變了才重畫 */
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(G[g0], 0, 0); c.setTransform(s, 0, 0, s, 0, (h - H) * s);
      air(c, sky, T, h); c.save(); c.translate(268 + Math.sin(T * TAU) * 4, drop(h)); flat(c, CLOUD, 222, '#fff', .7); ink(c, CLOUD, 222, 2, { closed: 1 }); c.restore();
      c.save(); c.translate(170 - 50 * z, 134 - 90 * z); c.scale(z, z); mochi(c, T, me); c.restore(); grain(c);
    });
  }
  const blank = () => { const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); return cv; };
  return {
    week, rows,
    // 上面的插圖：h 是高（寬固定當 340），face 是表情。放進畫面後可以再用 fit 改高度
    make(h = 118, face = 'normal') { const cv = blank(), z = Math.min(2.6, dpr()); cv.width = W * z; cv.height = Math.round(h * z); setTimeout(() => play(cv, face)); return cv; },
    fit(cv, h) { const z = cv.width / W, q = Math.round(h * z); if (q !== cv.height) { cv.height = q; cv.again?.(); } },
    // 小圖：bill 帳單、pay 進帳、jar 還剩多少（v：0～1）、pair 之前和現在（v：[之前, 現在]）
    icon(k, v) { const cv = blank(), z = dpr(), w = 42, h = 40; cv.width = w * z; cv.height = h * z; cv.style.cssText = `width:${w}px;height:${h}px`; setTimeout(() => { const c = cv.getContext('2d'); run(cv, T => { const s = z * .48; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(s, 0, 0, s, -6.2 * s, -10 * s); K = 1.35; THING[k](c, T, v); }); }); return cv; } };
})();
