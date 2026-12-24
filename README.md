# 麻糬記帳

日出插畫風的記帳與財務分析網頁 App，有一隻叫麻糬的吉祥物。純 HTML / JavaScript，沒有建置步驟，也沒有後端。

帳目只存在使用者自己的瀏覽器（localStorage），不會上傳。匯率從 open.er-api.com 下載（Rates By Exchange Rate API），連不上時用內建值。

訂閱目錄在 `catalog.js`，價格是 2026-12 查到的台灣公開價，只當預填值。

iPhone：用 Safari 打開 → 分享 → 加入主畫面。

記帳項目在 `art.js`。圖示、訂閱服務圖、四種天空和顆粒紋理的原稿在 `tools/`（訂閱圖是自己畫的示意圖，商標屬於各公司），改完執行 `tools/build.sh` 重新產生 webp；新增項目時，`art.js` 的 `SHEET` 順序要跟 `tools/draw.html` 一致；新增訂閱服務時要在 `tools/subs.html` 補圖。

首頁天空跟著手機時間換（清晨 5–8、白天 8–16、黃昏 16–19、夜晚），在 `sky.js`；頂端顏色要和 `tools/sky.html` 一致。

統計與財務分析在 `stats.js`，上半是純計算（包含某個月的訂閱扣款 `Stat.charges`，訂閱月曆用；今天能花多少 `Stat.plan`、未來 30 天 `Stat.coming`、跟平常比 `Stat.diff`、省錢試算 `Stat.cuts`、單項上限 `Stat.caps`）。分析頁分「重點」和「收支圖表」（`statView`），圖表是 `monthCharts` 和 `yearCharts`。想存的錢和上限存在 `goal`、`caps`。

## 固定收入

- 記收入時選「每月／每季／每半年／每年」，或跟麻糬說「每月 5 號薪水 45000」。資料是 `store.js` 的 `incs`，`sync()` 到了日子記一筆（帳上帶 `inc`），錯過的日子下次打開會補齊；設定之前的日子不補。
- 畫面和聊天在 `incui.js`。收入的分組在 `art.js` 的 `INCOME`，新增收入項目時要放進其中一組。
- 「接下來 30 天」和「今天還能花」直接用固定收入的日子；沒設定的才從過去的紀錄猜。

## 要還的錢

- `debt.js` 只有計算，`debtui.js` 是畫面、首頁提醒、分析卡片和聊天。
- 貸款和分期存在 `debts`：本息平均攤還，最後一期收尾。到了扣款日自動記一筆「還款」（`tx.debt`），加入以前繳過的不補記。
- 信用卡：記帳時選卡（`tx.card`），刷的那天就算支出。繳卡費只把 `paidTo` 往後移，不會再記一筆，所以不會重複計算。
- 「可花用」會先扣掉這個月還沒扣的訂閱、貸款和分期，也已經扣掉刷卡還沒繳的錢。

## 聊天怎麼聽懂

`brain.js` 用規則拆句子（期間 + 項目 + 想知道什麼），直接拿手機裡的紀錄算答案，不連網、不是 AI 模型。
- 查帳：`Brain.look()` 拆句 → `solve()` 算答案和小圖。沒講的部分從上一句補（10 分鐘內）。
- 決定順序在 `think()`：算式 → 一次記多筆 → 改／刪一筆 → 存錢目標 → 查帳 → 原本的 `parse()`。`think()` 只看不改，可以單獨測。
- 每種語言的規則：中文是 `ZH_ASK`，其他在 `tools/i18n/lex-*.js` 的 `ask`。
- 測試：`node tools/i18n/ask.js [語言] [-v]`，句子和正確答案在 `ask-cases.js`。聽不懂某句話時，先把它加進去再改規則。

## 語言

支援繁體中文（原文）、简体中文、English、日本語、한국어、Español。在「設定 → 語言」切換，選擇存在 `localStorage` 的 `mochi-lang`。

- 程式裡直接寫繁體中文：句子用 `` $t`今天還能花 ${n}` ``，表格裡的字用 `tr('午餐')`。中文就是查翻譯用的鑰匙。
- 翻譯放在 `tools/i18n/text.txt`，一行一句：`繁中¦English¦日本語¦한국어¦Español`。`{0}` 是變數，`{0#day|days}` 是單複數，`@@短` 只用來區分同一個字的不同用法，不會顯示。簡體由系統自動轉換，用詞不同的寫在 `hans.json`。
- 聊天怎麼聽懂各語言：`tools/i18n/lex-*.js`。
- `lang-*.js` 是產生出來的，不要手改。改完執行 `node --expose-internals tools/i18n/build.js`（`deploy.sh` 也會跑），漏翻會直接報錯。
- 測聊天：`node tools/i18n/test.js`。
- 全部不用瀏覽器的測試：`sh tools/test/all.sh`。
- 記帳時自動填的名稱（午餐、薪水…）會跟著語言換，使用者自己打的字不會動。
