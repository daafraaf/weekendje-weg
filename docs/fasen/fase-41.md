
# Fase 41: Afwerking volgens de UI-library, restpunten

Hoort bij `docs/03-fasen.md`, toegevoegd op 16 november 2026 op verzoek van David. Dit zijn de punten uit
`docs/ui/controle.md` die na fase 39 en 40 op nee bleven (zie de overdrachten). Spec 0.16, aannames 0.37.
Model: Sonnet (veel kleine, losse wijzigingen over de schermen).

**Doel.** Wat in fase 39 en 40 voor een deel van de schermen is gedaan, geldt daarna voor alle schermen: overal
een skelet, tikdoelen van 44 px, zichtbare labels, het juiste toetsenbord en een fouttoestand waarmee je opnieuw
kunt proberen. De gekozen editie staat in de URL, en een demo met lange namen en veel rijen laat zien dat niets
breekt.

- **Eisen:** AFW-11 t/m AFW-16 (nieuw)
- **Aannames:** AAN-103 (nieuw)
- **Leest:** spec §8 AFW; `docs/ui/controle.md`, `docs/ui/flows.md` F5, `docs/ui/interactie.md` §2 en §7,
  `docs/ui/mobiel.md` §2 en §3, `docs/ui/data.md`; `docs/overdracht/fase-39.md` en `fase-40.md`;
  `src/web/components/skelet.js`, `src/web/dom.js`, `src/web/screens/voortgang.js` (`editieKeuze`), `src/web/app.js`
  (routes en `params`), `test/fixtures/` en `maakVolledigeDemo`; `scripts/schermen.mjs`.
- **Raakt:**
  - skelet (`maakSkelet`) op de zestien schermen die nog "Laden…" tonen: accommodaties, accommodatie-beheer,
    afrekening, archief, boodschappen, carpool, detail, editie-nieuw, kamers, kookbeurten, leden, lijsten-beheer,
    programma, stappen-beheer, uitnodigen, vragen-beheer. Daarna komt "Laden…" als tekst nergens meer voor (AFW-11);
  - tikdoelen en labels: `.mee-weg` en elk ander klikdoel onder 44 px (zoek op `min-height` en `height` onder 44 in
    `app.css`) groeit tot `--tap-min`, zonder dat de rij visueel groter wordt (opvulling of `::after`). Velden op
    Meenemen, Kamers, Carpool en Kookbeurten krijgen een zichtbaar label; in een dichte rij een klein label boven
    het veld (`t-small`) (AFW-12);
  - indrukken: `.post-rij`, `.detail-knop` en `.strip .col` reageren zoals de knoppen uit AFW-2. Rijen krijgen alleen
    de sluier, geen schaal (interactie.md §6) (AFW-12);
  - toetsenbord: elk veld met `inputmode`, `type` en `autocomplete` naar zijn inhoud: bedragen `inputmode="decimal"`,
    aantallen `numeric`, de pincode `numeric` met `autocomplete="one-time-code"` alleen waar het een eenmalige code
    is, voornaam `given-name`, vrije tekst `off`. Het actieve veld en de verzendknop blijven boven het
    schermtoetsenbord (`scrollIntoView` bij focus waar dat nodig is) (AFW-13);
  - fouttoestand: een scherm dat niet kan laden toont in gewone taal wat er mis is (via `leesbareMelding`) met een
    knop "Opnieuw proberen" die het laden herhaalt; menu, stappenbalk en profielmenu blijven bruikbaar. Eén helper
    `maakFout({ fout, opnieuw })` in `src/web/components/`, gebruikt door alle schermen (AFW-14);
  - de editiekeuze schrijft `?editie=<id>` in de hash met `history.replaceState`, zodat verversen en terug dezelfde
    editie tonen; de schermen lezen `params.editie` al. Zonder parameter geldt de bestaande keuze (AAN-103, AFW-15);
  - een grote demo: `maakVolledigeDemo({ groot: true })` met een deelnemer met een naam van 40 tekens, een
    accommodatienaam van 80 tekens, 200 meeneemitems, 150 uitgaven en 30 deelnemers; `npm run demo -- --groot` en
    `npm run schermen -- --groot`. Op alle schermen: lange tekst kapt netjes af en is volledig te lezen (`title` of
    uitklappen), getallen onder elkaar hebben `tabular-nums` (`t-num`), koppen `text-wrap: balance`, en de pagina
    scrolt niet horizontaal op 360 px (AFW-16).
- **Niet:** het profielmenu blijft eigen bouw; ombouwen naar de Popover-API is een losse keuze voor later;
  `grid-template-rows` en kleurovergangen blijven, beweging.md §5 schrijft
  het uitklappen zo voor.
- **Klaar als:** `npm run check` groen, en tests voor:
  - op elk van de zestien schermen met 800 ms vertraging een skelet en nergens de tekst "Laden…" (AFW-11);
  - Playwright op 390 px: elk zichtbaar klikdoel op Meenemen, Kamers, Carpool, Kookbeurten en Wie betaalt wat is
    minstens 44 × 44 px; elk invoerveld heeft een zichtbaar `<label>` (AFW-12);
  - een unittest of e2e die per invoerveld van Invullen, Uitgaven, Pincode en Leden `inputmode`/`autocomplete`
    controleert (AFW-13);
  - de nepbackend geeft één keer `storing`: het scherm toont de fout met "Opnieuw proberen", één klik laadt het
    scherm (AFW-14);
  - kies editie 2026 op Wie betaalt wat, ververs: nog steeds 2026; terug in de browser geeft het vorige scherm
    (AFW-15, AAN-103 in de testnaam);
  - met de grote demo op 360 en 1280 px: geen horizontale scroll op elk scherm en de naam van 40 tekens breekt geen
    rij (AFW-16).

## Bouwen

Per eis eerst een test. Gebruik de bestaande helpers (`maakSkelet`, `veldFout`, `knopBezig`, `melding`) en voeg
geen tweede variant toe. Waarden alleen uit `beweging.css` en `tokens.css`. Loop aan het eind `docs/ui/controle.md`
helemaal langs voor alle schermen en zet in de overdracht wat nee blijft en waarom.

## Afsluiten

`npm run check` groen; commit `fase 41: afwerking UI-library, restpunten (AFW-11, AFW-12, AFW-13, AFW-14, AFW-15,
AFW-16, AAN-103)`; `docs/overdracht/fase-41.md`; één regel in het sessielog van MEMORY.md. Geen nieuwe scriptversie
nodig.
