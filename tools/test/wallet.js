// 帳戶、轉帳、扣款日行事曆檔的資料。node tools/test/wallet.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var bigOn=false,skyNow=()=>'day',st=()=>Store.s,inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c),snapshot=()=>{const b=JSON.stringify(st());return()=>Store.load(JSON.parse(b))},EVERY={1:'每月',3:'每季',6:'每半年',12:'每年'},ic=()=>'',txIcon=()=>'',I={},byDate=(a,b)=>a.date<b.date?1:-1,anyRow=()=>'';
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o}),all=()=>walIds().map(k=>Store.wal(k)),same=(a,b,t)=>A.ok(Math.abs(a-b)<.02,t+' '+a+' '+b);
// 示範：有現金和悠遊卡，每個月 1 號加值，任何一天都不會變負的；全部加起來等於帳戶餘額
A.deepEqual(st().wals.map(w=>w.name),['現金','悠遊卡']);for(const w of st().wals){let v=w.open;for(const x of [...st().moves.filter(m=>m.to===w.id),...st().tx.filter(x=>x.wal===w.id)].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:'to' in b?1:-1)){v+=x.amt;A.ok(v>=0,w.name+x.date+' '+v)}same(v,Store.wal(w.id),w.name)}
same(all().reduce((a,b)=>a+b),Store.balance()+Debt.owed(st()),'加總');A.ok(st().tx.every(x=>!(x.card&&x.wal)));
// 示範裡自己加的帳戶和轉帳留得下來，示範的清掉
{const m=Store.mine();A.deepEqual([m.wals.length,m.moves.length,m.tx.length],[0,0,0])}
st().wals.push({id:uid(),name:'郵局',t:'bank',open:1000});const po=st().wals[2].id;addMove({from:st().wals[0].id,to:po,amt:200});Store.addTx({amt:-50,cat:'food',item:'lunch',note:'午餐',wal:st().wals[1].id});Store.addTx({amt:-60,cat:'food',item:'lunch',note:'午餐',wal:po});
{const undo=snapshot();Store.start({have:9000,cur:'TWD',keep:true});A.deepEqual(st().wals.map(w=>w.name),['郵局']);A.equal(st().moves[0].from,'');A.equal(Store.wal(po),1140);A.equal(Store.wal(''),9000);A.equal(st().tx[0].wal,undefined);A.equal(st().tx[1].wal,po);undo();A.equal(st().wals.length,3)}
for(const c of ['JPY','USD']){Store.setCur(c,true);A.ok(all().every(isFinite));same(all().reduce((a,b)=>a+b),fix(Store.balance()+Debt.owed(st()),c),c)}Store.reset('demo');A.equal(Store.mine().wals.length,0);
// 舊資料：沒有帳戶，主要帳戶就是全部；分出一個帳戶總額和可花用都不變
none({opening:10000,tx:[{id:'a',date:'2026-12-01',amt:-500,cat:'food',item:'lunch',note:'午餐'}]});A.deepEqual([st().wals,st().moves],[[],[]]);A.equal(Store.wal(''),9500);const sp=Store.spendable(),o0=Stat.out('2026-12');
st().wals.push({id:'w1',name:'現金',t:'cash',open:2000},{id:'w2',name:'悠遊卡',t:'pass',open:0});A.deepEqual(all(),[7500,2000,0]);A.equal(Store.spendable(),sp);
// 轉帳不算收支；未來的還不算；從帳戶花的只扣那個帳戶
addMove({from:'',to:'w2',amt:500});addMove({from:'w1',to:'w2',amt:100,date:'2026-12-31'});A.deepEqual(all(),[7000,2000,500]);A.equal(Store.spendable(),sp);A.equal(Stat.out('2026-12'),o0);Store.addTx({amt:-30,cat:'move',item:'metro',note:'捷運',wal:'w2'});A.deepEqual(all(),[7000,2000,470]);A.equal(Store.spendable(),sp-30);setNow(2026,12,31);A.deepEqual(all(),[7000,1900,570]);setNow(2026,12,24);
// 刷卡還沒繳的錢還在主要帳戶裡，繳了才少
st().debts.push({id:'c1',kind:'card',name:'卡',close:5,day:22,auto:false,look:0,end:null,paidTo:'2026-12-05'});Store.addTx({amt:-1000,cat:'shop',item:'shop',note:'鞋',card:'c1',date:'2026-12-20'});A.equal(Store.wal(''),7000);st().debts[0].paidTo='2026-12-24';A.equal(Store.wal(''),6000);
// 固定收支、訂閱從帳戶進出
addInc({item:'phone',name:'電話費',amt:300,cur:'TWD',every:1,wal:'w1'},'2026-12-24');addInc({item:'pocket',name:'零用錢',amt:700,cur:'TWD',every:1,wal:'w1'},'2026-12-24');A.equal(Store.wal('w1'),2400);st().subs.push({id:'s1',name:'KKBOX',price:149,cur:'TWD',day:24,start:'2026-12',next:'2026-12',every:1,color:'#e0457b',end:null,todo:false,wal:'w1'});Store.sync();A.equal(Store.wal('w1'),2251);setNow(2027,1,25);Store.sync();A.equal(st().tx.filter(x=>x.wal==='w1').length,6);setNow(2026,12,24);st().tx=st().tx.filter(x=>x.date<'2027');
// 刪掉帳戶：錢和紀錄併回主要帳戶，兩邊都空的轉帳消失，總額不變
{const b=Store.balance(),m=Store.wal(''),w=Store.wal('w1');Store.dropWal('w1');A.equal(Store.balance(),b);same(Store.wal(''),m+w,'併回');A.ok(!st().tx.some(x=>x.wal==='w1')&&!st().outs[0].wal&&!st().subs[0].wal);Store.dropWal('w2');A.equal(st().moves.length,0);same(Store.wal(''),b,'全部')}
// 壞掉的備份
none({wals:[null,{id:'<b>',name:5,t:'x',open:5},{id:'q',open:'9'},{id:'ok1',name:'A',t:'cash',open:1}],moves:[{id:'<',date:'2026-12-01',from:'nope',to:'ok1',amt:5},{date:'x',from:'',to:'ok1',amt:5},{date:'2026-12-01',from:'',to:'zz',amt:5},{date:'2026-12-01',from:'',to:'ok1',amt:-5}],cal:{'<i>':{sig:'a'},ok:{sig:'a',name:'b'},no:5},calR:9,main:7,tx:[{id:'t',date:'2026-12-01',amt:-5,cat:'food',note:'x',wal:'nope'}]});
A.equal(st().wals.length,2);A.ok(!/[<>]/.test(st().wals.map(w=>w.id).join()+st().moves.map(m=>m.id).join()));A.equal(st().moves.length,1);A.deepEqual(Object.keys(st().cal),['ok']);A.deepEqual([st().calR,st().main,st().tx[0].wal],[0,'',undefined]);none({wals:'x',moves:{},cal:[]});A.equal(st().wals.length,0);
// 扣款日：每種都有；31 號的規則、期數、年繳
none({subs:[{id:'n',name:'Netflix',price:390,cur:'TWD',day:31,start:'2026-01',next:'2026-12',every:1,color:'#e0457b',end:null,todo:false},{id:'e',name:'停了',price:1,cur:'TWD',day:3,start:'2026-01',next:'2027-01',every:1,color:'#e0457b',end:'2026-12',todo:false}],outs:[{id:'i',item:'insure',name:'房子, 車; 險',amt:24000,cur:'TWD',day:10,every:12,next:'2027-03'}],debts:[{id:'L',kind:'inst',t:'gadget',name:'手機分期',total:12000,n:12,rate:0,pay:1000,first:'2026-10',day:15,paid:3,c:'#ff8bb6',end:null},{id:'C',kind:'card',name:'日常卡',close:5,day:22,auto:false,look:0,end:null,paidTo:'2026-12-05'}]});
let L=calItems();const by=id=>L.find(e=>e.id===id);A.deepEqual(L.map(e=>e.id).sort(),['c-C','d-L','o-i','s-n']);A.equal(by('s-n').date,'2026-12-31');A.equal(by('d-L').date,'2027-01-15');A.equal(by('d-L').count,9);A.equal(by('c-C').date,'2027-01-22');A.ok(L.every(e=>e.state==='new'&&!/390|24,?000/.test(e.title)));
let F=calFile(L);A.ok(F.split('\\r\\n').every(l=>Buffer.byteLength(l)<=75),'每行 75');A.ok(!/[^\\r]\\n/.test(F));const flat=F.replace(/\\r\\n /g,'');A.ok(flat.includes('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1\\r'));A.ok(flat.includes('RRULE:FREQ=MONTHLY;INTERVAL=12\\r'));A.ok(flat.includes('RRULE:FREQ=MONTHLY;COUNT=9\\r'));A.ok(flat.includes('房子\\\\, 車\\\\; 險'));A.equal(flat.split('BEGIN:VEVENT').length,5);A.equal(flat.split('TRIGGER:PT9H').length,5);A.equal(new Set(flat.match(/UID:.*/g)).size,4);
// 加過的不再給；過一個月也不算改過；改日期、改提醒、寫金額才算；停掉的要提醒刪
calMark(L);A.ok(calItems().every(e=>e.state==='ok'));A.ok(by('o-i').title.includes(nameText(repTx(st().outs[0]))),by('o-i').title);A.equal(by('o-i').sig.split('|')[0],$t\`\${st().outs[0].name} 扣款\`);setNow(2027,1,24);Store.sync();L=calItems();A.ok(L.every(e=>e.state==='ok'),L.filter(e=>e.state!=='ok').map(e=>e.sig+' / '+st().cal[e.id].sig).join());const uid1=calFile([by('s-n')]).match(/UID:.*/)[0];
st().subs[0].day=20;L=calItems();A.equal(by('s-n').state,'old');A.notEqual(calFile([by('s-n')]).match(/UID:.*/)[0],uid1);A.equal(L.filter(e=>e.state!=='ok').length,1);st().calR=3;A.ok(calItems().every(e=>e.state==='old'));A.ok(calFile(calItems()).includes('TRIGGER:-PT63H'));st().calR=0;st().calA=true;A.ok(calItems().find(e=>e.id==='s-n').title.includes('390'));st().calA=false;
st().outs=[];st().subs[0].end='2027-01';A.deepEqual(calGone(calItems()).map(e=>e.name).sort(),['Netflix','房子, 車; 險']);A.deepEqual(Object.keys(JSON.parse(JSON.stringify(st())).cal).length,4);
// 還款從自己新增的帳戶扣：選單有列出來、到日子從那裡扣、帳戶或卡刪掉就回主要帳戶
setNow(2026,12,24);{const D=o=>({id:'d1',kind:'loan',t:'debt',name:'車貸',total:12000,n:12,rate:0,pay:1000,first:'2026-12',day:25,paid:0,c:'#8982ec',end:null,...o}),CC={id:'c1',kind:'card',name:'卡',close:5,day:22,auto:false,look:0,end:null,paidTo:'2026-12-05'},W=[{id:'b1',name:'玉山',t:'bank',open:5000}];
none({wals:W,debts:[D({wal:'b1'}),CC]});A.equal(st().debts[0].wal,'b1');debtDraft={...st().debts[0]};let h=editPage();A.ok(/value="b1" selected>玉山/.test(h));A.ok(h.includes('value="c1"'));A.ok(loanPage(st().debts[0]).includes('從「玉山」扣'));
setNow(2026,12,25);const m0=Store.wal('');Store.sync();A.equal(Store.wal('b1'),4000);A.equal(Store.wal(''),m0);A.deepEqual([st().tx.at(-1).wal,st().tx.at(-1).card],['b1',undefined]);
Store.dropWal('b1');A.equal(st().debts[0].wal,undefined);setNow(2027,1,25);Store.sync();A.equal(st().tx.at(-1).wal,undefined);
none({wals:W,debts:[D({wal:'zz'}),{...D({wal:'b1',card:'c1'}),id:'d2'},CC]});A.deepEqual(st().debts.slice(0,2).map(d=>[d.wal,d.card]),[[undefined,undefined],[undefined,'c1']]);
none({debts:[D()]});debtDraft={...st().debts[0]};A.ok(!editPage().includes('id="dc"'),'沒有別的帳戶就不用選')}

// 卡費從選的帳戶繳：繳的那天才扣，換帳戶、刪卡、刪帳戶都不會讓總數跑掉
{setNow(2027,1,10);const C=o=>({id:'c1',kind:'card',name:'卡',close:5,day:22,auto:false,look:0,end:null,paidTo:'2026-12-05',wal:'b1',...o}),W=[{id:'b1',name:'玉山',t:'bank',open:5000},{id:'b2',name:'郵局',t:'bank',open:3000}],X=[{id:'x1',date:'2026-12-20',amt:-1000,cat:'shop',item:'shop',note:'鞋',card:'c1'},{id:'x2',date:'2027-01-08',amt:-300,cat:'shop',item:'shop',note:'襪',card:'c1'}],sum=()=>same(all().reduce((a,b)=>a+b),Store.balance()+Debt.owed(st()),'加總'),go=o=>none({opening:20000,wals:W,tx:X,debts:[C(o)]});
go();const c=()=>st().debts[0];debtDraft={...c()};let h=editPage();A.ok(/value="b1" selected>玉山/.test(h)&&!h.includes('value="c1"'));A.ok(cardPage(c()).includes('從「玉山」扣'));const m0=Store.wal(''),b0=Store.balance();A.deepEqual([Store.wal('b1'),m0],[5000,12000]);
const [un,v]=payCard(c());A.equal(v,1000);A.deepEqual([Store.wal('b1'),Store.wal(''),Store.balance(),Debt.owed(st())],[4000,12000,b0,300]);sum();
const m=st().moves[0];A.deepEqual([m.from,m.to,m.amt,m.card,m.till],['b1','',1000,'c1','2027-01-05']);A.ok(moveRow(m).includes('玉山 → 卡')&&moveRow(m).includes('繳卡費')&&moveRow(m).includes('data-cp'));A.equal(Debt.owedAt(st(),'2027-01-12'),300);A.equal(Debt.owedAt(st(),'2027-01-09'),1300);
Store.load(JSON.parse(JSON.stringify(st())));A.deepEqual([st().moves[0].card,st().moves[0].till,c().wal],['c1','2027-01-05','b1']);
c().wal='b2';A.equal(Store.wal('b1'),4000);setNow(2027,2,10);payCard(c());A.deepEqual([Store.wal('b1'),Store.wal('b2'),Store.wal('')],[4000,2700,12000]);sum();
Store.dropWal('b2');A.equal(c().wal,undefined);A.equal(st().moves.length,1);A.equal(Store.wal('b1'),4000);sum();const tot=Store.balance();Store.dropCard('c1');A.deepEqual([st().moves[0].card,Store.wal('b1'),Store.balance()],[undefined,4000,tot]);sum();
// 自動扣繳：到繳款日才扣，一期一筆，不會重複
setNow(2027,1,10);go({auto:true});Store.sync();A.equal(st().moves.length,0);setNow(2027,1,22);Store.sync();Store.sync();A.deepEqual(st().moves.map(m=>[m.date,m.amt]),[['2027-01-22',1000]]);setNow(2027,3,1);Store.sync();A.deepEqual(st().moves.map(m=>[m.date,m.amt]),[['2027-01-22',1000],['2027-02-22',300]]);A.equal(Store.wal('b1'),3700);sum();
// 沒選帳戶就跟以前一樣
setNow(2027,1,10);go({wal:undefined});payCard(c());A.equal(st().moves.length,0);A.deepEqual([Store.wal('b1'),Store.wal('')],[5000,11000]);sum()}
console.log('wallet ok');`,{filename:'wallet'});
