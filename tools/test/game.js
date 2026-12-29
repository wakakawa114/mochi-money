// 打卡、小太陽、造型、徽章。node tools/test/game.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');const RD=Date;let NOW;global.setNow=(y,m,d)=>NOW=new RD(y,m-1,d,12).getTime();setNow(2026,12,25);global.Date=class extends RD{constructor(...a){a.length?super(...a):super(NOW)}static now(){return NOW}};
const mem={};global.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>mem[k]=v};global.document={body:{}};global.A=require('assert');global.mem=mem;
vm.runInThisContext(['i18n','currency','catalog','art','debt','looks','game','store','stats'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n')+`
var st=()=>Store.s,G=()=>st().game;const none=o=>Store.load({v:1,cur:'TWD',opening:0,tx:[],subs:[],plans:[],...o,game:{sun:0,days:{},...o?.game}}),buy=(d,n=1)=>{for(let i=0;i<n;i++)Store.addTx({amt:-50,cat:'food',item:'lunch',note:'午餐',date:d||today()});return Game.sync()},day=n=>setNow(2026,12,25+n);
// 示範：不替使用者打卡，示範的帳不算
A.deepEqual([G().sun,Object.keys(G().days).length,G().done.length,Game.streak()],[50,0,0,0]);A.equal(Game.sync(),null);
// 按打卡：5 個，一天一次；記帳就算打卡
none();{const q=Game.check();A.deepEqual([q.sun,q.stamp,G().sun,Game.streak()],[5,true,5,1]);A.equal(Game.check(),null)}
none();{const q=buy();A.deepEqual([q.sun,q.badges.map(b=>b.id),G().days[today()]],[5+3+20,['first'],1])}
// 一天最多算 5 筆；刪掉再記不重複給；刪掉不收回
{const s=G().sun;buy(null,6);A.equal(G().sun-s,12);A.equal(G().days[today()],5);for(const x of [...st().tx])Store.delTx(x.id);A.equal(Game.sync(),null);A.equal(buy(null,5),null);A.equal(G().sun-s,12)}
// 自動扣款不算打卡
none({subs:[{id:'a',name:'x',price:99,cur:'TWD',day:25,start:'2026-11',next:'2026-12',lastUsed:'2026-12-25',color:'#7c7df2',every:1}]});A.equal(st().tx.length,1);Game.sync();A.equal(Game.streak(),0);
// 補前 3 天可以，更早的不行；未來的不行
none();A.ok(Game.open('2026-12-22')&&!Game.open('2026-12-21')&&!Game.open('2026-12-26'));A.equal(Game.check('2026-12-21'),null);A.equal(Game.check('2026-12-26'),null);buy('2026-12-10');A.equal(G().days['2026-12-10'],undefined);
// 連續：3 天 10 個、7 天 30 個；今天還沒打不算斷；斷了重新算；補回來接上，不重複給
none();for(let i=0;i<7;i++){day(i);const q=Game.check();A.deepEqual(q.miles,i===2?[[3,10]]:i===6?[[7,30]]:[],'第'+i)}A.deepEqual([G().sun,Game.streak(),G().best,G().done],[35+40+30,7,7,['d7']]);
day(7);A.equal(Game.streak(),7);day(9);A.equal(Game.streak(),0);Game.check();A.equal(Game.streak(),1);{const s=G().sun;Game.check(daysAgo(1));A.equal(Game.streak(),2);const q=Game.check(daysAgo(2));A.equal(Game.streak(),10);A.deepEqual(q.miles,[]);A.equal(G().sun-s,10)}
// 補一天接起兩段，跳過的獎勵要補給
none();day(0);Game.check();day(1);Game.check();day(3);Game.check();{const q=Game.check(daysAgo(1));A.equal(Game.streak(),4);A.deepEqual(q.miles,[[3,10]])}
// 新的一輪重新有 3 天的獎勵
day(20);for(let i=0;i<3;i++){day(20+i);var last=Game.check()}A.deepEqual(last.miles,[[3,10]]);
// 30、60、100 天送的造型
none();for(let i=0;i<100;i++){day(i);const q=Game.check();A.deepEqual(q.looks.filter(l=>l.q.day).map(l=>l.id),{29:['hat.crown'],59:['fla.rainbow'],99:['fla.stars']}[i]||[],'d'+i)}A.ok(Game.has('hat','crown')&&Game.has('fla','stars'));A.equal(G().done.includes('d100'),true);
// 換造型：要夠、只扣一次、免費的不用換、鎖住的不能換、沒有的不能穿
day(0);none({game:{sun:100}});A.ok(Game.has('fla','plain')&&Game.has('ear','cat')&&!Game.has('ear','bunny'));A.ok(!Game.buy('ear','sunny')&&!Game.buy('hat','crown')&&!Game.wear('ear','bunny'));A.ok(Game.buy('ear','bunny'));A.equal(G().sun,20);A.ok(!Game.buy('ear','bunny'));A.equal(G().sun,20);A.ok(Game.wear('ear','bunny'));A.deepEqual(G().look,{ear:'bunny'});Game.wear('ear','');A.deepEqual(G().look,{});
// 舊資料升級：以前記帳的日子算打過卡，自動扣的不算；第一次就有小太陽
Store.load({v:1,cur:'TWD',opening:0,plans:[],subs:[],tx:['2026-12-20','2026-12-24','2026-12-24','2026-12-25','2027-01-02'].map((date,i)=>({id:'t'+i,date,amt:-10,cat:'food',note:'午餐'})).concat({id:'s',date:'2026-12-23',amt:-9,cat:'sub',note:'x',sub:'q'}),game:null});
A.deepEqual(G().days,{},'沿用現在的');delete mem['mochi-money-v1'];{const o={demo:false,tx:st().tx,game:undefined};Game.clean(o);A.deepEqual(o.game.days,{'2026-12-20':1,'2026-12-24':2,'2026-12-25':1});A.equal(o.game.sun,65)}
// 被改過的備份：亂的值拿掉
none({game:{sun:-5,days:{'2026-12-25':99,x:1,'2026-12-24':2,'<b>':1},own:['ear.bunny','ear.nope','__proto__.x','ear.bunny'],yard:{hut:'<b>',ear:'bunny',__proto__:{x:1}},mons:{x:'sun','2026-12':'<i>'},sum:-1,look:{hat:'<img>',ear:'bunny',constructor:'x'},done:['first','zzz'],best:'9',miles:{'2026-12-01':3,a:3}}});A.deepEqual({...G()},{sun:0,days:{'2026-12-24':2},miles:{'2026-12-01':3},best:0,own:['ear.bunny'],look:{ear:'bunny'},done:['first'],hi:false,hy:false,yard:{},mons:{},sum:0});
// 舊備份還原留著現在的造型；從示範開始自己的帳、重看示範也留著；清空就重來
{const o=JSON.parse(JSON.stringify(st()));delete o.game;Store.load(o);A.deepEqual(G().own,['ear.bunny'])}Store.reset('demo');A.deepEqual(G().own,['ear.bunny']);Game.check();Store.start({have:100,cur:'TWD',keep:false});A.deepEqual([G().own,G().days[today()]],[['ear.bunny'],0]);Store.reset();A.deepEqual([G().own,G().sun],[[],50]);
// 徽章：上個月有記滿 10 天才看預算和結餘；有預算、有備份就給
none({budget:5000,backup:'2026-12-01',tx:Array.from({length:12},(_,i)=>({id:'a'+i,date:'2026-11-'+pad(i+1),amt:i?-100:9000,cat:i?'food':'income',note:'x'})),game:{days:Object.fromEntries(Array.from({length:12},(_,i)=>['2026-11-'+pad(i+1),1]))}});Game.sync();A.deepEqual([...G().done].sort(),['budget','first','keep','safe','saver']);A.equal(Game.sync(),null);
// 目錄：每件都有名字和取得方式，縮圖剛好放得下
// 大樹那邊的坡是斜的：每一件最左邊的腳都要埋進坡面，也不能埋太深
for(const [k,q] of Object.entries(YARD.big)){A.ok(q.f>0,k+' 沒有寫 f');const [x,,w]=YPOS.big,y=ridgeY(x-w/2+(q.f+3)/54*w),b=sink(q.f)-w*4/54;A.ok(b>=y&&b-y<8,k+' 懸空或埋太深 '+(b-y))}
{let n=0;for(const L of Object.values(LOOKS))for(const q of Object.values(L)){n++;A.equal((q.p>=0)+(q.day>0)+(q.mon>0),1,q.n)}A.ok(n<=96,n);A.equal(Object.values(YARD).flatMap(Object.values).length,32);for(const q of Object.values(YARD).flatMap(Object.values))A.equal((q.p>=0)+(q.all>0),1,q.n);A.deepEqual(Object.keys(YPOS).sort(),Object.keys(YARD).sort());for(let m=1;m<=12;m++)A.deepEqual(Game.MONS.filter(z=>z.q.mon===m).map(z=>z.q.v),[1,2,3],m)}
// 每月限定：滿 20 天送、同一個月不重複、第二年換第二款、三款都有改送小太陽；跨月補打卡算上個月的
const run=(y,m,from,to)=>{let got=[];for(let d=from;d<=to;d++){setNow(y,m,d);const q=Game.check();got.push(...(q?.looks||[]).filter(z=>z.q.mon).map(z=>z.id))}return got};
setNow(2026,10,1);none();A.deepEqual(run(2026,10,1,19),[]);A.deepEqual([Game.month().left,Game.month().can,Game.month().item.id],[1,true,'hat.pumpkin']);A.deepEqual(run(2026,10,20,20),['hat.pumpkin']);A.deepEqual(run(2026,10,21,31),[]);A.ok(Game.has('hat','pumpkin')&&!Game.has('hat','pumpkin2')&&!Game.buy('hat','pumpkin2'));A.equal(Game.month().got,'hat.pumpkin');
A.deepEqual(run(2027,10,1,31),['hat.pumpkin2']);A.deepEqual(run(2028,10,5,31),['hat.pumpkin3']);{setNow(2029,10,1);run(2029,10,1,19);setNow(2029,10,20);const q=Game.check();A.deepEqual(q.looks.filter(z=>z.q.mon),[]);A.ok(q.sun>=105);A.equal(G().mons['2029-10'],'sun');A.equal(Game.month().item,undefined)}
none();setNow(2026,10,12);A.equal(Game.month().can,true);setNow(2026,10,16);A.equal(Game.month().can,false,'剩 16 天加補 3 天');
none();run(2026,10,11,29);setNow(2026,11,2);{const q=Game.check('2026-10-30');A.deepEqual(q.looks.map(z=>z.id),['hat.pumpkin'],'11 月補 10 月')}
// 舊資料很久以前的月份不會一次全送
none({game:{days:Object.fromEntries([['2026-08',25],['2026-12',21]].flatMap(([m,n])=>Array.from({length:n},(_,i)=>[m+'-'+pad(i+1),1])))}});setNow(2026,12,25);{const q=Game.sync();A.deepEqual(q.looks.map(z=>z.id),['hat.xmas'])}
// 一共打卡：中斷也算，100 天送風車；只說一次
none();setNow(2026,1,1);for(let i=0;i<100;i++){setNow(2026,1,1+i*2);var q9=Game.check()}A.deepEqual(q9.looks.map(z=>z.id),['big.mill']);A.equal(G().best,1);A.ok(Game.has('big','mill')&&!Game.has('air','bow'));A.equal(Game.sync(),null);A.ok(G().done.includes('a100'));
// 小窩：要有才能擺，四個地方都擺好有徽章；買擺設不算「換到 5 件造型」
none({game:{sun:900}});A.ok(!Game.put('hut','castle'));for(const [s,k] of [['hut','tent'],['big','apple'],['air','kite'],['hut','shroom'],['big','cactus']])A.ok(Game.buy(s,k));A.equal(G().sun,300);for(const [s,k] of [['hut','tent'],['big','apple'],['air','kite'],['bit','bed']])A.ok(Game.put(s,k));{const q=Game.sync();A.deepEqual(q.badges.map(b=>b.id),['yard'])}Game.put('hut','');A.equal(G().yard.hut,undefined);A.ok(!Game.buy('hut','candy')&&!Game.buy('bit','bed'));
// 365 天：獎勵、造型、徽章
none();for(let i=0;i<365;i++){setNow(2026,1,1+i);var qy=Game.check()}A.deepEqual(qy.miles,[[365,365]]);A.ok(qy.looks.some(z=>z.id==='hat.solar')&&G().done.includes('d365')&&G().done.includes('a365')&&G().done.includes('mon12'));A.equal(Object.keys(G().mons).length,12);A.equal(Game.MONS.filter(z=>Game.has(z.s,z.k)).length,12);
Store.load(JSON.parse(JSON.stringify(st())));A.equal(Object.keys(G().mons).length,12);setNow(2026,12,25);
for(const s of ['hat','ear'])for(const k of Object.keys(LOOKS[s]).filter(Boolean))A.ok(topOf({[s]:k})>81,'新造型要量高度寫進 TOPS：'+k);A.equal(topOf({}),81);
console.log('ok game');`);
