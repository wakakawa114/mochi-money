#!/bin/sh
# 所有不用瀏覽器的測試，同時跑：sh tools/test/all.sh
cd "$(dirname "$0")/../.."; T=$(mktemp -d); F=0
node --expose-internals tools/i18n/build.js || exit 1
r(){ n=$1; shift; ( "$@" >"$T/$n" 2>&1 || echo "[$n] 沒過" >>"$T/fail" ) & }
r test node tools/i18n/test.js; r art node tools/test/art.js; r share node tools/test/share.js; r ask node tools/i18n/ask.js; r debt node tools/test/debt.js; r income node tools/test/income.js; r fixed node tools/test/fixed.js; r income-chat node tools/test/income-chat.js; r stats node tools/test/stats.js; r period node tools/test/period.js; r fx node tools/test/fx.js; r commute node tools/test/commute.js; r wallet node tools/test/wallet.js; r aside node tools/test/aside.js; r game node tools/test/game.js; r css node tools/test/css.js; r names node tools/test/names.js; r money node tools/test/money.js; r conv node tools/test/conv.js; r receipt node tools/test/receipt.js; r wallet-chat node tools/test/wallet-chat.js
for l in zh-Hant zh-Hans en ja ko es; do r "ai-chat-$l" node tools/test/ai-chat.js $l; r "wit-$l" node tools/test/wit.js $l; r "morn-$l" node tools/test/morn.js $l; r "debt-chat-$l" node tools/test/debt-chat.js $l; r "mine-$l" node tools/test/mine.js $l; r "items-$l" node tools/test/items.js $l; done; wait
for f in "$T"/*; do grep -v "^    at" "$f" | grep -v "^ok" | tail -12; done; [ -f "$T/fail" ] && F=1 || echo 全部通過; rm -r "$T"; exit $F
