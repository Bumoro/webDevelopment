# Falaq pitch film

A 60-second, 1920x1080, 30 fps film drawn and scored entirely in code. No stock footage, no samples, no AI-generated images. The only imported artwork is the Falaq wordmark.

| File | What it does |
| --- | --- |
| `src/engine.js` | Block-print engine: speckled ink, hand-cut edges, off-register fills, stamped Arabic and English type, torn halftone sheets, paper strips, stamps |
| `src/props.js` | Set pieces: Kuwait skyline, dhow, palms, people, sadu weave, products |
| `src/scenes.js` | The nine scenes and their timing |
| `render.mjs` | Renders frames in headless Chromium. Pass seconds (`node render.mjs 9.6 32`) to get stills only |
| `score.py` | Synthesises the music and sound effects |
| `build.sh` | Runs everything and writes `dist/falaq-pitch-60s.mp4` |

## Build

    FALAQ_FONTS=/path/to/fonts ./build.sh

29LT Idris Flat is a licensed font, so it is not in this repository. Point `FALAQ_FONTS` at a folder with `29LTIdrisFlat-Bold.otf` and `29LTIdrisFlat-Regular.otf`.

## Timing

96 BPM, so one bar is 2.5 s and the film is 24 bars. Scenes cut on bar lines; if you move a scene in `scenes.js`, move its cues in `score.py` too.

Every figure on screen comes from falaq.solutions and carries its source in the frame.
