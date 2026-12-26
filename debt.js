// 要還的錢（貸款、分期、信用卡）的純計算，畫面在 debtui.js。
// 貸款和分期：{ id, kind:'loan'|'inst', t:圖示, name, total, n:期數, rate:年利率, pay:每期, first:第一期的月份, day, paid:已經扣了幾期, card, c, end }
// 信用卡：{ id, kind:'card', name, close:結帳日, day:繳款日, auto:自動扣繳, look:卡面, paidTo:繳清到哪個結帳日, end }
// wal 是卡費從哪個帳戶繳（沒有就是主要帳戶）：繳的那天記一筆從那裡到主要帳戶的轉帳，帶著 card 和 till（繳到哪個結帳日），所以換帳戶不會動到以前繳的
// 刷卡的帳（tx.card）在刷的那天就算支出，所以繳卡費不再記一筆，只是把 paidTo 往後移。
const Debt = {
  add(d, n) { const q = new Date(d + 'T12:00'); q.setDate(q.getDate() + n); return ymd(q); },
  // 本息平均攤還：每期一樣多，最後一期收尾
  calc(total, n, rate, cur) { const r = rate / 1200; return !(total > 0 && n > 0) ? 0 : fix(r ? total * r / (1 - (1 + r) ** -n) : total / n, cur); },
  rows(d, cur, extra = 0, from = 0) {
    const r = (d.rate || 0) / 1200, R = []; let b = d.total;
    for (let i = 0; i < d.n && b > 0; i++) { const it = fix(b * r, cur), pr = i === d.n - 1 ? b : Math.min(b, fix(d.pay + (i >= from ? extra : 0) - it, cur)); if (!(pr > 0)) break; b = fix(b - pr, cur); R.push({ i, m: addMonths(d.first, i), it, pr, b, v: fix(it + pr, cur) }); }
    return R;
  },
  // 一筆貸款現在的樣子
  see(d, cur) {
    const R = Debt.rows(d, cur), L = R.slice(d.paid), sum = (Q, k) => fix(Q.reduce((a, q) => a + q[k], 0), cur), done = !!d.end || !L.length;
    return { d, R, L, n: R.length, done, left: done ? 0 : sum(L, 'v'), base: done ? 0 : fix(L[0].b + L[0].pr, cur), int: sum(R, 'it'), intLeft: done ? 0 : sum(L, 'it'), next: done ? null : L[0], date: done ? '' : dueDate(L[0].m, d.day), last: R.at(-1)?.m || d.first, pct: R.length ? (done ? 100 : d.paid / R.length * 100) : 0 };
  },
  // 從下一期開始每期多還一點：幾期還清、少付多少利息
  more(d, cur, extra) { const a = Debt.rows(d, cur).slice(d.paid), b = Debt.rows(d, cur, extra, d.paid).slice(d.paid), s = Q => Q.reduce((x, q) => x + q.it, 0); return { n0: a.length, n: b.length, save: fix(s(a) - s(b), cur) }; },
  // 信用卡：某一天刷的會算在哪一期
  cyc(c, date) { let m = date.slice(0, 7); if (date > dueDate(m, c.close)) m = addMonths(m, 1); const to = dueDate(m, c.close); return { m, to, from: Debt.add(dueDate(addMonths(m, -1), c.close), 1), due: dueDate(c.day > c.close ? m : addMonths(m, 1), c.day) }; },
  spent(s, c, a, b) { return fix([...s.tx, ...Lend.onCard(s, c.id).map(x => ({ ...x, card: c.id }))].reduce((v, x) => v + (x.card === c.id && x.date >= a && x.date <= b ? -x.amt : 0), 0), s.cur); },
  card(s, c, t = today()) {
    const now = Debt.cyc(c, t), last = Debt.cyc(c, Debt.add(now.from, -1)), paid = c.paidTo || '', bill = last.to > paid ? Math.max(0, Debt.spent(s, c, Debt.add(paid || '2000-01-01', 1), last.to)) : 0;
    const cur = Debt.spent(s, c, [now.from, Debt.add(paid || '2000-01-01', 1)].sort()[1], t); return { c, now, last, bill, cur, owed: fix(bill + cur, s.cur), late: bill > 0 && last.due < t, date: bill > 0 ? last.due : now.due, amt: bill > 0 ? bill : cur };
  },
  loans: s => s.debts.filter(d => d.kind !== 'card'), cards: s => s.debts.filter(d => d.kind === 'card' && !d.end),
  // 到期的自動記帳；自動扣繳的卡過了繳款日就算繳清
  sync(s, t = today()) {
    for (const d of Debt.loans(s)) { if (d.end) continue; const R = Debt.rows(d, s.cur); while (d.paid < R.length && dueDate(R[d.paid].m, d.day) <= t) { const q = R[d.paid]; s.tx.push({ id: uid(), date: dueDate(q.m, d.day), amt: -q.v, cat: 'debt', item: 'debt', note: d.name, debt: d.id, ...(d.card && Debt.cards(s).some(c => c.id === d.card) ? { card: d.card } : s.wals.some(w => w.id === d.wal) && { wal: d.wal }) }); d.paid++; } }
    for (const c of Debt.cards(s)) if (c.auto) for (let i = 0; i < 600; i++) { const q = Debt.cyc(c, Debt.add(c.paidTo, 1)); if (q.due > t) break; Debt.pay(s, c, q.to, Debt.spent(s, c, Debt.add(c.paidTo, 1), q.to), q.due); }
  },
  pay(s, c, to, v, date) { if (v > 0 && s.wals.some(w => w.id === c.wal)) s.moves.push({ id: uid(), date, from: c.wal, to: '', amt: v, card: c.id, till: to }); c.paidTo = to; },
  // 這個月還沒扣的
  pending(s) { const m = today().slice(0, 7), end = m + '-31', L = []; for (const d of Debt.loans(s)) { const q = Debt.see(d, s.cur); for (const r of q.L) { if (dueDate(r.m, d.day) > end) break; L.push({ d, v: r.v }); } } return L; },
  // 以前某一天還沒繳的卡費：有記哪天繳的照那天，不然當作在繳款日繳
  owedAt: (s, t) => fix(Debt.cards(s).reduce((a, c) => { const till = s.moves.reduce((k, m) => m.card === c.id && m.date <= t && m.till > k ? m.till : k, ''); return a + [...s.tx.filter(x => x.card === c.id), ...Lend.onCard(s, c.id)].reduce((v, x) => v + (x.date <= t && x.date > till && Debt.cyc(c, x.date).due > t ? -x.amt : 0), 0); }, 0), s.cur),
  owed: s => fix(Debt.cards(s).reduce((a, c) => a + Debt.card(s, c).owed, 0), s.cur),
  // 某一段日子裡要扣的：貸款、分期看還沒扣的期數，信用卡看繳款日
  due(s, a, b) {
    const L = []; for (const d of Debt.loans(s)) for (const r of Debt.see(d, s.cur).L) { const date = dueDate(r.m, d.day); if (date > b) break; if (date >= a) L.push({ date, d, v: r.v, i: r.i }); }
    for (const c of Debt.cards(s)) { const q = Debt.card(s, c); if (q.bill > 0 && q.last.due <= b && (q.last.due >= a || q.late)) L.push({ date: q.last.due, d: c, v: q.bill, card: true, late: q.late }); if (q.cur > 0 && q.now.due >= a && q.now.due <= b) L.push({ date: q.now.due, d: c, v: q.cur, card: true, open: today() <= q.now.to }); }
    return L.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : y.v - x.v);
  },
  // 每個月要還多少：現在還在扣的，下一期的金額加起來
  monthly: s => fix(Debt.loans(s).reduce((a, d) => a + (Debt.see(d, s.cur).next?.v || 0), 0), s.cur),
  // 備份檔可能被改過，不合理的拿掉
  clean(L) {
    const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b, int = (v, a, b) => num(v, a, b) && Number.isInteger(v), ym_ = v => /^\d{4}-(0[1-9]|1[0-2])$/.test(v), id = v => String(v ?? '').replace(/[^\w-]/g, '') || uid();
    return (Array.isArray(L) ? L : []).filter(d => d && typeof d === 'object' && int(d.day, 1, 31) && (d.kind === 'card' ? int(d.close, 1, 31) : ['loan', 'inst'].includes(d.kind) && num(d.total, 1e-9, 1e13) && num(d.pay, 1e-9, 1e13) && int(d.n, 1, 600) && num(d.rate, 0, 100) && int(d.paid, 0, 600) && ym_(d.first)))
      .map(d => { const o = { id: id(d.id), kind: d.kind, name: String(d.name || '').slice(0, 24), day: d.day, end: ym_(d.end) ? d.end : null, ...(d.own && { own: String(d.own).slice(0, 24) }) };
        return d.kind === 'card' ? { ...o, ...(d.wal && { wal: id(d.wal) }), close: d.close, auto: !!d.auto, look: int(d.look, 0, 2) ? d.look : 0, paidTo: /^\d{4}-\d\d-\d\d$/.test(d.paidTo) ? d.paidTo : Debt.add(Debt.cyc(d, today()).from, -1) } : { ...o, t: Object.hasOwn(ITEMS, d.t || '') ? d.t : 'debt', total: d.total, n: d.n, rate: d.rate, pay: d.pay, first: d.first, paid: d.paid, c: /^#[0-9a-f]{6}$/i.test(d.c) ? d.c : '#8982ec', ...(d.card ? { card: id(d.card) } : d.wal && { wal: id(d.wal) }) }; });
  },
};
// 別人欠我的（Store.s.lends）：{ id, who, amt, date, note, wal 或 card:從哪裡付的, back:[{ id, date, amt, wal }] }。
// 錢還是我的，所以不算支出，還回來也不算收入；沒還之前先從餘額拿掉。刷卡付的，卡費照樣要繳全部，所以也算進那張卡。
const Lend = {
  got: (l, t = '9999') => l.back.reduce((a, b) => a + (b.date <= t ? b.amt : 0), 0),
  left: (l, c = Store.s.cur) => fix(Math.max(0, l.amt - Lend.got(l)), c),
  out: (s, t = today()) => fix(s.lends.reduce((a, l) => a + (l.date <= t ? l.amt : 0) - Lend.got(l, t), 0), s.cur),
  open: s => s.lends.filter(l => Lend.left(l, s.cur) > 0),
  wal: (s, id, t) => s.lends.reduce((a, l) => a - (l.wal === id && l.date <= t ? l.amt : 0) + l.back.reduce((z, b) => z + (b.wal === id && b.date <= t ? b.amt : 0), 0), 0),
  onCard: (s, id) => s.lends.filter(l => l.card === id).map(l => ({ date: l.date, amt: -l.amt })),
  clean(L, safe, cur) {
    const ok = v => typeof v === 'number' && isFinite(v) && v > 0, day = d => /^\d{4}-\d\d-\d\d$/.test(d), A = v => (Array.isArray(v) ? v : []).filter(q => q && typeof q === 'object');
    return A(L).filter(l => ok(l.amt) && day(l.date)).map(l => { let room = l.amt; const back = A(l.back).filter(b => ok(b.amt) && day(b.date)).map(b => { const v = fix(Math.min(room, b.amt), cur); room = fix(room - v, cur); return { id: safe(b.id), date: b.date, amt: v, ...(b.wal && { wal: b.wal }) }; }).filter(b => b.amt > 0);
      return { id: safe(l.id), who: String(l.who || '').trim().slice(0, 16), amt: l.amt, date: l.date, note: String(l.note || '').slice(0, 40), ...(l.card ? { card: safe(l.card) } : l.wal && { wal: l.wal }), back }; });
  },
};
