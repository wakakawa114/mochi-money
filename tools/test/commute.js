// 通勤：每週固定幾天自動記、當天拿掉、聊天怎麼說，還有「30x2」。node tools/test/commute.js [語言]
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const lang=process.argv[2],LL=['zh-Hant','zh-Hans','en','ja','ko','es'];
if(!lang){let bad=0;for(const l of LL){const r=require('child_process').spawnSync(process.execPath,[__filename,l],{encoding:'utf8'});process.stdout.write(r.stdout+r.stderr);bad+=r.status}process.exit(bad?1:0)}
const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,8).getTime();setNow(2026,12,29);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}}; // 2026-12-29 是星期二
const mem={'mochi-lang':lang};Object.assign(global,{localStorage:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v},A:require('assert'),lang});Object.defineProperty(global,'navigator',{value:{language:lang},configurable:true});global.document={documentElement:{dataset:{}},write(){},body:{}};
const W=[1,2,3,4,5],E=[0,1,2,3,4,5,6];
global.SAY={ // [句子, 哪幾天 / null 不是通勤, 項目, 金額]
'zh-Hant':[['每天捷運 60',E,'metro',60],['每個工作日捷運60',W,'metro',60],['上班日捷運來回 60',W,'metro',60],['週一到週五公車 30',W,'bus',30],['每週一三五捷運 60',[1,3,5],'metro',60],['每週二、四停車 100',[2,4],'park',100],['每週日計程車 200',[0],'taxi',200],['每天捷運 30x2',E,'metro',60],['每天花多少？',null],['每天預算 300',null],['每天存 100',null],['每天走路 30',null],['每天薪水 1000',null],['捷運 60',null],['每週花多少',null],['每月 6 號房租 14500',undefined]],
'zh-Hans':[['每天地铁 6',E,'metro',6],['工作日地铁 6',W,'metro',6],['周一到周五公交 4',W,'bus',4],['每周一三五地铁 6',[1,3,5],'metro',6],['每天花多少？',null]],
en:[['subway 5 every weekday',W,'metro',5],['every day bus 3',E,'bus',3],['bus 3 Monday to Friday',W,'bus',3],['taxi 20 every Mon, Wed and Fri',[1,3,5],'taxi',20],['how much do I spend every day?',null],['weekday lunch 12',null],['bus 3',null],['rent 900 every month',undefined],['taxi 20 every Tuesday and Thursday',[2,4],'taxi',20]],
ja:[['平日は電車 400',W,'rail',400],['毎日電車 400円',E,'rail',400],['毎週月・水・金 バス 220円',[1,3,5],'bus',220],['月曜から金曜 バス 220円',W,'bus',220],['毎日いくら使ってる？',null],['平日ランチ 900円',null],['毎週日曜 バス 220円',[0],'bus',220],['毎週火曜日と木曜日 バス 220円',[2,4],'bus',220]],
ko:[['매일 지하철 1500원',E,'metro',1500],['평일마다 버스 1500원',W,'bus',1500],['매주 월수금 지하철 1500원',[1,3,5],'metro',1500],['매일 얼마 써?',null],['매주 월요일 버스 1500원',[1],'bus',1500],['매주 토요일, 일요일 버스 1500원',[0,6],'bus',1500]],
es:[['metro 2 cada día',E,'metro',2],['metro 2 de lunes a viernes',W,'metro',2],['autobús 2 todos los lunes y miércoles',[1,3],'bus',2],['¿cuánto gasto cada día?',null]]}[lang];
global.OFF={'zh-Hant':['今天沒搭捷運','今天請假'],'zh-Hans':['今天没坐地铁','今天休假'],en:["I didn't take the subway today",'day off today'],ja:['今日は電車に乗らなかった','今日は休み'],ko:['오늘 지하철 안 탔어','오늘 휴가'],es:['hoy no he cogido el metro','hoy teletrabajo']}[lang];
const R=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
vm.runInThisContext([R('i18n.js'),R('lang-'+lang+'.js'),...['currency','catalog','art','debt','looks','game','store','stats','brain','wit','debtui','incui','walui','calui'].map(f=>R(f+'.js'))].join('\n')+`
var st=()=>Store.s;var inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c);var snapshot=()=>{const b=JSON.stringify(st());return()=>Store.load(JSON.parse(b))};
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o}),go={item:'metro',name:ITEMS.metro.n,amt:60,cur:'TWD',every:1,wd:[1,2,3,4,5]},D=()=>st().tx.map(x=>x.date),nxt=()=>dueDate(st().outs[0].next,st().outs[0].day);
// 今天先記一筆，之後輪到的日子才記；週末不記，跨年照算；同一天再開不會多記
none();addInc({...go},'2026-12-29');A.deepEqual(D(),['2026-12-29']);A.equal(nxt(),'2026-12-30');A.equal(st().tx[0].amt,-60);A.equal(st().tx[0].wk,st().outs[0].id);A.ok(!st().tx[0].inc);A.equal(st().tx[0].cat,'move');
setNow(2027,1,4);Store.sync();Store.sync();A.deepEqual(D(),['2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-04']);A.equal(nxt(),'2027-01-05');
// 今天的刪掉就不會再長回來，存檔再讀也一樣
{const L=wkToday();A.equal(L.length,1);Store.delTx(L[0].id);Store.sync();A.equal(wkToday().length,0);Store.load(JSON.parse(JSON.stringify(st())));A.equal(wkToday().length,0);A.deepEqual(st().outs[0].wd,[1,2,3,4,5])}
// 日常花費：不算固定支出、不預留、不進扣款清單、行事曆和接下來要付的；也不算自己記的（打卡）
A.ok(!Stat.fixed(st().tx[0]));A.equal(Store.pendingOuts(),0);A.equal(Store.bills('2027-12-31').length,0);A.equal(calItems().length,0);A.ok(!Stat.coming(30).E.some(e=>e.q));A.equal(debtMonth('2027-01').length,0);A.ok(!st().tx.some(x=>!x.sub&&!x.debt&&!x.inc&&!x.wk));
A.ok(Math.abs(Store.incMonth(st().outs)-60*5*365.25/84)<1);
// 自己先記過同一筆就沿用；昨天開始的，今天輪到也補；週末當天記的照記；還沒到的不先記
setNow(2026,12,29);none({tx:[{id:'a',date:'2026-12-29',amt:-60,cat:'move',item:'metro',note:ITEMS.metro.n}]});addInc({...go},'2026-12-29');A.equal(st().tx.length,1);A.ok(st().tx[0].wk);
none();addInc({...go},'2026-12-28');A.deepEqual(D(),['2026-12-28','2026-12-29']);none();addInc({...go},'2026-12-26');A.deepEqual(D(),['2026-12-26','2026-12-29']);
none();addInc({...go},'2027-01-04');A.deepEqual(D(),[]);A.equal(nxt(),'2027-01-04');
// 壞掉的備份：星期不合理的拿掉，收入不能有；外幣照當天匯率；離開示範時留著
none({outs:[{id:'x',amt:60,day:5,next:'2027-01',item:'metro',wd:[1,9,'3',1]},{id:'y',amt:60,day:5,next:'2027-06',item:'metro',wd:[]}],incs:[{id:'z',amt:5,day:1,next:'2027-06',item:'salary',wd:[1]}]});A.deepEqual(st().outs.map(q=>q.wd),[[1],undefined]);A.equal(st().incs[0].wd,undefined);
setNow(2027,1,11);Store.sync();A.deepEqual(D(),['2027-01-11']);
setNow(2026,12,29);Store.reset('demo');addInc({...go},'2026-12-29');A.deepEqual([Store.mine().outs.length,Store.mine().tx.length],[1,1]);
// 說法
none();for(const [s,wd,item,amt] of SAY){const g=incThink(times(s));if(wd===undefined){A.ok(g&&!g.o.wd,s);continue}if(!wd){A.ok(!g||!g.o?.wd,s+' '+JSON.stringify(g));continue}A.ok(g?.o,s+' 沒認出來');A.deepEqual([g.o.wd,g.o.item,g.o.amt],[wd,item,amt],s+' '+JSON.stringify(g.o));A.ok(!/\\d/.test(g.o.name),s+' '+g.o.name)}
for(const s of OFF)A.ok(incThink(s)?.do!=='off',s);addInc({...go},'2026-12-29');for(const s of OFF)A.equal(incThink(s)?.do,'off',s);
// 30x2
for(const [a,b] of [['捷運 30x2','捷運 60'],['捷運 30 × 2','捷運 60'],['捷運 30元x2','捷運 60元'],['bus 1.5x2','bus 3'],['捷運 30x2 早餐 50','捷運 60 早餐 50'],['尿布 30x2 599','尿布 30x2 599'],['螢幕 1920x1080 3000','螢幕 1920x1080 3000'],['iPhone 15 手機殼 300','iPhone 15 手機殼 300'],['30x2','30x2'],['可樂 x2 60','可樂 x2 60']])A.equal(times(a),b);
if(lang==='zh-Hant'){const r=think('捷運 30x2');A.deepEqual([r.o.amt,r.o.note],[60,'捷運']);A.equal(think('捷運 30x2 早餐 50').O.map(o=>o.amt).join(),'60,50');A.equal(think('30x2').v,60)}
console.log('ok commute '+lang);`,{filename:'commute'});
