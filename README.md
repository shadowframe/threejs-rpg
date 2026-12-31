# Waldlicht

Ein kleines isometrisches Low-Poly-RPG: Erkunde die Lichtung und sammle fünf Holzstücke und entzünde das Feuer am Ende des Weges. Der Fortschritt wird automatisch im Browser gespeichert.

## Starten

```sh
npm ci
npm run dev
```

Mit WASD oder Pfeiltasten bewegen, mit E oder Leertaste sammeln. Auf Touchgeräten kurz auf die Spielwelt tippen, um dorthin zu laufen, oder länger gedrückt halten, um in Richtung des Fingers zu rennen. Mit ✦ sammeln. Am Gamepad steuern der linke Stick und die A-Taste. „Neustart“ löscht den lokalen Spielstand nach Bestätigung.

`npm run build` prüft TypeScript und erstellt `dist/`; `npm test` führt die Playwright-Tests aus (gegebenenfalls vorher `npx playwright install chromium`). Vite verwendet den GitHub-Pages-Unterpfad `/threejs-rpg/`. Für GitHub Pages muss in den Repository-Einstellungen unter **Pages → Build and deployment → Source** „GitHub Actions“ gewählt sein. Nach einem Push auf `main` veröffentlicht der Workflow den Build. Die Pages-URL lautet dann `https://<owner>.github.io/threejs-rpg/`.

Die Welt und Rapier-Physik liegen in `src/world.ts`, Eingaben in `src/input.ts`, Speicherlogik in `src/save.ts` und Spielfluss/Oberfläche in `src/main.ts`.

## Charakter-Assets

Amelie verwendet `character-female-f.glb` aus Kenneys *Mini Characters* mit den enthaltenen Idle- und Laufanimationen. Das vollständige mitgelieferte Asset-Paket einschließlich Lizenz liegt unter `public/assets/kenney-mini-characters/`. Die Assets stehen laut beiliegender Lizenz unter CC0.

Über **Auftrag → Level wählen** wechselst du zwischen der Waldlichtung und Haus & Garage. Der Spielfortschritt und Amelies Position werden für beide Level getrennt gespeichert.

Im Level **Haus & Garage** kann Amelie die Dose bei der Garage einsammeln und an der Feuertonne mehrfach mit der Aktionstaste benutzen. Amelie richtet sich zur Tonne aus, hält die Dose und sprüht; eine kurzzeitige Stichflamme mit Funken entsteht.
