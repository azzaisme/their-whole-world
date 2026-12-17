#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
g++ -std=c++20 -O3 -march=native -ffast-math -fno-strict-aliasing render.cpp -o render
python volumes.py
if (($#==0)); then set -- {0..8}{M,F}; fi
bash suite.sh results "$@"
for name in "$@"; do python inspectvol.py "results/$name"; done >results/contacts.txt
