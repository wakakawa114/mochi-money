// 分享圖片的期間和數字。node tools/test/share.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;global.Date=class extends RD{constructor(...a){a.length?super(...a):super(new RD(2026,11,25,12).getTime())}static now(){return new RD(2026,11,25,12).getTime()}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','share'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s;let id=0;const t=(date,amt,cat,item)=>({id:'x'+id++,date,amt,cat,item,note:'測試'});
A.deepEqual(Shot.range('d','2026-12-25'),['2026-12-25','2026-12-25']);A.deepEqual(Shot.range('w','2026-12-25'),['2026-12-20','2026-12-26']);A.deepEqual(Shot.range('w','2026-12-20'),['2026-12-20','2026-12-26']);A.deepEqual(Shot.range('w','2027-01-01'),['2026-12-27','2027-01-02']);
A.deepEqual(Shot.range('m','2028-02-10'),['2028-02-01','2028-02-29']);A.deepEqual(Shot.range('y','2026-05-05'),['2026-01-01','2026-12-31']);
A.equal(Shot.step('d','2026-12-01',-1),'2026-11-30');A.equal(Shot.step('w','2026-12-25',-1),'2026-12-18');A.equal(Shot.step('m','2026-03-31',-1),'2026-02-01');A.equal(Shot.step('y','2026-12-25',-1),'2025-12-01');
A.equal(Shot.title('d','2026-12-25'),'12 月 25 日（五）');A.equal(Shot.title('d','2025-12-25'),'2025 年 12 月 25 日（四）');A.equal(Shot.title('w','2026-12-25'),'12/20 – 12/26');A.ok(Shot.title('w','2026-01-01').includes('2025/12/28'));A.equal(Shot.title('m','2026-12-25'),'2026 年 12 月');A.equal(Shot.title('y','2026-12-25'),'2026 年');
Store.load({v:1,cur:'TWD',opening:0,subs:[],plans:[],tx:[t('2026-12-20',-100,'food','lunch'),t('2026-12-25',-300,'move','taxi'),t('2026-12-25',1000,'income','salary'),t('2026-12-26',-999,'food','lunch'),t('2026-12-19',-50,'food','lunch'),t('2026-02-02',-7,'food','lunch')]});
{const o=Shot.data('d','2026-12-25');A.equal(o.out,300);A.equal(o.inc,1000);A.equal(o.left,700);A.equal(o.L.length,2)}
{const o=Shot.data('w','2026-12-25');A.equal(o.out,400,'明天的還沒發生，不算');A.deepEqual(o.bars.map(b=>b.out),[100,0,0,0,0,300,0]);A.ok(o.bars[6].off);A.deepEqual(o.top.map(g=>[g.k,g.pct]),[['move',75],['food',25]])}
{const o=Shot.data('m','2026-12-25');A.equal(o.out,450)}{const o=Shot.data('y','2026-12-25');A.equal(o.out,457);A.equal(o.bars[1].out,7);A.equal(o.bars[11].inc,1000);A.equal(o.bars.length,12)}
{const o=Shot.data('d','2026-12-24');A.equal(o.L.length,0);A.equal(o.top.length,0)}
// 吐槽：單筆看金額，該花的不吐槽
const K=(i,a)=>jabKind(i,a);A.deepEqual([-10,-120,-600,-3000,-12000,-90000].map(a=>K('lunch',a)),['s','m','l','x','h','g']);A.equal(K('doctor',-90000),'ok');A.equal(K('rent',-15000),'ok');A.equal(K('debt',-15000),'ok');A.equal(K('salary',50000),'inc');A.equal(K('沒有這個',-5),'ok');
for(const k in JAB)A.ok(JAB[k].length>1);for(const k in NAG)A.ok(ITEMS[k]&&jabKind(k,-120)!=='ok',k);{const q=new Set();for(let i=0;i<300;i++)q.add(jabLine('coffee',-120));A.equal(q.size,JAB.m.length+NAG.coffee.length);for(let i=0;i<50;i++)A.ok(JAB.ok.includes(jabLine('doctor',-120)))}for(let i=0;i<30;i++){const a=jabLine('lunch',-120);A.notEqual(jabLine('lunch',-120),a,'不會連續說同一句')}
Store.s.cur='CNY';A.equal(K('lunch',-26),'m','人民幣要先換算');Store.s.cur='TWD';
// 一段時間：跟平常比
const each=(a,b,amt)=>{const L=[];for(let d=a;d<=b;d=dayAdd(d,1))L.push(t(d,-amt,'food','lunch'));return L},ld=tx=>Store.load({v:1,cur:'TWD',opening:0,subs:[],plans:[],tx}),rk=(k,d)=>roast(Shot.data(k,d)),day=v=>{ld([...each('2026-12-01','2026-12-24',100),t('2026-12-25',-v,'food','lunch')]);return rk('d','2026-12-25')};
A.deepEqual([30,70,100,150,300].map(v=>day(v).k),['low','less','same','over','far']);{const q=ROAST.far.map((_,i)=>roast(Shot.data('d','2026-12-25'),i).say);A.equal(new Set(q).size,ROAST.far.length,'換一句會輪');A.ok(q.some(z=>z.includes('3 倍')),q.join())}
A.ok(ROAST.over.some((_,i)=>{day(150);return roast(Shot.data('d','2026-12-25'),i).say.includes('50%')}));
ld([...each('2026-12-01','2026-12-25',100),t('2026-12-25',-15000,'home','rent')]);A.equal(rk('d','2026-12-25').k,'fixed');
ld([t('2026-12-25',-150,'food','lunch')]);A.equal(rk('d','2026-12-25').k,'a0','剛開始記，沒有平常可以比');ld([t('2026-12-25',-9000,'shop','gadget')]);A.equal(rk('d','2026-12-25').k,'a3');ld([t('2026-12-25',900,'income','salary')]);A.equal(rk('d','2026-12-25').k,'inc');
ld([...each('2026-09-01','2026-12-25',100)]);A.equal(rk('m','2026-12-25').k,'same','這個月還沒過完，跟之前的同一天比');A.equal(rk('w','2026-12-25').k,'same');A.equal(rk('m','2026-09-10').k,'a0');
ld([...each('2026-09-01','2026-12-25',100),t('2026-12-05',500,'income','salary')]);A.equal(rk('m','2026-12-25').k,'minus');for(const k in ROAST)for(const q of ROAST[k])A.ok((typeof q==='function'?q(50,2):q).length>4);
// 封號和三格重點
ld([t('2026-12-25',-9000,'home','rent')]);A.equal(nick(Shot.data('d','2026-12-25')),'準時繳費模範生','房租不算封號');ld([t('2026-12-25',-300,'shop','gadget'),t('2026-12-25',-100,'food','lunch')]);A.equal(nick(Shot.data('m','2026-12-25')),'包裹收藏家');
ld([t('2026-12-25',-300,'food','lunch'),t('2026-12-05',1000,'income','salary')]);A.equal(nick(Shot.data('m','2026-12-25')),'存錢高手');A.equal(nick(Shot.data('d','2026-12-24')),'錢包守護者');ld([t('2026-12-25',-3000,'food','lunch'),t('2026-12-05',1000,'income','salary')]);A.equal(nick(Shot.data('m','2026-12-25')),'先花再說派');
ld([...each('2026-12-01','2026-12-25',100),t('2026-12-20',-900,'food','lunch')]);for(const k of 'dwmy'){const o=Shot.data(k,'2026-12-25');A.ok(keyFacts(o,false).length>1,k);for(const q of keyFacts(o,true))A.ok(!/\\d{3}|\\$/.test(q[2]),'藏金額時不能出現金額：'+q[2])}
A.deepEqual(keyFacts(Shot.data('m','2026-12-25'),false).slice(0,2).map(q=>q[2]),['12/20','NT$136']);A.equal(keyFacts(Shot.data('d','2026-12-24'),false).every(q=>q[2]),true);
console.log('ok 分享圖片的期間、數字和吐槽')`,{filename:'share'});
