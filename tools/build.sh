#!/bin/sh
# 重畫後執行：用 Chrome 把原稿存成上一層的 art、subs、grain、looks、yard、sky-*.webp（需要 brew install webp）
cd "$(dirname "$0")"
T=$(mktemp -d); C='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
shot() { "$C" --headless=new --hide-scrollbars --user-data-dir="$T/$1" --default-background-color=00000000 --window-size=$2 --screenshot="$T/$1.png" "file://$PWD/$3" 2>/dev/null; cwebp -quiet -q $4 -alpha_q 80 -m 6 "$T/$1.png" -o ../$1.webp; }
shot art 2520,1008 draw.html 80 & shot subs 1512,1176 subs.html 80 & shot grain 256,256 grain.html 60 & wait
shot looks 1344,2016 looks.html 82 & shot yard 2112,1056 yard.html 82 & shot yard-lit 1056,528 yard.html#lit 55 & shot set 1344,504 set.html 82 & wait
for k in dawn day dusk night; do shot sky-$k 900,1500 sky.html#$k 74 & done; wait
[ -n "$KEEP" ] && cp "$T"/*.png "$KEEP"; rm -rf "$T"; ls -l ../*.webp
