// 固定支出、離開示範資料、備份提醒的資料。node tools/test/fixed.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s;var inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c);var snapshot=()=>{const b=JSON.stringify(st());return()=>Store.load(JSON.parse(b))};
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o}),rent={item:'rent',name:'房租',amt:14500,cur:'TWD',every:1},sum=()=>st().tx.reduce((a,x)=>a+x.amt,0);
// 示範：沒有自己的帳就是 0 筆；換語言、換幣別都一樣
A.equal(st().demo,true);{const m=Store.mine();A.deepEqual([m.tx.length,m.subs.length,m.debts.length,m.incs.length,m.outs.length],[0,0,0,0,0])}
A.equal(Stat.coming(30).E.filter(e=>e.name==='房租').length,1,'房租只估一次');
// 混在示範裡自己記的：留下來，示範的清掉，錢要對
Store.addTx({amt:-120,cat:'food',item:'lunch',note:'午餐',card:st().debts.find(d=>d.kind==='card').id});Store.addTx({amt:-80,cat:'food',item:'coffee',note:'咖啡',date:'2026-12-20'});addInc({item:'phone',name:'電話費',amt:599,cur:'TWD',every:1},'2026-12-24');
st().subs.push({id:'mysub',name:'Netflix',price:390,cur:'TWD',day:24,start:'2026-12',next:'2026-12',every:1,svc:'Netflix',color:'#e0457b',end:null,todo:false});Store.sync();
A.equal(Store.mine().tx.length,4);{const undo=snapshot(),n=st().tx.length;Store.start({have:50000,cur:'TWD',keep:true});A.equal(st().demo,false);A.deepEqual(st().tx.map(x=>x.note),['午餐','咖啡','電話費','Netflix']);A.equal(Store.balance(),50000);A.ok(!st().tx[0].card,'示範的卡不留');A.equal(st().outs.length,1);A.equal(st().subs.length,1);A.equal(st().debts.length,0);undo();A.equal(st().demo,true);A.equal(st().tx.length,n)}
{const undo=snapshot();Store.start({have:NaN,cur:'JPY',keep:false});A.deepEqual([st().tx.length,st().cur,st().opening,Store.spendable()],[0,'JPY',0,0]);undo()}
{const undo=snapshot();Store.start({have:300000,cur:'JPY',keep:true});A.equal(st().cur,'JPY');A.equal(st().tx.length,4);A.equal(Store.balance(),300000);undo()}
Store.setCur('USD',true);A.equal(Store.mine().tx.length,4);Store.reset('demo');A.equal(Store.mine().tx.length,0);A.equal(st().cur,'TWD');
// 到日子記一筆負的，之前的不補，可花用先扣起來、扣款前後不變
none({opening:50000});addInc({...rent},'2026-12-28');A.equal(st().tx.length,0);A.equal(Store.pendingOuts(),14500);A.equal(Store.spendable(),35500);setNow(2026,12,28);Store.sync();A.equal(st().tx.length,1);{const x=st().tx[0];A.deepEqual([x.amt,x.cat,x.item,x.inc],[-14500,'home','rent',st().outs[0].id])}A.equal(Store.pendingOuts(),0);A.equal(Store.spendable(),35500);
setNow(2027,3,1);Store.sync();Store.sync();A.deepEqual(st().tx.map(x=>x.date),['2026-12-28','2027-01-28','2027-02-28']);
A.equal(Stat.coming(30).E.filter(e=>e.v===-14500).length,1);A.equal(Stat.regular().length,0);A.ok(Stat.fixed(st().tx[0]));
// 固定支出不能被當成收入；今天還能花先扣掉它
none({tx:[{id:'a',date:'2027-03-01',amt:40000,cat:'income',item:'salary',note:'薪水'}]});{const a=Stat.plan();addInc({item:'other',name:'孝親費',amt:5000,cur:'TWD',every:1},'2027-03-20');const b=Stat.plan();A.equal(b.inc,a.inc);A.equal(b.due,5000)}
// 手動記過同一筆就沿用；手動記的舊房租不重複估
none({tx:[1,2].map(m=>({id:'r'+m,date:'2027-0'+m+'-06',amt:-14500,cat:'home',item:'rent',note:'房租'})).concat({id:'r3',date:'2027-03-01',amt:-14500,cat:'home',item:'rent',note:'房租'})});A.equal(Stat.regular().length,1);addInc({...rent,name:'我家'},'2027-03-01');A.equal(st().tx.length,3);A.ok(st().tx[2].inc);A.equal(Stat.regular().length,0);
// 每年、外幣加手續費、信用卡
none({fee:1.5,debts:[{id:'c1',kind:'card',name:'卡',close:5,day:22,auto:false,look:0,end:null,paidTo:'2027-02-05'}]});addInc({item:'insure',name:'保險',amt:100,cur:'USD',every:12,card:'c1'},'2027-03-01');{const x=st().tx[0];A.equal(x.card,'c1');A.equal(x.amt,-Store.toBase(100,'USD'));A.equal(x.org.amt,100);A.equal(st().outs[0].next,'2028-03');A.equal(Store.incMonth(st().outs),fix(Store.toBase(100,'USD')/12,'TWD'));Store.dropCard('c1');A.ok(!st().outs[0].card)}
// 沒有 outs 的舊資料、壞掉的備份
none();A.deepEqual(st().outs,[]);A.equal(st().later,'');none({later:5,outs:[null,{amt:5,day:1,next:'2027-06',item:'salary'},{amt:5,day:1,next:'2027-06',item:'sub',id:'<i>'},{amt:-5,day:1,next:'2027-06'}]});A.equal(st().outs.length,2);A.ok(st().outs.every(q=>q.item==='other'&&!/[<>]/.test(q.id)));A.equal(st().later,'');
for(const k of OUTS)A.ok(ITEMS[k]&&!['income','sub','debt'].includes(ITEMS[k].cat),k);console.log('fixed ok');`,{filename:'fixed'});
