// 哪些話要問 AI、哪些照規則自己答；還有 AI 編的數字擋不擋得住。node tools/test/ai-chat.js [語言]
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const lang=process.argv[2],L=['zh-Hant','zh-Hans','en','ja','ko','es'];
if(!lang){let bad=0;for(const l of L){const r=require('child_process').spawnSync(process.execPath,[__filename,l],{encoding:'utf8'});process.stdout.write(r.stdout+r.stderr);bad+=r.status}process.exit(bad?1:0)}
// 前面的要問 AI，後面的不可以問（要能不連網就答完）
const T={
'zh-Hant':[['昨天跟小明吃火鍋，他先付，我轉了 500 給他','這個月花太多了，有什麼辦法可以少花一點？','我是不是太常喝飲料了','今天早上買咖啡 80 然後中午跟同事吃拉麵花了 250 晚上又搭計程車回家 180 好累','好煩喔又超支了','活著好累，什麼都不想做','欠了好多錢，我不想活了','不想活了','剛剛去便利商店買了飲料跟麵包，總共 95，但麵包 40 是幫同事買的'],['午餐 120','咖啡 80、計程車 250','昨天計程車 250','上個月咖啡花了多少？','剛剛那筆改成 150','晚餐 1200 四個人分','每月預算 20000','借小明 500，下週還','悠遊卡加值 500','晚餐 KFC 189','你好','謝謝','12*30','薪水 45000','1,200 晚餐']],
'zh-Hans':[['昨天跟小明吃火锅，他先付，我转了 500 给他','这个月花太多了，有什么办法可以少花一点？','好烦啊又超支了'],['午餐 30','咖啡 20、打车 45','上个月咖啡花了多少？','工资 9000','谢谢']],
en:[['Had dinner with Tom, he paid and I sent him 20 back','I spent way too much this month, how can I cut down?','ugh I am broke again','I want to die'],['lunch 12','coffee 4, taxi 25','How much did I spend on coffee last month?','thanks','salary 3000','coffee 4 and bagel 3']],
ja:[['昨日友達と焼肉に行って、友達が先に払って、私は3000円返した','今月使いすぎたんだけど、どうすれば減らせる？','また赤字だよつらい'],['ランチ 900円','コーヒー400円、タクシー1500円','先月コーヒーにいくら使った？','ありがとう','給料 250000円']],
ko:[['어제 친구랑 고기 먹었는데, 친구가 먼저 내고, 내가 20000원 보내줬어','이번 달에 너무 많이 썼는데, 어떻게 하면 줄일 수 있을까?','아 또 돈이 없어 속상해'],['점심 9000원','커피 4500원, 택시 12000원','지난달 커피에 얼마 썼어?','고마워','월급 3000000원']],
es:[['Ayer cené con Ana, ella pagó y yo le devolví 20','Este mes gasté demasiado, ¿cómo puedo gastar menos?','uf otra vez sin dinero'],['comida 12','café 2, taxi 15','¿Cuánto gasté en café el mes pasado?','gracias','sueldo 1800']]};
const mem={'mochi-lang':lang};Object.assign(globalThis,{localStorage:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v},lang,TT:T[lang]});Object.defineProperty(globalThis,'navigator',{value:{language:lang},configurable:true});globalThis.document={documentElement:{dataset:{}},write(){},body:{}};
const R=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
vm.runInThisContext([R('i18n.js'),R('lang-'+lang+'.js'),...['currency','catalog','art','debt','looks','game','store','stats','brain','debtui','incui','itemui','lendui','walui','calui','ai'].map(f=>R(f+'.js'))].join('\n')+`
;var st=()=>Store.s,inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c),dayName=d=>md(d),byDate=(a,b)=>a.date<b.date?1:a.date>b.date?-1:0;let bad=0;const cur={'zh-Hant':'TWD','zh-Hans':'CNY',en:'USD',ja:'JPY',ko:'KRW',es:'EUR'}[lang];
Store.load({v:1,cur,lang,opening:1e6,tx:[{id:'a',date:today(),amt:-80,cat:'food',item:'coffee',note:''}],subs:[],plans:[],wals:[]});
const no=(m)=>{bad++;console.log('  ✗',m)},go=q=>{for(const [n,f] of [['lend',lendThink],['wal',walThink],['debt',debtThink],['inc',incThink]]){const g=f(q);if(g)return n+' '+JSON.stringify(g).slice(0,90)}const r=think(q);return AI.want(q,r)?'AI':r.do+' '+(r.o?.intent||r.q?.kind||'')};
for(const q of TT[0]){const g=go(q);if(g!=='AI')no('該問 AI：'+q+' → '+g)}for(const q of TT[1]){const g=go(q);if(g==='AI')no('不用問 AI：'+q)}
const F=[{k:'out_now',v:'X1'}];for(const [t,w,raw=''] of [['a {out_now} b','a X1 b'],['3,500',''],['40%',''],['$5',''],['三千五',''],['{nope}',''],['2 x','2 x'],['3500 ok','3500 ok','3500?'],['','']])if(AI.fill(t,F,raw)!==w)no('fill '+t+' → '+AI.fill(t,F,raw));
for(const w of ({'zh-Hant':['對','好','沒錯！'],'zh-Hans':['对','好','没错！'],en:['Yes','ok!'],ja:['はい'],ko:['네'],es:['Sí','vale']})[lang])if(!AI_YES.test(Brain.nx(w).trim()))no('確認 '+w);for(const w of ({'zh-Hant':['不對','取消'],'zh-Hans':['不对','取消'],en:['No'],ja:['いいえ'],ko:['아니요'],es:['no']})[lang])if(!AI_NO.test(Brain.nx(w).trim()))no('不要 '+w);if(AI.read(' abcde-i2o45 ')!=='ABCDE12045'||AI.read('abc'))no('通行碼');if(AI.query({kind:'sum',period:'m99999',item:''},'')||AI.query({kind:'zz',period:'m0',item:''},'')||AI.query({kind:'rank',period:'M3',item:'constructor'},'').T||AI.query({kind:'sum',period:'m1',item:'salary'},'').earn!==true)no('query');
if(globalThis.process.env.SHOW)for(const q of process.env.SHOW.split('|'))console.log(q,go(q),JSON.stringify((think(q).O||[think(q).o]).map(o=>o&&[o.intent,o.item,o.amt,o.note,o.date])));
console.log(bad?'✗ '+bad:'ok',lang,TT.flat().length,'句');process.exitCode=bad?1:0`);
