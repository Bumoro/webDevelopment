# Falaq: old-school values, space-age tools

A 47-second vertical film (1080×1920, 30 fps) made entirely in code. Toon-shaded 3D sets (three.js) with ink outlines, flat
cut-out people and lettering (Canvas 2D), and an original electro-swing score with a robot narrator.

Sound comes first. `timing.json` holds the bar grid (132 BPM, 26 bars); `voice.py` and `score.py` build the track from it, and
every cut, word and camera move in `src/film.js` is placed on the same grid. The narrator's mouth follows the recorded level.

| File | What it does |
|---|---|
| `voice.py` | Narrator: flite speech, re-tuned to the key of the score with WORLD |
| `score.py` | Arrangement, oud, theremin, effects, mix and loudness |
| `src/kit.js` | Toon materials, ink outlines, shared helpers |
| `src/world.js` | Liberty Tower, Kuwait Towers, the city, the dallah robot, the diwaniya, the four machines |
| `src/art.js` | Skies, people, lettering, counters, print grain |
| `src/film.js` | The scenes |
| `render.mjs` | Frame capture in headless Chromium, in parallel |

The figures shown and spoken live in `figures.json`, which is not committed: copy `figures.example.json` and fill it in.

Run `bash build.sh`; the film lands in `dist/`. `node render.mjs 0 12.5` renders single stills.
The 29LT Idris fonts are licensed and not in this repository: point `FALAQ_FONTS` at a folder that has them.

Instruments: MuseScore General soundfont (MIT). Speech: flite, CMU voice "rms". The oud, theremin and effects are synthesised.
