#!/bin/sh
# 重畫後執行：用 Chrome 把原稿存成上一層的 art、subs、grain、looks、yard、sky-*、hl-*（卡片風景）、cc、cg、cgw、dry.webp（需要 brew install webp）
cd "$(dirname "$0")"
T=$(mktemp -d); C='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
shot() { "$C" --headless=new --hide-scrollbars --user-data-dir="$T/$1" --default-background-color=00000000 --force-device-scale-factor=${5:-1} --window-size=$2 --screenshot="$T/$1.png" "file://$PWD/$3" 2>/dev/null; cwebp -quiet ${5:+-sharp_yuv} -q $4 -alpha_q 80 -m 6 "$T/$1.png" -o ../$1.webp; }
shot art 2520,1176 draw.html 80 & shot subs 1512,2352 subs.html 74 & shot grain 256,256 grain.html 60 & wait
# 上架版的訂閱圖示（subs-store.js）：不模仿商標，放到 App 那邊，網頁版不用
A=../../mochi-money-ios/store; if [ -d "$A" ]; then shot subs-store 1512,2352 subs.html#store 74; mv ../subs-store.webp "$A/subs.webp"; fi
shot looks 1344,2016 looks.html 82 & shot yard 2112,1056 yard.html 82 & shot yard-lit 1056,528 yard.html#lit 55 & shot set 1344,672 set.html 82 & wait
for k in dawn day dusk night; do shot sky-$k 900,1500 sky.html#$k 82 2 & shot sky-$k-w 2400,1500 sky.html#$k-w 82 2 & done; wait
for k in dawn day dusk night; do shot hl-$k 960,1809 scene.html#$k 70 & done; wait
shot cc 960,1614 scene.html#cc 66 & shot cg 256,256 scene.html#cg 40 & shot cgw 256,256 scene.html#cgw 40 & shot dry 384,384 scene.html#dry 50 & wait
[ -n "$KEEP" ] && cp "$T"/*.png "$KEEP"; rm -rf "$T"; ls -l ../*.webp
