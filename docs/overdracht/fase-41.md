# Overdracht fase 41 (afwerking UI-library, restpunten)

Af: AFW-11 t/m AFW-16, AAN-103 (status open). Alleen voorkant, geen nieuwe actie, geen `API_VERSIE`.
- AFW-11, AFW-14: alle zestien schermen (en `maakAfgelopen`) hebben `begin()` met `maakSkelet` en bij mislukken `maakFout({ fout, opnieuw })` (`components/fout.js`); `foutMelding()` kreeg `tekst()`. Nergens meer "Laden…" als tekst (alleen de `sr-only`-tekst in het skelet).
- AFW-12: `.mee-weg`, `.segm button` en `.bd-vink` op 44 px; `metLabel` (`dom.js`) geeft zichtbare labels op Meenemen, Kamers, Carpool en Kookbeurten; `.post-rij`, `.detail-knop` en `.strip button.col` krijgen alleen de sluier.
- AFW-13: `h()` zet standaard `autocomplete="off"` en `inputmode="numeric"` bij `type: number`; woonplaats `address-level2`, voornaam bij pincode kiezen `given-name`; `focusin` op een aanraakscherm schuift het veld naar het midden (`app.js`, 300 ms).
- AFW-15, AAN-103: `editie-url.js`; `maakBeheerApi` valt bij `geen_toegang` of `ongeldig` op een `scherm`-aanroep eenmalig terug zonder editie. Een afgeronde editie staat niet in de kiezer, dus 2026 kiezen vraagt een open 2026 (zie de test).
- AFW-16: `maakVolledigeDemo({ groot: true })`, `--groot` bij `demo` en `schermen`; `.inhoud { overflow-wrap: anywhere }`, koppen `text-wrap: balance`, `.rij-naam` zonder kinderen kapt na twee regels en krijgt `title`.
- Ook: de hover-pauze van meldingen geldt alleen met een muis (`melding.js`); op een aanraakscherm hield de laatste muispositie na een tik de klok stil.
- Tests: `test/unit/afwerking-rest.test.mjs`, `test/e2e/afwerking-rest.spec.mjs` (16 schermen), `afwerking-rest-bediening.spec.mjs`, `afwerking-groot.spec.mjs`.
- controle.md nee: `grid-template-rows` en kleur worden geanimeerd (beweging.md §5); profielmenu eigen bouw; `lijsten-beheer` heeft per rij alleen `aria-label`; de vijf sets gegevens (leeg, één, ergste geval) alleen als overloopscan op 360 en 1280 px, niet met schermfoto's bekeken; niet op een echte iPhone, ook het toetsenbord niet; `title` helpt op aanraking niet (twee regels zijn dan zichtbaar); eerste pinvakje van "Kies je pincode" heeft `one-time-code` (bestond al).
