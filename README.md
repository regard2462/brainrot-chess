# Brainrot Chess

Schach nach echten Regeln, aber jeder Zug senkt den IQ im Raum. Die Seite beginnt als stiller Schachverein und verfällt in fünf Stufen.

## Spielen

```
npm start        # http://localhost:8080
```

Es gibt keinen Build-Schritt und keine Abhängigkeiten. `npm start` braucht nur Python 3; jeder andere statische Webserver geht auch. Direkt per Doppelklick auf `index.html` läuft es nicht, weil der Browser dann keine Module lädt.

Für GitHub Pages: *Settings → Pages → Deploy from a branch*, Ordner `/ (root)`.

- **Gegner:** zu zweit an einem Gerät oder gegen NPC, Mid oder Sigma
- **Bedienung:** antippen, ziehen oder Tastatur
- **En passant ist Pflicht.** Ist es möglich, ist jeder andere Zug illegal. Das gilt auch für die Bots.
- **Neu geladen?** Die laufende Partie lässt sich im Startmenü weiterspielen.
- **Einstellungen:** 3D-Killcams immer, manchmal oder nie, außerdem ein ruhiger Modus ohne Blitze und Wackeln. Wer im System „Bewegung reduzieren“ aktiviert hat, startet im ruhigen Modus.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `js/rules.js` | Regeln (chess.js) plus En-passant-Pflicht |
| `js/engine.js`, `js/bot*.js` | Bots, rechnen in einem Worker |
| `js/pieces.js`, `js/movers.js` | Figuren als SVG und ihre Zug-Animationen |
| `js/events.js` | zufällige Ereignisse nach einem Zug |
| `js/cine.js`, `videos/` | 3D-Killcams, der Ton wird live dazugemischt |
| `sounds/`, `sounds/memes/` | eigene Effekte und Meme-Clips |
| `tools/` | Skripte, die Sounds und Clips erzeugen |

`npm test` prüft die Regeln, die En-passant-Pflicht und ganze Bot-Partien.

## 3D-Clips neu rendern

```
pip install bpy opencv-python-headless
BRAINROT_ASSETS=<ordner mit den Poly-Haven-Modellen> python3 tools/blender/render_all.py <frame-ordner> 2
```

Fertige Clips werden übersprungen. Fehlt ein Clip, spielt die Seite stattdessen die 2D-Animation.

## Herkunft und Rechte

- **Meme-Clips** (`sounds/memes/`): Quellen in [`QUELLEN.md`](sounds/memes/QUELLEN.md). Die Rechte liegen bei den jeweiligen Urhebern, darunter Levy Rozman (GothamChess). Sie sind hier nicht lizenziert. Wer die Seite groß öffentlich oder kommerziell betreibt, sollte sie vorher klären oder ersetzen.
- **3D-Modelle, Texturen und HDRIs:** [Poly Haven](https://polyhaven.com), CC0
- **chess.js:** BSD-2-Clause, siehe `vendor/`
- **Schriften:** Anton, Rubik, Libre Caslon Text, SIL Open Font License, siehe `fonts/`
- Figuren, Soundeffekte und Animationen sind für dieses Projekt entstanden.
