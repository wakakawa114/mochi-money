// 收據判讀：把辨識出來的每一行字變成店名、日期、總額、買了什麼、怎麼付。只有計算，不碰畫面，也不連網
// 每一行是 { t, x0, y0, x1, y1, h }：(x0,y0) 和 (x1,y1) 是那行字左右兩端的中點，h 是字高，單位都一樣就好。照片拍歪了用這個轉正
const Rcpt = (() => {
  const CJK = '\u3040-\u30ff\u3400-\u9fff\uac00-\ud7a3', wash = t => String(t).normalize('NFKC').replace(/[−–—]/g, '-').replace(/[△▲]/g, '-').replace(new RegExp(`(?<=[${CJK}])\\s+(?=[${CJK}])`, 'g'), '').replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2').replace(/([\u30a0-\u30ff])[-ー](?=[\u30a0-\u30ff])/g, '$1ー').replace(/\bNT\s?[S5]?\s?\$/g, 'NT$').replace(/(^|\s)[yY%\\]\s?(?=\d[\d.,]*$)/, '$1¥').replace(/\s+/g, ' ').trim(); // ¥ 常被讀成 y、%、反斜線
  const low = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u0302\u0308]/g, '').normalize('NFC');
  // 千分位和小數點各國相反，靠後面有幾位數分
  const val = s => { let q = s.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, ''); if (/^\d{1,3}([.,]\d{3})+$/.test(q)) return +q.replace(/[.,]/g, ''); const m = q.match(/^(.*)[.,](\d{1,2})$/); return m ? +(m[1].replace(/[.,]/g, '') + '.' + m[2]) : +q.replace(/[.,]/g, ''); };
  const SYM = 'NT\\$|US\\$|HK\\$|[$¥\\\\€£₩]', NUM = `\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?`;
  const AMT = new RegExp(`(-)?\\s*(${SYM})?\\s*(-)?\\s*(${NUM})\\s*(-)?\\s*(円|元|원|€|eur|tx|t|※|\\*|軽|轻|[a-z])?\\s*\\)?$`, 'i'), ANY = new RegExp(`(-)?\\s*(${SYM})?\\s*(-)?\\s*(${NUM})(?![\\d%/:])`, 'gi');
  const INCL = /\(?(?:税込み?|含[稅税]|内税|內含?稅|iva\s*incl\w*|incl\.?\s*(?:iva|tax|vat)|(?:tax|vat)\s*incl\w*|부가세\s*포함)[\s\d%.]*\)?/g, COUNT = /(?:[数數]量|[总總]?件[数數])\s*(?:[总總合][计計])?\s*:?\s*\d+(?![\d.,])\s*(?:件|个|個)?|\d+\s*(?:点|點|個|个|件|項|项|品|枚|개|점|items?|art[ií]culos?)/g;
  const T3 = /[應应][付收]|[實实]付|合[計计]金[額额]|お会計|ご?請求[額金]|領収金額|総合計|お支払い?(?:金額|合計|額)|お買い?上げ?(?:金額|計|合計)|결제\s*금액|받을\s*금액|결제할\s*금액|amount\s*due|balance\s*due|grand\s*total|total\s*due|total\s*a\s*pagar|importe\s*total/;
  const T2 = /[總総总]金?[計计額额]|合[計计]|消[費费]金[額额]|交易金[額额]|합\s*계|총\s*액|총\s*계|\btota[l1i]\b|\bt0tal\b/;
  const NOT = /小[計计]|sub\s*-?\s*tota|소\s*계|공급\s*가액|[税稅]|\btax\b|\bvat\b|\biva\b|부가세|[과면]세|[点點]数?|ポイント|points?\b|puntos|포인트|找[零回]|お?釣|おつり|거스름|change|cambio|vuelta|[餘余][額额]|残高|잔액|折[扣讓让]|割引|値引|할인|discount|descuento|sav(?:ed|ings?)|ahorr|預|预り|received|tendered|받은|기부|件[数數]|수량|\bqty/;
  const SUB = /小[計计]|sub\s*-?\s*tota|소\s*계|base\s*imponible|공급\s*가액/, TAX = /消費税|[税稅][額额]|\bs?\.?tax\b|\bvat\b|\biva\b|부가세/, TIP = /\btips?\b|gratuity|propina|服務費|服务费/, CHG = /找[零回]|お?釣|おつり|거스름|change|cambio\b|vuelta/, LEFT = /[餘余][額额]|残高|잔액|(?:card\s*)?balance(?!\s*due)|saldo/;
  const PAY = [['pass', /悠遊卡|一卡通|icash|愛金卡|suica|pasmo|icoca|交通系|交通卡|公交卡|八達通|octopus|티머니|교통카드|t-?money|[礼禮]品卡|商品券|gift\s*card(?!\s*(?:remain|bal))/], ['epay', /line\s*pay|apple\s*pay|google\s*pay|街口|支付[寶宝]|alipay|微信|wechat|paypay|d払い|楽天ペイ|au\s*pay|카카오페이|네이버페이|kakao\s*pay|bizum|行動支付|台灣\s*pay|全支付|全盈/], ['card', /信用卡|クレジット|credit|debit|d[eé]bito|cr[eé]dito|visa|master\s*card|\bjcb\b|amex|american\s*express|tarjeta|신용카드|체크카드|카드|カード支払|刷卡|銀聯|银联|unionpay/], ['cash', /現金|现金|現計|お?預り|お預かり|\bcash\b|efectivo|현금/]];
  // 這些行不是買的東西
  const SKIP = /\b[a-z]{2}-?\d{8}\b|[賣买買卖]方|[統统]一?[編编]|隨機碼|随机码|序[號号]|機[號号]|店[號号]|單[號号]|单[號号]|桌[號号]|收[銀银]|電話|电话|\btel\b|\bfax\b|發票|发票|領収|領收|登録番号|レジ|責|伝票|会員|會員[卡編编號号]|会员卡|品名|數量|数量|單價|单价|営業|時間|\border\b|\bguest|\bserver|\btable\b|\bcheck\b|\bregister\b|\bterminal\b|\bstore\b|\bref\b|\bauth|\bcajero|\bmesa\b|\bticket\b|factura|\bnif\b|\bcif\b|사업자|전화|영수증|승인|[과면]세\s*물품|매장|주문|www\.|https?:|@|\.com\b/;
  const HEAD = /電子發票|證明聯|發票|发票|收[據据]|領収|領收|レシート|交易明細|明細|receipt|invoice|welcome|歡迎|欢迎|ようこそ|ありがとう|thank|gracias|bienvenid|factura|ticket|영수증|환영|감사|客[戶户人]存根|存根|補印|正本|copy/i;
  // 看到店名就知道是哪一類；名字讀錯一兩個字時也用這裡的寫法
  const SHOPS = [['全聯福利中心', /全聯|全联|px\s*mart/, 'grocery'], ['7-ELEVEN', /7\s*-?\s*eleven|統一超商|セブン[-ー]?イレブン|세븐일레븐/, 'food'], ['全家', /全家便利|全家福利/, 'food'], ['ファミリーマート', /ファミリーマート/, 'food'], ['FamilyMart', /family\s*mart/, 'food'], ['萊爾富', /萊爾富|hi-?life/, 'food'], ['OK mart', /ok\s*mart|來來超商/, 'food'], ['ローソン', /ローソン|lawson/, 'food'], ['家樂福', /家樂福|家乐福/, 'grocery'], ['Carrefour', /carrefour/, 'grocery'], ['Costco', /costco|好市多|コストコ|코스트코/, 'grocery'], ['美廉社', /美廉社/, 'grocery'], ['大潤發', /大潤發|大润发|rt-?mart/, 'grocery'], ['盒马', /盒马/, 'grocery'], ['永辉超市', /永辉/, 'grocery'], ['イオン', /イオン(?!モール)|\baeon\b/, 'grocery'], ['西友', /西友|seiyu/, 'grocery'], ['業務スーパー', /業務スーパー/, 'grocery'], ['Walmart', /walmart/, 'grocery'], ["Trader Joe's", /trader\s*joe/, 'grocery'], ['Whole Foods', /whole\s*foods/, 'grocery'], ['Mercadona', /mercadona/, 'grocery'], ['Lidl', /\blidl\b/, 'grocery'], ['ALDI', /\baldi\b/, 'grocery'], ['이마트', /이마트(?!24)/, 'grocery'], ['홈플러스', /홈플러스/, 'grocery'], ['CU', /씨유|\bcu\s/, 'food'], ['GS25', /gs\s*25/, 'food'], ['이마트24', /이마트24/, 'food'],
    ['Starbucks', /starbucks|星巴克|スターバックス|스타벅스/, 'coffee'], ['路易莎咖啡', /路易莎|louisa/, 'coffee'], ['cama café', /\bcama\b/, 'coffee'], ['85度C', /85\s*度\s*c/, 'coffee'], ['瑞幸咖啡', /瑞幸|luckin/, 'coffee'], ['ドトール', /ドトール|doutor/, 'coffee'], ['タリーズ', /タリーズ|tully/, 'coffee'], ['이디야커피', /이디야|메가커피|투썸/, 'coffee'], ['50嵐', /50\s*嵐/, 'drink'], ['清心福全', /清心福全/, 'drink'], ['迷客夏', /迷客夏/, 'drink'], ['CoCo都可', /coco都可/, 'drink'],
    ["McDonald's", /mcdonald|麥當勞|麦当劳|マクドナルド|맥도날드/, 'food', 1], ['KFC', /\bkfc\b|肯德基|ケンタッキー/, 'food', 1], ['摩斯漢堡', /摩斯漢堡|モスバーガー|mos\s*burger/, 'food', 1], ['吉野家', /吉野家/, 'food', 1], ['すき家', /すき家|sukiya/, 'food', 1], ['松屋', /松屋/, 'food', 1], ['サイゼリヤ', /サイゼリヤ/, 'food', 1], ['鼎泰豐', /鼎泰豐/, 'food', 1], ['Burger King', /burger\s*king|漢堡王|버거킹/, 'food', 1], ['Subway', /\bsubway\b/, 'food', 1],
    ['屈臣氏', /屈臣氏|watsons/, 'beauty'], ['康是美', /康是美|cosmed/, 'beauty'], ['寶雅', /寶雅|poya/, 'beauty'], ['マツモトキヨシ', /マツモトキヨシ|松本清/, 'beauty'], ['ウエルシア', /ウエルシア/, 'daily'], ['スギ薬局', /スギ薬局/, 'daily'], ['올리브영', /올리브영|olive\s*young/, 'beauty'], ['CVS', /\bcvs\b/, 'pill'], ['Walgreens', /walgreen/, 'pill'], ['大創 DAISO', /大創|daiso|ダイソー|다이소/, 'daily'], ['無印良品', /無印良品|无印良品|\bmuji\b/, 'daily'], ['小北百貨', /小北百貨/, 'daily'], ['ニトリ', /ニトリ|宜得利|nitori/, 'sofa'], ['IKEA', /\bikea\b|宜家/, 'sofa'], ['特力屋', /特力屋/, 'sofa'],
    ['UNIQLO', /uniqlo|ユニクロ|유니클로|优衣库/, 'clothes'], ['GU', /ジーユー/, 'clothes'], ['ZARA', /\bzara\b/, 'clothes'], ['H&M', /\bh\s*&\s*m\b/, 'clothes'], ['ABC-MART', /abc-?mart/, 'shoes'], ['誠品書店', /誠品/, 'book'], ['金石堂', /金石堂/, 'book'], ['燦坤', /燦坤/, 'gadget'], ['ビックカメラ', /ビックカメラ|bic\s*camera/, 'gadget'], ['ヨドバシカメラ', /ヨドバシ/, 'gadget'], ['Apple Store', /apple\s*store/, 'gadget'], ['中油', /中油|cpc\s*corp/, 'gas'], ['台亞加油站', /台亞/, 'gas'], ['ENEOS', /eneos|出光|コスモ石油/, 'gas'], ['Shell', /\bshell\b/, 'gas'], ['中石化', /中国石化|中石化|sinopec/, 'gas'], ['Repsol', /repsol|cepsa/, 'gas'], ['威秀影城', /威秀/, 'movie'], ['TOHOシネマズ', /tohoシネマズ/, 'movie']];
  // 沒看到認得的店，就看買了什麼。前面的先比
  const KIND = [['gas', /加油|汽油|柴油|[無无][鉛铅]|レギュラー|ガソリン|軽油|gasoline|petrol|unleaded|diesel|gasolina|휘발유|경유/], ['park', /停車|停车|駐車|parking|aparcamiento|주차/], ['taxi', /計程車|出租车|タクシー|\btaxi\b|택시/], ['pill', /藥局|药房|薬局|処方|pharmac|farmacia|약국|藥|感冒/], ['doctor', /診所|醫院|医院|クリニック|病院|掛號|挂号|clinic|hospital|병원|의원/], ['pet', /寵物|宠物|ペット|貓砂|猫砂|\bpet\b|mascota|동물/], ['book', /書店|书店|書局|bookstore|librer[ií]a|서점|本屋/], ['hair', /髮|理发|美容室|ヘアサロン|\bsalon\b|barber|peluquer|미용실/], ['movie', /影城|電影|电影|シネマ|cinema|theat(?:er|re)|\bcine\b|영화/], ['gym', /健身|ジム|\bgym\b|헬스/], ['hotel', /住宿|旅館|旅馆|民宿|酒店|宿泊|ホテル|\bhotel\b|\bhostel\b|\bhostal\b|호텔|숙박/],
    ['coffee', /咖啡|拿鐵|拿铁|美式|珈琲|コーヒー|カフェ|coffee|caf[eé]|latte|espresso|cappuccino|커피|라떼|아메리카노/], ['drink', /奶茶|手搖|珍珠|紅茶|綠茶|绿茶|果汁|\btea\b|boba|smoothie|zumo|버블티/], ['grocery', /超市|生鮮|生鲜|市場|市场|スーパー|supermarket|supermercado|grocer|마트|鮮乳|鲜奶|牛乳|雞蛋|鸡蛋|雞胸|青菜|青江|高麗菜|蔬|豆腐|\bmilk\b|\beggs?\b|bread|leche|huevos|pan\b|우유|계란/], ['clothes', /服飾|服饰|外套|襯衫|衬衫|褲|裤|洋裝|アパレル|シャツ|パンツ|shirt|jeans|jacket|camisa|pantal|셔츠|바지/], ['daily', /衛生紙|卫生纸|洗衣|洗髮|洗发|牙膏|垃圾袋|ティッシュ|洗剤|detergent|toilet|shampoo|휴지|세제/], ['snack', /蛋糕|麵包|面包|餅乾|饼干|甜點|ケーキ|パン屋|bakery|cake|cookie|pasteler|panader|빵|케이크/], ['food', /餐|食堂|小吃|便當|飯|饭|麵|面馆|火鍋|火锅|牛排|壽司|寿司|拉麵|ラーメン|うどん|そば|定食|丼|居酒屋|レストラン|おにぎり|弁当|restaurant|grill|pizza|burger|noodle|sushi|\bdiner\b|\bbar\b|restaurante|taquer|men[uú]|식당|김밥|국밥|치킨|삼각/]];
  const middle = L => [...L].sort((a, b) => a - b)[L.length >> 1];
  // 照片歪了幾度：短的字常被說成沒有歪，所以看長的、有歪的那些，再微調到左右兩塊對得最齊
  function tilt(B, H) {
    const A = B.filter(q => q.x1 - q.x0 > q.h * 2).map(q => ({ a: Math.atan2(q.y1 - q.y0, q.x1 - q.x0), w: q.x1 - q.x0 })), sum = L => L.reduce((n, q) => n + q.w, 0), T = A.filter(q => Math.abs(q.a) > .004).sort((m, n) => m.a - n.a); let a = 0, w = 0;
    if (sum(T) > sum(A) * .25) { const half = sum(T) / 2; a = T.find(q => (w += q.w) >= half).a; }
    const P = B.map(q => ({ x: q.x0, X: q.x1, m: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 })), fit = r => { let n = 0; const c = Math.cos(r), s = Math.sin(r); for (const p of P) for (const q of P) if (q.x > p.X + H) n += Math.exp(-((((q.y - p.y) * c - (q.m - p.m) * s) / H * 3.5) ** 2)); return n * (1 - Math.abs(r - a) * 6); };
    let best = a, top = fit(a); for (let d = -.026; d <= .0261; d += .0026) { const v = fit(a + d); if (v > top * 1.001) { top = v; best = a + d; } } return best;
  }
  // 轉正，再把同一排的字接起來（品名在左、金額在右，常常分成兩塊）
  function rows(L) {
    const B = L.map(q => ({ ...q, t: wash(q.t) })).filter(q => q.t && !/^(.)\1{3,}.?$/.test(q.t) && !/^[-ー=_.*~\s]+$/.test(q.t)); if (!B.length) return [];
    const H = middle(B.map(q => q.h)) || 1, a = tilt(B, H), c = Math.cos(-a), s = Math.sin(-a);
    for (const q of B) { q.x = q.x0 * c - q.y0 * s; q.X = q.x1 * c - q.y1 * s; q.y = ((q.x0 + q.x1) * s + (q.y0 + q.y1) * c) / 2; }
    const R = []; for (const q of B.sort((m, n) => m.y - n.y)) { const r = R.findLast(r => Math.abs(r.y - q.y) < Math.min(Math.max(q.h, H * .8), r.h, H * 1.4) * .55 && !r.P.some(p => Math.min(p.X, q.X) - Math.max(p.x, q.x) > H * .6)); if (r) { r.P.push(q); r.y = r.P.reduce((m, p) => m + p.y, 0) / r.P.length; r.h = Math.max(r.h, q.h); } else R.push({ y: q.y, h: q.h, P: [q] }); }
    return R.sort((m, n) => m.y - n.y).map(r => { r.P.sort((m, n) => m.x - n.x); const t = r.P.map(p => p.t).join('  ').replace(/((?<!\d)\d{1,3})(?:,\s+|\s*,\.|\s*\.,)\s*(?=\d{3}(?!\d))/g, '$1,'); return { t, k: low(t), y: r.y, h: r.h, x: r.P[0].x, X: Math.max(...r.P.map(p => p.X)) }; });
  }
  const nums = t => [...t.matchAll(ANY)].map(m => ({ v: (m[1] || m[3] ? -1 : 1) * val(m[4]), i: m.index, raw: m[4], sym: m[2] })).filter(q => q.raw.replace(/\D/g, '').length < 9);
  const tail = t => { const m = t.match(AMT); if (!m || m[4].replace(/\D/g, '').length > 8) return null; return { v: (m[1] || m[3] || m[5] ? -1 : 1) * val(m[4]), i: m.index, sure: !!(m[2] || /[.,]\d{2}$/.test(m[4]) || /^(?:円|元|원|€|eur|tx)$/i.test(m[6] || '')) }; };
  function money_(R, i, re) { // 關鍵字後面的數字；那一排沒有就看下一排是不是只有數字
    const r = R[i], k = r.k.replace(INCL, ' ').replace(COUNT, ' '), at = k.search(re), after = nums(k.slice(at).replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')).filter(q => q.v); if (after.length) return after[after.length > 1 && !after[0].sym && after.at(-1).sym ? after.length - 1 : 0].v;
    const n = R[i + 1]; return n && /^[^\p{L}]*(?:nt|us|元|円|원|tx|eur)?[^\p{L}]*$/iu.test(n.t) && tail(n.t)?.v || 0;
  }
  const at = (y, m, d) => { const q = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && q.getUTCMonth() === m - 1 && d >= 1 ? q.toISOString().slice(0, 10) : ''; };
  function when(R, now, mdy) { // 太舊的、還沒到的都當作讀錯
    const lo = String(+now.slice(0, 4) - 3) + now.slice(4), hi = new Date(Date.parse(now) + 864e5).toISOString().slice(0, 10), good = d => d && d >= lo && d <= hi;
    for (const r of R) { const t = r.t.replace(/\s*([年月\/.-])\s*/g, '$1').replace(/(\/\d\d|\/20\d\d|-\d\d)(?=\d\d:\d\d)/g, '$1 '); let m;
      const C = []; if (m = t.match(/(?<!\d)(20\d\d)[年\/.-](\d{1,2})[月\/.-](\d{1,2})(?!\d)/)) C.push(at(+m[1], +m[2], +m[3])); if (m = t.match(/(?<!\d)(20\d\d)(\d\d)(\d\d)(?!\d)/)) C.push(at(+m[1], +m[2], +m[3]));
      if (m = t.match(/(?<!\d)(1[1-4]\d)(?:年(\d{1,2})月(\d{1,2})|([\/.-])(\d{1,2})\4(\d{1,2}))(?!\d)/)) C.push(at(+m[1] + 1911, +(m[2] || m[5]), +(m[3] || m[6]))); if (m = t.match(/(?:令和|\bR)\s*(\d{1,2})[年\/.-](\d{1,2})[月\/.-](\d{1,2})/)) C.push(at(+m[1] + 2018, +m[2], +m[3]));
      if (m = t.match(/(?<!\d)(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d\d|\d\d)(?![\d.,])/)) { const y = +m[3] + (m[3].length < 4 ? 2000 : 0), a = at(y, +m[1], +m[2]), b = at(y, +m[2], +m[1]); C.push(...(m[3].length < 4 ? [at(2000 + +m[1], +m[2], +m[3])] : []), ...(mdy ? [a, b] : [b, a])); }
      if (m = low(t).match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?\s*(\d{1,2}),?\s*(20\d\d)/) || (m = low(t).match(/(?<!\d)(\d{1,2})\s*(?:de\s*)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?\s*(?:de\s*)?,?\s*(20\d\d)/)) && [0, m[2], m[1], m[3]]) C.push(at(+m[3], { jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, oct: 10, nov: 11, dec: 12, dic: 12 }[m[1]], +m[2]));
      const d = C.find(good); if (d) return d; }
    return '';
  }
  const ADDR = /[市縣县区區郡].*[路街巷段道町]|[路街巷段]\s?.{0,6}\d+\s?[號号弄]|\d+\s?[號号]\s?(?:\d*[樓楼]|$)|丁目|\d+番|^\d+\s.*\b(?:st|ave|blvd|rd|road|street|avenue)\b|^c\/|\bcalle\b|[로길]\s?\d+/i;
  const DATE = /20\d\d\s*[年\/.-]\s*\d|(?<!\d)\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}(?!\d)|\d{1,2}:\d{2}|年.{0,8}月/, PHONE = /\d{2,4}\)?[-\s]\d{3,4}[-\s]?\d{3,4}/;
  // cur 是主要幣別、now 是今天、mdy 是月份寫在前面的地方（美國）
  function read(L, { cur = 'TWD', now, mdy = cur === 'USD' } = {}) {
    const R = rows(L), all = R.map(r => r.k).join('\n'), out = { shop: '', kind: '', date: '', time: '', total: 0, sure: 0, items: [], pay: '', last4: '', cur, n: R.length }; if (!R.length) return out;
    // 幣別：看得出是哪一國的才換，只有「$」不算
    out.cur = /nt\$|統一編號|電子發票|賣方|隨機碼|統一超商|全聯福利|全家便利|萊爾富|(?<!\d)1\d\d\s?年\s?\d{1,2}\s?-\s?\d{1,2}\s?月/.test(all) ? 'TWD' : /hk\$/.test(all) ? 'HKD' : /₩|합계|영수증|\d원/.test(all) ? 'KRW' : /[\u3040-\u30ff]{3}|\d円|領収/.test(all) ? 'JPY' : /[台臺][北中南]|新北市|桃園市|高雄/.test(all) ? 'TWD' : /\$/.test(all) && /\brfc\b|m[eé]xico|\bcdmx\b/.test(all) ? 'MXN' : /€|\beur\b/.test(all) || /\biva\b/.test(all) && cur !== 'MXN' && !/\$/.test(all) ? 'EUR' : /£/.test(all) ? 'GBP' : /\bs\.?tax\b|sales tax|,\s*[a-z]{2}\s+\d{5}\b/.test(all) && /\$/.test(all) ? 'USD' : /[总额]|微信|支付宝/.test(all) && /[总价实应单]/.test(all) ? 'CNY' : cur;
    out.date = when(R, now, mdy || out.cur === 'USD'); out.time = all.replace(/(\/\d\d|\/20\d\d|-\d\d)(?=\d\d:\d\d)/g, '$1 ').match(/(?<!\d)([01]?\d|2[0-3])[:時时]\s?([0-5]\d)/)?.slice(1).map(q => q.padStart(2, '0')).join(':') || '';
    if (/\d\s*pm\b/.test(all) && out.time && +out.time.slice(0, 2) < 12) out.time = +out.time.slice(0, 2) + 12 + out.time.slice(2);
    // 總額：先找「應付、お会計」這種最後要付的，再找「合計」；沒有才用其他數字推
    const bare = r => r.k.replace(INCL, ' ').replace(COUNT, ' '), find = re => R.map((r, i) => re.test(bare(r)) && !NOT.test(bare(r).replace(/[應应]收/g, '')) ? money_(R, i, re) : 0).filter(v => v > 0), one = re => { for (let i = 0; i < R.length; i++) if (re.test(R[i].k)) { const v = money_(R, i, re); if (v) return v; } return 0; };
    const sub = one(SUB), tip = one(TIP), tax = one(TAX), chg = R.reduce((v, r, i) => v || (CHG.test(r.k) ? money_(R, i, CHG) : 0), 0);
    const paid = []; R.forEach((r, i) => { const p = PAY.find(([, re]) => re.test(r.k)); if (!p || LEFT.test(r.k) || CHG.test(r.k) || /[應应]付|點數|回饋/.test(r.k)) return; paid.push({ k: p[0], v: money_(R, i, p[1]), last4: r.k.match(/[*x#.•]{2,}\s*-?\s*(\d{4})(?!\d)/)?.[1] || '' }); });
    const right = Math.max(...R.map(r => r.X)), left = Math.min(...R.map(r => r.x)), first = R.findIndex(r => DATE.test(r.t)), top = Math.max(0, first);
    // 買的東西：右邊有金額、又不是總計那些的行
    let end = R.length, hold = ''; const it = [];
    for (let i = 1; i < R.length; i++) { const r = R[i], b = bare(r); if ((SUB.test(b) || T3.test(b) || T2.test(b)) && it.length) { end = i; break; }
      const q = tail(r.t); if (SUB.test(b) || T3.test(b) || T2.test(b) || DATE.test(r.t) || PHONE.test(r.t) || SKIP.test(b) || PAY.some(p => p[1].test(b)) || CHG.test(b) || LEFT.test(b) || TAX.test(b)) { hold = ''; continue; }
      if (!q) { hold = i > top || first < 0 ? r.t : ''; continue; } if (!q.sure && (r.X < left + (right - left) * .7 || i < top)) { hold = ''; continue; }
      let n = r.t.slice(0, q.i).replace(/^\s*\d{5,}\s*/, '').replace(/^[^\p{L}\d]+/u, '').replace(/[\s.:·…*※$¥\\-]+$/u, '').trim(); if (!/\p{L}/u.test(n.replace(/[xX×コ個点單単価价@¥$]/g, ''))) n = hold; hold = ''; if (/\p{L}/u.test(n) && q.v) it.push([n.slice(0, 40), q.v]); }
    out.items = it.slice(0, 40); const sum = Math.round(it.reduce((a, q) => a + q[1], 0) * 100) / 100;
    // 不靠字、只看數字：連續幾樣加起來剛好等於下一個，那個多半就是總額（字讀錯時救得回來）
    const col = R.map((r, i) => ({ i, q: i && !DATE.test(r.t) && !PHONE.test(r.t) && !SKIP.test(r.k) ? tail(r.t) : null, X: r.X })).filter(z => z.q && z.q.v && (z.q.sure || z.X > left + (right - left) * .7)).map(z => z.q.v); let chain = 0;
    for (let i = 0; i < col.length && !chain; i++) { let s = 0; for (let j = i; j < col.length - 1; j++) { s += col[j]; if (j > i && col[j + 1] > 0 && Math.abs(s - col[j + 1]) < .02) { chain = col[j + 1]; break; } } }
    { const i = col.indexOf(chain), t = i < 0 ? 0 : col.slice(i + 1, i + 3).reduce((q, v, k, L) => q || (L[k + 1] && Math.abs(chain + v - L[k + 1]) < .02 ? L[k + 1] : 0), 0); if (t) chain = t; } // 小計＋稅＝總額
    const near = (a, b) => a > 0 && b > 0 && Math.abs(a - b) < .02, S3 = find(T3), S2 = find(T2), cash = paid.find(p => p.k === 'cash' && p.v)?.v || 0, back = [chain, sum, sub && sub + tax + tip, sub && sub + tax, sub && sub + tip, cash && cash - chg, ...paid.filter(p => p.k !== 'cash').map(p => p.v)].filter(v => v > 0), ok = v => back.some(b => near(b, v)) || near(v, sum + tax) || near(v, sum + tax + tip);
    if (S3.length || S2.length) { const C = S3.length ? S3 : S2; out.total = C.findLast(ok) || S2.findLast(ok) || Math.max(...C); out.sure = ok(out.total) ? 2 : 1; }
    else { const p = paid.find(p => p.k !== 'cash' && p.v)?.v; out.total = chain || p || (cash && chg ? cash - chg : 0) || (sub ? sub + tax : 0) || (it.length > 1 ? sum : 0) || Math.max(0, ...R.filter(r => !DATE.test(r.t) && !PHONE.test(r.t) && !SKIP.test(r.k) && !LEFT.test(r.k)).map(r => tail(r.t)).filter(q => q?.sure).map(q => q.v)); out.sure = out.total && back.filter(b => near(b, out.total)).length > 1 ? 1 : 0; if (!out.sure && chain && it.length > 1) out.sure = 1; const k = out.items.findIndex((q, i) => i > 1 && near(q[1], out.total)); if (k > 0) out.items.length = k; }
    out.total = Math.max(0, Math.round(out.total * 100) / 100);
    if (out.items.length > 2) out.items = out.items.filter(q => !near(q[1], out.total)); // 字讀錯的總計行
    const p = paid.find(p => near(p.v, out.total)) || paid.find(p => p.k !== 'cash') || paid[0]; if (p) { out.pay = p.k; out.last4 = p.last4; }
    if (out.cur === cur && !/^(CNY|HKD|MOP)$/.test(cur) && out.total % 1 && /微信|支付[宝寶]/.test(all)) out.cur = 'CNY'; // 台灣、日本也收微信和支付寶，但不會有零頭
    if (out.cur === cur && /^(TWD|JPY|KRW|CNY|HKD)$/.test(cur) && !/\$/.test(all) && /\btarjeta\b|\befectivo\b|\biva\b|\bgracias\b/.test(all)) out.cur = 'EUR';
    if (out.cur === cur && /^(TWD|JPY|KRW)$/.test(cur) && out.total % 1 && /\$\s*\d/.test(all)) out.cur = 'USD'; // 台幣不會有零頭
    // 店名：最上面幾行裡字最大的
    const slim = t => t.toLowerCase().replace(/[^\p{L}\d]/gu, ''), like = (a, b) => { const m = a.length, n = b.length; if (n < 5 || Math.abs(m - n) > 2) return false; let p = [...Array(n + 1).keys()]; for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[n] <= (n > 6 ? 2 : 1); };
    const known = SHOPS.find(s => s[1].test(R.slice(0, 8).map(r => r.k).join('\n'))) || SHOPS.find(s => s[1].test(all)) || R.slice(0, 4).flatMap(r => r.t.split('  ')).map(t => SHOPS.find(s => [s[0], ...(s[0] === '7-ELEVEN' ? ['セブンイレブン'] : [])].some(n => like(slim(t), slim(n))))).find(Boolean), H = R.slice(0, 7).filter(r => !HEAD.test(r.t) && !DATE.test(r.t) && !PHONE.test(r.t) && !ADDR.test(r.t) && !SKIP.test(r.k) && !tail(r.t)?.sure && (r.t.match(/\p{L}/gu) || []).length > 1);
    out.shop = known?.[0] || H.map((r, i) => [r.h * (1 - i * .09), r.t]).sort((a, b) => b[0] - a[0])[0]?.[1].split('  ')[0].slice(0, 40) || '';
    out.kind = known?.[2] || ''; if (!known) { const head = out.shop.toLowerCase(), what = it.map(q => q[0]).join('\n').toLowerCase(); out.kind = KIND.find(q => q[1].test(head))?.[0] || KIND.map(q => [q[0], it.filter(z => q[1].test(z[0].toLowerCase())).length]).sort((a, b) => b[1] - a[1]).find(q => q[1])?.[0] || KIND.find(q => q[1].test(what) || q[1].test(all))?.[0] || ''; }
    return out;
  }
  // 聊天裡只說店名（KFC 200）：回傳那家店是什麼項目；專門吃飯的店回傳 'meal'
  const shop = t => { const s = SHOPS.find(s => s[1].test(low(t))); return s ? s[3] ? 'meal' : s[2] : ''; };
  return { read, rows, val, shop };
})();
