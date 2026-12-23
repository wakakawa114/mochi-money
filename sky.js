// 首頁天空跟著時間換色。在畫面出現前就要決定，因為 iPhone 主畫面 App 只在打開時取一次狀態列顏色。
// 每種：名稱、最頂端的顏色（要和 tools/sky.html 一樣）、麻糬暗面的顏色
const SKIES = { dawn: ['清晨', '#ffd9c4', [1, .80, .72]], day: ['白天', '#c4e8fa', [.80, .90, 1]], dusk: ['黃昏', '#f6cbe4', [1, .78, .76]], night: ['夜晚', '#cdd0fa', [.82, .81, 1]] };
const skyPick = () => { try { const k = localStorage.getItem('mochi-sky'); return Object.hasOwn(SKIES, k || '') ? k : ''; } catch { return ''; } };
const skyAt = h => h < 5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 16 ? 'day' : 'dusk';
const skyNow = () => skyPick() || skyAt(new Date().getHours());
function setSky() {
  const k = skyNow(), d = document.documentElement; d.dataset.sky = k; d.style.setProperty('--sky', SKIES[k][1]);
  document.querySelector('meta[name=theme-color]').content = SKIES[k][1]; if (typeof Mascot !== 'undefined') Mascot.tint(SKIES[k][2]);
}
setSky();
