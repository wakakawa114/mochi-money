// 分析的數字：剛開始記、補記舊帳、記滿之後，還有帳戶餘額的歷史。node tools/test/stats.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,24);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats','brain', 'wit','debtui','incui','walui','calui'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var skyNow=()=>'day',st=()=>Store.s,ic=()=>'',txIcon=()=>'',budget=()=>null,byDate=(a,b)=>a.date<b.date?1:-1,txRow=()=>'',byDay=()=>'',I={next:'',plus:''};
const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o}),M='2026-12',near=(a,b,t)=>A.ok(Math.abs(a-b)<.02,t+' '+a+' '+b);let id=0;
const t=(date,amt,o)=>({id:'x'+id++,date,amt:-amt,cat:'food',item:'lunch',note:'午餐',...o}),each=(a,b,amt)=>{const L=[];for(let d=a;d<=b;d=dayAdd(d,1))L.push(t(d,amt));return L};
// 今天剛開始記三筆：不估月底、不算預備金、不寫平均
none({opening:20000,tx:[t(today(),120),t(today(),55),t(today(),30)]});A.equal(Stat.start(),today());A.equal(Stat.forecast(M),null);A.equal(Stat.health(M).fund,null);A.deepEqual(Stat.ran(M,Stat.start()),{skip:23,n:1});
{const h=monthCharts(M);A.ok(h.includes('目前一共 NT$205')&&h.includes('記滿一週後'));A.ok(!/平均一週/.test(h),'不能寫平均一週');A.ok(paneCal(M).includes('NT$205'));A.ok(paneCal(M).includes('0 天')&&paneCal(M).includes('共 1 天'),'沒花錢的日子只算開始記之後')}
statP='y';{const h=yearCharts('2026');A.ok(h.includes('記滿一個月後')&&!h.includes('沒算進平均'),'12 月自己就是平均時不能說沒算進去')}statP='m';
{const q=Stat.coming();A.ok(q.few);A.equal(q.line.at(-1),q.line[0]);A.equal(comingCard(q),'')}
// 記了 10 天、每天 100：照 10 天算，不是照 24 天
none({tx:each('2026-12-15','2026-12-24',100)});{const f=Stat.forecast(M);near(f.day,100,'一天');near(f.out,1000+700,'月底');A.equal(Stat.health(M).fund,null)}
{const h=monthCharts(M);A.ok(h.includes('目前一共 NT$1,000'),'12/20 那週還沒過完，12/13 那週從中間開始')}
// 上個月中才開始：那個月不完整，不能當平均；預備金還是不算
none({opening:9000,tx:each('2026-11-20','2026-12-24',100)});A.ok(!Stat.whole('2026-11'));A.equal(Stat.avgOut(M),0);A.equal(Stat.health(M).fund,null);near(Stat.forecast(M).out,3100,'月底');A.ok(monthCharts(M).includes('平均一週 NT$700'));
// 記滿一個月就有預備金
none({opening:12100,tx:each('2026-11-01','2026-12-24',100)});A.ok(Stat.whole('2026-11'));near(Stat.avgOut(M),3000,'平均');near(Stat.health(M).fund,(12100-5400)/3000,'預備金');
// 補記好幾個月前的薪水和房租，不會把開始的日子往前拉
none({tx:[{id:'s',date:'2026-09-05',amt:40000,cat:'income',item:'salary',note:'薪水'},t('2026-09-06',14500,{cat:'home',item:'rent',note:'房租'}),...each('2026-12-15','2026-12-24',100)]});A.equal(Stat.begin(),'2026-09-05');A.equal(Stat.start(),'2026-12-15');near(Stat.forecast(M).day,100,'一天');
// 月初（這個月記不到一週）用最近 30 天的平均，不會因為一號買了大東西就爆掉
setNow(2027,1,2);none({tx:[...each('2026-12-01','2027-01-01',100),t('2027-01-02',3000)]});A.ok(Stat.forecast('2027-01').out<3100+29*220);setNow(2026,12,24);
// 週次從星期日開始，跟日曆一樣；每一天只算一次
none({tx:each('2026-12-01','2026-12-24',100)});A.equal((monthCharts(M).match(/data-bar="wk:/g)||[]).length,5);near(byWeek(),2400,'每週加起來');function byWeek(){let s=0;const f=stackCard;stackCard=(a,b,C)=>{s=C.reduce((q,c)=>q+Object.values(c.v).reduce((x,y)=>x+y,0),0);return ''};monthCharts(M);stackCard=f;return s}
// 示範：每個月底每個帳戶加起來＝全部的錢＋還沒繳的卡費；最後一個月跟現在一樣
Store.reset('demo');for(const m of trendMonths().filter(m=>m>=Stat.first())){const d=m===M?today():m+'-31';near(walIds().reduce((a,k)=>a+walAt(k,m),0),Stat.balanceAt(d)+(m===M?Debt.owed(st()):Debt.owedAt(st(),d)),m)}
for(const k of walIds())A.equal(walAt(k,M),Store.wal(k));A.ok(trendMonths().slice(1).every(m=>st().wals.every(w=>walAt(w.id,m)>=0)));
// 從哪裡付的、各項目 12 個月，加起來都等於支出
near(paidFrom(M).reduce((a,q)=>a+q.v,0),Stat.out(M),'付款來源');A.ok(paidFrom(M).length>=3);A.ok(paidCard(M).includes('悠遊卡'));{const R=itemRows(trendMonths()),k=R[0];A.ok(R.length>5&&R.length<=10);near(k.v[11],Stat.add(Stat.tx(M,x=>x.amt<0&&itemOf(x).k===k.k)),k.k)}
// 沒有帳戶也沒有卡：不顯示付款來源和帳戶切換
none({tx:each('2026-10-01','2026-12-24',100)});A.equal(paidCard(M),'');A.ok(!balCard(trendMonths()).includes('wpk'));
// 刪掉的帳戶不會讓畫面壞掉
statWal='gone';balCard(trendMonths());A.equal(statWal,null);
// 總覽的四格重點和一句話
const gl=p=>glance(p).map(q=>[q[0].split(':')[0],q[3]]);
none({});A.deepEqual(gl(M),[['set','—']]);A.equal(verdict(M),null);A.deepEqual(glance('2026-11'),[]);
{const inc=(date,amt)=>({id:'i'+id++,date,amt,cat:'income',item:'salary',note:'薪水'});
none({opening:20000,tx:[inc('2026-12-01',31000),t('2026-12-02',1000),t(today(),200),t('2026-11-10',2400)],outs:[{id:'r',item:'rent',name:'房租',amt:5000,cur:'TWD',day:28,every:1,next:'2026-12'}]});const q=Stat.plan(),G=glance(M);
A.deepEqual(G.map(z=>z[0]),['today','bills','c:food','trend']);A.equal(G[0][3],money(whole(q.now)));A.equal(G[1][3],'NT$5,000');A.ok(G[1][4].includes('房租'));A.equal(G[2][3],'餐飲 100%');A.equal(G[3][3],'少花 50%');A.equal(G[3][5],'ok');A.equal(verdict(M)[0],'ok');
Store.addTx({amt:-40000,cat:'shop',item:'online',note:'大'});A.equal(verdict(M)[0],'no');A.equal(glance(M)[0][3],'NT$0');A.equal(glance(M)[3][5],'no');
A.ok(verdict(M)[1].includes('用完'));A.equal(glance(M)[0][4],'這個月花超過了');
{const p=glance('2026-11');A.deepEqual(p.map(z=>z[0].split(':')[0]),['cal','tx','c','trend']);A.equal(p[0][3],money(whole(2400/21)),'從開始記那天算');A.equal(p[1][3],'NT$2,400');A.equal(p[3][3],'—');A.equal(verdict('2026-11'),null)}
{const y=glance('2026');A.deepEqual(y.map(z=>z[0].split(':')[0]),['cal','tx','c','trend']);A.equal(y[1][3],'NT$40,000')}
veil=true;for(const p of [M,'2026-11','2026'])A.ok(!/\\d,\\d|\\$\\d/.test(glance(p).flat().join()),'隱藏時四格也看不到');veil=false}
Store.reset('demo');for(const q of [M,'2026-11','2026']){statP=q.length===4?'y':'m';A.equal((paneSum(q).match(/data-gl=/g)||[]).length,4,'四格畫得出來 '+q);A.ok(paneSum(q).startsWith('<div class="card hero net">'),'最上面不放總餘額')}statP='m';{const G=glance(M);A.equal(G.length,4);const E=Stat.coming(7).E.filter(e=>e.v<0);near(num0(G[1][3]),E.reduce((a,e)=>a-e.v,0),'還會扣')}function num0(s){return +s.replace(/[^\\d.]/g,'')}
// 總餘額：四種用途加起來、所有帳戶減卡費，都等於總餘額；跟走勢頁同一個數字；隱藏時看不到
Store.reset('demo');{const v=Stat.balanceAt(today());near(v,Store.balance(),'總餘額');near(Store.spendable()+Store.pendingSum()+Store.hold()+Store.aside(),v,'怎麼分');for(const p of [M,'2026-11','2026']){const e=balEnd(p),t=e===M?today():e+'-31';near(walIds().reduce((a,k)=>a+walAt(k,e),0)-(e===M?Debt.owed(st()):Debt.owedAt(st(),t)),Stat.balanceAt(t),'帳戶 '+p);A.ok(!/NaN|undefined|Infinity/.test(balCut(p)),p)}
A.ok(balCut(M).includes('先留給帳單'));A.ok(!balCut('2026-11').includes('先留給帳單'),'過去的月份算不出可花用');veil=true;for(const p of [M,'2026-11','2026'])A.ok(!/\\$[\\d,]*\\d/.test(balCut(p)),'隱藏 '+p);veil=false}
none({});A.equal(balCut(M),'');
// 走勢的新圖
A.deepEqual(goals(145547),{a:100000,b:150000,c:200000});A.deepEqual(goals(3200),{a:3000,b:4000,c:5000});A.deepEqual(goals(80000),{a:80000,b:100000,c:120000});
// 今天還能花的那句話，跟總覽同一個標準
Store.reset('demo');for(const [u,w,no] of [[70,84,0],[77,70,0],[79,70,1],[101,97,1]]){const h=todayTop({...Stat.plan(),used:u,time:w,free:10,pool:100});A.equal(h.includes('撐不到月底'),!!no,u+'/'+w);A.equal(h.includes('撐得到月底'),!no)}
// 備註只是補充：晚餐寫了 KFC 還是晚餐
{const D=(d,note,o)=>t(d,100,{item:'dinner',note,...o});none({opening:9000,tx:[D('2026-12-01','晚餐'),D('2026-12-02','KFC'),D('2026-12-03','McDonald'),D('2026-12-04','KFC晚餐'),t('2026-12-05',50,{cat:'other',item:'other',note:'香油錢'}),t('2026-12-06',50,{cat:'other',item:'other',note:'香油錢'}),t('2026-12-07',50,{cat:'other',item:'other',note:'別的'})]});
const T=Stat.top(M);A.deepEqual(T.map(q=>[q.k,q.name,q.n,q.v]),[['item:dinner','晚餐',4,400],['note:香油錢','香油錢',2,100]]);A.ok(topCard(M).includes('data-tr="item:dinner"'));
A.deepEqual(st().tx.slice(0,5).map(nameText),['晚餐','晚餐 KFC','晚餐 McDonald','晚餐 KFC','其他 香油錢']);
// 每種項目都是「項目 備註」，訂閱、還款只有名字；備註裡重複的項目名拿掉，但不能把字切壞
for(const [k,i] of Object.entries(ITEMS)){const x={cat:i.cat,item:k,note:'測試備註'};A.deepEqual(nameOf(x),['sub','debt'].includes(i.cat)?['測試備註','']:[i.n,'測試備註'],k)}
const nm=(item,note)=>nameText({cat:ITEMS[item].cat,item,note});A.deepEqual([nm('dinner','晚餐 KFC'),nm('dinner','媽媽的晚餐'),nm('coffee','咖啡豆'),nm('coffee','拿鐵咖啡'),nm('coffee','黑咖啡'),nm('dinner','晚餐'),nm('dinner','')],['晚餐 KFC','晚餐 媽媽','咖啡 咖啡豆','咖啡 拿鐵','咖啡 黑咖啡','晚餐','晚餐'])}
// 有備註的地方都要看得到是哪個項目：跟平常比、聊天、固定支出、接下來 30 天、還款日曆
{const D=(d,amt,note='晚餐')=>t(d,amt,{item:'dinner',note});none({opening:99000,tx:[...['09','10','11'].flatMap(m=>['05','10','15','20'].map(d=>D('2026-'+m+'-'+d,100))),D('2026-12-05',100),D('2026-12-20',3000,'KFC')],outs:[{id:'o1',item:'other',name:'管理費',amt:300,cur:'TWD',every:1,day:28,next:'2026-12'},{id:'o2',item:'rent',name:'房租',amt:9000,cur:'TWD',every:1,day:30,next:'2026-12'}]});
A.ok(diffCard(M,Stat.diff(M)).includes('最大一筆是晚餐 KFC'));const w=solve({P:{k:'m',m:M,from:M+'-01',to:M+'-31',name:'這個月'},kind:'why'});A.ok(w.t.includes('「晚餐 KFC」'),w.t);
A.deepEqual(Stat.coming().E.slice(0,2).map(e=>[e.name,evName(e)]),[['其他 管理費','其他 <i>管理費</i>'],['房租','房租']]);A.deepEqual(debtMonth(M).map(evName),['其他 <i>管理費</i>','房租'])}
// 每個月固定的帳，備註寫月份也認得；同一個月有兩份就照備註分
{const R=(d,note)=>t(d,9000,{cat:'home',item:'rent',note});none({opening:99000,tx:[R('2026-10-05','10 月房租'),R('2026-11-05','11 月房租')]});A.equal(Stat.regular().length,1);none({opening:99000,tx:[R('2026-10-05','店面'),R('2026-10-08','家裡'),R('2026-11-05','店面'),R('2026-11-08','家裡')]});A.equal(Stat.regular().length,2)}
// 空的
none({});for(const p of ['m','y'])for(const f of [paneSum,paneTrend,paneCal,paneHealth]){statP=p;for(const v of ['do','chart']){statView=v;A.ok(!/NaN|undefined|Infinity/.test(f(p==='y'?'2026':M)),f.name+p+v)}}
console.log('ok stats');`);
