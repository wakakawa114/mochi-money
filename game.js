// 打卡、小太陽、徽章、造型和小窩的規則，只有計算；畫面在 gameui.js，造型和擺設的目錄在 looks.js。
// 存在 Store.s.game：{ sun:有幾個小太陽, days:{ 日期:那天記了幾筆（最多算 5，0 是只打卡）}, miles:{ 日期:那天領到連續幾天的獎勵 }, best:最長連續, own:換到的造型, look:穿在身上的, done:拿到的徽章, yard:小窩擺了什麼, mons:{ 月份:那個月送了什麼 }, sum:一共打卡幾天（說過的）}
// 獎勵只看「有沒有記」，不看花多少；刪掉紀錄不會收回，同一天刪了再記也不會重複給。
const Game = (() => {
  const STAMP = 5, REC = 3, MAX = 5, BACK = 3, WELCOME = 50, FULL = 20, AGAIN = 100; // 打卡、每記一筆、一天最多算幾筆、可以補前幾天、第一次送、一個月打卡幾天送限定造型、三款都有了改送幾個
  const mile = n => n === 3 ? 10 : n > 0 && n % 365 === 0 ? 365 : n > 0 && n % 30 === 0 ? 100 : n > 0 && n % 7 === 0 ? 30 : 0; // 連續第 n 天的獎勵
  const g = () => Store.s.game, isDay = d => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const hand = x => !x.sub && !x.debt && !x.inc && !x.wk, dayBack = (d, n) => { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() - n); return ymd(q); };
  const item = (s, k) => (LOOKS[s] || YARD[s])[k], ALL = [LOOKS, YARD].flatMap(Z => Object.entries(Z).flatMap(([s, L]) => Object.entries(L).map(([k, q]) => ({ id: s + '.' + k, s, k, q }))));
  const GIFTS = ALL.filter(z => z.q.all).sort((a, b) => a.q.all - b.q.all), MONS = ALL.filter(z => z.q.mon).sort((a, b) => a.q.mon - b.q.mon || a.q.v - b.q.v), total = () => Object.keys(g().days).length;
  const LOCKED = Object.entries(LOOKS).flatMap(([s, L]) => Object.entries(L).filter(([, q]) => q.day).map(([k, q]) => ({ id: s + '.' + k, s, k, q }))).sort((a, b) => a.q.day - b.q.day);
  const count = L => { const n = {}; for (const x of L) if (hand(x)) n[x.date] = (n[x.date] || 0) + 1; return n; };
  // 舊資料第一次有這個功能：以前記過帳的日子都算打過卡，再送一些小太陽。示範資料不算
  function clean(o) {
    let q = o.game; const fresh = !q || typeof q !== 'object';
    if (fresh) { const t = today(), days = o.demo ? {} : Object.fromEntries(Object.entries(count(o.tx)).filter(([d]) => d <= t).map(([d, n]) => [d, Math.min(MAX, n)])); q = { sun: WELCOME + STAMP * Math.min(20, Object.keys(days).length), days }; }
    const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v) : [], arr = v => Array.isArray(v) ? v : [], has = id => { const [s, k] = String(id).split('.'); return [LOOKS, YARD].some(Z => Object.hasOwn(Z, s) && Object.hasOwn(Z[s], k)); }, put = (v, Z) => Object.fromEntries(obj(v).filter(([s, k]) => Object.hasOwn(Z, s) && has(s + '.' + k)));
    return o.game = { sun: int(q.sun, 0, 1e7) ? q.sun : 0, days: Object.fromEntries(obj(q.days).filter(([d, n]) => isDay(d) && int(n, 0, MAX))), miles: Object.fromEntries(obj(q.miles).filter(([d, n]) => isDay(d) && int(n, 1, 1e5))), best: int(q.best, 0, 1e5) ? q.best : 0,
      own: [...new Set(arr(q.own).filter(has))], look: put(q.look, LOOKS), yard: put(q.yard, YARD), mons: Object.fromEntries(obj(q.mons).filter(([m, v]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(m) && (v === 'sun' || has(v)))), sum: int(q.sum, 0, 1e5) ? q.sum : 0, done: [...new Set(arr(q.done).filter(k => BADGES.some(b => b.id === k)))], hi: !!q.hi, hy: !!q.hy };
  }
  const start = (d = today()) => { const D = g().days; if (D[d] === undefined) d = dayBack(d, 1); if (D[d] === undefined) return ''; while (D[dayBack(d, 1)] !== undefined) d = dayBack(d, 1); return d; }; // 這一輪從哪天開始；今天還沒打卡不算斷
  const streak = () => { const a = start(), t = today(); return a ? dayDiff(a, t) + (g().days[t] === undefined ? 0 : 1) : 0; };
  const next = n => { do n++; while (!mile(n)); return n; };
  const mine = () => { const s = Store.s; return (s.demo ? Store.mine().tx : s.tx).filter(hand); };
  const inMonth = m => Object.keys(g().days).filter(d => d.startsWith(m)).length, lastM = () => addMonths(today().slice(0, 7), -1), sumM = (m, f) => Store.s.tx.reduce((a, x) => a + (x.date.startsWith(m) && f(x) ? Math.abs(x.amt) : 0), 0);
  const monsGot = () => new Set(MONS.filter(z => g().own.includes(z.id)).map(z => z.q.mon));
  // 每月限定：那個月接下來要送哪一款（都有了就是 undefined）；今天算起還來不來得及
  const monItem = n => MONS.find(z => z.q.mon === n && !g().own.includes(z.id));
  const month = () => { const t = today(), m = t.slice(0, 7), n = inMonth(m), end = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(); let more = end - +t.slice(8); for (let i = 0; i <= BACK; i++) { const d = dayBack(t, i); if (d.startsWith(m) && g().days[d] === undefined) more++; } return { m, n, left: Math.max(0, FULL - n), can: n + more >= FULL, got: g().mons[m] || '', item: monItem(+m.slice(5)) }; };
  // 徽章：v 是現在做到多少，to 是要多少，sun 是送幾個小太陽，i 是圖（art.js 的項目），c 是底色
  const BADGES = [
    { id: 'first', n: $t`第一筆`, s: $t`記下第一筆帳`, i: 'pay', c: '#ffc845', to: 1, sun: 20, v: L => L.length },
    { id: 'r50', n: $t`記帳新手`, s: $t`記滿 ${50} 筆`, i: 'book', c: '#ff9a5a', to: 50, sun: 40, v: L => L.length },
    { id: 'r200', n: $t`記帳好手`, s: $t`記滿 ${200} 筆`, i: 'daily', c: '#35b5a6', to: 200, sun: 80, v: L => L.length },
    { id: 'r1000', n: $t`記帳大師`, s: $t`記滿 ${1000} 筆`, i: 'scholar', c: '#8b83ea', to: 1000, sun: 200, v: L => L.length },
    { id: 'd7', n: $t`一週不斷`, s: $t`連續打卡 ${7} 天`, i: 'breakfast', c: '#ff94b2', to: 7, sun: 30, v: () => g().best },
    { id: 'd30', n: $t`一個月不斷`, s: $t`連續打卡 ${30} 天`, i: 'travel', c: '#5aa9f0', to: 30, sun: 100, v: () => g().best },
    { id: 'd100', n: $t`百日不斷`, s: $t`連續打卡 ${100} 天`, i: 'ticket', c: '#ff6f61', to: 100, sun: 300, v: () => g().best },
    { id: 'd200', n: $t`兩百天不斷`, s: $t`連續打卡 ${200} 天`, i: 'game', c: '#6cc28a', to: 200, sun: 300, v: () => g().best },
    { id: 'd365', n: $t`一整年不斷`, s: $t`連續打卡 ${365} 天`, i: 'yearend', c: '#ffc845', to: 365, sun: 500, v: () => g().best },
    { id: 'd730', n: $t`兩年不斷`, s: $t`連續打卡 ${730} 天`, i: 'plane', c: '#8b83ea', to: 730, sun: 800, v: () => g().best },
    { id: 'd1095', n: $t`三年不斷`, s: $t`連續打卡 ${1095} 天`, i: 'lottery', c: '#ff6f61', to: 1095, sun: 1000, v: () => g().best },
    { id: 'a100', n: $t`老朋友`, s: $t`一共打卡 ${100} 天`, i: 'pet', c: '#ff9a5a', to: 100, sun: 100, v: total },
    { id: 'a365', n: $t`一年份的陽光`, s: $t`一共打卡 ${365} 天`, i: 'power', c: '#5aa9f0', to: 365, sun: 300, v: total },
    { id: 'a1000', n: $t`千日記帳`, s: $t`一共打卡 ${1000} 天`, i: 'commission', c: '#35b5a6', to: 1000, sun: 600, v: total },
    { id: 'mon1', n: $t`當月限定`, s: $t`拿到一款每月限定`, i: 'party', c: '#ff94b2', to: 1, sun: 30, v: () => monsGot().size },
    { id: 'mon12', n: $t`十二個月`, s: $t`${12} 個月的限定都拿到`, i: 'cashback', c: '#c98a62', to: 12, sun: 500, v: () => monsGot().size },
    { id: 'm20', n: $t`常常來`, s: $t`一個月打卡 ${20} 天`, i: 'coffee', c: '#c98a62', to: 20, sun: 60, v: () => Math.max(0, ...Object.values(Object.keys(g().days).reduce((a, d) => (a[d.slice(0, 7)] = (a[d.slice(0, 7)] || 0) + 1, a), {}))) },
    { id: 'kinds', n: $t`樣樣都記`, s: $t`記過 ${10} 種項目`, i: 'grocery', c: '#6cc28a', to: 10, sun: 30, v: L => new Set(L.map(x => itemOf(x).k)).size },
    { id: 'budget', n: $t`有計畫`, s: $t`設好每月預算`, i: 'pocket', c: '#ffc845', to: 1, sun: 20, v: () => +(Store.s.budget > 0) },
    { id: 'keep', n: $t`守住預算`, s: $t`上個月沒有超出預算`, i: 'invest', c: '#35b5a6', to: 1, sun: 100, v: () => +(!Store.s.demo && Store.s.budget > 0 && inMonth(lastM()) >= 10 && sumM(lastM(), x => x.amt < 0) <= Store.s.budget) },
    { id: 'saver', n: $t`有存下來`, s: $t`上個月收入比支出多`, i: 'bonus', c: '#ff9a5a', to: 1, sun: 80, v: () => +(!Store.s.demo && inMonth(lastM()) >= 10 && sumM(lastM(), x => x.amt > 0) > sumM(lastM(), x => x.amt < 0)) },
    { id: 'plan', n: $t`想存錢`, s: $t`設好存錢目標或計畫`, i: 'gift', c: '#ff94b2', to: 1, sun: 20, v: () => +(Store.s.plans.length > 0 || Store.s.goal > 0) },
    { id: 'safe', n: $t`有備無患`, s: $t`備份一次`, i: 'insure', c: '#5aa9f0', to: 1, sun: 30, v: () => +!!Store.s.backup },
    { id: 'dress', n: $t`愛漂亮`, s: $t`換到 ${5} 件造型`, i: 'clothes', c: '#8b83ea', to: 5, sun: 50, v: () => g().own.filter(z => LOOKS[z.split('.')[0]]).length },
    { id: 'yard', n: $t`溫馨小窩`, s: $t`小窩 ${4} 個地方都擺好`, i: 'rent', c: '#6cc28a', to: 4, sun: 50, v: () => Object.keys(g().yard).length },
  ];
  // 看看有沒有新的可以給。每次紀錄變動後呼叫，回傳這次拿到什麼（沒有就是 null）
  function sync() {
    const s = g(), t = today(), from = dayBack(t, BACK), L = mine(), n = count(L), got = { sun: 0, miles: [], badges: [], looks: [], stamp: false }, was = s.best, add = v => { s.sun += v; got.sun += v; };
    for (const d of Object.keys(n)) if (d >= from && d <= t) { if (s.days[d] === undefined) { s.days[d] = 0; add(STAMP); got.stamp = true; } const k = Math.min(MAX, n[d]); if (k > s.days[d]) { add(REC * (k - s.days[d])); s.days[d] = k; } }
    const a = start(), k = streak(); if (a) { const had = Math.max(0, ...Object.entries(s.miles).filter(([d]) => d >= a).map(([, v]) => v)); let top = 0; for (let i = had + 1; i <= k; i++) if (mile(i)) { add(mile(i)); got.miles.push([i, mile(i)]); top = i; } if (top) s.miles[t] = top; }
    if (k > s.best) s.best = k; for (const q of LOCKED) if (q.q.day > was && q.q.day <= s.best) got.looks.push(q);
    for (const m of new Set([from.slice(0, 7), t.slice(0, 7)])) if (!s.mons[m] && inMonth(m) >= FULL) { const z = monItem(+m.slice(5)); if (z) { s.own.push(z.id); got.looks.push(z); } else add(AGAIN); s.mons[m] = z ? z.id : 'sun'; }
    const sum = total(); for (const z of GIFTS) if (z.q.all > s.sum && z.q.all <= sum) got.looks.push(z); s.sum = Math.max(s.sum, sum);
    for (const b of BADGES) if (!s.done.includes(b.id) && b.v(L) >= b.to) { s.done.push(b.id); add(b.sun); got.badges.push(b); }
    if (!got.sun && !got.looks.length) return null; Store.save(); return got;
  }
  const open = d => d <= today() && d >= dayBack(today(), BACK) && g().days[d] === undefined; // 還可以打卡（或補）的日子
  return { STAMP, REC, MAX, BACK, FULL, AGAIN, BADGES, LOCKED, GIFTS, MONS, item, month, monItem, total, clean, sync, streak, start, next, mile, open, mine, inMonth,
    check(d = today()) { if (!open(d)) return null; g().days[d] = 0; g().sun += STAMP; const q = sync() || { sun: 0, miles: [], badges: [], looks: [] }; q.sun += STAMP; q.stamp = true; Store.save(); return q; },
    has: (s, k) => { const q = item(s, k); return q.p === 0 || g().own.includes(s + '.' + k) || !!q.day && g().best >= q.day || !!q.all && total() >= q.all; },
    buy(s, k) { const q = item(s, k); if (this.has(s, k) || !q.p || !(g().sun >= q.p)) return false; g().sun -= q.p; g().own.push(s + '.' + k); Store.save(); return true; },
    wear(s, k) { if (k && !this.has(s, k)) return false; if (!k || k === 'plain') delete g().look[s]; else g().look[s] = k; Store.save(); return true; },
    put(s, k) { if (k && !this.has(s, k)) return false; if (k) g().yard[s] = k; else delete g().yard[s]; Store.save(); return true; },
  };
})();
