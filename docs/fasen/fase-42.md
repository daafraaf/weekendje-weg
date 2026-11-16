
# Fase 42: Feedback op de telefoon en Weekendje prikker

Hoort bij `docs/03-fasen.md`, toegevoegd op 16 november 2026 na Davids test op de iPhone en een tweede ronde langs
`docs/ui/`. Spec 0.17, aannames 0.39. Alleen voorkant; geen nieuwe actie.
Model: Opus (prikker en menu zijn ontwerpkeuzes).

**Doel.** Wat op de telefoon gek oogt, wordt rustig: de maandkop breekt niet meer, het menu verspringt niet, een
keuzelijst is even hoog als een veld en de veeghint is weer goed te zien. Op Weekendje prikker legt de organisator
het weekend vast met één tik op het blok van de voorkeursdatum of een van de drie die erop volgen.

- **Eisen:** KAL-13, NAV-16, AFW-17, AFW-18, OVZ-8 (nieuw); KAL-11, NAV-12, OVZ-5, ACC-1 (aangepast)
- **Aannames:** AAN-104 (nieuw); AAN-92 en AAN-63 aangepast
- **Leest:** spec §7.5.2, §7.6, §8 KAL-11, KAL-13, NAV-12, NAV-16, OVZ-5, OVZ-8, ACC-1, AFW-17, AFW-18;
  `docs/ui/interactie.md` §1, §2, §6 en §8, `docs/ui/mobiel.md` §2 en §3, `docs/ui/flows.md` F3 en F7;
  `src/web/components/kalender.js`, `components/weekendkeuze.js`, `components/menu.js`, `components/melding.js`,
  `screens/overzicht.js`, `screens/accommodatie-beheer.js` (gebruikt `weekendkeuze`), `css/app.css`,
  `css/beweging.css`; overdracht van fase 41; artboard Overzicht uit `docs/design/README.md`.
- **Raakt:**
  - maandkop op mobiel (KAL-13): onder 768 px staat "voorkeursmaand" met de ster op een eigen regel onder de rij
    pijl · maandnaam · Hele maand · pijl, gecentreerd. De maandnaam breekt nooit (`white-space: nowrap`). Een maand
    zonder voorkeur krijgt geen lege regel, maar de kop houdt wel dezelfde hoogte bij het vegen (vaste
    `min-height`), zodat het blad niet verspringt;
  - veeghint (KAL-11, AAN-92): terug naar 48 px links, 16 px rechts en terug in ongeveer 1,1 s, zoals vóór fase 40,
    met `--ui-ease-uit`. Afstand en duur als `--ww-duw-*` in `beweging.css`. Dit blijft het ene opvallende moment
    van Invullen; minder beweging houdt de tekst;
  - onderste menu (NAV-12, NAV-16): op mobiel alleen iconen, ook bij het actieve item. Het actieve item heeft de
    blauwe ovaal en de stip voor de huidige stap; geen label meer, zodat icoon en ovaal nooit van plek of maat
    veranderen. `aria-label` met de volle naam blijft, de desktopzijbalk houdt zijn labels. De library noemt vijf
    plekken als maximum voor een onderbalk; Weekendje weg houdt er zeven (NAV-10) en de designbrief §9 noemt die
    afwijking met reden;
  - keuzelijsten (AFW-17): `select.field` krijgt `appearance: none`, dezelfde hoogte, rand, radius en opvulling als
    `.field`, en een eigen pijl als `background-image` (SVG als `data:`-URL, toegestaan door `img-src` in de CSP),
    in licht en donker. Ook een gekozen waarde maakt het vak niet kleiner. Geldt voor elke `select` in de app;
  - toetsenbord en toegankelijkheid (AFW-18): `enterkeyhint` op velden in formulieren ("next" tussen velden,
    "done" of "send" op het laatste), `autocapitalize="off"` op codes en e-mail; op desktop een link "Naar de
    inhoud" als eerste tabstop; icoonknoppen zonder zichtbare tekst krijgen op desktop een tooltip (`title` mag,
    het label blijft `aria-label`);
  - Weekendje prikker (OVZ-5, OVZ-8, ACC-1, AAN-104): bovenaan het blok Voorkeursdatum, daaronder "Ook goed" met
    plek 2 tot en met 4 (de top 5 als lijst vervalt). Voor de organisator zijn deze vier blokken knoppen: het hele
    blok is tikbaar, met een duidelijk teken dat het kan (rand in accentkleur, een regel "Tik om vast te leggen"
    of de knoptekst "Leg vast" rechts in het blok, en de indrukreactie uit AFW-2). Een tik legt het weekend
    meteen vast; een melding biedt 8 s "Ongedaan maken", wat het weekend weer losmaakt (AAN-104). Daaronder een
    stille knop "Ander weekend kiezen" die de keuzelijst opent met alle weekenden die deelnemers konden invullen
    (AAN-63). Het aparte blok "Weekend vastleggen" verdwijnt op deze pagina; vastgelegd toont het blok van dat
    weekend "Vastgelegd" en de bestaande losmaakknop. Deelnemers zien dezelfde blokken zonder tik. Accommodaties
    beheren gebruikt dezelfde `weekendkeuze` en volgt mee.
- **Klaar als:** `npm run check` groen, en tests voor:
  - op 375 px in april en mei: de maandnaam staat op één regel en "voorkeursmaand" op één regel eronder; de hoogte
    van de kop is gelijk voor april en maart (KAL-13);
  - de veeghint verschuift 48 px en duurt ongeveer 1,1 s; met minder beweging niet (KAL-11, AAN-92);
  - wissel tussen alle zeven menu-items op 375 px: positie en maat van elk icoon blijven gelijk binnen 1 px en er is
    geen zichtbare tekst in het menu (NAV-12, NAV-16);
  - op Uitgave toevoegen zijn omschrijving, bedrag en categorie even hoog, voor en na het kiezen van een categorie
    (AFW-17), in Chromium en WebKit;
  - `enterkeyhint` op Invullen en Uitgaven, de link Naar de inhoud op 1280 px (AFW-18);
  - de organisator tikt op het blok van plek 3: het weekend is vastgelegd; Ongedaan maken binnen 8 s maakt het los;
    een deelnemer kan niet tikken; "Ander weekend kiezen" legt een weekend uit de lijst vast (OVZ-8, ACC-1,
    AAN-104 in de testnaam);
  - de prikker toont de voorkeursdatum en precies drie blokken onder "Ook goed", nooit dezelfde datum twee keer
    (OVZ-5).

## Bouwen

Per eis eerst een test. Gebruik `melding`, `knopBezig` en de tokens uit `beweging.css`; geen nieuwe losse waarden.
Het blok als knop is een `<button>` met de tekst van het weekend als naam, niet een `div` met een klik. Loop aan het
eind `docs/ui/controle.md` langs voor Invullen, Weekendje prikker en Uitgaven en zet wat nee blijft in de
overdracht.

## Afsluiten

`npm run check` groen; commit `fase 42: feedback telefoon en Weekendje prikker (KAL-11, KAL-13, NAV-12, NAV-16,
OVZ-5, OVZ-8, ACC-1, AFW-17, AFW-18, AAN-63, AAN-92, AAN-104)`; `docs/overdracht/fase-42.md`; één regel in het
sessielog van MEMORY.md. Geen nieuwe scriptversie nodig.
