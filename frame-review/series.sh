#!/bin/bash
set -eu
out=$1;shift
python -u collect.py "$out" "$@" &&
python volumes.py "$out" "$@"
