# Falaq: old-school values, space-age tools

A 47-second vertical film (1080×1920, 30 fps) made in code, in the Falaq print style: red, paper and ink. The brand's engraved
illustrations are cut into layers and animated on a bendable mesh; the 3D objects (three.js) are shaded as engraving so both
sit on the same page. The score is an original electro-swing track with a robot narrator.

Sound comes first. `timing.json` holds the bar grid (132 BPM, 26 bars); `voice.py` and `score.py` build the track from it, and
every cut, word and hit in `src/film.js` is placed on the same grid. The narrator's mouth follows the recorded level.

| File | What it does |
|---|---|
| `voice.py` | Narrator: flite speech, re-tuned to the key of the score with WORLD |
| `score.py` | Arrangement, oud, theremin, effects, mix and loudness |
| `art.py` | Turns the illustrations and logo into cut-outs, plus paper, red and grain textures |
| `layers.py` | Cuts the moving parts (hammer arm, dhows, doors, tools, palm) and repairs what was behind them |
| `src/kit.js` | Engraving material, shared shapes and helpers |
| `src/world.js` | Liberty Tower, Kuwait Towers, flying dhow, dallah robot, the four machines |
| `src/press.js` | The print shop: camera, bendable artwork, 3D passes, lettering, counters, page frame |
| `src/film.js` | The 18 shots and the page changes between them |
| `src/shots.js`, `shots.mjs`, `board.mjs` | The approved storyboard plates |
| `render.mjs` | Frame capture in headless Chromium, in parallel |

The logo is the supplied artwork. It is never redrawn, recoloured or animated, and `margins()` prints it last so nothing covers it.

## Build

    bash build.sh logo-rgb.png logo-alpha.png    # film -> dist
    node render.mjs 0 12.5                       # single stills -> build/stills
    node shots.mjs && node board.mjs             # storyboard -> dist

Not in this repository, so supply your own copies:

- `figures.json`: the figures shown and spoken. Copy `figures.example.json` and fill it in.
- `art/a01.jpg` to `a14.jpg`: the brand illustrations.
- The 29LT Idris fonts (licensed): point `FALAQ_FONTS` at a folder that has them.

Instruments: MuseScore General soundfont (MIT). Speech: flite, CMU voice "rms". The oud, theremin and effects are synthesised.
