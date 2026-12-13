#!/usr/bin/env bash
# Plays every chapter to its end with tools/autoplay.js while tools/posesample.js samples every
# wooden person's skin, two chapters at a time. Writes <outDir>/chN.log (the autoplay log, with
# any crash, then the samples). Then:
#   python3 -I tools/people/jointaudit.py <outDir>/ch*.log
# Usage: tools/playall.sh <outDir> [port] [chapters...]
set -u
OUT=${1:?outDir}
PORT=${2:-5173}
shift 2 2>/dev/null || shift $#
CH="${*:-1 2 3 4 5 6 7 8}"
mkdir -p "$OUT"
run() {
    local n=$1 opts=""
    [ "$n" = 4 ] && opts="{steer:['KeyD','KeyS']}"
    node tools/screenshot.mjs "http://localhost:$PORT/?skipMenu=1&manualTime=1&chapter=$n" "$OUT/shots" \
        "t3|eval:import('/tools/posesample.js').then(m=>m.start())|eval:import('/tools/autoplay.js').then(m=>m.autoplay($opts))|eval:import('/tools/posesample.js').then(m=>m.dump())" \
        2>&1 | grep -v 'WebGL\|GL Driver' > "$OUT/ch$n.log"
}
i=0
for n in $CH; do
    run "$n" &
    i=$((i + 1))
    if (( i % 2 == 0 )); then wait; fi
done
wait
for n in $CH; do echo "== chapter $n"; grep -v '^POSES \|^RESTS \|^\[warning\]' "$OUT/ch$n.log"; done
