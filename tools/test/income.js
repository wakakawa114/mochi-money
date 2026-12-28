// 固定收入：到日子自動記、不重複、不影響舊資料。node tools/test/income.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const old={v:1,cur:'TWD',opening:100000,tx:[{id:'t1',date:'2026-12-05',amt:39500,cat:'income',note:'薪水'},{id:'t2',date:'2026-11-01',amt:500,cat:'income',note:'年終',item:'bonus'}],subs:[],plans:[]};
const mem={'mochi-money-v1':JSON.stringify(old)};global.mem=mem;global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');global.EVERY={1:'每月',3:'每季',6:'每半年',12:'每年'};
const app=fs.readFileSync('app.js','utf8'),pick=re=>{const m=app.match(re);if(!m)throw Error('app.js 找不到 '+re);return m[0]};
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s;var inBase=(a,c)=>fix(Rates.conv(a,c,st().cur),st().cur);var snapshot=()=>{const b=JSON.stringify(st());return()=>Store.load(JSON.parse(b))};
A.deepEqual(st().incs,[],'舊資料補上空清單');A.equal(st().tx.length,2);A.equal(st().tx[1].item,'bonus','舊的獎金不變');A.equal(itemOf(st().tx[0]).k,'salary');
// 已經手動記過同一筆：沿用，不多記
let [undo,q]=addInc({item:'salary',name:'薪水',amt:39500,cur:'TWD',every:1},'2026-12-05');A.equal(st().tx.length,2,'同一天同金額不重複記');A.equal(st().tx[0].inc,q.id);A.equal(q.next,'2027-01');A.equal(q.day,5);
// 估算：只算一次薪水，日子對
{const L=Stat.coming(30).E.filter(e=>e.v>0);A.equal(L.length,1);A.equal(L[0].date,'2027-01-05');A.equal(L[0].v,39500)}
Store.sync();A.equal(st().tx.length,2);setNow(2027,1,4);Store.sync();A.equal(st().tx.length,2,'前一天還不加');setNow(2027,1,5);Store.sync();Store.sync();A.equal(st().tx.length,3);A.equal(st().tx.at(-1).inc,q.id);
setNow(2027,4,1);Store.sync();A.deepEqual(st().tx.filter(x=>x.inc).map(x=>x.date),['2026-12-05','2027-01-05','2027-02-05','2027-03-05'],'隔幾個月沒開也補齊');
// 手動記的薪水 + 固定薪水：改名後的舊紀錄也不能又猜一次
A.equal(Stat.regular().filter(r=>r.x.amt>0).length,0);
// 復原
{const n=st().tx.length;const [u]=addInc({item:'rentin',name:'房租收入',amt:12000,cur:'TWD',every:1},'2027-04-01');A.equal(st().tx.length,n+1);A.equal(st().incs.length,2);u();A.equal(st().tx.length,n);A.equal(st().incs.length,1)}
// 31 號、未來的日子、每季、每年、過去的日子不補
Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[]});setNow(2027,1,31);addInc({item:'salary',name:'薪水',amt:100,cur:'TWD',every:1},'2027-01-31');setNow(2027,4,30);Store.sync();A.deepEqual(st().tx.map(x=>x.date),['2027-01-31','2027-02-28','2027-03-31','2027-04-30']);
Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[]});addInc({item:'salary',name:'薪水',amt:100,cur:'TWD',every:1},'2027-05-05');A.equal(st().tx.length,0,'未來的先不記');setNow(2027,5,5);Store.sync();A.equal(st().tx.length,1);
addInc({item:'invest',name:'股利',amt:300,cur:'TWD',every:3},'2026-11-10');A.equal(st().incs[1].next,'2027-05');A.equal(st().tx.length,2,'過去只記那一筆');addInc({item:'yearend',name:'年終獎金',amt:1200,cur:'TWD',every:12},'2027-01-20');A.equal(st().incs[2].next,'2028-01');A.equal(Store.incMonth(),100+100+100);
A.equal(Store.paydays('2028-05-04').filter(e=>e.q.every===12).length,1);A.equal(Store.paydays('2028-05-04').filter(e=>e.q.every===3).length,4);
// 外幣：照匯率記，原本的金額留著；換幣別
Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[]});addInc({item:'side',name:'接案',amt:100,cur:'USD',every:1},'2027-05-05');{const x=st().tx[0];A.equal(x.org.amt,100);A.ok(x.amt>2000);A.equal(Store.incMonth(),x.amt)}
// 今天還能花：這個月還沒進來的也算
Store.load({v:1,cur:'TWD',opening:0,tx:[{id:'a',date:'2027-05-02',amt:-100,cat:'food',note:'午餐'}],subs:[],plans:[]});addInc({item:'salary',name:'薪水',amt:40000,cur:'TWD',every:1},'2027-05-25');A.equal(Stat.plan()?.inc,40000);
// 壞掉的備份
Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],incs:[null,1,{},{amt:'5',day:1,next:'2027-06'},{amt:5,day:40,next:'2027-06'},{amt:5,day:1,next:'x'},{amt:-5,day:1,next:'2027-06'},{id:'"><b',item:'constructor',name:'<i>',amt:5,day:1,next:'2027-06',every:0,cur:'ZZZ'},{id:'k',item:'food',amt:5,day:1,next:'2027-06',every:3,cur:'TWD'}]});A.equal(st().incs.length,2);{const z=st().incs[0];A.ok(!/[<>"]/.test(z.id));A.equal(z.item,'income');A.equal(z.every,1);A.equal(z.cur,'TWD');A.equal(st().incs[1].item,'income')}
// 每個收入項目都在某一組，也都有圖；自己的名字認得回自己
{const all=Object.values(INCOME).flatMap(g=>g.k),K=Object.keys(ITEMS).filter(k=>ITEMS[k].cat==='income');A.deepEqual([...all].sort(),[...K].sort());for(const k of [...K,'charge','toll']){A.ok(SHEET.split?SHEET.split(' ').includes(k):SHEET.includes(k),k+' 沒有圖');if(k!=='income'&&k!=='family'){const o=parse(ITEMS[k].n+' 500');A.equal(o.item||matchItem?.(ITEMS[k].n),k,ITEMS[k].n+' 認成 '+o.item)}}}
// 示範資料
Store.load(null);setNow(2026,12,24);console.log('income ok');`,{filename:'income'});
