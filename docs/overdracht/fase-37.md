# Overdracht fase 37 (beheerlinks intrekken)

Af: TOE-14, TOE-15, TOE-16, GRP-9, AAN-94, AAN-95 (status open). `API_VERSIE` 4: de rollout vraagt voorkant en alle scripts samen (clasp push en deploy door David). Niet getest: het echte Sheet-menu (alleen de bundeltest met nagebootste `SpreadsheetApp`).
- `beheerlinkIntrekken`, `wachtwoordResetten` (geeft nu het nieuwe token terug, nieuwe `deps` nodig) en `beheerlinksVanLidIntrekken` in `src/server/acties/opzet.js`; de actie `beheerlinkIntrekken` zit in `opzetHandlers`, `GROEPSBREED` en `REGELS` (context `eigenBeheerlink`).
- `ledenBeheren` met `inactief` trekt de beheerlinks van het lid in; `zoekSessie` geeft een inactief lid `gast`.
- Sheet-menu: item "Beheerlink intrekken" (`menuBeheerlinkIntrekken`, ook in `main.js` en `ingangen.js`); resetten toont de nieuwe link via `toonBeheerlink` en vraagt daarvoor het webapp-ID (zonder ID een melding, geen reset).
- Leden-scherm: knop "Beheerlink intrekken" bij een actieve link van een ander lid, met bevestiging inline.
- Intrekken is definitief; een nieuwe link maak je via Beheerlink maken. Tests: `test/unit/beheerlinks-intrekken.test.mjs`, een menutest in `bundel.test.mjs`, e2e onderaan `opzetten.spec.mjs` (390 en 1280).
- Alle vaste `apiVersie: 3` in tests zijn 4; nieuwe tests gebruiken `API_VERSIE`.
