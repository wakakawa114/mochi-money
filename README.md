# 麻糬記帳

日出插畫風的記帳與財務分析網頁 App，有一隻叫麻糬的吉祥物。純 HTML / JavaScript，沒有建置步驟，也沒有後端。

帳目只存在使用者自己的瀏覽器（localStorage），不會上傳。匯率從 open.er-api.com 下載（Rates By Exchange Rate API），連不上時用內建值。

訂閱目錄在 `catalog.js`，價格是 2026-12 查到的台灣公開價，只當預填值。

iPhone：用 Safari 打開 → 分享 → 加入主畫面。

記帳項目在 `art.js`。圖示、訂閱服務圖、四種天空和顆粒紋理的原稿在 `tools/`（訂閱圖是自己畫的示意圖，商標屬於各公司），改完執行 `tools/build.sh` 重新產生 webp；新增項目時，`art.js` 的 `SHEET` 順序要跟 `tools/draw.html` 一致；新增訂閱服務時要在 `tools/subs.html` 補圖。

首頁天空跟著手機時間換（清晨 5–8、白天 8–16、黃昏 16–19、夜晚），在 `sky.js`；頂端顏色要和 `tools/sky.html` 一致。

統計與財務分析在 `stats.js`，上半是純計算（包含某個月的訂閱扣款 `Stat.charges`，訂閱月曆用；今天能花多少 `Stat.plan`、未來 30 天 `Stat.coming`、跟平常比 `Stat.diff`、省錢試算 `Stat.cuts`、單項上限 `Stat.caps`）。分析頁分「重點」和「收支圖表」（`statView`），圖表是 `monthCharts` 和 `yearCharts`。想存的錢和上限存在 `goal`、`caps`。
