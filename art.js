// 記帳項目與圖示。每個項目屬於一個類別（CATS），圖示是手繪的，原稿在 tools/draw.html，畫好存成 art.webp。
const CATS = {
  food:{n:'餐飲',c:'#ff985d',m:'hop',k:/早餐|午餐|晚餐|宵夜|餐|飯|麵|吃|咖啡|飲料|奶茶|便當|火鍋|零食|水果|超商|全聯|菜/},
  move:{n:'交通',c:'#8982ec',m:'drive',k:/捷運|公車|計程車|uber|高鐵|台鐵|火車|加油|充電(?!器|線|寶)|停車|油錢|過路費|etc(?![a-z])|修車|車.*保養|換機油|洗車|機票|悠遊|騎/i},
  shop:{n:'購物',c:'#ff8bb6',m:'swing',k:/買|衣|鞋|褲|包包|(?<!搬)運費|快遞|郵資|郵寄|寄件|寄.{0,4}包裹|包裹|宅配(?:費|便(?!當))?(?![\u4e00-\u9fff])|店到店|蝦皮|momo|網購|3c|手機|耳機|充電[器線]|行動電源|化妝|保養品/i},
  home:{n:'居家',c:'#37bba2',m:'hop',k:/房租|水費|電費|水電|瓦斯|網路|電話費|家具|清潔|日用|衛生紙|管理費/},
  fun:{n:'娛樂',c:'#e8aa47',m:'wiggle',k:/電影|遊戲|ktv|唱歌|展覽|門票|旅|書|演唱會|酒|聚會/i},
  health:{n:'健康',c:'#57a8ee',m:'beat',k:/看醫生|診所|藥|牙|掛號|健身|保健|醫/},
  sub:{n:'訂閱',c:'#ff715f',m:'flip',k:/訂閱|會員|月費/},
  debt:{n:'還款',c:'#c08a5a',m:'hop',k:/[房車學信]貸|貸款|分期|還款|卡費/},
  other:{n:'其他',c:'#a9a5b8',m:'hop',k:/$^/},
  income:{n:'收入',c:'#1f9e8f',m:'flip',k:/薪水|薪資|收入|獎金|獎學金|中獎|紅包|退款|退(?:回|還|了)*運費|運費.{0,2}退(?!貨)|退稅|利息|股利|股息|配息|入帳|接案|稿費|兼職|打工|零用錢|補助|津貼|賣掉|賣東西|二手|加班費|年終(?!聚|餐|尾牙)|抽成|佣金|營業額|收租|投資獲利|賣股票|退休金|(?<!國民)年金|理賠|報帳|報銷|回饋|(?:爸|媽|家人|爺爺|奶奶|阿公|阿嬤)給/},
};
// 項目：[類別, 名稱, 認字規則, 收入圖表用的顏色]
const ITEMS = {
  breakfast:['food','早餐',/早餐|早午餐|蛋餅|吐司/], lunch:['food','午餐',/午餐|便當|飯/], dinner:['food','晚餐',/晚餐|宵夜|火鍋|麵|燒肉/], coffee:['food','咖啡',/咖啡|拿鐵/], drink:['food','飲料',/飲料|奶茶|手搖|果汁/], snack:['food','點心',/點心|零食|蛋糕|甜點|甜甜圈|冰/], grocery:['food','買菜',/菜|全聯|水果|超市/], food:['food','其他餐飲'],
  metro:['move','捷運',/捷運|悠遊/], bus:['move','公車',/公車|客運/], taxi:['move','計程車',/計程車|小黃|uber/i], gas:['move','加油',/加油|油錢/], charge:['move','充電',/充電/], park:['move','停車',/停車/], toll:['move','過路費',/過路費|etc(?![a-z])/i], rail:['move','高鐵火車',/高鐵|台鐵|火車/], plane:['move','機票',/機票|飛機/], move:['move','其他交通'],
  clothes:['shop','衣服',/衣|褲|裙/], shoes:['shop','鞋子',/鞋/], ship:['shop','運費',/(?<!搬)運費|快遞|郵資|郵寄|寄件|寄.{0,4}包裹|包裹|宅配(?:費|便(?!當))?(?![\u4e00-\u9fff])|店到店/], parcel:['shop','網購',/網購|蝦皮|momo/i], gadget:['shop','3C',/3c|手機|耳機|電腦|充電[器線]|行動電源/i], beauty:['shop','美妝',/化妝|保養|美妝/], shop:['shop','其他購物'],
  rent:['home','房租',/房租|管理費/], water:['home','水費',/水費/], power:['home','電費',/電費|水電/], stove:['home','瓦斯',/瓦斯/], net:['home','網路',/網路/], phone:['home','電話費',/電話/], daily:['home','日用品',/日用|衛生紙|清潔/], sofa:['home','家具',/沙發|家具/], home:['home','其他居家'],
  movie:['fun','電影',/電影/], game:['fun','遊戲',/遊戲|桌遊/], sing:['fun','唱歌',/唱歌|ktv|演唱會/i], travel:['fun','旅行',/旅/], book:['fun','書',/書/], ticket:['fun','展覽門票',/展|門票/], party:['fun','聚會',/聚|酒/], fun:['fun','其他娛樂'],
  doctor:['health','看醫生',/醫|診所|掛號/], pill:['health','藥品',/藥|保健/], tooth:['health','看牙',/牙/], gym:['health','健身',/健身|運動/], health:['health','其他健康'],
  sub:['sub','訂閱',/訂閱/], debt:['debt','還款',/[房車學信]貸|貸款|分期|還款|卡費/],
  gift:['other','送禮',/禮物|送禮/], hongout:['other','包紅包',/包.*紅包|給.*紅包|紅包給|禮金/], pet:['other','寵物',/寵物|貓|狗/], school:['other','學費',/學費|補習|課/], insure:['other','保險',/保險|保費/], tax:['other','稅金',/稅|罰單/], hair:['other','剪髮',/剪髮|剪頭髮|染髮|美髮/], other:['other','其他'],
  salary:['income','薪水',/薪/,'#1f9e8f'], overtime:['income','加班費',/加班/,'#6f69d8'], yearend:['income','年終獎金',/年終/,'#f0785a'], commission:['income','業績抽成',/抽成|佣金|業績/,'#3f8fd6'], bonus:['income','獎金',/獎金/,'#e8aa47'], side:['income','兼職接案',/接案|稿費|兼職|打工/,'#8982ec'], business:['income','生意收入',/生意|營業/,'#e0776b'],
  invest:['income','股利利息',/利息|股利|股息|配息/,'#57a8ee'], gain:['income','投資獲利',/投資|股票|基金/,'#46b37c'], rentin:['income','房租收入',/房租|租金|收租/,'#5f9ec9'],
  refund:['income','退款',/退款|退費|退貨|退(?:回|還|了)*運費|運費.{0,2}退(?!貨)/,'#a9a5b8'], taxback:['income','退稅',/退稅/,'#7cc49a'], cashback:['income','現金回饋',/回饋/,'#a58be0'], reimburse:['income','公司報帳',/報帳|報銷|代墊/,'#c08a5a'], claim:['income','保險理賠',/理賠/,'#35a89a'],
  hong:['income','紅包',/紅包/,'#ff715f'], family:['income','家人給的',/爸|媽|家人|孝親/,'#f2a07b'], pocket:['income','零用錢',/零用/,'#c99a6b'], subsidy:['income','補助',/補助|津貼/,'#ff8bb6'], scholar:['income','獎學金',/獎學金/,'#6aa5e8'], pension:['income','退休金',/退休|年金/,'#b08968'], lottery:['income','中獎',/中獎|彩券|樂透|發票/,'#f3b93f'], sell:['income','賣東西',/賣|二手/,'#ff985d'], income:['income','其他收入',undefined,'#7fb8c9'],
};
// 收入分組，記帳時的分頁
const INCOME = { work: ['工作', 'salary overtime yearend commission bonus side business'], money: ['理財', 'invest gain rentin'], back: ['領回', 'refund taxback cashback reimburse claim'], more: ['其他', 'hong family pocket subsidy scholar pension lottery sell income'] };
for (const k in INCOME) INCOME[k] = { n: tr(INCOME[k][0]), k: INCOME[k][1].split(' ') };
// 其他語言的認字規則在 lang-*.js；日文漢字意思不同，不和中文混用
const alt = (zh, s) => { const L = [LANG === 'ja' ? '' : zh?.source, s].filter(Boolean); return L.length ? new RegExp(L.join('|'), 'i') : undefined; };
if (LEX?.items) for (const k in CATS) CATS[k].k = alt(CATS[k].k, [...Object.keys(ITEMS).filter(i => ITEMS[i][0] === k && k !== 'other').map(i => LEX.items[i]), LEX.cats?.[k]].filter(Boolean).join('|')) || /$^/;
for (const k in CATS) { const n = CATS[k].n; CATS[k].n = tr(n); CATS[k].s = DICT?.[n + '@@短'] || CATS[k].n; } // s：圖表下面放得下的短名
const ZH_RE = Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v[2]]));
for (const k in ITEMS) { const [cat, n, re, c] = ITEMS[k]; ITEMS[k] = { k, cat, n: tr(n), zh: n, re: LEX?.items ? alt(re, LEX.items[k]) : re, c: c || CATS[cat].c, m: k === 'plane' ? 'fly' : k === 'hong' || k === 'hongout' ? 'swing' : CATS[cat].m }; }
const norm = s => LEX?.norm ? LEX.norm(s) : s; // 換成規則認得的寫法，長度不變
const matchItem = (text, cat) => (q => Object.values(ITEMS).find(i => i.cat === cat && i.re?.test(q))?.k)(norm(text));
const ZH_ITEM = (text, cat) => Object.keys(ZH_RE).find(k => ITEMS[k].cat === cat && ZH_RE[k]?.test(text)); // 中文原文的規則，換語言時用
// 舊的帳沒有存項目，就從備註認出來
const itemOf = x => Object.hasOwn(ITEMS, x.item || '') && ITEMS[x.item].cat === x.cat ? ITEMS[x.item] : ITEMS[matchItem(x.note || '', x.cat) || x.cat];

// art.webp：每列 15 格；順序要和 tools/draw.html 一樣
const SHEET = 'food breakfast lunch dinner coffee drink snack grocery metro bus taxi move gas park rail plane shop clothes shoes parcel gadget beauty home rent water power stove net phone daily sofa fun movie game sing travel book ticket party health doctor pill tooth gym sub other gift hongout hong pet school insure tax hair salary bonus side invest refund sell subsidy pocket pay split income overtime yearend commission business gain rentin pension family scholar lottery cashback taxback claim reimburse charge toll ship'.split(' ');
// 後來加的圖，直接用線條畫，顏色和顆粒跟 art.webp 一樣
const SVGA = {
  debt: '<circle cx="42" cy="21" r="10.500" fill="#ffb648"/><circle cx="42" cy="21" r="10.500" fill="url(#grain)"/><path d="M27 13v13" stroke="#2d3860" stroke-width="2" stroke-linecap="round"/><path d="M27 12l12 4.500-12 4.500z" fill="#f0653f"/><path d="M4 50C12 44 19 27 27 25c7 1 12 18 29 25-1 3-3 4-6 4H10c-3 0-5-1-6-4z" fill="#8982ec"/><path d="M15 51c8-1 20-3 20-7s-12-3-11-8c.500-3 4-4 4-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M4 50C12 44 19 27 27 25c7 1 12 18 29 25-1 3-3 4-6 4H10c-3 0-5-1-6-4z" fill="url(#grain)"/>',
  card: '<g transform="rotate(-7 30 30)"><rect x="9" y="12" width="42" height="29" rx="5.500" fill="#8fcbd0" transform="rotate(9 30 26)"/><rect x="7" y="17" width="46" height="31" rx="6" fill="#8982ec"/><rect x="7" y="23" width="46" height="6.500" fill="#2d3860"/><rect x="12.500" y="36" width="10" height="7" rx="2" fill="#ffd37a"/><circle cx="43" cy="40" r="4.500" fill="#ffb648"/><rect x="7" y="17" width="46" height="31" rx="6" fill="url(#grain)"/></g>',
  wcash: '<g transform="rotate(-8 30 30)"><rect x="6" y="14" width="46" height="27" rx="4.5" fill="#37bba2"/><rect x="10" y="18" width="38" height="19" rx="2.5" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/><circle cx="29" cy="27.5" r="6" fill="#ffd37a"/><rect x="6" y="14" width="46" height="27" rx="4.5" fill="url(#grain)"/></g><circle cx="42" cy="42" r="10" fill="#ffb648"/><path d="M42 37v10M38.500 39.500h5.500a2.300 2.300 0 0 1 0 4.700h-4.500" fill="none" stroke="#2d3860" stroke-width="2" stroke-linecap="round"/><circle cx="42" cy="42" r="10" fill="url(#grain)"/>',
  wpass: '<g transform="rotate(-7 30 30)"><rect x="7" y="13" width="46" height="33" rx="6" fill="#57a8ee"/><path d="M7 37c9-8 17 3 27-4 7-5 12-3 19-1v8a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" fill="#2d3860"/><rect x="14" y="19" width="19" height="12" rx="3.5" fill="#fff"/><path d="M14 25h19M23.500 19v6" stroke="#57a8ee" stroke-width="1.800"/><circle cx="18.500" cy="31.500" r="2.300" fill="#ffb648"/><circle cx="28.500" cy="31.500" r="2.300" fill="#ffb648"/><path d="M40 20a7 7 0 0 1 0 9M43.500 17.500a11 11 0 0 1 0 14" fill="none" stroke="#ffd37a" stroke-width="2.200" stroke-linecap="round"/><rect x="7" y="13" width="46" height="33" rx="6" fill="url(#grain)"/></g>',
  wbank: '<path d="M30 8L53 21v5H7v-5z" fill="#8982ec"/><circle cx="30" cy="18.500" r="3.500" fill="#ffd37a"/><path d="M12 28h7v15h-7zM26.500 28h7v15h-7zM41 28h7v15h-7z" fill="#ffb648"/><rect x="7" y="43" width="46" height="8" rx="2.500" fill="#2d3860"/><path d="M30 8L53 21v5H7v-5zM12 28h7v15h-7zM26.500 28h7v15h-7zM41 28h7v15h-7zM7 43h46v8H7z" fill="url(#grain)"/>',
  wepay: '<rect x="17" y="6" width="27" height="48" rx="6" fill="#2d3860"/><rect x="20" y="11" width="21" height="36" rx="2.500" fill="#ffe3ee"/><path d="M23.500 28l5 5.500 9-10" fill="none" stroke="#f0653f" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="46" cy="16" r="8" fill="#ffb648"/><circle cx="46" cy="16" r="3.500" fill="#ffd37a"/><rect x="17" y="6" width="27" height="48" rx="6" fill="url(#grain)"/>',
  xfer: '<path d="M11 22c4-9 14-14 25-11l-1-5 14 9-12 10-1-6c-7-2-14 0-18 6z" fill="#8982ec"/><path d="M49 38c-4 9-14 14-25 11l1 5-14-9 12-10 1 6c7 2 14 0 18-6z" fill="#37bba2"/><circle cx="30" cy="30" r="8" fill="#ffb648"/><circle cx="30" cy="30" r="3.500" fill="#ffd37a"/><path d="M11 22c4-9 14-14 25-11l-1-5 14 9-12 10-1-6c-7-2-14 0-18 6zM49 38c-4 9-14 14-25 11l1 5-14-9 12-10 1 6c7 2 14 0 18-6z" fill="url(#grain)"/>',
  cal: '<rect x="8" y="12" width="42" height="40" rx="6" fill="#fff"/><path d="M8 24v-6a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v6z" fill="#f0653f"/><path d="M19 7v9M39 7v9" stroke="#2d3860" stroke-width="3" stroke-linecap="round"/><g fill="#8fcbd0"><rect x="14" y="29" width="7" height="6" rx="1.500"/><rect x="25" y="29" width="7" height="6" rx="1.500"/><rect x="14" y="39" width="7" height="6" rx="1.500"/></g><path d="M41 30c-5 0-8 3.500-8 8v5l-3 4h22l-3-4v-5c0-4.500-3-8-8-8z" fill="#ffb648"/><path d="M37.500 49.500a3.500 3.500 0 0 0 7 0z" fill="#2d3860"/><rect x="8" y="12" width="42" height="40" rx="6" fill="url(#grain)"/>',
};
const art = k => { if (SVGA[k]) return `<svg class="art" viewBox="0 0 60 60" aria-hidden="true">${SVGA[k]}</svg>`; const n = SHEET.indexOf(k); return `<i class="art" style="--x:${n % 15 / 14 * 100}%;--y:${Math.floor(n / 15) / 5 * 100}%" aria-hidden="true"></i>`; };
const tile = (k, cls = '') => `<span class="tile ${cls}" style="--k:${ITEMS[k].c}">${art(k)}</span>`;
