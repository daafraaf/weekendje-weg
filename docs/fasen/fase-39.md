
# Fase 39: Afwerking volgens de UI-library, basis

Hoort bij `docs/03-fasen.md`, toegevoegd op 16 november 2026 op verzoek van David na de review tegen de
UI-library van de Werkplaats (v0.2). Spec 0.15, aannames 0.34. Fase 40 bouwt hierop verder.
Model: Opus (raakt alle schermen en de CSS).

**Doel.** Elke tik en klik reageert direct en voelt hetzelfde als in Davids andere apps. Beweging en reactie komen
uit de tokens van de library; kleur, letter, radius en ruimte blijven van het ontwerp van Weekendje weg (AAN-101).
Daarnaast de kleine reparaties uit de review: velden zoomen niet meer in op een iPhone, de hoogte klopt met de
adresbalk, de tab zegt waar je bent en een foutveld is ook voor een schermlezer fout.

- **Eisen:** AFW-1, AFW-2, AFW-3, AFW-4, AFW-5, AFW-6 (nieuw)
- **Aannames:** AAN-101 (nieuw)
- **Leest:** spec §8 AFW, §9; `docs/ui/README.md`, `docs/ui/interactie.md` §1, §2 en §7, `docs/ui/beweging.md`
  §2, §3 en §7, `docs/ui/controle.md`; `src/web/css/tokens.css`, `src/web/css/app.css`, `src/web/app.js`
  (routes en `TITEL_OP_SCHERM`); de schermen met formuliervelden (zoek op `class: 'field'`); overdracht van fase 38.
- **Raakt:**
  - `docs/ui/` staat er al (kopie van de library v0.2 van 16 november, zonder `inventaris-projecten.md`); niet
    wijzigen. CLAUDE.md krijgt onder Afspraken één regel die ernaar wijst;
  - `src/web/css/beweging.css` (nieuw, gebundeld zoals `tokens.css`): de tokens voor duur, easing, druk, sluier,
    uit-dekking, focus en het blok voor minder beweging uit `docs/ui/tokens.css`, met de naam `--ui-*`. Ruimte,
    tekstmaten, radius, schaduw en z-index van de library gaan niet mee (AAN-101);
  - `app.css`: elke losse duur of kromme (`.2s`, `.15s`, `ease`, `.8s` van de spinner mag blijven) wordt een token;
    nergens `transition: all`. Minder beweging zet beweging niet meer helemaal uit maar laat vervagen over
    (beweging.md §7); de spinner blijft draaien (AFW-1);
  - knoppen (`.btn`, `.btn-plain`, `.icon-btn`, `.segm button`, `.drieknop`, `.band`, menu-items, profielmenu):
    indrukken met `--ui-druk-schaal` en sluier in `--ui-dur-1`; hover alleen binnen
    `@media (hover: hover) and (pointer: fine)`; uit met `--ui-uit-dekking` zonder hover of schaal (AFW-2).
    Bezig blijft `data-schrijft` met `aria-busy`, maar de knop houdt zijn breedte (AFW-2);
  - `.field` en elke `input`, `select` en `textarea` minstens 16 px letter; ook de pinvakjes en het tagveld (AFW-3);
  - `100vh` wordt `100dvh` met `100vh` als terugval ervoor (AFW-4);
  - `src/web/app.js`: bij elke route `document.title` = "Schermnaam · Editietitel · Weekendje weg", zonder editie
    "Schermnaam · Weekendje weg"; namen uit `MENU` en `STAPNAMEN`, beheerschermen uit `BEHEER_SCHERMEN` (AFW-5);
  - formulieren: een veld met een fout krijgt `aria-invalid="true"` en `aria-describedby` naar de fouttekst onder
    het veld; bij opslaan met fouten gaat de focus naar het eerste foute veld; de fout verdwijnt tijdens typen zodra
    de waarde klopt; de fouttekst schuift open zonder dat de rest verspringt (vaste ruimte of `grid-template-rows`).
    Eén helper `veldFout(veld, tekst)` in `src/web/dom.js` die alle schermen gebruiken (AFW-6).
- **Klaar als:** `npm run check` groen, en tests voor:
  - een bronregel in `check-bronregels.mjs`: geen `transition: all`, geen `100vh` zonder `dvh` erna, geen losse
    `ms`/`s`-duur of `cubic-bezier` in `app.css` buiten de spinner (AFW-1, AFW-4);
  - Playwright: elke zichtbare `.btn` heeft na `mouse.down()` een `transform` met schaal 0,97; met
    `reducedMotion: 'reduce'` schaal 1 (AFW-2, AAN-101 in de testnaam);
  - Playwright op 390 px: de berekende `font-size` van elk invoerveld op Invullen, Pincode, Uitgaven en Leden is
    minstens 16 px (AFW-3);
  - `document.title` op Start, Weekendje prikker en Leden (AFW-5);
  - invullen met een fout budget: het veld heeft `aria-invalid`, de focus staat erop, de fout is via
    `aria-describedby` gekoppeld en verdwijnt na een geldig bedrag (AFW-6);
  - de bestaande schermfoto's (`npm run schermen`) op 390 en 1280 px, licht en donker, tonen geen verschuiving
    van de lay-out ten opzichte van fase 38; afwijkingen noemt de overdracht.

## Bouwen

Eerst `beweging.css` en de knoppen, dan de reparaties. Neem uit `docs/ui/recepten.css` alleen regels over, geen
klassen `.ui-*` als component: de app houdt haar eigen klassen. Kleur voor de sluier via `color-mix` met
`--text-primary`; controleer contrast in donker. Loop aan het eind `docs/ui/controle.md` langs voor de blokken
Bouwstenen, Reactie, Beweging en Telefoon en zet wat nee blijft in de overdracht.

## Afsluiten

`npm run check` groen; commit `fase 39: afwerking UI-library, basis (AFW-1, AFW-2, AFW-3, AFW-4, AFW-5, AFW-6,
AAN-101)`; `docs/overdracht/fase-39.md`; één regel in het sessielog van MEMORY.md. Geen nieuwe scriptversie nodig.
