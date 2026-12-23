# Brainrot Chess

Chess with the real rules, except that every move lowers the IQ in the room. The page starts as a quiet chess club and decays in five stages.

## Play

**https://regard2462.github.io/brainrot-chess/**

Or run it yourself:

```
npm start        # http://localhost:8080
```

There is no build step and there are no dependencies. `npm start` only needs Python 3; any other static web server works too. Opening `index.html` with a double click does not work, because browsers refuse to load modules that way.

The hosted version comes from GitHub Pages (*Settings → Pages → Deploy from a branch*, folder `/ (root)`).

- **Opponents:** two players on one device, or a bot: NPC, Mid or Sigma
- **Controls:** tap, drag or keyboard
- **En passant is forced.** If it is possible, every other move is illegal. That goes for the bots, too.
- **Reloaded the page?** The start menu lets you resume the running game.
- **Settings:** 3D killcams always, sometimes or never, plus a calm mode without flashing and shaking. If your system is set to reduce motion, the game starts in calm mode.

## Structure

| Path | Contents |
|---|---|
| `js/rules.js` | Rules (chess.js) plus forced en passant |
| `js/engine.js`, `js/bot*.js` | Bots, running in a worker |
| `js/pieces.js`, `js/movers.js` | Pieces as SVG and their move animations |
| `js/events.js` | Random events after a move |
| `js/cine.js`, `videos/` | 3D killcams, with sound mixed in live |
| `sounds/`, `sounds/memes/` | Our own effects and the meme clips |
| `tools/` | Scripts that generate the sounds and clips |

`npm test` checks the rules, forced en passant and complete bot games.

## Re-rendering the 3D clips

```
pip install bpy opencv-python-headless
BRAINROT_ASSETS=<folder with the Poly Haven models> python3 tools/blender/render_all.py <frame-dir> 2
```

Finished clips are skipped. If a clip is missing, the page plays the 2D animation instead.

## Credits and rights

- **Meme clips** (`sounds/memes/`): sources are listed in [`SOURCES.md`](sounds/memes/SOURCES.md). The rights belong to their respective creators, including Levy Rozman (GothamChess). They are not licensed here. Anyone who wants to run this site for a large audience or commercially should clear or replace them first.
- **3D models, textures and HDRIs:** [Poly Haven](https://polyhaven.com), CC0
- **chess.js:** BSD-2-Clause, see `vendor/`
- **Fonts:** Anton, Rubik, Libre Caslon Text, SIL Open Font License, see `fonts/`
- Pieces, sound effects and animations were made for this project.
