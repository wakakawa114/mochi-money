// 收據判讀。每張寫成一行一行，「|」左邊靠左、右邊靠右，排成座標再歪幾度去讀。node tools/test/receipt.js
const fs=require('fs'),vm=require('vm');process.chdir(__dirname+'/../..');vm.runInThisContext(fs.readFileSync('receipt.js','utf8')+';globalThis.Rcpt=Rcpt');
const w=t=>[...t].reduce((n,c)=>n+(c.charCodeAt(0)>0x2e80?20:11),0),lay=(txt,deg=0)=>{const a=deg/57.3,c=Math.cos(a),s=Math.sin(a),rot=(x,y)=>[x*c-y*s,x*s+y*c],L=[];txt.trim().split('\n').forEach((l,i)=>{const [p,q]=l.split('|').map(z=>z.trim()),y=i*30,put=(t,x)=>{const [x0,y0]=rot(x,y),[x1,y1]=rot(x+w(t),y);L.push({t:t.replace(/^# /,''),x0,y0,x1,y1,h:t.startsWith('# ')?30:20})};if(p)put(p,q===undefined&&i<3?120:0);if(q)put(q,420-w(q))});return L};
const T=[
['台灣電子發票',`# 統一超商\n電子發票證明聯\n115年11-12月\nAB-12345678\n2026-12-25 12:34:08\n隨機碼 4821|總計 135\n賣方 22555003|買方 12345678\n交易明細\n御飯糰鮭魚|35 TX\n拿鐵大杯|55 TX\n茶葉蛋 x3|45 TX\n小計|135\n悠遊卡支付|135\n卡片餘額|412`,'TWD',{shop:'7-ELEVEN',date:'2026-12-25',time:'12:34',total:135,sure:2,pay:'pass',n:3,cur:'TWD'}],
['超市付現找零',`# 全聯福利中心\n台北信義店 TEL 02-27001234\n2026/12/2018:22 收銀 03\n鮮乳 936ml|92\n雞胸肉|168\n會員折扣|-20\n應付金額|NT$240\n現金|500\n找零|260`,'TWD',{shop:'全聯福利中心',kind:'grocery',date:'2026-12-20',time:'18:22',total:240,sure:2,pay:'cash',n:3}],
['餐廳服務費',`# 阿明牛肉麵\n台北市大安區永康街 12 號\n桌號 5  人數 2\n115/12/24 19:05\n紅燒牛肉麵 x2|440\n燙青菜|60\n小計|500\n服務費 10%|50\n總計|550\n信用卡 ****1234|550`,'TWD',{shop:'阿明牛肉麵',kind:'food',date:'2026-12-24',total:550,sure:2,pay:'card',last4:'1234',n:2}],
['折扣後應付',`# 寶雅\n2026/12/01\n洗髮精|299\n牙膏|99\n總計|398\n折扣|-40\n應付|358\nLINE Pay|358`,'TWD',{shop:'寶雅',kind:'beauty',total:358,sure:2,pay:'epay'}],
['字讀錯，靠加總',`# 某某商行\n2026/12/11\n茶|30\n餅乾|45\n糖|25\n廰什全頷|100\n現釜|200\n戎零|100`,'TWD',{total:100,sure:1,n:3}],
['千分位',`# 燦坤\n2026.12.05\n耳機|2,990\n充電線|390\n總金額 | NT$3,380`,'TWD',{total:3380,kind:'gadget',sure:2}],
['加油',`# 台灣中油\n2026/12/03 08:10\n95無鉛汽油 30.5L|946\n合計|946`,'TWD',{kind:'gas',total:946}],
['香港',`# 茶餐廳\n2026/12/03\n奶茶|HK$22.00\n多士|HK$18.00\n合計|HK$40.00\n八達通|HK$40.00`,'TWD',{cur:'HKD',total:40,pay:'pass'}],
['日本超商',`# セブン-イレブン\n渋谷道玄坂店\n2026年12月18日(金) 08:41\nおにぎり 鮭|¥160\nカフェラテL|¥271\nサラダチキン|¥258\n小計(税抜8%)|¥638\n消費税等(8%)|¥51\n合計|¥689\nSuica支払|¥689\n残高|¥2,311`,'JPY',{shop:'7-ELEVEN',kind:'food',date:'2026-12-18',total:689,sure:2,pay:'pass',n:3}],
['日本，兩行一樣',`# スーパーまるよし\n電話 03-1234-5678\n令和8年12月20日 17:30\n牛乳\n 2コX単198|¥396※\n食パン|¥158※\n小計|¥554\n外税8%|¥44\n合計 3点|¥598\nお預り|¥1,000\nお釣り|¥402`,'TWD',{cur:'JPY',kind:'grocery',date:'2026-12-20',total:598,sure:2,pay:'cash',n:2}],
['日本，¥ 讀錯',`# ドトールコーヒー\n2026/12/19\nブレンドM|y300\nトースト|%250\n合計|Y550\nクレジット|\\550`,'JPY',{kind:'coffee',total:550,sure:2,pay:'card'}],
['日本，合計點數',`# 居酒屋 さくら\n26/12/12 21:00\n生ビール|1,200\n焼き鳥|980\nお会計|¥2,180\n獲得ポイント|21\n合計ポイント|1,350`,'JPY',{total:2180,date:'2026-12-12',kind:'food'}],
['簡體',`# 永辉超市\n2026-12-15 10:20:11\n苹果|12.80\n鲜奶|15.90\n合计|28.70\n优惠|-3.00\n实付|25.70\n微信支付|25.70`,'CNY',{kind:'grocery',total:25.7,sure:2,pay:'epay',cur:'CNY'}],
['美國',`# BLUE BOTTLE COFFEE\n76 N 4th St, Brooklyn\n12/21/2026 9:15 AM\n1 Latte|$5.75\n1 Croissant|$4.50\n2 Cold Brew|$11.00\nSubtotal|$21.25\nTax|$1.89\nTip|$4.00\nTOTAL|$27.14\nVISA ****1234|$27.14`,'USD',{shop:'BLUE BOTTLE COFFEE',kind:'coffee',date:'2026-12-21',total:27.14,sure:2,pay:'card',last4:'1234',n:3}],
['美國，月日',`# Target\nMinneapolis, MN 55403\n11/12/2026 03:15 PM\nT-SHIRT|12.00\nSOCKS|8.00\nSUBTOTAL|20.00\nSALES TAX|1.61\nTOTAL|21.61\nCASH|40.00\nCHANGE|18.39`,'USD',{date:'2026-11-12',time:'15:15',total:21.61,sure:2,pay:'cash',kind:'clothes'}],
['出國，台幣帳',`# Joe's Pizza\n7 Carmine St, New York\n12/20/2026\nSlice|$4.50\nSoda|$3.25\nTotal|$7.75`,'TWD',{cur:'USD',total:7.75,sure:2,kind:'food'}],
['西班牙',`# MERCADONA S.A.\nC/ Mayor 12, Madrid\n05/12/2026 18:44\nLECHE ENTERA|1,05\nPAN DE MOLDE|1,35\nTOMATES|2,10\nTOTAL (€)|4,50\nTARJETA BANCARIA|4,50\nIVA 4%  BASE|4,33`,'EUR',{shop:'Mercadona',kind:'grocery',date:'2026-12-05',total:4.5,sure:2,pay:'card',n:3}],
['西班牙餐廳',`# Restaurante La Plaza\n11/12/2026 14:30\nMenu del dia|14,50\nCafe|1,60\nBase imponible|14,64\nIVA 10%|1,46\nTotal a pagar|16,10\nEfectivo|20,00\nCambio|3,90`,'EUR',{date:'2026-12-11',total:16.1,sure:2,pay:'cash',kind:'food'}],
['韓國',`# 스타벅스 강남점\n2026-12-22 13:05\n아메리카노|4,500\n카페라떼|5,000\n합계|9,500\n신용카드|9,500\n부가세|864`,'KRW',{shop:'Starbucks',kind:'coffee',total:9500,sure:2,pay:'card',n:2}],
['只有總額',`# 小吃店\n總計|120`,'TWD',{total:120,sure:1,date:'',kind:'food'}],
['刷卡簽單',`# 春水堂\n2026/12/09 12:01\nVISA ****8821\n交易金額|NT$680`,'TWD',{total:680,pay:'card',last4:'8821'}],
['還沒到的日期不要',`# 書局\n2027/05/01\n筆|20\n總計|20`,'TWD',{date:'',total:20}],
['微信付的，台幣帳',`# 永輝超市\n2026-12-15 10:20:11\n草果|12.80\n鮮奶|15.90\n合計|28.70\n優惠|-3.00\n實付|25.70\n微信支付|25.70`,'TWD',{cur:'CNY',total:25.7}],
['台灣，支付寶付的',`# 某某商行\n2026/12/11\n茶|30\n餅乾|45\n合計|75\n支付寶|75`,'TWD',{cur:'TWD',total:75}],['台灣，韓元帳',`# 統一超商\n電子票語明\n115 年 11-12 月\nAB-12345678\n飯糰|35 TX\n拿鐵|55 TX\n小計|90`,'KRW',{cur:'TWD',total:90}],
['西班牙，韓元帳',`# MERCADONA S.A.\nC/ Mayor 12, Madrid\n05/12/2026 18:44\nLECHE ENTERA|1,05\nPAN DE MOLDE|1,35\nTOTAL|2,40\nTARJETA BANCARIA|2,40`,'KRW',{cur:'EUR',total:2.4}],['墨西哥',`# OXXO\nCalle 5, CDMX\nCoca 600ml|$22.00\nTOTAL|$22.00\nEFECTIVO|$50.00\nCAMBIO|$28.00\nIVA|$3.03`,'MXN',{cur:'MXN',total:22}],
['千分位中間有空格',`# 스타벅스 강남점\n2026-12-22 13:05\n아메리카노|4, 500\n치즈케이크|6,900\n합계|11,.400\n신용카드|11,400`,'TWD',{cur:'KRW',total:11400,sure:2,n:2}],
['韓文，未稅金額',`# 이디야커피\n2026-12-22 13:05\n아메리카노|3,200\n카페라떼|4,200\n과세물품가액|6,727\n부가세|673\n합계|7,400\n신용카드|7,400`,'TWD',{cur:'KRW',total:7400,sure:2,n:2}],['韓文，免稅',`# 마트\n2026-12-22 13:05\n사과|5,000\n과자|1,100\n면세물품가액|5,000\n과세물품가액|1,000\n부가세|100\n합계|6,100`,'KRW',{total:6100,n:2}],
['禮品卡全付，數量合計',`# 7FRESH 七鲜\n京东自营超市\n订单号:860495018130\n收银员:自助|收银机号:1031546585-Z2\n消费时间:2026-12-14 21:56:53\n品名 单价X数量|小计\n卡士 益生菌酸奶1kg\n197963 ¥24.90x1|24.90\n三得利 茉莉乌龙茶500ml\n208542 ¥4.00x1|4.00\n卡士 益生菌酸奶440g\n468689 ¥9.90x6|59.40\n数量合计: 8|金额总计: 88.30\n|七鲜礼品卡抵扣: 88.30\n应付金额: 0.00|支付优惠: 0.00\n支付类型: 虚拟资产支付|订单实付金额: 0.00\n电话:4006068768`,'TWD',{cur:'CNY',kind:'grocery',date:'2026-12-14',time:'21:56',total:88.3,pay:'pass'}],
['紅包加禮品卡',`# 七鲜超市\n2026-12-07 21:24:43\n橙汁|5.90\n牙刷|5.90\n数量合计: 2|金额总计: 11.80\n|红包抵用: 0.01\n|七鲜礼品卡抵扣: 11.79\n应付金额: 0.00|订单实付金额: 0.00`,'JPY',{cur:'CNY',total:11.8,pay:'pass'}],
['不是收據',`今天天氣很好\n我們去海邊玩`,'TWD',{total:0}],['空的','','TWD',{total:0,shop:'',n:0}],
];
let ok=0,bad=0;for(const [name,txt,cur,want] of T)for(const deg of [0,4,-5,2.5]){const o=Rcpt.read(txt?lay(txt,deg):[],{cur,now:'2026-12-27'});const got={...o,n:o.items.length};const E=Object.keys(want).filter(k=>got[k]!==want[k]);if(E.length){bad++;console.log(`✗ ${name}（歪 ${deg} 度）`,E.map(k=>`${k}：${JSON.stringify(got[k])}，要 ${JSON.stringify(want[k])}`).join('；'),JSON.stringify(o.items))}else ok++}
for(const [a,b] of [['1,234',1234],['1.234,50',1234.5],['1,234.50',1234.5],['27.14',27.14],['1,89',1.89],['2.311',2311],['500',500]])if(Rcpt.val(a)!==b){bad++;console.log('✗ val',a,Rcpt.val(a))}else ok++;
for(const [a,b] of [['KFC 200','meal'],["McDonald's 150",'meal'],['麥當勞 150','meal'],['星巴克 150','coffee'],['7-ELEVEN 60','food'],['kfcx 1',''],['香油錢 200','']])if(Rcpt.shop(a)!==b){bad++;console.log('✗ shop',a,Rcpt.shop(a))}else ok++;
console.log(bad?`✗ 收據 ${bad} 個不對`:`ok 收據 ${ok}`);process.exit(bad?1:0);
