# Overdracht fase 43 (invulbare maanden kiezen)

Af: EDI-1, EDI-13, EDI-14, KAL-1, KAL-10, ACC-1, AAN-63, AAN-105 (status open). Nieuwe actie `invulmaandenZetten`, `API_VERSIE` 6 aan beide kanten.
- Store: kolom `invulmaanden` (JSON, "JJJJ-MM") achteraan in `Edities`; leeg of ontbrekend is alle maanden van de periode (AAN-105).
- `src/shared/datums.js`: `maandenVan`, `invulmaandenVan`, `invulVrijdagen`, `binnenInvul`, `maandenFout`. Antwoorden, overzicht (top, heatmap, detail), weekend vastleggen en de keuzelijst van "Ander weekend kiezen" gebruiken alleen `invulVrijdagen`; `vrijdagen(` komt in `src/server` en `src/web` niet meer los voor.
- Verborgen antwoorden: `metVerborgen` in `acties/antwoorden.js` zet bij `antwoordenOpslaan` en `antwoordZetten` de antwoorden buiten de invulbare maanden terug; het formulier en het detail per persoon filteren ze weg. `ingevuld`/`ontbreekt` kijken naar de opgeslagen data (Voortgang blijft gelijk).
- `invulmaandenZetten` (`acties/stappen.js`): alleen organisator, alleen in invullen en overzicht en zonder vastgelegd weekend (anders `gesloten`); minstens één maand, binnen de periode, voorkeur binnen de invulbare maanden (anders `ongeldig`). `editieAanmaken` kent `invulmaanden` optioneel; zonder eigen voorkeur vallen standaardmaanden erbuiten weg.
- UI: `components/maandraster.js` (vinkje per maand plus ster "voorkeur", uitvinken haalt de ster weg) in Nieuwe editie (vervangt het raster Voorkeursmaanden, volgt de periode) en in Stappen als blok "Maanden om in te vullen". Kalender krijgt `invulmaanden`; tekst "De maanden waarin het weekend kan vallen."
- Scherm `beheer` geeft per editie ook `periodeVan`, `periodeTot`, `invulmaanden`, `vastgelegdWeekend`.
- Demo: `maakVolledigeDemo({ invulmaanden })`, standaard leeg. Tests: `test/unit/invulmaanden.test.mjs`, `test/e2e/invulmaanden.spec.mjs` (390 en 1280 px alleen op de desktopprojecten); `editie.spec` en `sheetstore.test` aangepast.
- Niet gedaan: spec §5 noemt de kolom `invulmaanden` nog niet in de tab `Edities`; het raster is niet op een echte telefoon bekeken; geen schermfoto's gemaakt.
- Rollout: nieuwe scriptversie nodig (API_VERSIE 6); een oude voorkant krijgt "verouderd".
