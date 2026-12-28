// 還款的數字：今天 2026-12-10
const fs=require('fs'),vm=require('vm');const RD=Date;let NOW=new RD(2026,11,10,12).getTime();global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={'mochi-money-v1':JSON.stringify({v:1,cur:'TWD',opening:100000,tx:[],subs:[],plans:[]})};global.mem=mem;global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
const st=()=>Store.s; const S0=()=>Store.s; A.deepEqual(S0().debts,[],'舊資料補上空清單');
// 攤還表：本金加起來等於借的，最後歸零
for(const [t,n,r,c] of [[600000,60,2.5,'TWD'],[160000,96,1.775,'TWD'],[36960,24,0,'TWD'],[1000,7,0,'TWD'],[12000.55,36,7.9,'USD'],[5e6,360,2.1,'JPY'],[100,3,18,'USD']]){const d={total:t,n,rate:r,pay:Debt.calc(t,n,r,c),first:'2025-01',day:31,paid:0},R=Debt.rows(d,c);A.equal(R.length,n,[t,n,r].join());A.equal(R.at(-1).b,0);A.ok(Math.abs(R.reduce((a,q)=>a+q.pr,0)-t)<.005);A.ok(R.every(q=>Math.abs(q.v-q.it-q.pr)<.005&&q.pr>0));A.ok(Math.abs(R.at(-1).v-d.pay)<=Math.max(1,n*.6)*(c==='USD'?.02:1.2),'最後一期差太多 '+R.at(-1).v+' '+d.pay)}
// 已知答案：60 萬 60 期 2.5% 每月 10,648
A.equal(Debt.calc(600000,60,2.5,'TWD'),10648);
// 自動扣款：到期記一筆，不重複，隔好幾個月補齊
const D={id:'L1',kind:'loan',t:'move',name:'車貸',total:600000,n:60,rate:2.5,pay:10648,first:'2026-06',day:15,paid:6,c:'#8982ec'};st().debts.push(D);
Store.sync();A.equal(st().tx.length,0,'已經繳的不補記');A.equal(Store.pendingDebts(),10648,'這個月 15 號還沒扣');A.equal(Store.spendable(),100000-10648);
setNow(2026,12,15);Store.sync();Store.sync();A.equal(st().tx.length,1);A.equal(D.paid,7);A.equal(Store.pendingDebts(),0);A.equal(Store.spendable(),100000-10648,'扣款前後可花用不變');
setNow(2027,3,20);Store.sync();A.equal(st().tx.length,4);A.deepEqual(st().tx.map(x=>x.date),['2026-12-15','2027-01-15','2027-02-15','2027-03-15']);A.ok(st().tx.every(x=>x.cat==='debt'&&x.debt==='L1'));
// 31 號遇到短的月份
A.equal(dueDate('2027-02',31),'2027-02-28');
// 多還：期數變少、利息變少；多還 0 就一樣
{const a=Debt.more(D,'TWD',0),b=Debt.more(D,'TWD',5000);A.equal(a.n0,a.n);A.equal(a.save,0);A.ok(b.n<b.n0&&b.save>0)}
// 還到最後一期就結束，不會再扣
{const e={id:'E',kind:'inst',t:'gadget',name:'耳機',total:3000,n:3,rate:0,pay:1000,first:'2027-01',day:5,paid:0,c:'#ff8bb6'};st().debts.push(e);setNow(2028,1,1);Store.sync();A.equal(st().tx.filter(x=>x.debt==='E').length,3);A.ok(Debt.see(e,'TWD').done);A.equal(Debt.see(e,'TWD').left,0)}
// 信用卡
Store.load({v:1,cur:'TWD',opening:50000,tx:[],subs:[],plans:[],debts:[]});setNow(2026,12,10);
const C={id:'C1',kind:'card',name:'卡',close:5,day:22,auto:false,look:0,paidTo:'2026-11-05'};st().debts.push(C);
A.deepEqual(Debt.cyc(C,'2026-12-05'),{m:'2026-12',to:'2026-12-05',from:'2026-11-06',due:'2026-12-22'});A.equal(Debt.cyc(C,'2026-12-06').due,'2027-01-22');
A.deepEqual(Debt.cyc({close:25,day:10},'2026-12-26'),{m:'2027-01',to:'2027-01-25',from:'2026-12-26',due:'2027-02-10'});
A.equal(Debt.cyc({close:31,day:15},'2027-02-28').to,'2027-02-28');A.equal(Debt.cyc({close:31,day:15},'2027-03-01').to,'2027-03-31');
st().tx.push({id:'a',date:'2026-11-20',amt:-3000,cat:'shop',note:'x',card:'C1'},{id:'b',date:'2026-12-08',amt:-500,cat:'food',note:'y',card:'C1'},{id:'c',date:'2026-12-08',amt:-200,cat:'food',note:'z'});
let q=Debt.card(st(),C);A.equal(q.bill,3000);A.equal(q.cur,500);A.equal(q.owed,3500);A.equal(q.date,'2026-12-22');
const sp=Store.spendable(),out=Stat.out('2026-12');A.equal(sp,50000-3700);C.paidTo=q.last.to;A.equal(Store.spendable(),sp,'繳卡費不改變可花用');A.equal(Stat.out('2026-12'),out,'也不會多一筆支出');A.equal(Debt.card(st(),C).bill,0);A.equal(Debt.owed(st()),500);
A.ok(!Stat.coming(30).E.some(e=>e.d&&e.d.kind==='card'),'未來估算不能再算一次卡費');
// 沒標已繳：過期要提醒；自動扣繳會自己往後走
C.paidTo='2026-11-05';setNow(2026,12,23);A.ok(Debt.card(st(),C).late);C.auto=true;Store.sync();A.equal(C.paidTo,'2026-12-05');A.equal(Debt.card(st(),C).bill,0);
// 兩期沒繳會加在一起
C.auto=false;C.paidTo='2026-11-05';setNow(2027,1,10);A.equal(Debt.card(st(),C).bill,3500);
// 退款、刪卡
st().tx.push({id:'r',date:'2027-01-08',amt:300,cat:'income',item:'refund',note:'退款',card:'C1'});A.equal(Debt.card(st(),C).cur,-300);Store.dropCard('C1');A.ok(!st().tx.some(x=>x.card));A.equal(st().debts.length,0);
// 分期記在卡上，不重複
Store.load({v:1,cur:'TWD',opening:50000,tx:[],subs:[],plans:[],debts:[{id:'C',kind:'card',name:'卡',close:5,day:22,auto:false,paidTo:'2026-12-05'},{id:'I',kind:'inst',t:'gadget',name:'手機',total:12000,n:12,rate:0,pay:1000,first:'2027-01',day:15,paid:0,card:'C'}]});setNow(2027,1,16);Store.sync();A.equal(st().tx.length,1);A.equal(st().tx[0].card,'C');A.equal(Debt.owed(st()),1000);A.equal(Store.spendable(),49000);
// 壞掉的備份
A.equal(Debt.clean([null,1,{},{kind:'loan'},{kind:'loan',total:-1,n:3,pay:1,rate:0,day:1,first:'2026-01',paid:0},{kind:'loan',total:'9',n:3,pay:1,rate:0,day:1,first:'2026-01',paid:0},{kind:'card',close:40,day:1}]).length,0);
{const g=Debt.clean([{id:'"><x',kind:'loan',total:9,n:3,pay:3,rate:0,day:1,first:'2026-01',paid:0,c:'red;x',t:'constructor',name:'a'}])[0];A.equal(g.id,'x');A.equal(g.c,'#8982ec');A.equal(g.t,'debt')}
// 示範資料：學貸走到一半，沒有未來的帳
Store.reset&&Store.load(null);setNow(2026,12,24);
console.log('n7 ok');`,{filename:'n7'});
