# 麻糬記帳

有 3D 吉祥物的記帳網頁 App。純 HTML / JavaScript，沒有建置步驟，也沒有後端。

帳目只存在使用者自己的瀏覽器（localStorage），不會上傳。匯率從 open.er-api.com 下載（Rates By Exchange Rate API），連不上時用內建值。

訂閱目錄在 `catalog.js`，價格是 2026-12 查到的台灣公開價，只當預填值。

iPhone：用 Safari 打開 → 分享 → 加入主畫面。

記帳項目在 `art.js`。手繪圖示、天空和蠟筆紋理的原稿在 `tools/`，改完執行 `tools/build.sh` 重新產生 webp；新增項目時，`art.js` 的 `SHEET` 順序要跟 `tools/draw.html` 一致。
