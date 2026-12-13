#!/usr/bin/env bash
# The interior moments for scale checks (Phase D2): the same story beats every run (autoplay's
# pauseOn: N seconds after a moment is first held or let go), each as a full frame and, for every
# seat, bed and cot moment, a close crop of the people. Needs the dev server. Usage:
#   tools/moments.sh <outDir> [port] [only...]      (only: some of ch1 ch2 ch3 ch4 ch5 ch6 ch7 ch8)
# Two chapters at a time. Then python3 -I tools/contact.py can tile them.
set -u
OUT=${1:?outDir}
PORT=${2:-5173}
shift 2 2>/dev/null || shift $#
ONLY="$*"
U="http://localhost:$PORT/?manualTime=1&skipMenu=1"
AP="import('/tools/autoplay.js').then(m=>m.autoplay"
CU="import('/tools/closeup.js').then(m=>m"
mkdir -p "$OUT"

run() { # name url steps
    case " ${ONLY:-$1} " in *" $1 "*) ;; *) return ;; esac
    node tools/screenshot.mjs "$2" "$OUT" "$3" 2>&1 | grep -v 'WebGL\|GL Driver' > "$OUT/$1.log"
}
# at <name> <autoplay options>: play on to the beat, save the frame.
at() { echo "eval:$AP({resume:true,$2}))|s:$1"; }
first() { echo "eval:$AP({$2}))|s:$1"; }
# crop <name>: a close crop of the people there.
crop() { echo "eval:$CU.people(${2:-})).then(r=>r)|t0.05|s:$1-crop|eval:$CU.restore())"; }

jobs_=(
    "ch1|$U|t3|$(first ch1-carry pauseAt:6)|$(at ch1-finger "pauseOn:['finger-hold',10]")|$(at ch1-cot "pauseOn:['cot',13]")|$(crop ch1-cot "{height:0.7,up:0.35}")"
    "ch2|$U&chapter=2|t3|$(first ch2-steps "pauseOn:['first-steps',10]")|$(at ch2-lift "pauseOn:['up',6]")|$(crop ch2-lift)"
    "ch3|$U&chapter=3|t3|$(first ch3-tower "pauseOn:['tower',6]")|$(at ch3-crayon "pauseOn:['crayon-0',2]")|$(crop ch3-crayon)|$(at ch3-nap "pauseOn:['nap',12]")|$(crop ch3-nap)"
    "ch6|$U&chapter=6|t3|$(first ch6-desk pauseAt:7)|$(crop ch6-desk "{near:0.5,who:'child',height:0.7}")|$(at ch6-waitup "pauseOn:['wait-up',6]")|$(at ch6-sofa "pauseOn:['sofa',12]")|$(crop ch6-sofa)"
    "ch7|$U&chapter=7|t3|$(first ch7-memory "pauseOn:['give-memory',1.5]")|$(at ch7-hug "pauseOn:['goodbye-hug',6]")|$(at ch7-echo "pauseOn:['echo',5]")"
    "ch8|$U&chapter=8|t3|$(first ch8-hand "pauseOn:['hospital-hand',10]")|$(crop ch8-hand "{near:3}")|$(at ch8-hold "pauseOn:['hospital-hand',18]")|$(at ch8-reveal "pauseOn:['hospital-hand',12,'release']")|$(crop ch8-reveal "{near:4}")|$(at ch8-title "pauseOn:['hospital-hand',25,'release']")|$(crop ch8-title "{near:0.4,who:'grandparent',height:0.7}")"
    "ch5|$U&chapter=5|t3|$(first ch5-bike "pauseOn:['bicycle',6]")|$(crop ch5-bike "{near:0.8,who:'child',height:0.7}")|$(at ch5-bench "pauseOn:['bench',10]")|$(crop ch5-bench "{near:0.8}")|$(at ch5-hug "pauseOn:['scrape',8]")|$(crop ch5-hug "{near:0.8}")"
    "ch4|$U&chapter=4|t3|$(first ch4-hand "steer:['KeyD','KeyS'],pauseOn:['school-hand',8]")|$(crop ch4-hand "{near:0.8}")|$(at ch4-pickup "steer:['KeyD','KeyS'],pauseOn:['pickup',6]")|$(crop ch4-pickup "{near:0.8}")"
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
