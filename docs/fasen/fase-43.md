
# Fase 43: Invulbare maanden kiezen

Hoort bij `docs/03-fasen.md`, toegevoegd op 16 november 2026 op verzoek van David. Spec 0.17, aannames 0.39.
Model: Opus (nieuwe kolom, nieuwe actie, API_VERSIE).

**Doel.** De organisator kiest per editie welke maanden deelnemers invullen, zodat niet het hele jaar hoeft. Dat
kan bij Nieuwe editie en daarna nog, ook als er al antwoorden zijn. De voorkeursmaanden liggen binnen de
invulbare maanden en houden hun ster.

- **Eisen:** EDI-13, EDI-14 (nieuw); EDI-1, KAL-1, KAL-10, ACC-1 (aangepast)
- **Aannames:** AAN-105 (nieuw); AAN-15 en AAN-63 aangepast
- **Leest:** spec §5 (tab `Edities`), §7.3.1, §7.5.2, §8 EDI, KAL-1, KAL-10, ACC-1; `src/server/store.js` (`TABS`),
  `src/server/acties/editie.js`, `stappen.js`, `antwoorden.js`, `overzicht.js`, `accommodatie.js`;
  `src/shared/datums.js` (`vrijdagen`, `standaardPeriode`); `src/web/screens/editie-nieuw.js`,
  `stappen-beheer.js`, `formulier.js`, `components/kalender.js`; `test/unit/foutafhandeling.test.mjs`
  (snapshot); overdracht van fase 42.
- **Raakt:**
  - Store: kolom `invulmaanden` (JSON, lijst van `"JJJJ-MM"`) achteraan in de tab `Edities` (AAN-84 vult een oude
    kop aan). Leeg of ontbrekend betekent alle maanden van de periode, zodat bestaande edities gelijk blijven
    (AAN-105);
  - één gedeelde functie `invulVrijdagen(editie)` in `src/shared/` die de vrijdagen van de periode filtert op
    `invulmaanden` (de maand van de vrijdag telt). Antwoorden, overzicht, top, heatmap, voortgang en de keuzelijst
    van weekend vastleggen gebruiken alleen deze functie, nooit meer `vrijdagen(periodeVan, periodeTot)` los;
  - Nieuwe editie (EDI-13): onder de periode een raster van de maanden in de periode om aan te vinken, standaard
    de voorkeursmaanden (4, 5, 9, 10). Een voorkeursmaand is alleen te kiezen binnen de invulbare maanden; wie een
    invulbare maand uitvinkt, verliest daar ook de voorkeur. Minstens één maand;
  - achteraf wijzigen (EDI-14): de actie `invulmaandenZetten` (`{ editieId, invulmaanden, voorkeursmaanden }`) in
    `src/server/acties/stappen.js`, alleen organisator, tot en met de stap Weekendje prikker zolang er geen weekend
    vastligt (daarna `gesloten`). In beheer bij Deadline en stappen een blok "Maanden om in te vullen" met
    hetzelfde raster. Een maand erbij: deelnemers zien hem leeg en Voortgang blijft "ingevuld" voor wie al had
    ingevuld (AAN-105). Een maand eraf: de antwoorden blijven in de Sheet staan maar tellen nergens meer mee en zijn
    niet zichtbaar; terugzetten maakt ze weer zichtbaar;
  - `API_VERSIE` 6 aan beide kanten met een nieuwe snapshot (nieuwe actie);
  - kalender (KAL-1, KAL-10): alleen de invulbare maanden, in volgorde; de jaarstrook toont alleen die maanden en
    de tekst "Het hele jaar in één oogopslag" wordt "De maanden waarin het weekend kan vallen";
  - demo: `maakVolledigeDemo` houdt alle maanden (leeg), zodat oude tests gelijk blijven; met `invulmaanden` als
    optie voor de nieuwe tests. De demokiezer krijgt geen knop.
- **Klaar als:** `npm run check` groen, en tests voor:
  - een editie zonder kolom `invulmaanden` toont alle maanden van de periode (AAN-105 in de testnaam);
  - Nieuwe editie met april, mei, september en oktober: de kalender toont alleen die vier en `antwoordenOpslaan`
    met een vrijdag in juni geeft `ongeldig`;
  - `invulmaandenZetten` voegt juni toe: Bas ziet juni leeg, zijn eerdere antwoorden blijven, Voortgang telt hem
    nog als ingevuld; mei eraf: de top en de heatmap tellen mei niet meer, mei terugzetten toont de oude antwoorden
    weer;
  - `invulmaandenZetten` na een vastgelegd weekend geeft `gesloten`; een deelnemer krijgt `geen_toegang`; een lege
    lijst geeft `ongeldig`;
  - een voorkeursmaand buiten de invulbare maanden geeft `ongeldig`;
  - Playwright op 390 en 1280 px: de organisator kiest bij Deadline en stappen een extra maand en Bas ziet hem na
    verversen in zijn kalender.

## Bouwen

Per eis eerst een test. Eerst `invulVrijdagen` en de Store, dan de servergevallen, dan de schermen. Zoek met grep
op `vrijdagen(` in `src/server` en `src/web` en zet elke plek op `invulVrijdagen`. Neem de rest van §7.3 niet mee.

## Afsluiten

`npm run check` groen; commit `fase 43: invulbare maanden kiezen (EDI-1, EDI-13, EDI-14, KAL-1, KAL-10, ACC-1,
AAN-15, AAN-63, AAN-105)`; `docs/overdracht/fase-43.md`; één regel in het sessielog van MEMORY.md. Meld David dat de
rollout een nieuwe scriptversie vraagt (API_VERSIE 6).
