/* ---------- 不用問 AI 就能答的：用法、閒聊、「是不是太常…」、一句話講好幾筆、記住以前怎麼分類 ----------
   規則只寫繁體，比對前先用 Brain.nx 換過（簡體會變繁體、西文去掉重音）。六種語言寫在同一條規則裡。 */
const Wit = (() => {
  const low = raw => Brain.nx(raw).toLowerCase().trim(), CJ = s => /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(s), size = s => CJ(s) ? s.replace(/[\s\p{P}]/gu, '').length / 2.4 : s.split(/\s+/).length;
  // 很難過、不想活的話：一定交給 AI 好好回；AI 沒開就用 careSay，絕對不要推銷查帳
  const CARE = /不想活|活著.{0,3}累|活不下去|想死|去死|自殺|輕生|結束生命|撐不下去|想消失|want to die|kill myself|suicid|end it all|end my life|don'?t want to live|死にたい|消えたい|生きるのが|죽고 ?싶|자살|살기 ?싫|사라지고 ?싶|quiero morir|no quiero vivir|quitarme la vida/;
  const WAY = /怎麼|怎樣|如何|哪裡|在哪|\bhow\b|\bwhere\b|どう|どこ|方法|어떻게|어디|방법|\bcomo\b|\bdonde\b/, ASK = new RegExp(WAY.source + "|嗎|能不能|可不可以|會不會|什麼|\\?|？|\\bwhat\\b|\\bcan (?:i|you)\\b|できる|できます|何|とは|뭐|무엇|수 ?있|\\bque es\\b|\\bse puede\\b|\\bpuedo\\b");
  const both = (a, b) => t => a.test(t) && b.test(t), btn = (t, f) => [t, f];
  // 用法：[認不認得, 回什麼, 按鈕]。寫的操作要和 App 真的一樣，改了畫面記得回來改
  const HOW = [
    [both(/\b(?:ai|ia|gemini)\b|(?:ai|gemini)(?=[\u3040-\uffff])/, /看|資料|送|隱私|安全|\bsee\b|data|send|priva|見|送|データ|データ|데이터|보내|보이|\bve\b|datos|envia/), () => $t`聊天時 AI 只看得到你打的那句話、前幾句對話和加總好的數字，看不到每一筆紀錄。我自己答得出來的，什麼都不會送出去。` + (typeof Morn === 'object' && Morn.ai ? '\n' + $t`打開「讓 AI 找出你的習慣」之後，每天早安另外會送最近 35 天每筆日常花費的日期、項目、備註和金額。` : ''), () => [btn($t`AI 幫忙聽懂`, aiSheet)]],
    [t => /(?:資料|帳目|紀錄|記錄).{0,6}(?:存|放|安全|不見|消失|弄丟)|存在哪|會不會不見|(?:data|records?|entries)\b.*\b(?:safe|stored|kept|saved|lost?|where)\b|where.*\b(?:data|stored)\b|データ.*(?:どこ|安全|消え)|どこに保存|데이터.*(?:어디|안전|사라)|어디에? ?저장|datos.*(?:donde|segur|pierd)|donde.*(?:datos|guarda)/.test(t) && !/\bai\b/.test(t), () => Cloud.on ? $t`帳存在這個裝置裡，另外有一份加密的自動備份。換手機或弄丟了都找得回來。` : $t`帳只存在這個裝置裡，我沒有拿去別的地方。打開自動備份，或自己存一份，弄丟了也找得回來。`, () => [btn($t`自動備份`, cloudSheet), btn($t`備份`, () => backup())]],
    [t => /備份|(?:換|新).{0,3}手機.{0,8}(?:帳|資料|怎麼|怎樣)|(?:怎麼|如何).{0,3}換.{0,3}手機|匯出|\bback ?ups?\b|\b(?:new|switch|change) phones?\b.*\?|\bexport|バックアップ|機種変|エクスポート|백업|새 ?폰|폰.{0,4}바꾸|내보내|copia de seguridad|(?:movil|telefono) nuevo|cambi\w* de (?:movil|telefono)|exportar/.test(t), () => $t`設定最下面的「資料」可以備份成一個檔案，在新手機按「還原備份」就回來了。打開「自動備份」就不用自己記得。`, () => [btn($t`備份`, () => backup()), btn($t`自動備份`, cloudSheet), btn($t`設定`, menuSheet)]],
    [t => /(?:怎麼|怎樣|如何|哪裡).{0,6}刪|刪.{0,8}(?:怎麼|哪裡)|\bhow\b.*\b(?:delete|remove)\b|どう.*(?:消|削除)|(?:消し|削除の?)方|(?:消す|削除).*方法|어떻게.*(?:지우|지워|삭제)|(?:삭제|지우).*방법|\bcomo\b.*(?:borr|elimin)/.test(t) && !/訂閱|帳戶|subscri|account|サブスク|口座|구독|계좌|cuenta/.test(t), () => $t`在紀錄上往左滑就會出現刪除，點開那一筆，最下面也有。跟我說「剛剛那筆刪掉」也可以。`, () => [btn($t`看所有紀錄`, () => findSheet(true))]],
    [t => /(?:換|改|切換).{0,4}(?:語言|英文|日文|韓文|中文)|語言.*(?:換|改|哪裡)|\blanguage\b|言語|日本語に|언어|\bidioma\b/.test(t), () => $t`在設定的「語言」換，一共有六種。`, () => [btn($t`設定`, menuSheet)]],
    [both(/貨幣|幣別|幣種|金額單位|外幣|\bcurrenc|通貨|外貨|통화|화폐|\bmonedas?\b|\bdivisas?\b/, ASK), () => $t`設定的「主要貨幣」可以換。記外幣直接講出來就好，像「拉麵 1200 日圓」，我會照匯率換算。`, () => [btn($t`設定`, menuSheet)]],
    [t => /(?:改|換|取|設).{0,3}(?:名字|暱稱|稱呼)|\b(?:change|set|edit)\b.*\bname\b|名前.*(?:変え|変更)|이름.*(?:바꾸|변경)|cambi\w*.*\bnombre\b/.test(t), () => $t`設定最上面可以填怎麼稱呼你，我就會這樣叫你。`, () => [btn($t`設定`, menuSheet)]],
    [t => /(?:新增|加|自訂|改).{0,4}(?:類別|分類|項目)|\b(?:add|custom|new|create)\b.*\b(?:categor|item)|(?:カテゴリ|項目).*(?:追加|作)|(?:카테고리|항목).*(?:추가|만들)|(?:anad|crear|nueva).*categoria/.test(t), () => $t`記一筆的時候，選項目那一排最後有「自訂」，名字和圖示都可以自己挑。`, () => [btn($t`自訂項目`, itemsSheet)]],
    [t => /(?:新增|加|建|設).{0,5}(?:帳戶|銀行|錢包|信用卡)|帳戶.*(?:怎麼|哪裡)|\b(?:add|new)\b.*\b(?:account|bank|wallet|credit card)\b|(?:口座|銀行|カード).*(?:追加|登録)|(?:계좌|은행|카드).*(?:추가|등록)|(?:anad|agreg)\w*.*(?:cuenta|banco|tarjeta)/.test(t) && !/訂閱/.test(t), () => $t`點首頁的「可花用」會打開錢包，裡面按「新增帳戶」，銀行、現金、交通卡、信用卡都可以加。`, () => [btn($t`打開錢包`, balSheet)]],
    [both(/分享|\bshare\b|共有|シェア|공유|\bcompart/, ASK), () => $t`一天、一週、一個月、一年都可以做成圖片，挑好樣式就能存下來或傳出去。`, () => [btn($t`分享成圖片`, () => shareSheet('d', today()))]],
    [both(/語音|用(?:說|講)的|麥克風|\bvoice\b|\bmicro|\bdictat|音声|マイク|음성|마이크|\bvoz\b/, ASK), () => $t`按輸入框裡的麥克風就可以開始說，說完按停止，字會自己出現。`, () => []],
    [both(/收據|發票.{0,3}[掃拍]|照片|拍照|掃描|\breceipts?\b|\bphotos?\b|\bscan|\bcamera\b|レシート|写真|영수증|사진|\brecibos?\b|\btickets?\b.*escan|\bfotos?\b|escane/, ASK), () => $t`按輸入框旁邊的相機，拍收據或選照片，我讀出店名和金額，你看過再記。`, () => [btn($t`拍收據`, () => $('#cam').click())]],
    [t => /小太陽|おひさま|해님|햇님|\bsolecitos?\b/.test(t) && /怎|如何|什麼|用|賺|哪|どう|何|貯|어떻게|뭐|모으|como|que|para/.test(t) || /\b(?:how|what)\b.*\b(?:little )?suns\b/.test(t) || /\b(?:como|que|para que)\b.*\bsoles\b/.test(t), () => $t`打卡、記帳、拿徽章都會送小太陽，可以換我的造型和小窩的擺設。`, () => [btn($t`看打卡月曆`, () => gameSheet('day')), btn($t`換裝`, () => gameSheet('look'))]],
    [both(/可花用|\bspending money\b|使えるお金|쓸 ?수 ?있는 ?돈|\bdisponible\b/, /意思|什麼|怎麼|為什麼|負|\bmean|\bwhat is\b|\bhow is\b|\bwhy\b|とは|意味|どう|なぜ|マイナス|뜻|뭐|어떻게|왜|마이너스|significa|que es|como se|por que|negativ/), () => $t`可花用是你所有的錢，扣掉這個月還沒付的訂閱、還款和固定支出，也扣掉存起來的。變成負的，就是已經有的錢不夠付這些。`, () => [btn($t`看怎麼算的`, balSheet)]],
    [both(/(?:今天|一天|每天).*能花|\bspend (?:to)?day|\bper day\b|今日.*使え|1日.*使え|하루.*쓸|오늘.*쓸|gastar (?:hoy|al dia)/, /怎麼算|怎麼來|算法|意思|為什麼|\bcalculat|\bwork(?:ed)? out\b|\bmean|計算|意味|なぜ|계산|뜻|왜|se calcula|significa|por que/), () => $t`這個月還能花的錢，平均分給剩下的日子。有設每月預算就照預算算，沒有就照收入扣掉固定支出和想存的。`, () => [$t`今天還能花多少？`]],
    [both(/通知|提醒|\bremind|\bnotif|\balerts?\b|リマインド|알림|알려|recordatorio|notifica|\bavis/, ASK), () => $t`把扣款日加進手機的行事曆，到時候手機就會提醒你。`, () => [btn($t`扣款日加進行事曆`, () => calSheet())]],
    [t => /(?:隱藏|遮住|藏起來).{0,4}(?:金額|數字|錢|餘額)|(?:金額|數字|餘額).{0,4}(?:隱藏|遮住|藏)|\bhide\b.*\b(?:amount|number|balance|money)|金額.*隠|금액.*(?:숨기|가리)|\b(?:ocultar|esconder)\b/.test(t), () => $t`點首頁「可花用」旁邊的眼睛，金額就會變成圓點，再點一次就回來。`, () => [btn(hidden() ? $t`顯示金額` : $t`隱藏金額`, () => { hideMoney(!hidden()); bot($t`好了。`); })]],
    [both(/(?:固定|每個?月|定期|自動).{0,8}(?:記|收入|支出|薪水|房租)|\b(?:recurring|automatic(?:ally)?|every month)\b|毎月.*(?:自動|記録)|매달.*(?:자동|기록)|\b(?:automatic\w*|cada mes)\b/, WAY), () => $t`跟我說「每個月 5 號房租 15000」就會每個月自動記，薪水也可以。`, () => [btn($t`看固定支出`, () => incSheet(true)), btn($t`看固定收入`, () => incSheet())]],
    [both(/圖表|統計|報表|\bcharts?\b|\bgraphs?\b|\bstatistics\b|グラフ|統計|그래프|통계|차트|\bgraficos?\b|estadistica/, WAY), () => $t`下面第三個按鈕就是統計，有總覽、走勢、日曆和分析。`, () => [btn($t`看圖表`, () => openStats('sum'))]],
  ];
  const CAN = /你(?:還|也)?(?:會|能|可以).{0,4}(?:做|幫).{0,3}什麼|有什麼功能|^(?:這個?|你)?(?:要|該)?怎麼用(?:你|啊|呢)?[?？]?$|使用說明|what can you do|how (?:do|does) (?:i use )?(?:this|you|it)(?: work)?\??$|^help[!?]?$|何ができ|使い方|뭘? ?할 ?수 ?있|사용법|que (?:puedes|sabes) hacer|^ayuda[!?]?$/;
  // 閒聊：短短一句、沒有數字才算。[認不認得, 回什麼（輪流）, 表情, 接著可以問的]
  const day = o => new Date().toLocaleString(LANG === 'zh-Hant' ? 'zh-TW' : LANG === 'zh-Hans' ? 'zh-CN' : LANG, o), CHAT = [
    [/(?:今天|現在).{0,3}(?:幾號|幾月|星期幾|禮拜幾|週幾|日期)|what(?:'s| is) (?:the date|today'?s date)|what day is (?:it|today)|今日は?(?:何日|何曜日)|오늘.*(?:며칠|무슨 ?요일)|que (?:dia|fecha) es/, () => [$t`今天是 ${day({ month: 'long', day: 'numeric', weekday: 'long' })}。`]],
    [/幾點|what(?:'s the)? time|(?:今|いま)何時|몇 ?시|que hora/, () => [$t`現在 ${day({ hour: '2-digit', minute: '2-digit', hour12: false })}。`]],
    [/天氣|下雨|weather|\brain|天気|雨|날씨|비 ?와|que tiempo hace|\bclima\b|llueve/, () => [$t`天氣我看不到，我只看得到你的錢。`], '', () => [$t`今天還能花多少？`]],
    [/你是誰|你叫什麼|你的?名字|你幾歲|who are you|your name|how old are you|あなたは(?:誰|だれ)|君は誰|きみは|名前は|何歳|넌? ?누구|이름이|몇 ?살|quien eres|como te llamas|cuantos anos tienes/, () => [$t`我是麻糬，負責幫你看著錢。你認真記帳，我就飄得高一點。`], 'happy', () => [btn($t`你會做什麼？`, can)]],
    [/超支|透支|沒錢|錢不夠|不夠用|破產|吃土|月光|\bbroke\b|overspent|out of money|no money|金欠|お金(?:が)?(?:ない|足りない)|赤字|돈이? ?(?:없|부족)|거지|sin (?:dinero|blanca|un duro)|no me alcanza/, () => [$t`先別急，我們看看哪裡可以省。`], 'sad', 'cuts'],
    [/好?累|心情不好|難過|好?煩|壓力|不開心|沮喪|低落|\btired\b|\bsad\b|\bstress|\bupset\b|exhausted|疲れ|しんどい|悲し|つらい|피곤|힘들|슬퍼|우울|속상|\bcansad|\btriste|\bestres|\bagobiad/, () => [$t`辛苦了。今天先休息，帳我幫你看著。`, $t`抱抱。這種時候，喝杯熱的比算錢重要。`], 'love'],
    [/開心|高興|太棒|耶|發薪|領錢|\bhappy\b|\byay\b|payday|嬉し|うれしい|やった|給料日|기뻐|기분 ?좋|신나|월급날|\bfeliz|content[oa]\b|\bbien\b.*hoy/, () => [$t`太好了！我也跟著飄起來了。`, $t`聽了真開心！要不要順便存一點？`], 'happy'],
    [/可愛|好棒|厲害|(?:愛|喜歡)你|最棒|\bcute\b|love you|good job|well done|\bawesome\b|かわいい|可愛い|好き|すごい|えらい|귀여|사랑해|좋아해|최고|잘했|\bmon[oa]\b|te quiero|\bguap|\bgenial\b/, () => [$t`嘿嘿，被你發現了。`, $t`我會害羞的。`], 'love'],
    [/笨|白痴|爛|沒用|討厭你|\bstupid\b|\bdumb\b|useless|\bidiot|バカ|ばか|役に立た|使えない|바보|멍청|쓸모|\btont[oa]|\binutil|\bidiota/, () => [$t`嗚，我會再努力。換個說法跟我說一次好嗎？`], 'sad', () => [btn($t`你會做什麼？`, can)]],
    [/掰|再見|晚安|睡了|\bbye\b|good ?night|see you|さようなら|バイバイ|またね|おやすみ|잘 ?가|잘 ?자|안녕히|\badios\b|hasta (?:luego|manana)|buenas noches/, () => [$t`晚安或掰掰都收到。帳有我看著，放心。`], 'wink'],
    [/^(?:哈+|呵+|嗯+|喔+|哦+|好+[的啊喔]?|了解|知道了|收到|ok(?:ay)?|lol|(?:ha)+h?|cool|nice|got it|はい|うん|了解|わかった|笑+|w+|ㅋ+|ㅎ+|네+|응+|알겠어요?|vale|(?:ja)+j?|entendido)[\s!！。.~～]*$/, () => [$t`嗯嗯，有要記的就跟我說。`, $t`我在，隨時叫我。`], 'happy'],
  ]; let turn = 0;
  const HELP = () => helpText.split('\n').slice(1).join('\n');
  async function can() { await bot($t`記帳、查帳、訂閱、貸款、分帳我都會。可以這樣說：` + '\n' + HELP()); chips(MORE); }
  const plain = raw => !/\d/.test(raw);
  // 手機自己就答得出來的：回傳要做的事，認不得就 null
  function quick(raw) {
    const t = low(raw); if (!plain(t) || CARE.test(t) || size(t) > 16) return null; if (CAN.test(t)) return { k: 'can', run: can };
    const h = HOW.find(q => q[0](t)); if (h) return { k: 'how' + HOW.indexOf(h), run: async () => { await bot(h[1]()); chips(h[2]()); } };
    if (size(t) > 7) return null; const c = CHAT.find(q => q[0].test(t)); if (!c) return null; const T = Brain.topics(raw).T; if (T && (T.item || T.cat || /花|多少|幾|spen|how|いくら|얼마|cuant/.test(t)) && !/^(?:salary|income|family)$/.test(T.item || T.cat)) return null; // 「咖啡好累」這種提到項目的不算閒聊
    return { k: 'chat' + CHAT.indexOf(c), run: async () => { const L = c[1](); if (c[2]) Mascot.setFace(c[2], 2200); await bot(airy(L[turn++ % L.length])); if (c[3] === 'cuts') await reply({ intent: 'cuts', raw }); else chips(c[3]?.() || [$t`今天還能花多少？`]); if (c[3] === 'cuts' || c[2] === 'love') moreAI(raw); } };
  }
  /* 「我是不是太常喝飲料」「這個月會不會花太多」：跟自己平常到這一天的花法比，直接給數字 */
  const MULL = /是不是|會不會|算不算|正常嗎|太多|太常|太兇|太誇張|\btoo (?:much|often|many)\b|\bis (?:it|this|that) normal\b|すぎ|普通(?:です|かな|なの)|너무|정상|demasiad|es normal/, NOT = /怎麼辦|怎麼省|辦法|建議|減|\bhow\b|\bcut\b|どうすれば|減ら|節約|어떻게|줄이|\bcomo\b|\breduc/;
  function judge(raw) {
    const t = low(raw); if (!plain(t) || CARE.test(t) || !MULL.test(t) || NOT.test(t) || size(t) > 14) return null; const W = Brain.when(raw), now = Brain.period('m0'); if (W.P && !(W.P.k === 'm' && W.P.m === now.m) && !['D', 'W', 'w'].includes(W.P.k)) return null;
    const { T, left } = Brain.topics(low(W.rest).replace(new RegExp(MULL.source, 'g'), ' ').replace(/這樣|這麼|真的|有點|最近|是否|\b(?:is|am|are|i|it|this|that|do|been|lately|recently|spending|spend|on)\b|最近|ちょっと|요즘|좀|최근|\b(?:estoy|gastando|gasto|en|este|ultimamente)\b/g, ' ')); if (!T && (left && size(left) > 1.3 || !/花|用|買|錢|spen|spend|money|buy|使|買|お金|썼|쓰|돈|사|gast|compr|dinero/.test(t))) return null;
    const M = Stat.full(ym(new Date()), 3), d = today().slice(8), get = m => Brain.pick({ T }, { from: m + '-01', to: m + '-' + d }), own = L => T ? L : L.filter(x => !Stat.fixed(x)), L = own(get(now.m)), v = Stat.add(L), A = M.map(m => own(get(m))), avg = M.length ? A.reduce((a, l) => a + Stat.add(l), 0) / M.length : 0, times = M.length ? A.reduce((a, l) => a + l.length, 0) / M.length : 0; return { T, L, v, avg, times, few: !M.length };
  }
  async function verdict(j, raw) {
    const c = st().cur, $ = x => money(whole(x)), w = Brain.label(j.T), n = j.L.length, d = j.v - j.avg, k = Brain.iconOf(j.T), up = d > j.avg * .15, dn = d < -j.avg * .15; let s;
    if (!n) s = w ? $t`這個月還沒有${w}的紀錄，不用擔心。` : $t`這個月還沒花到什麼，不用擔心。`;
    else if (j.few || !j.avg) s = (w ? $t`這個月${w} ${n} 次，${$(j.v)}。` : $t`這個月日常花費 ${$(j.v)}。`) + $t`之前的紀錄還不夠，下個月就能比了。`;
    else { s = (w ? $t`這個月${w} ${n} 次，${$(j.v)}。` : $t`這個月日常花費 ${$(j.v)}。`) + (up ? $t`比平常到這一天多了 ${$(d)}，是有點多。` : dn ? $t`比平常到這一天少了 ${$(-d)}，很可以。` : $t`跟平常到這一天差不多，不算多。`); if (n > j.times * 1.3 + 1) s += $t`次數也比平常多。`; }
    Mascot.setFace(up ? 'smug' : 'happy', 2200); await bot(airy(s)); if (n && j.avg) add(askCard({ card: { k, title: w || $t`日常花費`, big: $(j.v), html: pairRows([[$t`這個月`, j.v, j.T ? ITEMS[k].c : OUT], [$t`平常到這天`, j.avg, REST]]) } }));
    Brain.remember({ q: { kind: 'sum', P: Brain.period('m0'), P2: null, T: j.T, T2: null, earn: false, left: '', unit: '', rest: raw, given: { T: !!j.T } } }); chips(!n ? [$t`今天還能花多少？`] : [...(j.T ? [$t`平均一次多少？`, $t`列出明細`] : [$t`為什麼？`]), $t`怎麼省比較有感？`]); moreAI(raw);
  }
  // 「吃飯跟交通各花了多少」：一次回好幾類
  const EACH = /各(?:花|用|是|多少|自)|分別|\beach\b|\brespectively\b|それぞれ|각각|\bcada un[oa]\b/;
  function each(raw) { const t = low(raw); if (!plain(t) || !EACH.test(t)) return null; const W = Brain.when(raw), L = low(W.rest).replace(new RegExp(EACH.source, 'g'), ' ').split(/跟|和|與|、|,|，|還有|\band\b|と|이?랑|하고|(?<=[가-힣])[와과](?=\s)|\by\b/).map(s => Brain.topics(s).T).filter(Boolean), T = [...new Map(L.map(q => [Brain.label(q), q])).values()]; return T.length > 1 ? { T, P: W.P || Brain.period('m0') } : null; }
  async function eachSay({ T, P }, raw) { const R = T.map(q => [Brain.label(q), Stat.add(Brain.pick({ T: q }, P)), ITEMS[Brain.iconOf(q)].c]), v = R.reduce((a, r) => a + r[1], 0); await bot(airy(`${P.name}：\n` + R.map(r => `・${r[0]} ${money(fix(r[1], st().cur))}`).join('\n'))); add(askCard({ card: { k: Brain.iconOf(T[0]), title: P.name, big: money(fix(v, st().cur)), html: pairRows(R) } })); chips([$t`哪類花最多？`, $t`為什麼？`]); }
  // 「跟小明借 1000」：借來的錢要還，不是支出，也不是收入
  const BORROW = [/^(?:我)?(?:剛剛?)?(?:跟|向|找)(?<who>.{1,8}?)借(?:了|錢)*\s*(?=\D{0,4}\d)/, /\bborrowed\b.*\bfrom (?<who>[\p{L}]+)/u, /^(?<who>.{1,8}?)(?:から|に).*借り/, /^(?<who>\S{1,8}?)(?:에게서?|한테서?).*빌/, /(?<who>[\p{L}]+) me (?:ha )?prest/u];
  function borrow(raw) { const W = Brain.when(raw), s = (W.P?.k === 'd' ? W.rest : raw).trim(), t = low(s), m = size(t) < 9 && !/買|吃|還|付/.test(t) && BORROW.map(re => t.match(re)).find(Boolean), o = m && parse(s); return o?.amt > 0 ? { who: s.substr(m.index + m[0].indexOf(m.groups.who), m.groups.who.length).trim(), amt: inBase(o.amt, CUR[o.cur] ? o.cur : st().cur) } : null; }
  async function borrowSay({ who, amt }) { await bot($t`跟${who}借的 ${money(amt)} 要還，所以我沒有算成支出。放進「還款」，我會提醒你還。`); chips([btn($t`放進還款`, () => newDebt({ t: LOANS[4][0], name: $t`還${who}`, total: amt, n: 1 })), btn($t`還是記成支出`, () => txSheet({ amt: -amt }))]); }
  // 「該不該取消 Netflix」：只說有沒有在用、多少錢，不可以真的取消
  const DOUBT = /該不該|要不要|需不需要|值不值得|有沒有必要|值得嗎|\bshould i\b|\bworth\b|べき|したほうが|した方が|해야 ?할까|할까|\bdeberia\b|\bvale la pena\b|\bmerece\b/;
  function doubt(raw) { const t = low(raw), s = plain(t) && (DOUBT.test(t) || WAY.test(t)) && (findSvc(t) || findSvc(raw)); if (!s) return null; const b = Store.active().find(q => svcOf(q) === s); return DOUBT.test(t) ? { s, b } : null; }
  async function doubtSay({ s, b }, raw) {
    if (!b) { await bot($t`你的清單裡沒有 ${s.name}。`); return moreAI(raw); } const n = b.lastUsed ? dayDiff(b.lastUsed, today()) : null, old = Store.idle().includes(b), y = money(whole(Store.mon(b) * 12));
    await bot(old ? $t`${b.name} 上次使用是 ${n} 天前，一年要 ${y}。沒在用的話，先停掉比較划算。` : n === null ? $t`${b.name} 一年要 ${y}。最近有常常用到就留著，想不起來上次用是什麼時候，就可以停。` : $t`${b.name} 最近還有在用，一年要 ${y}。覺得值得就留著。`); chips([btn($t`看我的訂閱`, subsSheet), ...(old ? [btn($t`停掉 ${b.name}`, () => reply({ intent: 'cancelsub', svc: s, raw }))] : [])]); moreAI(raw);
  }
  /* ---------- 一句話講好幾件事 ---------- */
  const SEP = /[，、。；;！!\n]+|,(?!\d{3}(?!\d))\s*|\.(?=\s|$)|然後|接著|後來|再來|還有|另外|順便|又(?=\D{1,16}\d)|\b(?:and then|then|and also|and|also|plus)\b|それから|そのあと|あとは?(?=[^\d]{2})|そして|그리고|그 ?다음에?|\b(?:y luego|luego|despues|y tambien|y)\b/g;
  const FEEL = /^(?:真的?|超|有點|好|太|也|了|的|啊|喔|啦|吧|\s)*(?:累|貴|好吃|難吃|開心|便宜|飽|煩|熱|冷|爽|讚|心痛|肉痛|划算|值得|不錯|棒|餓|回家|到家|哈哈+)(?:喔|啊|了|死了|死|唷|哦|啦)*$|^(?:so |really |very |too )?(?:tired|expensive|good|tasty|delicious|happy|cheap|full|nice|ugh|worth it)$|^(?:高い|高かった|疲れた|美味しかった|おいしかった|楽しかった|安い)$|^(?:비싸|피곤|맛있|좋았|힘들)\S*$|^(?:que )?(?:caro|cansad[oa]|rico|barato|bien)$/;
  // 有別人先付、借、退、打折、假設這些，規則分不清楚誰付了多少，不要硬拆
  const TANGLED = /先付|幫我付|[他她](?:們)?付|借|代墊|代買|還[我他她給]|[轉給][^，,]{0,6}[他她]|給[他她]|幫.{1,5}(?:買的|付|出)|其中|一半|各[付出自\d]|\baa\b|退|原價|打.{0,2}折|找零|不是|本來|如果|要是|想買|打算|預計|可能|應該|差點|(?<!不)但|\b(?:paid for|owes?|owed|lent|lend|borrow\w*|refund\w*|half|each|but|except|if|instead|sent (?:him|her|them)|(?:he|she|they) paid)\b|先に払|立て替|返し|借り|貸し|半分|けど|もし|빌려|빌린|갚|대신|반반|보내 ?줬|먼저 ?내|만약|하지만|\b(?:devolv\w*|prest\w*|debo|mitad|pero|cada uno|si|(?:el|ella) pago)\b/;
  const QUERY = /[?？]|嗎|多少|幾[個次杯筆]|\bhow (?:much|many)\b|いくら|얼마|\bcuant/, TOTAL = /總共|一共|合計|加起來|\btotal\b|全部で|合わせて|총|다 ?해서|\ben total\b/, FILL = /刷卡|付現|用現金|花了|結帳|付了|買單|\bpaid\b|\bspent\b|\bby card\b|カードで|現金で|카드로|현금으로|con tarjeta|en efectivo|\bpague\b|\bgaste\b/g;
  const NUMS = /\d+(?:\.\d+)?\s*(?:萬|千|k(?![a-z]))?(?!\s*(?:個|件|杯|人|天|點|號|歲|次|份|包|罐|瓶|隻|雙|盒|張|月|年|週|日(?!圓|幣|元)|分鐘|小時|公里|公斤|%|折|樓|吋|\d|[./:]\d))/g;
  function story(raw) {
    const src = raw.replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/7\s?-\s?1{2}(?!\d)/g, '7-ELEVEN'), t0 = Brain.nx(src).toLowerCase(), t = t0.length === src.length ? t0.replace(/7-eleven/g, 'x-eleven') : ''; if (!t || t.length > 260 || QUERY.test(t) || TANGLED.test(t) || CARE.test(t)) return null;
    const segs = []; let i = 0; const cut = (a, b) => { // 一段裡有好幾個金額，就在每個金額後面切開
      const s = t.slice(a, b), N = [...s.matchAll(NUMS)]; if (!s.trim()) return; if (N.length < 2) { const F = N.length && s.slice(N[0].index + N[0][0].length).match(/^\s*(?:元|塊錢?|円|원)?\s*(.+)$/); if (F && FEEL.test(F[1].trim())) return segs.push({ s: src.slice(a, b - F[1].length).trim(), t: t.slice(a, b - F[1].length).trim(), n: 1 }); const T = N.length && s.match(/\s+(?:早上|上午|中午|下午|傍晚|晚上|今晚|morning|evening|tonight|昼|夜|晩|점심에|저녁에)\s*$/), z = T ? a + T.index : b; segs.push({ s: src.slice(a, z).trim(), t: t.slice(a, z).trim(), n: N.length }); if (T) segs.push({ s: src.slice(z, b).trim(), t: T[0].trim(), n: 0 }); return; } let p = 0;
      for (const m of N) { let e = m.index + m[0].length; const u = s.slice(e).match(/^\s*(?:元|塊錢?|日圓|円|圓|원|엔|euros?\b|dollars?\b|usd\b|yen\b|€|\$)/); if (u) e += u[0].length; if (/^\s*的/.test(s.slice(e))) return segs.push({ bad: 1 }); segs.push({ s: src.slice(a + p, a + e).trim(), t: s.slice(p, e).trim(), n: 1, tight: 1 }); p = e; } if (s.slice(p).trim()) segs.push({ s: src.slice(a + p, b).trim(), t: s.slice(p).trim(), n: 0, tail: 1 }); };
    for (const m of t.matchAll(SEP)) { cut(i, m.index); i = m.index + m[0].length; } cut(i, t.length); if (segs.length < 2 || segs.length > 24 || segs.some(q => q.bad)) return null;
    const pay = segs.filter(q => q.n), out = []; if (!pay.length) return null; let lead = '', ctx = null, date = null, sum = null; const see = (o, D) => D ? D.date : /昨|前天|今天|今早|yesterday|today|tonight|last night|昨日|今日|어제|오늘|그저께|ayer|hoy|anoche/i.test(Brain.nx(o.raw).toLowerCase()) ? o.date : null;
    for (const q of segs) {
      if (!q.n) { const x = q.t.replace(/[\s~～]+/g, ' ').trim(); if (FEEL.test(x) || q.tail && size(x) < 4 || !x) continue; if (out.length && q === segs.at(-1)) { if (size(x) > 5) return null; continue; } const D = Brain.dateIn(q.s), o = parse(D ? D.rest : q.s); date = see(o, D) || date; if (o.item !== 'other' && o.item !== 'shop' && o.cat !== 'income') ctx = o; lead = [lead, q.s].filter(Boolean).join(' '); continue; }
      const one = s => { const D = Brain.dateIn(s), o = parse(D ? D.rest : s); return o.intent === 'log' && o.amt > 0 ? { o, d: see({ ...o, raw: s }, D) } : null; }, known = o => o.item !== 'other' && o.item !== 'shop'; let r = one(q.s); if (!r) return null; let o = r.o;
      if (TOTAL.test(q.t) && !known(o) && pay.length > 1) { sum = o.amt; continue; }
      if (lead && !known(o)) { const w = one(lead + ' ' + q.s); if (w && known(w.o)) { ctx = w.o; o = w.o; r.d ||= w.d; if (pay.length > 1) { const b = parse(q.s).note.replace(FILL, ' ').trim(); o = { ...o, note: /^[一二兩三四五\d]?[個件杯份張雙票本瓶盒]?$/.test(Brain.nx(b)) ? '' : b || w.o.note.replace(q.s, '').trim() }; } } else if (pay.length === 1 && w) o = w.o; } else if (lead && pay.length === 1) { const w = one(lead + ' ' + q.s); if (w) o = w.o; }
      else if (!known(o) && ctx) o = { ...o, cat: ctx.cat, item: ctx.item, note: /^[一二兩三四五\d]?[個件杯份張雙票本瓶盒]?$/.test(Brain.nx(o.note)) ? '' : o.note };
      if (!known(o) && !(o.note || '').trim() || q.tight && o.item === 'other') return null; date = r.d || date; out.push({ ...o, note: (o.note || '').replace(/x-eleven/gi, '7-ELEVEN').replace(/\s*(?:\bin total|\btotal|\ben total|合計|全部で|총)\s*$/i, '').trim().replace(/^(?:早上|上午|中午|下午|傍晚|晚上|今晚)\s*(?=[\u4e00-\u9fff]{2})/, '').replace(/^[買\u4e70喝]了?(?=[\u4e00-\u9fff]{2})/, ''), date: date || o.date, day: date ? dayName(date) : o.day }); lead = '';
    }
    if (lead && out.length > 0 && size(lead) > 5) return null; if (sum !== null && Math.abs(out.reduce((a, o) => a + o.amt, 0) - sum) > .01) return null; return out.length ? out : null;
  }
  /* ---------- 記住以前怎麼分 ---------- */
  // 使用者（或 AI 整理後按過確認）把「路易莎」放在咖啡，下次講到就直接放咖啡
  const bare = s => low(String(s || '')).replace(/[\s\p{P}]/gu, ''), dull = x => x.item === x.cat || !x.item || x.item === 'other'; let memo = null;
  function known(o) {
    const T = Store.s.tx; if (memo?.T !== T || memo.n !== T.length || memo.z !== T.at(-1)?.id) { const M = new Map(); for (const x of T.slice(-3000)) { const k = !x.sub && !x.debt && x.note && x.note !== ITEMS[x.item]?.n && bare(x.note); if (k && k.length >= (CJ(k) ? 2 : 3) && !/^\d+$/.test(k)) M.set(k, x); } memo = { T, n: T.length, z: T.at(-1)?.id, M }; }
    const n = bare(o.note), ok = x => x && Object.hasOwn(ITEMS, x.item || '') && !dull(x) && ITEMS[x.item].cat === x.cat && x.cat !== 'sub' && x.cat !== 'debt'; if (!n) return null; const e = memo.M.get(n); if (ok(e) && (e.amt > 0) === (o.cat === 'income')) return e.item; if (!(o.item === 'other' || o.item === o.cat && ['shop', 'food', 'fun'].includes(o.cat))) return null;
    let b = null, l = 0; for (const [k, x] of memo.M) if (k.length > l && ok(x) && x.amt < 0 && n.includes(k)) { b = x; l = k.length; } return b?.item || null;
  }
  // 句子裡還有多少沒聽懂的字：長句子剩太多就不要自己硬答
  const rest = raw => { const L = Brain.A(raw); let t = low(Brain.when(raw).rest); for (const [, re] of L.kind) t = t.replace(new RegExp(re.source, 'gi'), ' '); t = t.replace(new RegExp(MULL.source, 'g'), ' ').replace(new RegExp(NOT.source, 'g'), ' ').replace(new RegExp(L.stop.source, 'gi'), ' '); const T = Brain.topics(raw).T; if (T) t = t.replaceAll(low(Brain.label(T)), ' '); return size(t.replace(/[\p{P}\d]/gu, ' ').replace(/\s+/g, ' ').trim()); };
  const careSay = async () => { Mascot.setFace('love', 4000); await bot($t`聽起來你現在很不好過。先找一個信任的人說說話，好嗎？如果覺得自己有危險，請馬上打當地的緊急電話，會有人陪你。`); chips([]); };
  return { quick, judge, verdict, doubt, doubtSay, each, eachSay, borrow, borrowSay, story, known, rest, careSay, less: raw => /辦法|怎麼|どうすれば|방법|어떻게|\bhow (?:can|do|should|could)\b|\bcomo (?:puedo|gast|ahorr|hago)/.test(low(raw)), care: raw => CARE.test(low(raw)), tangled: raw => TANGLED.test(low(raw)) && size(low(raw)) > 5, way: raw => WAY.test(low(raw)), HOW, CHAT, size };
})();
// 手機自己答的，後面留一個「問 AI」：想聽多一點的時候再花一次
function moreAI(raw) { if (!AI.on) return; const b = el('button', 'chip', ''); b.type = 'button'; b.textContent = $t`問 AI`; b.onclick = () => { say(b.textContent); chips([]); queue = queue.then(async () => { AI.hear(raw); if (!await aiTalk(raw)) await bot($t`AI 這次沒有答案，先看我算的就好。`); }).catch(console.error); }; $('#chips').append(b); endSoon(); }
