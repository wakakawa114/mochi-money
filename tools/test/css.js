// 樣式撞名檢查：style.css 的「打卡、換裝、徽章」那段自己取的名稱，前面的樣式和別的頁面都不能用過
// （2026-12-25：兩邊都叫 .how，打卡說明擠成直排，統計「怎麼算的」金額被切掉）
const fs = require('fs'), R = __dirname + '/../../', s = fs.readFileSync(R + 'style.css', 'utf8'), i = s.indexOf('/* ---------- 打卡、換裝、徽章');
if (i < 0) { console.log('✗ 找不到打卡那段樣式'); process.exit(1); }
const before = s.slice(0, i), mine = new Set([...s.slice(i).matchAll(/([^{}]*)\{/g)].flatMap(m => m[1].split(',')).map(p => p.trim().match(/^\.([a-z][\w-]*)/)?.[1]).filter(Boolean));
for (const c of ['full', 'gh', 'intro']) mine.delete(c); // full 整頁面板、intro 開場動畫本來就共用；gh 是 app.js 用來認出打卡面板
const pages = fs.readdirSync(R).filter(f => /\.js$/.test(f) && f !== 'gameui.js' && !/^lang-/.test(f)), bad = [];
for (const c of mine) {
  if (new RegExp('\\.' + c + '(?![\\w-])').test(before)) bad.push(`.${c} 前面的樣式已經有了`);
  for (const f of pages) if (new RegExp(`class="[^"]*(?<![\\w-])${c}(?![\\w-])`).test(fs.readFileSync(R + f, 'utf8'))) bad.push(`.${c} ${f} 也在用`);
}
console.log(bad.length ? '✗ 樣式撞名：' + bad.join('、') : `ok 樣式沒有撞名（${mine.size} 個）`); process.exit(bad.length ? 1 : 0);
