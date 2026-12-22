#!/usr/bin/env bash
# bash build.sh logo-rgb.png logo-alpha.png:  artwork -> voice -> score -> picture -> film.  Needs flite, fluidsynth + musescore-general-soundfont, sox, ffmpeg, node;  pip: numpy scipy pillow mido pyworld soundfile
set -e; cd "$(dirname "$0")"; mkdir -p build/v build/st dist; [ -d node_modules ] || npm i
python3 art.py "$1" "$2"; python3 layers.py; python3 voice.py; python3 score.py build/score.wav; rm -rf build/frames; node render.mjs
ffmpeg -loglevel error -y -framerate 30 -i build/frames/%04d.jpg -i build/score.wav -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 20 -maxrate 9M -bufsize 18M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -shortest -movflags +faststart dist/falaq-space-age.mp4
