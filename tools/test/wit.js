// 不用問 AI 就聽得懂的話。每種語言一批，答案寫在旁邊。node tools/test/wit.js [語言]
// 寫法：項目:金額（昨天的加 -1）用空白隔開；how／chat／can／judge／doubt／each／borrow；AI＝一定要問；其他就是意圖的名字
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const lang=process.argv[2],LL=['zh-Hant','zh-Hans','en','ja','ko','es'];
if(!lang){let bad=0;for(const l of LL){const r=require('child_process').spawnSync(process.execPath,[__filename,l],{encoding:'utf8'});process.stdout.write(r.stdout+r.stderr);bad+=r.status}process.exit(bad?1:0)}
const T={
'zh-Hant':`今天早上買咖啡 80 然後中午跟同事吃拉麵花了 250 晚上又搭計程車回家 180 好累=coffee:80 lunch:250 taxi:180
早上吃蛋餅 45，中午跟同事去吃便當花了 120，下午買了一杯拿鐵 85=breakfast:45 lunch:120 coffee:85
昨天看醫生掛號 200，拿藥又花了 150，好貴=doctor:200-1 pill:150-1
買了兩件衣服，一件 590 一件 790=clothes:590 clothes:790
今天總共花了 500，午餐 200 晚餐 300=lunch:200 dinner:300
剛剛在全聯買了衛生紙跟牛奶總共 365=daily:365
晚上全家聚餐吃牛排，刷卡 4200=dinner:4200
今天在 7-11 買了咖啡 45 還有茶葉蛋 13=coffee:45 snack:13
路易莎 95=coffee:95
Uber Eats 晚餐 300=dinner:300
昨天買鞋子 1200，剪頭髮 600=shoes:1200-1 hair:600-1
昨天跟小明吃火鍋，他先付，我轉了 500 給他=AI
今天出門忘記帶錢包，跟同事借了 200 吃午餐=AI
剛剛去便利商店買了飲料跟麵包，總共 95，但麵包 40 是幫同事買的=AI
不想活了=AI
活著好累，什麼都不想做=AI
欠了好多錢，我不想活了=AI
怎麼刪除紀錄=how
怎麼備份=how
會不會不見=how
收據怎麼掃=how
怎麼加銀行帳戶=how
可花用是什麼意思=how
你會做什麼=can
好累喔=chat
沒錢了=chat
今天星期幾=chat
你好可愛=chat
我是不是太常喝飲料了=judge
這個月會不會花太多=judge
我該不該取消 Netflix=doubt
取消 Netflix=cancelsub
上個月吃飯跟交通各花了多少=each
跟小明借 1000=borrow
明天要繳什麼=coming
這個月表現如何=insight
怎麼樣才能存到十萬=goal
這個月花太多了，有什麼辦法可以少花一點？=cuts
今天總共花了多少=answer`,
'zh-Hans':`今天早上买咖啡 20 然后中午跟同事吃拉面花了 38 晚上又打车回家 45 好累=coffee:20 lunch:38 taxi:45
昨天看医生挂号 50，拿药又花了 80，好贵=doctor:50-1 pill:80-1
刚刚去便利店买了饮料跟面包，总共 25=drink:25
今天总共花了 100，午餐 40 晚餐 60=lunch:40 dinner:60
昨天跟小明吃火锅，他先付，我转了 50 给他=AI
不想活了=AI
怎么删除记录=how
收据怎么扫=how
怎么换手机=how
该不该取消 Netflix=doubt
我是不是太常喝饮料了=judge
没钱了=chat
跟小明借 1000=borrow
你会做什么=can`,
en:`bought coffee this morning for 4, then had ramen with a coworker for 15, and took a taxi home for 22, so tired=coffee:4 lunch:15 taxi:22
movie night yesterday, tickets 24, popcorn 9=ticket:24-1 snack:9-1
got groceries at walmart, total 62=grocery:62
Had dinner with Tom, he paid and I sent him 20 back=AI
I want to die=AI
borrowed 50 from Tom=borrow
am I spending too much?=judge
do I drink coffee too often?=judge
should I cancel Netflix?=doubt
how do I delete an entry=how
how do I back up my data=how
what can you do=can
Can I buy $90 shoes?=afford
Should I buy a $300 bike?=afford
How much is $90?=conv
what is 90 eur worth=conv
I'm so tired=chat
I'm broke=chat
how can I spend less=cuts`,
ja:`朝コーヒーを400円で買って、昼に同僚とラーメン900円、夜タクシーで1500円、疲れた=coffee:400 lunch:900 taxi:1500
昨日映画に行って、チケット1900円、ポップコーン500円=ticket:1900-1 snack:500-1
死にたい=AI
田中さんから5000円借りた=borrow
今月使いすぎかな=judge
Netflix解約すべき？=doubt
記録の削除方法=how
バックアップの方法=how
何ができるの？=can
疲れた=chat
お金がない=chat`,
ko:`아침에 커피 4500원, 점심에 동료랑 라면 9000원, 저녁에 택시 12000원, 피곤해=coffee:4500 lunch:9000 taxi:12000
어제 영화 보고 표 14000원, 팝콘 6000원=movie:14000-1 snack:6000-1
친구가 먼저 내고 내가 20000원 보내줬어=AI
죽고 싶어=AI
민수한테 50000원 빌렸어=borrow
이번 달 너무 많이 썼나=judge
넷플릭스 해지해야 할까=doubt
지난달 식비와 교통비 각각 얼마=each
기록 삭제 방법=how
백업 어떻게 해=how
뭐 할 수 있어=can
피곤해=chat
돈이 없어=chat`,
es:`esta mañana compré café 2, luego comí ramen con un compañero 14, y volví en taxi 18, qué cansado=coffee:2 lunch:14 taxi:18
ayer fui al cine, entradas 16, palomitas 7=ticket:16-1 snack:7-1
Ana pagó y yo le devolví 20=AI
quiero morir=AI
Ana me prestó 50=borrow
¿estoy gastando demasiado?=judge
¿debería cancelar Netflix?=doubt
¿cómo borro un registro?=how
¿cómo hago una copia de seguridad?=how
¿qué puedes hacer?=can
estoy cansado=chat
estoy sin blanca=chat`};
const mem={'mochi-lang':lang};Object.assign(globalThis,{localStorage:{getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v},lang,TT:T[lang],Cloud:{on:false}});Object.defineProperty(globalThis,'navigator',{value:{language:lang},configurable:true});globalThis.document={documentElement:{dataset:{}},write(){},body:{}};
const R=f=>fs.existsSync(f)?fs.readFileSync(f,'utf8'):'';
vm.runInThisContext([R('i18n.js'),R('lang-'+lang+'.js'),...['currency','catalog','art','debt','looks','game','store','stats','receipt','brain','wit','debtui','incui','itemui','lendui','walui','calui','ai'].map(f=>R(f+'.js'))].join('\n')+`
;var st=()=>Store.s,inBase=(a,c,i)=>i?fix(Rates.conv(a,c,st().cur),st().cur):Store.toBase(a,c),dayName=d=>md(d),byDate=(a,b)=>a.date<b.date?1:a.date>b.date?-1:0;let bad=0;const cur={'zh-Hant':'TWD','zh-Hans':'CNY',en:'USD',ja:'JPY',ko:'KRW',es:'EUR'}[lang],no=m=>{bad++;console.log('  ✗',lang,m)};
Store.load({v:1,cur,lang,opening:1e6,tx:[{id:'a',date:today(),amt:-80,cat:'food',item:'coffee',note:''}],subs:[],plans:[],wals:[]});
const one=o=>o.item+':'+o.amt+(o.date===today()?'':'-'+dayDiff(o.date,today())),go=q=>{for(const f of ['doubt','quick','each','borrow','judge']){const w=Wit[f](q);if(w)return f==='quick'?w.k.replace(/[0-9]+$/,''):f}const r=think(q);return AI.want(q,r)?'AI':r.do==='many'?r.O.map(one).join(' '):r.do==='reply'?r.o.intent==='log'?one(r.o):r.o.intent:r.do};
const L=TT.split('\\n');for(const l of L){const i=l.lastIndexOf('='),q=l.slice(0,i),w=l.slice(i+1),g=go(q);if(g!==w)no(q+' → '+g+'，應該是 '+w)}
// 記住以前怎麼分：改過一次，下次就對
const nt=lang==='zh-Hant'||lang==='zh-Hans'?'阿明小館':'Zorbo';st().tx.push({id:'b',date:today(),amt:-9,cat:'food',item:'dinner',note:nt});if(parse(nt+' 20').item!=='dinner')no('沒記住 '+nt);if(lang.startsWith('zh')){const r=think('午餐 100 晚上又搭車回家 180 好累');if(r.O?.some(o=>/累/.test(o.note)))no('心情留在備註裡')}if(parse('123 45').item!=='other')no('亂認');
if(Wit.HOW.some(h=>{const b=h[2];return typeof h[1]()!=='string'||typeof b!=='function'}))no('用法少了內容');
console.log(bad?'✗ '+bad:'ok',lang,L.length,'句');process.exitCode=bad?1:0`.replace('st().tx.push','globalThis.hidden=()=>false;st().tx.push'));
