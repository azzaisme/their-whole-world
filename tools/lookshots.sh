#!/usr/bin/env bash
# Look-check frames for the whole game, the same frames every run, so before/after sheets compare
# like with like. Needs the dev server (npm run dev). Usage:
#   tools/lookshots.sh <outDir> [port] [only...]
# "only" picks some of: menu ch1 ch2 ch3 ch4 ch5 ch6 ch7 ch8. Runs two captures at a time.
# Then: python3 tools/contact.py <outDir> <sheet.jpg> makes the contact sheet.
set -u
OUT=${1:?outDir}
PORT=${2:-5173}
shift 2 2>/dev/null || shift $#
ONLY="$*"
U="http://localhost:$PORT/?manualTime=1"
AP="import('/tools/autoplay.js').then(m=>m.autoplay"
mkdir -p "$OUT"

run() { # name url steps
    case " ${ONLY:-$1} " in *" $1 "*) ;; *) return ;; esac
    node tools/screenshot.mjs "$2" "$OUT" "$3" 2>&1 | grep -v 'WebGL\|GL Driver' > "$OUT/$1.log"
}
mid() { # chapter, seconds of autoplay, extra autoplay options
    echo "t9|s:ch$1-start|eval:$AP({pauseAt:$2${3:-}}))|s:ch$1-mid"
}

jobs_=(
    "menu|$U|t3|s:menu|eval:document.getElementById('start').click()|t3|s:menu-out"
    "ch1|$U&skipMenu=1|t5|s:ch1-black|t2|s:ch1-flicker|t1|s:ch1-settle|t1|s:ch1-early|t2|s:ch1-grow|t4|s:ch1-revealed|eval:$AP({pauseAt:20}))|s:ch1-mid"
    "ch2|$U&skipMenu=1&chapter=2|$(mid 2 14)"
    "ch3|$U&skipMenu=1&chapter=3|$(mid 3 14)"
    "ch4|$U&skipMenu=1&chapter=4|t9|s:ch4-start|eval:$AP({steer:['KeyD','KeyS'],pauseAt:28}))|s:ch4-mid"
    "ch5|$U&skipMenu=1&chapter=5|$(mid 5 14)"
    "ch6|$U&skipMenu=1&chapter=6|$(mid 6 14)"
    "ch7|$U&skipMenu=1&chapter=7|$(mid 7 14)"
    "ch8|$U&skipMenu=1&chapter=8|t9|s:ch8-start|eval:$AP({pauseAt:20}))|s:ch8-mid|eval:$AP({resume:true,pauseAt:31}))|s:ch8-fade|eval:$AP({resume:true,pauseAt:34}))|s:ch8-black|eval:$AP({resume:true,pauseAt:37}))|s:ch8-flicker|eval:$AP({resume:true,pauseAt:44}))|s:ch8-reveal|eval:$AP({resume:true}))|t3|s:ch8-end"
)
i=0
for j in "${jobs_[@]}"; do
    IFS='|' read -r name url steps <<< "$j"
    run "$name" "$url" "$steps" &
    i=$((i + 1))
    if (( i % 2 == 0 )); then wait; fi
done
wait
ls "$OUT"/*.png | wc -l
