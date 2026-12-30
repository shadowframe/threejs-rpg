# Entwicklungsrichtlinien

- TypeScript strikt typisiert halten und Spielsysteme in kleinen Modulen kapseln.
- Steuerung, Spielstand und Darstellung getrennt halten; Desktop, Touch und Gamepad bei Änderungen berücksichtigen.
- Assets und URLs müssen unter dem Vite-Basispfad `/threejs-rpg/` funktionieren.
- Vor Änderungen bestehende Spielstände und zugängliche Bedienelemente beachten.
- Vor einem Pull Request `npm ci`, `npm run build` und `npm test` ausführen. Für Playwright ggf. `npx playwright install chromium` ausführen.
- Keine generierten Dateien, Zugangsdaten oder `node_modules` einchecken.
