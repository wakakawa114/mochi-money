// 鋼筆淡彩的畫圖工具，draw.html（記帳項目）和 subs.html（訂閱服務）共用。
// 每個形狀分成兩層：\u0001 水彩 \u0002 鋼筆線 \u0003；鋼筆層的白色相乘後會消失，只負責遮住後面的線。
const P = { w:'#fffdf8', k:'#77757a', r:'#c0573a', o:'#d08243', y:'#dcae4c', g:'#839a5c', t:'#5f958c', b:'#6c93b4', v:'#8a7ba6', p:'#c98088', n:'#a67c52', c:'#ecdcb9', a:'#cfccc4' };
const INK = '#2a2624', W = 1.05;
const S = (c, i) => `\u0001${c}\u0002${i}\u0003`;
const split = (h, n) => { let out = ''; for (const m of h.matchAll(/\u0001([^\u0001-\u0003]*)\u0002([^\u0001-\u0003]*)\u0003/g)) out += m[n]; return out; };
// 有顏色的面在右下角排斜線當陰影
const shape = (f, b) => S(`<${b} fill="${P[f]}"/>`, `<${b} fill="#fff"/><g mask="url(#lowR)"><${b} fill="url(#hat${f === 'k' || f === 'n' ? 2 : ''})"${f === 'w' ? ' opacity=".55"' : ''}/></g><${b} fill="none" stroke="${INK}" stroke-width="${W}" stroke-linejoin="round" stroke-linecap="round"/>`);
const p = (f, d, x = '') => shape(f, `path d="${d}" ${x}`), c = (f, x, y, r) => shape(f, `circle cx="${x}" cy="${y}" r="${r}"`), e = (f, x, y, a, b) => shape(f, `ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"`), r = (f, x, y, w, h, q) => shape(f, `rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${(q || 0) * .6}"`);
const line = (s, d, w) => `<path fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`, white = s => /^#fff/.test(s);
// 原稿的鮮豔色換成同色系的低彩度
const tone = s => { const n = parseInt(s.slice(1, 7), 16), q = [n >> 16, n >> 8 & 255, n & 255]; let best = 'k', d = 1e9; for (const k in P) { const m = parseInt(P[k].slice(1), 16), e = Math.hypot(q[0] - (m >> 16), q[1] - (m >> 8 & 255), q[2] - (m & 255)); if (e < d) d = e, best = k; } return P[best]; };
const l = (s, d, w = 2.5) => white(s) ? S(line('#fffdf8', d, w), '') : w < 3 ? S('', line(INK, d, Math.min(w * .6, 1.35))) : S(line(tone(s), d, w), line(INK, d, w + W * .6) + line('#fff', d, w - W * 1.1));
const o = (s, ...a) => a.map(([x, y, q = 2]) => { const b = `circle cx="${x}" cy="${y}" r="${q}"`; return /^#(2a|4a|3a|56)/.test(s) ? S('', `<${b} fill="${INK}"/>`) : white(s) || q < 2.2 ? S(`<${b} fill="${white(s) ? '#fffdf8' : tone(s)}"/>`, '') : S(`<${b} fill="${tone(s)}"/>`, `<${b} fill="#fff" stroke="${INK}" stroke-width="${W * .85}"/>`); }).join('');
const hi = () => '', g = (t, h) => S(`<g transform="${t}">${split(h, 1)}</g>`, `<g transform="${t}">${split(h, 2)}</g>`);
const steam = (s = '#b9a08c') => `${l(s, 'M18 11c-2-2 2-4 0-7', 2.2)}${l(s, 'M26 11c-2-2 2-4 0-7', 2.2)}`;
const wheels = o('#2a2e3a', [14, 36, 5], [35, 36, 5]) + o('#dfe4ee', [14, 36, 2], [35, 36, 2]);
const car = (f, top = '') => top + p(f, 'M3 28c0-4 3-6 7-7l4-7a6 6 0 0 1 5-3h11a6 6 0 0 1 5 3l4 7c4 1 6 3 6 7v4a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z') + p('w', 'M15 21l3-5c.5-1 1-1.300 2-1.300h3V21zM26 14.700h4c1 0 1.500.3 2 1.300l3 5h-9z') + o('#fff6cf', [41, 27, 2.2]) + wheels;
const env = r('r', 9, 4, 30, 40, 6) + p('p', 'M9 10a6 6 0 0 1 6-6h18a6 6 0 0 1 6 6v3c-8 7-22 7-30 0z') + c('y', 24, 20, 6.5) + l('#c9820f', 'M24 17v6M21.500 20h5', 1.8) + hi('M14 27v9');
const bill = r('g', 4, 0, 40, 23, 5) + c('w', 24, 11.500, 6.500) + l('#35a565', 'M26.300 9.300c-1.500-1.500-4.500-1-4.500.6 0 2 4.600 1 4.600 3.200 0 1.700-3.200 2.200-4.900.6M24 7.300v8.400', 1.6) + o('#ffffffa0', [10, 11.5, 1.8], [38, 11.5, 1.8]);
const coin = (x, y, q) => c('y', x, y, q) + l('#fff', `M${x - q * .62} ${y}a${q * .62} ${q * .62} 0 0 1 ${q * .5} ${-q * .6}`, 1.8);
// 整張圖：每個項目 N 格（輪播時線條微微變化），每列 cols 格
function sheet(A, N, cols, cell = 168) {
  const keys = Object.keys(A), F = Array.from({ length: N }, (_, i) => `
<filter id="wash${i}" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="${40 + i * 5}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="G" yChannelSelector="R" result="d"/>
 <feGaussianBlur in="d" stdDeviation="2.200" result="b"/><feComposite in="d" in2="b" operator="arithmetic" k2="1" k3="-.34" result="e"/>
 <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${70 + i}" result="q"/><feColorMatrix in="q" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.400 0 0 0 -.2" result="m"/><feComposite in="e" in2="m" operator="arithmetic" k1=".42" k2=".6"/></filter>
<filter id="pen${i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${11 + i * 7}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="pem${i}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="${90 + i * 3}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.400" xChannelSelector="G" yChannelSelector="R"/></filter>`).join('');
  const defs = `<defs>${F}<pattern id="hat" width="2.500" height="2.500" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M.6 0v2.500" stroke="${INK}" stroke-width=".5" opacity=".72"/></pattern><pattern id="hat2" width="1.900" height="1.900" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M.6 0v1.900" stroke="${INK}" stroke-width=".55" opacity=".8"/></pattern>
<mask id="lowR" maskContentUnits="objectBoundingBox" x="-.1" y="-.1" width="1.200" height="1.200"><path d="M1.100 .18C.9 .55 .7 .78 .22 1.100H1.100z" fill="#fff"/></mask></defs>`;
  const list = keys.flatMap(k => Array.from({ length: N }, (_, i) => [k, i])), rows = Math.ceil(list.length / cols);
  const draw = ([k, i], n) => { const h = A[k], ink = split(h, 2); return `<g transform="translate(${n % cols * cell} ${Math.floor(n / cols) * cell}) scale(${cell / 54}) translate(3 3)" style="isolation:isolate"><g filter="url(#wash${i})" transform="translate(.9 .7)">${split(h, 1)}</g><g style="mix-blend-mode:multiply" filter="url(#pen${i})">${ink}</g><g style="mix-blend-mode:multiply" opacity=".3" filter="url(#pem${i})">${ink.replace(/<g mask.*?<\/g>/g, '')}</g></g>`; };
  document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" style="display:block">${defs}${list.map(draw).join('')}</svg>`;
  document.title = JSON.stringify({ rows, cols });
}
