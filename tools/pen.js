// 日出插畫的畫圖工具，draw.html（記帳項目）和 subs.html（訂閱服務）共用：沒有外框的色塊，右下角撒細顆粒當陰影。
// 每個形狀分成兩層：\u0001 色塊 \u0002 細節線 \u0003；細節層的白色相乘後會消失，只負責遮住後面的線。
const P = { w:'#eff1fb', k:'#5b6796', r:'#ff6f61', o:'#ff9a5a', y:'#ffc845', g:'#6cc28a', t:'#35b5a6', b:'#5aa9f0', v:'#8b83ea', p:'#ff94b2', n:'#c98a62', c:'#ffe6bd', a:'#cfd6e8' };
const DK = { w:'#b4bde0', y:'#f08a3c', c:'#f08a3c', k:'#2d3860', a:'#7f8bb5' };
const INK = '#33406b';
const S = (c, i) => `\u0001${c}\u0002${i}\u0003`;
const split = (h, n) => { let out = ''; for (const m of h.matchAll(/\u0001([^\u0001-\u0003]*)\u0002([^\u0001-\u0003]*)\u0003/g)) out += m[n]; return out; };
const shape = (f, b) => S(`<${b} fill="${P[f]}" stroke="#fffaf5" stroke-width="1.100" stroke-linejoin="round"/><g mask="url(#lowR)"><${b} fill="${DK[f] || '#7a3f8f'}" opacity="${DK[f] ? .7 : .42}" filter="url(#grain)"/></g>`, `<${b} fill="#fff"/>`);
const p = (f, d, x = '') => shape(f, `path d="${d}" ${x}`), c = (f, x, y, r) => shape(f, `circle cx="${x}" cy="${y}" r="${r}"`), e = (f, x, y, a, b) => shape(f, `ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"`), r = (f, x, y, w, h, q) => shape(f, `rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(q || 0) * .6}"`);
const line = (s, d, w) => `<path fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`, white = s => /^#fff/.test(s);
// 原稿的顏色換成色盤裡最接近的
const tone = s => { const n = parseInt(s.slice(1, 7), 16), q = [n >> 16, n >> 8 & 255, n & 255]; let best = 'k', d = 1e9; for (const k in P) { const m = parseInt(P[k].slice(1), 16), e = Math.hypot(q[0] - (m >> 16), q[1] - (m >> 8 & 255), q[2] - (m & 255)); if (e < d) d = e, best = k; } return P[best]; };
const l = (s, d, w = 2.5) => white(s) ? S(line('#fff', d, w), '') : w < 3 ? S('', line(INK, d, Math.min(w * .65, 1.5))) : S(line(tone(s), d, w), line('#fff', d, w));
const o = (s, ...a) => a.map(([x, y, q = 2]) => { const b = `circle cx="${x}" cy="${y}" r="${q}"`; return /^#(2a|4a|3a|56)/.test(s) ? S('', `<${b} fill="${INK}"/>`) : white(s) || q < 2.2 ? S(`<${b} fill="${white(s) ? '#fff' : tone(s)}"/>`, '') : S(`<${b} fill="${tone(s)}"/>`, `<${b} fill="#fff"/>`); }).join('');
const hi = () => '', g = (t, h) => S(`<g transform="${t}">${split(h, 1)}</g>`, `<g transform="${t}">${split(h, 2)}</g>`);
const steam = (s = '#b9a08c') => `${l(s, 'M18 11c-2-2 2-4 0-7', 2.2)}${l(s, 'M26 11c-2-2 2-4 0-7', 2.2)}`;
const wheels = o('#2a2e3a', [14, 36, 5], [35, 36, 5]) + o('#dfe4ee', [14, 36, 2], [35, 36, 2]);
const car = (f, top = '') => top + p(f, 'M3 28c0-4 3-6 7-7l4-7a6 6 0 0 1 5-3h11a6 6 0 0 1 5 3l4 7c4 1 6 3 6 7v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z') + p('w', 'M15 21l3-5c.5-1 1-1.300 2-1.300h3V21zM26 14.700h4c1 0 1.500.3 2 1.300l3 5h-9z') + o('#fff6cf', [41, 27, 2.2]) + wheels;
const env = r('r', 9, 4, 30, 40, 6) + p('p', 'M9 10a6 6 0 0 1 6-6h18a6 6 0 0 1 6 6v3c-8 7-22 7-30 0z') + c('y', 24, 20, 6.5) + l('#c9820f', 'M24 17v6M21.500 20h5', 1.8) + hi('M14 27v9');
const bill = r('g', 4, 0, 40, 23, 5) + c('w', 24, 11.500, 6.500) + l('#35a565', 'M26.300 9.300c-1.500-1.500-4.500-1-4.500.6 0 2 4.600 1 4.600 3.200 0 1.700-3.200 2.200-4.900.6M24 7.300v8.400', 1.6) + o('#ffffffa0', [10, 11.5, 1.8], [38, 11.5, 1.8]);
const coin = (x, y, q) => c('y', x, y, q) + l('#fff', `M${x - q * .62} ${y}a${q * .62} ${q * .62} 0 0 1 ${q * .5} ${-q * .6}`, 1.8);
// 整張圖，每列 cols 格
function sheet(A, cols, cell = 168, gap = 3) { // gap：每格四周留多少
  const L = Object.keys(A), rows = Math.ceil(L.length / cols);
  const defs = `<defs><filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.100" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 9 0 0 0 -4.200" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
<filter id="pen" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="11" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.500" xChannelSelector="R" yChannelSelector="G"/></filter>
<mask id="lowR" maskContentUnits="objectBoundingBox" x="-.1" y="-.1" width="1.200" height="1.200"><path d="M1.100 .18C.9 .55 .7 .78 .22 1.100H1.100z" fill="#fff"/></mask></defs>`;
  const draw = (k, n) => `<g transform="translate(${n % cols * cell} ${Math.floor(n / cols) * cell}) scale(${cell / (48 + gap * 2)}) translate(${gap} ${gap})" style="isolation:isolate">${split(A[k], 1)}<g style="mix-blend-mode:multiply" filter="url(#pen)">${split(A[k], 2)}</g></g>`;
  document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" style="display:block">${defs}${L.map(draw).join('')}</svg>`;
  document.title = JSON.stringify({ rows, cols });
}
