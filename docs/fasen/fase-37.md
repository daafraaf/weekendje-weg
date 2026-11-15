# Fase 37: Beheerlinks intrekken

Hoort bij `docs/03-fasen.md`, toegevoegd op 15 november 2026 na de beveiligingscheck van 14 november (spec 0.14,
aannames 0.31). Model: Sonnet.

**Doel.** Wie geen organisator meer hoort te zijn, raakt zijn beheertoegang echt kwijt. Nu kan dat niet: niets zet
`Beheerlinks.actief` op false, een inactief lid houdt zijn beheerlink, en na "Beheerwachtwoord resetten" kiest de
oude houder van het token gewoon een nieuw wachtwoord.

- **Eisen:** TOE-14, TOE-15, TOE-16, GRP-9 (nieuw); GRP-1 en GRP-5 (aangepast)
- **Aannames:** AAN-94, AAN-95 (nieuw); AAN-03 blijft gelden
- **Leest:** spec §5 (Beheerlinks, Sessies), §6, §7.1.10, §8 TOE, GRP; `src/server/acties/beheertoegang.js`,
  `opzet.js`, `leden.js`, `src/server/api.js` (`zoekSessie`), `src/server/gas/menu.js`; overdracht van de vorige
  fase; artboard Leden uit `docs/design/README.md` (alleen de lijst met beheerlinks).
- **Raakt:**
  - `beheerlinkIntrekken(h, beheerlinkId)` in `src/server/acties/opzet.js`: `actief: false`, alle sessies van die
    link weg, pogingen op nul. Definitief: een ingetrokken link wordt nooit weer actief;
  - de actie `beheerlinkIntrekken` (`{ beheerlinkId }`) in `ACTIES`, `GROEPSBREED` en `REGELS`: elke beheersessie
    mag de beheerlinks van een ander lid intrekken, de eigen niet (AAN-94). `API_VERSIE` 4 aan beide kanten, plus
    een nieuwe snapshot in `test/unit/foutafhandeling.test.mjs`;
  - `ledenBeheren` met `inactief`: trekt alle actieve beheerlinks van dat lid in (TOE-15);
  - `zoekSessie` in `api.js`: een beheersessie van een inactief lid is `gast` (vangnet naast TOE-15);
  - `wachtwoordResetten`: maakt een nieuw token voor dezelfde rij, zodat de oude link vervalt, en geeft het
    nieuwe token terug. Het Sheet-menu toont de nieuwe link eenmalig, net als bij Beheerlink maken (AAN-95);
  - Sheet-menu "Beheerlink intrekken" (GRP-9) met dezelfde `kies`-lijst als resetten;
  - Leden in de app: bij elke actieve beheerlink van een ander lid een knop Intrekken met bevestiging ("Dit kan
    niet ongedaan worden. Maak een nieuwe beheerlink als dit lid weer organisator wordt."). Teksten via
    `leesbareMelding`.
- **Klaar als:** `npm run check` groen, en tests voor:
  - na intrekken geven `inloggenBeheer` en `wachtwoordInstellen` met het oude token `geen_toegang` en geeft een
    bestaande beheersessie `geen_toegang`;
  - een organisator kan zijn eigen beheerlink niet intrekken (`geen_toegang`), een deelnemer niets;
  - een lid inactief maken trekt zijn beheerlinks in;
  - na een wachtwoordreset werkt het oude token niet meer, ook niet voor `wachtwoordInstellen`, en kiest het
    lid met het nieuwe token een wachtwoord;
  - Playwright op 390 en 1280 pixels: Anne trekt de beheerlink van Bas in op Leden; Bas kan daarna niet meer
    inloggen. Elke rij in `REGELS` houdt zijn test (TOE-7).

## Bouwen

Per eis eerst een test, dan de bouw. Volg het patroon "Een actie bouwen" uit CLAUDE.md. Het log krijgt alleen
actie, wie en editie (NFR-16), geen token.

## Afsluiten

`npm run check` groen; commit `fase 37: beheerlinks intrekken (TOE-14, TOE-15, TOE-16, GRP-9, AAN-94, AAN-95)`;
`docs/overdracht/fase-37.md`; één regel in het sessielog van MEMORY.md. Meld David dat de rollout een nieuwe
versie van het script vraagt (API_VERSIE 4).
