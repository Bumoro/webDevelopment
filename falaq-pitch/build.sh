#!/usr/bin/env bash
# Needs node + playwright (Chromium), python3 + numpy + scipy, ffmpeg.
# FALAQ_FONTS must point at a folder holding the licensed 29LT Idris Flat Bold/Regular .otf files.
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p build dist
python3 score.py build/score.wav & s=$!; node render.mjs; wait $s
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i build/frames/%04d.jpg -i build/score.wav \
  -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset medium -crf 18 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart -t 60 dist/falaq-pitch-60s.mp4
