// 所有檔案共用同一個範圍，兩個檔案有同名的 function 時，後面的會悄悄蓋掉前面的，瀏覽器不會報錯
// （2026-12-27：share.js 和 gameui.js 都叫 dayDraw，打卡面板打不開）
const fs = require('fs'), R = __dirname + '/../../', seen = {}, bad = [];
for (const [, f] of fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="([\w-]+\.js)"/g)) for (const [, n] of fs.readFileSync(R + f, 'utf8').matchAll(/^(?:async )?function\*? ?([\w$]+)/gm)) { if (seen[n]) bad.push(`${n}（${seen[n]}、${f}）`); seen[n] = f; }
console.log(bad.length ? '✗ 名字重複：' + bad.join('、') : `ok 名字沒有重複（${Object.keys(seen).length} 個）`); process.exit(bad.length ? 1 : 0);
