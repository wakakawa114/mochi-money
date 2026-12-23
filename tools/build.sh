#!/bin/sh
# 重畫後執行：用 Chrome 把原稿存成 ../art.webp、../subs.webp、../sky.webp、../wash.webp（需要 brew install webp）
cd "$(dirname "$0")"
T=$(mktemp -d); C='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
shot() { "$C" --headless=new --user-data-dir="$T/$1" --default-background-color=00000000 --window-size=$2 --screenshot="$T/$1.png" "file://$PWD/$3.html" 2>/dev/null; cwebp -quiet -q $4 -alpha_q 80 -m 6 "$T/$1.png" -o ../$1.webp; }
shot art 2520,2184 draw 74 & shot sky 900,1500 sky 62 & shot subs 1512,1176 subs 78 & shot wash 256,256 wash 60 & wait
[ -n "$KEEP" ] && cp "$T"/*.png "$KEEP"; rm -rf "$T"; ls -l ../*.webp
