# UI-library Werkplaats

Versie 0.2, 16 november 2026. De gedeelde bron voor hoe apps van David zich gedragen: welke
bouwstenen we pakken, hoe knoppen, getallen en meldingen reageren, en hoe schermen bewegen.
Het doel is dat een nieuw project hier uit put en niets opnieuw verzint.

Aanleiding is de video "UI Libraries for Claude Code (Ban the AI Look)" van Griffin
Wooldridge. Zijn punt: AI bouwt een toast, drawer of commandomenu elke keer vanaf nul met
standaardopmaak en slaat dan precies de details over waardoor een product af voelt. De
oplossing is andermans smaak lenen via bestaande bouwstenen en die daarna eigen maken.

## De standaardregel

Deze regel staat in de Werkplaats-CLAUDE.md en gaat via het sjabloon mee naar elke repo.

1. Bouw geen toast, dialoog, drawer, menu, commandomenu, datumkiezer of getalanimatie vanaf
   nul. Pak de bouwsteen uit `bibliotheken.md` die bij de stack past.
2. Beweging en reactie komen uit `tokens.css`. Geen losse milliseconden of krommen in
   componenten.
3. Elk scherm heeft de toestanden leeg, laden, fout en vol, en elke actie geeft
   terugkoppeling volgens `interactie.md` en `flows.md`.
4. Hooguit één opvallend moment per scherm. De rest is rustig.
5. `prefers-reduced-motion` wordt gevolgd en alles werkt met het toetsenbord.
6. Een fase met een scherm sluit af met `controle.md`.
7. Wijkt een project af, dan staat dat met reden in de designbrief.

## Wat staat waar

| Bestand | Inhoud | Lees je wanneer |
|---|---|---|
| `principes.md` | De smaak in tien regels | Bij de designbrief |
| `vormgeving.md` | Hiërarchie, ruimte, letter, kleur, donker, diepte, schermbreedte | Bij de designbrief en het thema |
| `bibliotheken.md` | Welke bouwsteen per behoefte, per stack, met status | Bij de spec (§3 stack, §9 design) en bij elke nieuwe component |
| `interactie.md` | Knoppen, velden, meldingen, lagen, toetsenbord | Bij het bouwen van een scherm |
| `beweging.md` | Duur, easing, getallen, tekst, opbouw | Bij alles wat beweegt |
| `flows.md` | Opslaan, verwijderen, laden, lege toestanden, formulieren | Bij het interview en de spec |
| `data.md` | Tabellen, lijsten, dashboards, status | Bij elk scherm met gegevens |
| `mobiel.md` | Basis voor de iPhone, velden, tikken, gebaren, sheets | Bij elk scherm dat op de telefoon draait |
| `tekst.md` | Toon, knopteksten, foutmeldingen, getallen en datums | Bij elke UI-tekst |
| `details.md` | De afwerking die AI overslaat, en het AI-uiterlijk herkennen | Voor het afronden van een scherm |
| `controle.md` | Afvinklijst voor een scherm af is | Aan het eind van elke fase met een scherm |
| `tokens.css` | De waarden als CSS-variabelen | Kopieer naar het project |
| `recepten.css`, `recepten.js` | Werkende uitvoering zonder framework | Projecten zonder build-stap nemen ze over; React-projecten gebruiken ze als referentie |
| `voorbeelden.html` | Alles in werking, open in de browser | Om te kijken en te kiezen |
| `eigen-saus.md` | Davids eigen voorkeuren en afwijkingen | Altijd, gaat boven de rest |
| `inventaris-projecten.md` | Stand van de bestaande apps en wat later te wisselen valt | Bij onderhoud van een bestaand project |

## Twee sporen

Davids projecten vallen in twee groepen en de library bedient beide.

**React met Tailwind** (STEP, Greenapples, PLM-Lite). Hier gelden de libraries uit de video:
shadcn/ui als fundament, Sonner, cmdk en NumberFlow als specialisten. `tokens.css` gaat in
`globals.css` en de componenten verwijzen ernaar.

**Zonder framework of build-stap** (Life, Weekendje weg). Hier komen de bouwstenen van de
browser zelf: `<dialog>`, de Popover-API, `@starting-style`, View Transitions. De recepten in
deze map zijn daarvoor geschreven en kunnen zo mee.

## In de keten

- `/grill-spec`: de flows uit `flows.md` zijn de standaard. Alleen afwijkingen komen in het
  interview aan bod.
- `/naar-spec`: §3 noemt de bouwstenen uit `bibliotheken.md`, §9 verwijst naar deze library.
- Designbrief: §3 Beweging begint bij `tokens.css` en beschrijft alleen wat het project
  anders wil en wat het ene opvallende moment is.
- `/overdracht`: kopieert de map als `docs/ui/` naar de repo, zonder
  `inventaris-projecten.md`. De CLAUDE.md van de repo wijst ernaar.

## Onderhoud

Een patroon dat in een project goed uitpakt, komt hier terug: de regel in het juiste
md-bestand, de waarde in `tokens.css`, een blok in `voorbeelden.html`. Verhoog dan het
versienummer bovenaan en zet een regel in het sessielog van de Werkplaats. Libraries
verouderen; controleer de status in `bibliotheken.md` bij de start van een nieuw project.

## Bronnen

De bestanden uit versie 0.2 hebben elk hun eigen bronnenlijst onderaan. Hieronder de
bronnen van versie 0.1.

- Video: https://www.youtube.com/watch?v=zsCGS-Yzjnw
- Skills van Emil Kowalski, waaronder pick-ui-library en emil-design-eng: https://github.com/emilkowalski/skills
- Emil Kowalski over animatie: https://emilkowal.ski/ui/7-practical-animation-tips en https://emilkowal.ski/ui/you-dont-need-animations
- Material 3 motion, waarden uit de Android-bron: https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md
- Material state layers: https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-state.scss
- WCAG 2.2 tikdoelen: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Minder beweging: https://web.dev/articles/prefers-reduced-motion
- shadcn stapt over op Base UI: https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default
- De designbrief van Life (§3 Beweging), waar een deel van deze waarden al in de praktijk stond.
