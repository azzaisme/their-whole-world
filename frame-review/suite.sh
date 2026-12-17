#!/bin/bash
set -euo pipefail
out=$1;shift
for s in "$@";do
 bash series.sh "$out" "$s"
 bash run.sh "$out" "$s"
 python audit.py "$out" "$s" >"$out/$s.report"
done
