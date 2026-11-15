# Overdracht fase 36 (testmodus)

Af: DEV-1 t/m DEV-5, AAN-99 (status open). Niet getest: `--lan` op een telefoon (door David).
- `npm run demo` (`scripts/demo.mjs`): bouwt, serveert `dist/demo` plus de nepbackend op één origin (poort 4180, `DEMO_PORT`), kiezer op `#/demo`. `/demo/personen` en `/demo/zet` ({ stap } of { leeg: true }) bestaan alleen in die server.
- `scripts/build.mjs`: `buildVoorkant(out, { demo })`; de demobouw heeft `define DEMO=true`, `connect-src 'self'`, geen service worker, `css/demo.css` en alle onderdelen aan. `CSP_WEB` staat daar letterlijk (NFR-4); `build()` maakt nu ook `dist/demo`.
- `src/web`: `scriptUrl` in `sessie.js` geeft in de demo `location.origin/macros/s/<id>/exec`; `kies()` toont de kiezer bij `#/demo` (router slaat dat hash over); balk "Testmodus" bovenaan. Alles achter `typeof DEMO !== 'undefined' && DEMO`, dus weg in `dist/web`.
- Opzetwizard: de voorgevulde URL blijft de Google-vorm (`googleUrl`), de aanroepen gaan via `scriptUrl`.
- Bronregels: `check-bronregels.mjs --dist` (stap `bronregels-dist` in `check.mjs`): geen democode in `dist/web`, CSP letterlijk, Pages uploadt alleen `dist/web`. `DEMOBESTAND` mag een eigen-origin `fetch`.
- `npm run schermen` (`scripts/schermen.mjs`): 24 schermen, per stap waar ze iets tonen; uitvoer `schermen/` (in .gitignore); filters `--stap=`, `--scherm=`, `--geen-bouw`. Niet in `check`.
- Tests: `test/unit/testmodus.test.mjs`, `test/e2e/testmodus.spec.mjs`; `uitrol.test.mjs` vergelijkt nu de uitvoer van `scriptUrl`.
- Sessies van de demo zijn weg bij Demo terugzetten of een andere stap (nieuwe Store).
