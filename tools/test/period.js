// 一個月從發薪日算起、兩週領一次薪水。node tools/test/period.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2027,1,2);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var skyNow=()=>'day',st=()=>Store.s,ic=()=>'',txIcon=()=>'',budget=()=>null,byDate=(a,b)=>a.date<b.date?1:-1,txRow=()=>'',byDay=()=>'',I={next:'',plus:''};var inBase=(a,c)=>fix(Rates.conv(a,c,st().cur),st().cur),snapshot=()=>{const b=JSON.stringify(st());return()=>Store.load(JSON.parse(b))};
// 命名：16 號以後開始的算下個月，15 號以前的算當月
MD=25;A.equal(moOf('2026-12-24'),'2026-12');A.equal(moOf('2026-12-25'),'2027-01');A.equal(moFrom('2027-01'),'2026-12-25');A.equal(moTo('2027-01'),'2027-01-24');A.equal(nowM(),'2027-01');A.equal(dayNo('2026-12-25'),1);A.equal(dayOf('2027-01',9),'2027-01-02');
MD=5;A.equal(moOf('2026-12-04'),'2026-11');A.equal(moFrom('2026-12'),'2026-12-05');A.equal(moTo('2026-12'),'2027-01-04');A.equal(nowM(),'2026-12');
// 每一天剛好屬於一個月，期間頭尾相接；一年是十二個月
for(const d of [1,2,5,10,15,16,20,25,28]){MD=d;MOC.clear();let last='';for(let q='2025-11-01';q<='2027-03-05';q=dayAdd(q,1)){const m=moOf(q);A.ok(q>=moFrom(m)&&q<=moTo(m),d+' '+q);A.equal(dayOf(m,dayNo(q)),q);A.ok(m>=last);last=m;A.ok(inP(q,m)&&inP(q,m.slice(0,4))&&q>=pFrom(m.slice(0,4))&&q<=pTo(m.slice(0,4)))}for(let m='2026-01';m<'2027-01';m=addMonths(m,1)){if(d>1)A.equal(dayAdd(moTo(m),1),moFrom(addMonths(m,1)));A.ok(Stat.days(m).n>=28&&Stat.days(m).n<=31)}}
// 各月加起來等於全部，圖表畫得出來，聊天算的和統計頁一樣
let id=0;const L=[];for(let q='2026-02-10',i=0;q<='2027-01-02';q=dayAdd(q,1),i++){L.push({id:'t'+id++,date:q,amt:-(100+i*7%90),cat:'food',item:'lunch',note:'午餐'});if(q.endsWith('-25'))L.push({id:'t'+id++,date:q,amt:40000,cat:'income',item:'salary',note:'薪水'});if(q.endsWith('-01'))L.push({id:'t'+id++,date:q,amt:-14500,cat:'home',item:'rent',note:'房租'})}
const all=Stat.add(L.filter(x=>x.amt<0)),earn=Stat.add(L.filter(x=>x.amt>0));
for(const d of [0,5,16,25]){Store.load({v:1,cur:'TWD',opening:0,tx:JSON.parse(JSON.stringify(L)),subs:[],plans:[],mday:d});A.equal(MD,d||1);A.equal('mday' in Store.s&&Store.s.mday,d||false);statM=nowM();let o=0,i=0;for(let m=Stat.first();m<=nowM();m=addMonths(m,1)){o+=Stat.out(m);i+=Stat.in(m);if(Stat.whole(m)&&m>Stat.first())A.equal(Stat.in(m),40000,d+' '+m+' 每個月一份薪水');
 statP='m';statM=m;for(const h of [paneCal(m),monthCharts(m),monthBars(trendMonths(),m)])A.ok(h&&!/NaN|undefined|Infinity/.test(h),d+' '+m);A.equal(Brain.sum(Brain.pick({P:Brain.period('m'+((+nowM().slice(0,4)-+m.slice(0,4))*12+ +nowM().slice(5)-+m.slice(5)))})),Stat.out(m),d+' '+m+' 聊天')}
 A.ok(Math.abs(o-all)<.02&&Math.abs(i-earn)<.02,d+' 加起來');statP='y';statM=nowM();A.ok(!/NaN|undefined/.test(yearCharts(nowM().slice(0,4))+paneCal(nowM().slice(0,4))));statP='m';
 const p=Stat.plan(),c=cumul(nowM());A.ok(p&&p.left===Stat.days(nowM()).n-Stat.days(nowM()).past+1);A.ok(Math.abs(c.at(-1)-Stat.out(nowM()))<.02,'累計最後一天等於這個月')}
// 壞掉的值當作 1 號
for(const v of [1,29,31,-3,'25',2.5,null]){Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],mday:v});A.equal(MD,1);A.ok(!('mday' in Store.s))}
// 兩週、一週領一次
Store.load({v:1,cur:'USD',opening:0,tx:[],subs:[],plans:[]});let [,q]=addInc({item:'salary',name:'Pay',amt:2000,cur:'USD',every:1,gap:14},'2026-12-25');A.equal(Store.s.tx.length,1);A.equal(dueDate(q.next,q.day),'2027-01-08');A.deepEqual(Store.paydays('2027-02-28').map(e=>e.date),['2027-01-08','2027-01-22','2027-02-05','2027-02-19']);
setNow(2027,2,6);Store.load(JSON.parse(JSON.stringify(Store.s)));A.deepEqual(Store.s.tx.map(x=>x.date).sort(),['2026-12-25','2027-01-08','2027-01-22','2027-02-05']);A.equal(dueDate(Store.s.incs[0].next,Store.s.incs[0].day),'2027-02-19');A.ok(Math.abs(Store.incMonth()-2000*26.09/12)<5,Store.incMonth());A.ok(incNote(Store.s.incs[0]).includes(gapN(14)));
Store.load({v:1,cur:'USD',opening:0,tx:[],subs:[],plans:[],incs:[{id:'a',item:'salary',name:'x',amt:5,cur:'USD',day:1,next:'2027-03',every:1,gap:3}]});A.ok(!Store.s.incs[0].gap,'只認 7 和 14');
// 一週從星期一開始
W0=1;A.equal(lead0('2027-01-04'),0);A.equal(lead0('2027-01-03'),6);A.equal(weekRow(WEEK)[6],WEEK[0]);W0=0;
console.log('ok');`);
