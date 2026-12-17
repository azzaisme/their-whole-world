#!/bin/bash
set -eo pipefail
dir=$1
stem=$2
./render "$dir/$stem.bin" "$dir/$stem.events" "$dir/$stem.stats" | ffmpeg -loglevel error -y -f rawvideo -pixel_format rgb24 -video_size 288x162 -framerate 30 -i - -an -vcodec libx264 -pix_fmt yuv420p -threads 1 -crf 13 -preset ultrafast -g 30 "$dir/$stem.mp4"
