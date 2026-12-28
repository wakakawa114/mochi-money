// 「先放著的錢」（儲蓄）不進可花用；只存在過一天的投資帳戶改成儲蓄。node tools/test/aside.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s,inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c),EVERY={1:'每月',3:'每季',6:'每半年',12:'每年'},ic=()=>'',txIcon=()=>'';
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o});
none({opening:100000,wals:[{id:'s',name:'儲蓄',t:'save',open:30000},{id:'c',name:'現金',t:'cash',open:1000}]});
A.deepEqual(['','s','c'].map(k=>Store.wal(k)),[69000,30000,1000]);A.deepEqual([Store.balance(),Store.aside(),Store.spendable()],[100000,30000,70000]);
// 搬進去變少、搬出來變多，總額不變；從儲蓄付錢不影響可花用；走勢的起點是平常花的錢
addMove({from:'',to:'s',amt:1000});A.deepEqual([Store.balance(),Store.spendable()],[100000,69000]);addMove({from:'s',to:'c',amt:6000});A.equal(Store.spendable(),75000);A.equal(Stat.coming(7).line[0],75000);Store.addTx({amt:-500,cat:'other',item:'other',note:'x',wal:'s'});A.deepEqual([Store.balance(),Store.spendable()],[99500,75000]);
// 存錢計畫：已經存進儲蓄帳戶的不重複扣，超過的才扣
st().plans.push({id:'p',name:'存',monthly:20000,months:12,start:'2026-11'});A.equal(Store.reserved(),40000);A.equal(Store.hold(),15500);A.equal(Store.spendable(),59500);
// 投資帳戶改成儲蓄：現在值多少就是多少，總額和主要帳戶不變；再讀一次不會重複加
none({opening:100000,wals:[{id:'v',name:'股票',t:'inv',open:20000,up:[{date:'2026-12-25',d:5000},null,{date:'2026-12-25',d:'x'}]}],moves:[{id:'m',date:'2026-12-01',from:'',to:'v',amt:1000}]});
const now=()=>[st().wals[0].t,Store.wal('v'),Store.wal(''),Store.balance(),st().wals[0].up];A.deepEqual(now(),['save',26000,79000,105000,undefined]);Store.load(JSON.parse(JSON.stringify(st())));A.deepEqual(now(),['save',26000,79000,105000,undefined]);
// 開始時選錢放在哪裡：第一個平常花的當主要帳戶，其他各自開帳戶；可花用不含儲蓄
const go=o=>{Store.reset('demo');Store.start({cur:'TWD',keep:false,have:NaN,...o});return [walName(''),walT(''),Store.wal(''),st().wals.map(w=>[w.name,w.t,Store.wal(w.id)]),Store.balance(),Store.spendable()]};
A.deepEqual(go({have:50000,main:'郵局',mainT:'bank',wals:[{t:'cash',name:'現金',have:3000},{t:'save',name:'儲蓄',have:20000}]}),['郵局','bank',50000,[['現金','cash',3000],['儲蓄','save',20000]],73000,53000]);
A.deepEqual(go({mainT:'bank'}),['銀行存款','bank',0,[],0,0]);A.deepEqual(go({have:800,mainT:'cash'}),['現金','cash',800,[],800,800]);A.equal(walIcon(''),'wcash');A.equal(walThink('領錢 3000'),null);Store.load(JSON.parse(JSON.stringify(st())));A.equal(walT(''),'cash');
A.deepEqual(go({mainT:'bank',wals:[{t:'cash',name:'現金',have:500}]}),['銀行存款','bank',0,[['現金','cash',500]],500,500]); // 銀行沒填就當 0，不會變負的
// 示範裡自己開的同名帳戶留著用，不會變兩個，金額以剛填的為準
Store.reset('demo');st().wals.push({id:'mine',name:'儲蓄',t:'save',open:100});Store.addTx({amt:-50,cat:'food',item:'lunch',note:'午餐',wal:'mine'});Store.start({cur:'TWD',keep:true,have:1000,mainT:'bank',wals:[{t:'save',name:'儲蓄',have:700}]});A.deepEqual([st().wals.length,Store.wal('mine'),Store.wal(''),Store.balance()],[1,700,1000,1700]);
// 換幣別
Store.reset('demo');Store.start({cur:'JPY',keep:false,have:9000,mainT:'bank',wals:[{t:'cash',name:'現金',have:500}]});A.deepEqual([st().cur,Store.balance()],['JPY',9500]);
// 沒有儲蓄帳戶的人什麼都沒變
Store.reset('demo');A.equal(Store.aside(),0);A.equal(Store.free(),fix(Store.balance(),'TWD'));console.log('aside ok');`,{filename:'aside'});
