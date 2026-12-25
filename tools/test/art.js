// 圖示撞名檢查：後來加的線條圖（SVGA）會蓋掉 art.webp 裡同名的圖，所以名字不能重複；每個分類和項目也都要有圖
// （2026-12-25：轉帳的箭頭也叫 move，把「交通」的圖蓋掉了）
const s = require('fs').readFileSync(__dirname + '/../../art.js', 'utf8'), a = s.indexOf('const SVGA'), z = s.indexOf('const art =');
const line = [...s.slice(a, z).matchAll(/^  (\w+): '/gm)].map(m => m[1]), sheet = s.match(/const SHEET = '([^']*)'/)[1].split(' ');
const names = [...s.matchAll(/\b(\w+):\['\w+','/g), ...s.matchAll(/^  (\w+):\{n:'/gm)].map(m => m[1]), bad = [...line.filter(k => sheet.includes(k)).map(k => k + ' 兩邊都有'), ...names.filter(k => !line.includes(k) && !sheet.includes(k)).map(k => k + ' 沒有圖')];
if (!line.length || names.length < 50) bad.push('讀不到圖示清單');
console.log(bad.length ? '✗ 圖示：' + bad.join('、') : `ok 圖示沒有撞名（${line.length + sheet.length} 個）`); process.exit(bad.length ? 1 : 0);
