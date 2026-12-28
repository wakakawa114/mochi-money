// 貨幣：代碼 → [符號, 名稱, 小數位, 內建匯率（1 美元，2026-12-23，連不上網時使用）]
const CUR = {
  TWD: ['NT$', '新台幣', 0, 33.10317],
  USD: ['US$', '美元', 2, 1],
  JPY: ['¥', '日圓', 0, 161.64195],
  EUR: ['€', '歐元', 2, 0.93437],
  CNY: ['CN¥', '人民幣', 2, 6.7124],
  HKD: ['HK$', '港幣', 2, 7.8337],
  KRW: ['₩', '韓元', 0, 1337.54444],
  GBP: ['£', '英鎊', 2, 0.78184],
  SGD: ['S$', '新加坡幣', 2, 1.30075],
  MYR: ['RM', '馬來西亞令吉', 2, 4.17575],
  THB: ['฿', '泰銖', 2, 34.0712],
  VND: ['₫', '越南盾', 0, 26071.8766],
  IDR: ['Rp', '印尼盾', 0, 18424.27489],
  PHP: ['₱', '菲律賓披索', 2, 64.27281],
  INR: ['₹', '印度盧比', 2, 92.8193],
  MOP: ['MOP$', '澳門幣', 2, 8.06866],
  AUD: ['A$', '澳幣', 2, 1.53822],
  NZD: ['NZ$', '紐西蘭幣', 2, 1.8567],
  CAD: ['C$', '加幣', 2, 1.43475],
  CHF: ['CHF ', '瑞士法郎', 2, 0.86493],
  SEK: ['SEK ', '瑞典克朗', 2, 10.51202],
  NOK: ['NOK ', '挪威克朗', 2, 9.9248],
  DKK: ['DKK ', '丹麥克朗', 2, 6.98914],
  PLN: ['zł', '波蘭茲羅提', 2, 4.14714],
  CZK: ['Kč', '捷克克朗', 2, 22.85176],
  TRY: ['₺', '土耳其里拉', 2, 51.48397],
  AED: ['AED ', '阿聯迪拉姆', 2, 3.6725],
  SAR: ['SAR ', '沙烏地里亞爾', 2, 3.75],
  ILS: ['₪', '以色列謝克爾', 2, 3.3359],
  ZAR: ['R', '南非蘭特', 2, 17.81302],
  MXN: ['MX$', '墨西哥披索', 2, 19.96431],
  BRL: ['R$', '巴西雷亞爾', 2, 5.6588],
};
for (const c in CUR) CUR[c][1] = tr(CUR[c][1]);
// 換算時拿來對照的另一種錢；第一次使用時的預設幣別
const otherCur = c => c !== 'USD' ? 'USD' : ({ 'zh-Hant': 'TWD', 'zh-Hans': 'CNY', ja: 'JPY', ko: 'KRW' })[LANG] || 'EUR';
const HOME = { 'zh-Hant': 'TWD', 'zh-Hans': 'CNY', ja: 'JPY', ko: 'KRW' }[LANG] || (r => ({ US: 'USD', GB: 'GBP', AU: 'AUD', NZ: 'NZD', CA: 'CAD', SG: 'SGD', IN: 'INR', PH: 'PHP', MY: 'MYR', HK: 'HKD', ZA: 'ZAR', IE: 'EUR', ES: 'EUR', MX: 'MXN' })[r] || (LANG === 'es' && !r ? 'EUR' : 'USD'))((navigator.language || '').split('-')[1]?.toUpperCase());
// 每種語言習慣的寫法：1,200円、1,200원、12,50 €（西班牙：數字在前、逗號是小數點）、$12.50（墨西哥、美國）、NT$1,200、¥12.50
const SPAIN = LANG === 'es' && HOME === 'EUR', REGION = (navigator.language || '').split('-')[1]?.toUpperCase();
const LOC = SPAIN ? 'es-ES' : LANG === 'es' ? (/^es-/i.test(navigator.language || '') ? navigator.language : 'es-MX') : LANG === 'en' && REGION === 'IN' ? 'en-IN' : 'en-US';
if (LANG === 'zh-Hans') { CUR.CNY[0] = '¥'; CUR.JPY[0] = 'JP¥'; } if (LANG === 'ja') { CUR.JPY[0] = '円'; CUR.USD[0] = '$'; } if (LANG === 'ko') CUR.KRW[0] = '원';
if (LANG === 'en' || LANG === 'es') { if (['MXN', 'AUD', 'NZD', 'CAD', 'SGD'].includes(HOME)) CUR[HOME][0] = '$'; else CUR.USD[0] = '$'; } // 當地的錢直接寫 $，美元才加 US
// 使用者可以選單位的寫法：'' 照語言的習慣、'sym' 都用符號、'word' 都用文字。文字：自己的錢寫「元」，外幣寫出是哪一種，才不會搞混
const UNIT = { m: '' }, WORDS = { 'zh-Hant': { TWD: '台幣', SGD: '新幣', MYR: '令吉', NZD: '紐幣' }, 'zh-Hans': { TWD: '台币', SGD: '新币', MYR: '令吉', NZD: '纽币' }, ja: { JPY: '円' }, ko: { KRW: '원' } }[LANG];
const word = c => UNIT.m !== 'word' || !WORDS ? '' : ZH && c === Store.s.cur && ['TWD', 'CNY', 'HKD', 'MOP'].includes(c) ? '元' : WORDS[c] || CUR[c][1];
const symbol = c => word(c) || UNIT.m === 'sym' && { JPY: ZH ? '' : '¥', KRW: '₩' }[c] || CUR[c][0].trim();
const after = c => !!word(c) || SPAIN || UNIT.m !== 'sym' && ( c === 'JPY' && LANG === 'ja' || c === 'KRW' && LANG === 'ko') || ['PLN', 'CZK', 'VND'].includes(c); // 單位寫在數字後面的
const unit = (c, t) => after(c) ? t + (LANG === 'ja' && (c === 'JPY' || word(c)) ? '\u2060' : LANG === 'ko' && (c === 'KRW' || word(c)) ? '' : '\u00a0') + (ZH && word(c) ? [...word(c)].join('\u2060') : symbol(c)) : symbol(c) + (/ $/.test(CUR[c][0]) ? ' ' : '') + t; // \u2060：不要在數字和円、日和圓中間換行
const numf = (n, d) => { const a = Math.abs(n), r = Math.round(a * 100) / 100; return (n < -.004 ? '−' : '') + r.toLocaleString(LOC, { useGrouping: 'always', minimumFractionDigits: d ?? (r % 1 ? 2 : 0), maximumFractionDigits: d ?? 2 }); };
const DEC = numf(1.5, 1)[1], dec = t => String(t ?? '').replace('.', DEC); // 小數點；dec 把數字放進輸入框
// 讀輸入框的數字（可以連加，120+35）：最後一個符號後面只有一兩位就是小數點，12,50 和 1.234,50 都看得懂
const num = v => { let t = String(v ?? '').replace(/[\s\u00a0\u2060]/g, ''); if (/\d\+/.test(t)) return Math.round(t.split('+').reduce((a, q) => a + (num(q) || 0), 0) * 100) / 100; if (/^[−-]?\d+,\d{1,2}$/.test(t) || DEC === ',' && t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); else if (DEC === ',' && /^[−-]?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); const n = parseFloat(t.replace(/,/g, '').replace('−', '-')); return isFinite(n) ? n : NaN; };
const Rates = (() => { // 只下載公開匯率，不會送出任何帳目
  const KEY = 'mochi-rates', num = v => typeof v === 'number' && isFinite(v) && v > 0; let t = 0, r = {};
  const take = o => { if (!o || !num(o.t)) return; t = o.t; for (const k in CUR) if (num(o.r?.[k])) r[k] = o.r[k]; };
  try { take(JSON.parse(localStorage.getItem(KEY))); } catch {}
  const of = c => r[c] || CUR[c][3];
  async function refresh(force) {
    if (!force && Date.now() - t < 12 * 36e5) return false;
    const q = await fetch('https://open.er-api.com/v6/latest/USD', { credentials: 'omit', referrerPolicy: 'no-referrer' }), j = await q.json();
    if (j.result !== 'success' || !num(j.rates?.TWD)) throw new Error('rates'); take({ t: Date.now(), r: j.rates });
    try { localStorage.setItem(KEY, JSON.stringify({ t, r })); } catch {} return true;
  }
  return { of, refresh, get time() { return t; }, conv: (a, from, to) => from === to ? a : a / of(from) * of(to) };
})();
const fix = (n, c) => { const p = 10 ** CUR[c][2]; return Math.round((n + Number.EPSILON) * p) / p; };
const curOptions = sel => { const k = Object.keys(CUR), o = c => `<option value="${c}" ${c === sel ? 'selected' : ''}>${CUR[c][1]} ${c}</option>`; return `<optgroup label="${tr('常用')}">${k.slice(0, 8).map(o).join('')}</optgroup><optgroup label="${tr('其他')}">${k.slice(8).map(o).join('')}</optgroup>`; };
const CUR_WORDS = [['TWD', /新?[台臺]幣|TWD|NTD/i], ['USD', /美金|美元|USD/i], ['JPY', /日[圓元幣]|円|JPY/i], ['EUR', /歐元|EUR/i], ['CNY', /人民幣|RMB|CNY/i], ['HKD', /港幣|港元|HKD/i], ['KRW', /韓[元幣圜]|KRW/i], ['GBP', /英鎊|GBP/i], ['SGD', /新加坡幣|新幣|坡幣|SGD/i], ['MYR', /馬幣|令吉|MYR/i], ['THB', /泰[銖幣]|THB/i], ['VND', /越南盾|越盾|VND/i], ['IDR', /印尼盾|IDR/i], ['PHP', /菲律賓[披比]索|(?<!墨西哥)披索|PHP/i], ['MOP', /澳門幣|MOP/i], ['AUD', /澳幣|澳元|AUD/i], ['NZD', /紐幣|NZD/i], ['CAD', /加幣|加元|CAD/i], ['CHF', /瑞士法郎|瑞郎|CHF/i]];
