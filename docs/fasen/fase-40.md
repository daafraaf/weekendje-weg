
# Fase 40: Afwerking volgens de UI-library, laden, ongedaan maken en Start

Hoort bij `docs/03-fasen.md`, toegevoegd op 16 november 2026 op verzoek van David na de review tegen de
UI-library van de Werkplaats (v0.2). Spec 0.15, aannames 0.34. Bouwt op fase 39.
Model: Opus (meldingenlaag, verwijderflow en het startscherm).

**Doel.** Schermen laden zonder te verspringen, wat terug kan is met Ongedaan maken te herstellen in plaats van
vooraf te bevestigen, meldingen stapelen leesbaar, en op Start staat de eerstvolgende actie bovenaan met de route
eronder.

- **Eisen:** AFW-7, AFW-8, AFW-9, AFW-10 (nieuw); UIT-1, UIT-3 en AAN-92 (aangepast)
- **Aannames:** AAN-102 (nieuw); AAN-85 en AAN-92 aangepast
- **Leest:** spec §8 AFW, UIT, STA-4, STA-9, KAL-11; `docs/ui/flows.md` F3, F4, F5 en F7, `docs/ui/interactie.md`
  §3, `docs/ui/beweging.md` §5; `docs/ui/recepten.js` (`UI.melding`, `UI.metSkelet`) en `recepten.css`
  (`.ui-meldingen`, `.ui-skelet`); `src/web/app.js` (lader), `src/web/stand.js`, `components/kalender.js`,
  `screens/start.js`, `screens/kamers.js`, `carpool.js`, `accommodatie-beheer.js`, `meenemen.js`, `boodschappen.js`;
  artboard Start uit `docs/design/README.md`; overdracht van fase 39.
- **Raakt:**
  - `src/web/components/skelet.js` (nieuw) met drie vormen: kaart, lijst en kalender. Een scherm toont tot 300 ms
    niets, daarna het skelet minstens 400 ms; wat al op het scherm staat blijft staan bij verversen. Eerst op
    Start, Invullen, Weekendje prikker, Voortgang, Meenemen en Wie betaalt wat; de overige schermen houden
    "Laden…" en de overdracht noemt ze (AFW-7);
  - `src/web/components/melding.js` (nieuw), naar `UI.melding`: rechtsonder op desktop, onderaan boven het menu op
    mobiel, nieuwste voorop, hooguit drie zichtbaar, 4 s of 8 s met een actie, pauze bij hover en focus,
    `role="status"` of `role="alert"`. Alleen voor wat F7 een melding noemt: resultaat buiten beeld, Ongedaan maken,
    en de syncfout (`.sync-terug`) en offline (`.offline-melding`) als ze geen invoer verliezen. Een bevestiging bij
    de knop of het veld blijft daar (AFW-8);
  - verwijderen van een kamer, een rit, een accommodatie die niet geboekt is, een meeneemitem en een boodschap:
    geen tweede knop "Ja, verwijderen" meer; de rij klapt dicht in `--ui-dur-3` en een melding biedt 8 s
    "Ongedaan maken". Pas daarna gaat de bestaande verwijderactie naar de server; geen nieuwe actie en geen
    `API_VERSIE` (AAN-102). Bevestigen blijft voor wat niet terug kan: de geboekte accommodatie, onthullen,
    beheerlink intrekken, weekend losmaken, editie afronden (AFW-9);
  - Start: de eerstvolgende actie (STA-4) en de voortgang staan bovenaan. De route "Zo gaat het weekend" staat
    eronder als één ingeklapte regel met "6 stappen" die openklapt (`<details>`, hoogte via
    `grid-template-rows`); bij het eerste bezoek open, daarna dicht (vlag `ww-route-gezien`, AAN-85). "Hoe werkt
    het?" opent dezelfde regel (UIT-1, UIT-3, AFW-10);
  - de veeghint van de kalender (`ww-duw`, AAN-92): 24 px in plaats van 48 px en hooguit `--ui-dur-5` plus terug,
    met `--ui-ease-heen`. Dit is het ene opvallende moment van Invullen; de designbrief §3 noemt dat (AFW-10).
- **Klaar als:** `npm run check` groen, en tests voor:
  - een scherm met een nepvertraging van 100 ms toont geen skelet; met 800 ms wel, en het skelet staat er
    minstens 400 ms (AFW-7);
  - vier meldingen kort na elkaar: drie zichtbaar, nieuwste voorop; hover pauzeert de klok (`page.clock`) (AFW-8);
  - kamer verwijderen, Ongedaan maken binnen 8 s: de kamer staat er weer en de nepbackend kreeg geen
    `kamersOpslaan` met `verwijderen`; zonder Ongedaan maken na 8 s wel (AFW-9, AAN-102 in de testnaam);
  - de geboekte accommodatie vraagt nog steeds bevestiging (AFW-9);
  - Start bij eerste bezoek: de knop van de eerstvolgende actie staat boven de route en binnen het eerste scherm
    op 390 × 812; na sluiten en verversen is de route een dichte regel (AFW-10, UIT-1, AAN-85 in de testnaam);
  - de veeghint verschuift hooguit 24 px en duurt hooguit 1 s; met minder beweging geen verschuiving (AAN-92).

## Bouwen

Per eis eerst een test. Neem `UI.melding` en `UI.metSkelet` uit `docs/ui/recepten.js` over als module in
`src/web/components/`, met `h()` en `textContent` in plaats van eventuele HTML-strings (NFR-3); de bronregels
controleren dat. Een verwijdering die wacht op Ongedaan maken staat in de wachtrij met een vertraging, zodat
verversen binnen 8 s hem niet kwijtraakt maar wel uitvoert (AAN-102). Pas UIT-1 en UIT-3 niet verder aan dan in
spec 0.15 staat. Loop aan het eind `docs/ui/controle.md` helemaal langs voor Start, Invullen en Meenemen.

## Afsluiten

`npm run check` groen; commit `fase 40: afwerking UI-library, laden, ongedaan maken en Start (AFW-7, AFW-8, AFW-9,
AFW-10, UIT-1, UIT-3, AAN-85, AAN-92, AAN-102)`; `docs/overdracht/fase-40.md`; één regel in het sessielog van
MEMORY.md. Geen nieuwe scriptversie nodig.
