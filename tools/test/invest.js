// 投資帳戶和「先放著的錢」：漲跌不算收支、不進可花用，總額和走勢對得起來。node tools/test/invest.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s,inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c),EVERY={1:'每月',3:'每季',6:'每半年',12:'每年'},ic=()=>'',txIcon=()=>'';
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o});
// 儲蓄 3 萬、投資投入 2 萬現在值 2 萬 5，都從主要帳戶分出來
none({opening:100000,wals:[{id:'s',name:'儲蓄',t:'save',open:30000},{id:'v',name:'投資',t:'inv',open:20000,up:[{date:'2026-12-01',d:5000}]},{id:'c',name:'現金',t:'cash',open:1000}]});
const all=()=>['','s','v','c'].map(k=>Store.wal(k)),sum=()=>all().reduce((a,b)=>a+b);
A.deepEqual(all(),[49000,30000,25000,1000]);A.equal(sum(),Store.balance());A.equal(Store.balance(),105000);A.equal(Store.aside(),55000);A.equal(Store.spendable(),50000);
// 漲跌：總額變、可花用不變、沒有收支、主要帳戶不變；同一天更新兩次只留一筆
const out=Stat.out('2026-12'),inc=Stat.in('2026-12');A.equal(Store.mark('v',22000),-3000);A.equal(Store.mark('v',26000),4000);A.deepEqual(st().wals[1].up.map(u=>[u.date,u.d]),[['2026-12-01',5000],['2026-12-24',1000]]);A.equal(Store.wal('v'),26000);A.equal(Store.wal(''),49000);A.equal(Store.spendable(),50000);A.equal(Store.balance(),106000);A.deepEqual([Stat.out('2026-12'),Stat.in('2026-12')],[out,inc]);
// 買進是轉帳：可花用變少、總額不變、漲跌不變；賣出反過來
addMove({from:'',to:'v',amt:4000});A.deepEqual([Store.wal('v'),Store.spendable(),Store.balance(),Store.gains()],[30000,46000,106000,6000]);addMove({from:'v',to:'c',amt:10000});A.deepEqual([Store.wal('v'),Store.spendable(),Store.balance()],[20000,56000,106000]);addMove({from:'',to:'s',amt:1000});A.equal(Store.spendable(),55000);
// 走勢：以前的日子只算當時的漲跌
A.equal(Stat.balanceAt('2026-11-30'),100000);A.equal(Stat.balanceAt('2026-12-10'),105000);A.equal(Stat.balanceAt('2026-12-24'),Store.balance());A.equal(Stat.coming(7).line[0],Store.free());
// 存錢計畫：已經存進儲蓄帳戶的不重複扣，超過的才扣
st().plans.push({id:'p',name:'存',monthly:20000,months:12,start:'2026-11'});A.equal(Store.reserved(),40000);A.equal(Store.hold(),9000);A.equal(Store.spendable(),46000);st().plans=[];
// 付錢的選項沒有投資；備份再讀回來一樣；換幣別還是平的；壞資料擋掉
A.deepEqual(payOpts(true).map(w=>w.id),['s','c']);const snap=JSON.stringify(all());Store.load(JSON.parse(JSON.stringify(st())));A.equal(JSON.stringify(all()),snap);
Store.setCur('USD',true);A.ok(Math.abs(sum()-Store.balance())<.05);A.ok(Math.abs(Store.wal('v')-Rates.conv(20000,'TWD','USD'))<.05);
// 刪掉投資帳戶：現在值多少就併回多少，總額不變
{const b=Store.balance(),m=Store.wal(''),v=Store.wal('v');Store.dropWal('v');A.ok(Math.abs(Store.balance()-b)<.01);A.ok(Math.abs(Store.wal('')-m-v)<.01)}
none({wals:[{id:'x',name:'投資',t:'inv',open:5,up:'壞'},{id:'y',name:'投資2',t:'inv',open:5,up:[null,{date:'<b>',d:1},{date:'2026-12-01',d:'x'},{date:'2026-12-01',d:2}]},{id:'z',name:'銀行',t:'bank',open:1,up:[{date:'2026-12-01',d:9}]}]});A.deepEqual(st().wals.map(w=>w.up?.length),[0,1,undefined]);
// 沒有這兩種帳戶的人，什麼都沒變
Store.reset('demo');A.equal(Store.aside(),0);A.equal(Store.gains(),0);A.equal(Store.free(),fix(Store.balance(),'TWD'));console.log('invest ok');`,{filename:'invest'});
