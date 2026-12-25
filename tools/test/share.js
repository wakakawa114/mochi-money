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
console.log('ok 分享圖片的期間和數字')`,{filename:'share'});
