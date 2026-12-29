#!/bin/sh
# 用法：./deploy.sh "這次改了什麼"
set -e
cd "$(dirname "$0")"
node --expose-internals tools/i18n/build.js
for f in *.js; do node --check "$f"; done
node tools/test/css.js; node tools/test/art.js; node tools/test/names.js
# 所有檔案共用同一個範圍，合在一起再檢查一次，抓重複的名稱
T=$(mktemp -d); cat i18n.js sky.js fx.js currency.js catalog.js art.js debt.js looks.js game.js store.js stats.js brain.js wit.js debtui.js incui.js itemui.js lendui.js walui.js calui.js easy.js gameui.js mascot.js share.js receipt.js cloud.js ai.js doodle.js morn.js app.js rcui.js voice.js intro.js > "$T/all.js"; node --check "$T/all.js"; rm -r "$T"
# 圖檔網址帶版本號，自動換新版時才不會用到記憶體裡的舊圖
A=$(cat *.webp | shasum | cut -c1-6)
sed -i '' "s/\.webp?v=[0-9a-z]*/.webp?v=$A/g" style.css stats.js index.html
V=$(sed 's/mochi-v[0-9a-f]*//' sw.js | cat - index.html style.css i18n.js lang-*.js sky.js fx.js currency.js catalog.js art.js debt.js looks.js game.js store.js stats.js brain.js wit.js debtui.js incui.js itemui.js lendui.js walui.js calui.js easy.js gameui.js mascot.js share.js receipt.js cloud.js ai.js doodle.js morn.js app.js rcui.js voice.js intro.js *.webp manifest.webmanifest | shasum | cut -c1-8)
sed -i '' "s/const C = 'mochi-v[^']*'/const C = 'mochi-v$V'/" sw.js
git add -A
git commit -qm "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git push -q
echo "pushed $V"
