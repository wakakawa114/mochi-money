// 所有檔案共用同一個範圍，兩個檔案有同名的 function 時，後面的會悄悄蓋掉前面的，瀏覽器不會報錯
// （2026-12-27：share.js 和 gameui.js 都叫 dayDraw，打卡面板打不開）
const fs = require('fs'), R = __dirname + '/../../', seen = {}, bad = [];
for (const [, f] of fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="([\w-]+\.js)"/g)) for (const [, n] of fs.readFileSync(R + f, 'utf8').matchAll(/^(?:async )?function\*? ?([\w$]+)/gm)) { if (seen[n]) bad.push(`${n}（${seen[n]}、${f}）`); seen[n] = f; }
// 統計頁和還款頁一直留在畫面後面，裡面的 id 不能和其他檔案的面板一樣，不然會抓錯東西
// （2026-12-27：走勢的新圖用了記帳表單的 tf，從走勢頁打開記帳會存不進去）
const ids = {}, PAGE = ['stats.js', 'debtui.js']; for (const [, f] of fs.readFileSync(R + 'index.html', 'utf8').matchAll(/<script src="([\w-]+\.js)"/g)) for (const [, n] of fs.readFileSync(R + f, 'utf8').matchAll(/\bid="([\w-]+)"/g)) (ids[n] ||= new Set()).add(f);
for (const [, n] of fs.readFileSync(R + 'index.html', 'utf8').matchAll(/\bid="([\w-]+)"/g)) (ids[n] ||= new Set()).add('index.html');
for (const n in ids) if (ids[n].size > 1 && PAGE.some(f => ids[n].has(f))) bad.push(`id ${n}（${[...ids[n]].join('、')}）`);
console.log(bad.length ? '✗ 名字重複：' + bad.join('、') : `ok 名字沒有重複（${Object.keys(seen).length} 個）`); process.exit(bad.length ? 1 : 0);
