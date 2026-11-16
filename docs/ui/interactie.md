# Interactie: hoe elementen reageren

Waarden staan in `tokens.css`, de uitvoering in `recepten.css` en `recepten.js`, het
resultaat in `voorbeelden.html`.

## 1. Knoppen

| Toestand | Gedrag |
|---|---|
| Rust | Eén hoofdknop per scherm of dialoog in de accentkleur. De rest is stil (rand of alleen tekst). |
| Hover | Sluier van 8% van de tekstkleur over het vlak, in 160 ms. Alleen achter `@media (hover: hover) and (pointer: fine)`, anders blijft de kleur hangen na een tik op een telefoon. |
| Indrukken | Schaal 0,97 en sluier 12%, in 100 ms. Het indrukken mag nooit wachten op het netwerk. |
| Focus | Ring van 2 px op 2 px afstand in de accentkleur, alleen bij `:focus-visible`. Nooit `outline: none` zonder vervanging. |
| Bezig | De knop houdt zijn breedte. Na 150 ms maakt de tekst plaats voor een spinner. Een tweede klik doet niets. |
| Gelukt | De tekst in de knop wisselt kort ("Bewaard", 1,8 s) en keert terug. Geen aparte melding voor iets wat de gebruiker net zelf deed en ziet. |
| Uit | Dekking 0,45, geen hover, geen schaal. Leg uit waarom de knop uit staat als dat niet vanzelf spreekt, met een regel eronder of een tooltip. |
| Gevaarlijk | Foutkleur, en nooit de standaardknop bij Enter. |

Verder:

- Tikdoel minstens 44 px op een aanraakscherm, 32 px in een dichte pc-lijst. WCAG 2.2 eist
  24 px als ondergrens; Material rekent met 48. Een klein icoon krijgt opvulling tot de maat.
- Tekst op een knop is een werkwoord en zegt wat er gebeurt: "Editie archiveren", niet "OK".
- De volgorde in een dialoog is overal dezelfde: annuleren links, de actie rechts.
- Een icoonknop heeft een `aria-label` en op de pc een tooltip.
- Schakelaar: werkt direct, zonder knop Opslaan. Het bolletje beweegt met de lichte veer.

## 2. Velden en formulieren

- Elk veld heeft een zichtbaar label. Een placeholder is een voorbeeld en geen label.
- Controle bij het verlaten van het veld, niet tijdens het typen. Staat er eenmaal een fout,
  dan verdwijnt die wel tijdens het typen zodra de waarde klopt.
- De fout staat onder het veld, zegt wat er mis is en wat wel werkt, en schuift open zonder
  dat de rest verspringt. Het veld krijgt `aria-invalid` en de fout hangt eraan met
  `aria-describedby`.
- Verzenden met een fout: focus gaat naar het eerste foute veld.
- Op de telefoon het juiste toetsenbord (`inputmode`, `type`) en minstens 16 px letter, anders
  zoomt iOS in.
- Getallen en bedragen rechts uitgelijnd met `tabular-nums`. Bedragen invoeren met komma.
- Wat automatisch bewaart, laat dat zien met een rustige regel ("Opslaan…", "Opgeslagen",
  "Niet opgeslagen, opnieuw proberen"), zoals in Weekendje weg.

## 3. Meldingen

- Een melding is voor iets wat de gebruiker anders niet ziet: werk op de achtergrond, een
  actie waarvan het resultaat buiten beeld valt, of iets wat ongedaan kan.
- Rechtsonder op de pc, onderaan over de volle breedte op de telefoon, boven de veilige rand.
- Nieuwste voorop. Hooguit drie zichtbaar; oudere liggen eronder, iets kleiner. Met de muis
  erboven schuiven ze uit elkaar en staat de klok stil.
- Gewone melding 4 seconden. Met een actie (Ongedaan maken) 8 seconden.
- Een fout verdwijnt niet vanzelf als de gebruiker iets moet doen. Dan hoort ze bij de plek
  van de fout en niet in een melding.
- `role="status"` voor gewoon, `role="alert"` voor een fout. De tekst is één zin.
- In React: Sonner. Zonder framework: `UI.melding`.

## 4. Lagen: dialoog, sheet, popover, menu

- Een dialoog onderbreekt. Gebruik hem voor een keuze die nu moet, niet voor informatie.
- Opent vanaf schaal 0,96 met vervagen in 240 ms en sluit sneller (160 ms). Nooit vanaf
  schaal 0. Een popover of menu groeit vanuit de knop die hem opende; een dialoog blijft in
  het midden.
- Focus gaat naar binnen en blijft daar. Escape sluit de bovenste laag. Na sluiten keert de
  focus terug naar de knop.
- Een klik op de achtergrond sluit, behalve als er ingevulde gegevens verloren gaan.
- Sheet op de telefoon: schuift van onder in 320 ms, de achtergrond dimt mee, hij is te
  slepen aan het hele vlak. Loslaten voor 30% veert terug, een snelle veeg sluit. Vanaf
  700 px breed wordt het een gewone dialoog.
- Tooltip: verschijnt na een korte wachttijd. Ga je door naar de buurknop, dan verschijnt
  die van de buur direct, zonder wachttijd en zonder animatie.
- Menu: pijltjes lopen door de items, typen springt naar het item, Enter kiest.

## 5. Commandomenu

Alleen in apps met veel schermen of objecten (STEP, Greenapples, PLM-Lite). Opent met
Ctrl+K, zoekt direct, pijltjes en Enter werken, Escape sluit. Geen animatie op de lijst
tijdens het typen: dit is een toetsenbordactie die vaak voorkomt. In React: cmdk.

## 6. Lijsten en tabellen

- Een rij die je kunt openen reageert als geheel op hover en heeft één duidelijke klikplek.
- Sorteren en filteren werken direct, zonder animatie op de rijen.
- Een rij die verdwijnt (verwijderd, afgevinkt) klapt in 240 ms dicht, zodat de rest niet
  springt. Een nieuwe rij licht kort op.
- Selectie van meerdere rijen toont een balk met het aantal en de acties.
- Cijferkolommen rechts uitgelijnd met `tabular-nums`.

## 7. Toetsenbord en toegankelijkheid

- Alles wat klikbaar is, is een `<button>` of `<a>`. Geen `div` met een klik.
- Tabvolgorde volgt het scherm. Een sprong naar de inhoud bovenaan in apps met een menu.
- Contrast minstens AA. Kleur is nooit de enige drager: een status heeft ook tekst of icoon.
- Slepen heeft altijd een alternatief met het toetsenbord.
- Wat verandert zonder dat de gebruiker ernaar kijkt, meldt zich via een `aria-live`-regel.

## 8. Keuze en status

- **Segmentkeuze** voor twee tot vijf opties die elkaar uitsluiten en direct werken
  (periode, weergave). Het gekozen vlak schuift mee in 240 ms. Het zijn radioknoppen, dus
  de pijltjes werken. Meer dan vijf opties wordt een select. Uitvoering: `.ui-segment`.
- **Tabs** wisselen inhoud van hetzelfde niveau, zonder overgang op de inhoud. De gekozen
  tab staat in de URL.
- **Statuspil:** kleur, bolletje en tekst samen (`.ui-pil`). Zie `data.md` §4.
- **Voortgangsbalk** voor werk met een bekend einde, altijd met tekst erbij die zegt wat er
  gebeurt. Voor onbekende duur een spinner of skelet.
- **Bewaarstatus** bij automatisch bewaren: een rustige regel "Opslaan…", "Opgeslagen" of
  "Niet opgeslagen, opnieuw proberen" (`.ui-status`), op een vaste plek in de kop.
- **Tooltip** wacht 400 ms, verdwijnt direct en verschijnt ook bij focus. Hij benoemt een
  icoon; uitleg die nodig is om verder te kunnen staat op de pagina.
- **Sneltoetsen** bestaan alleen voor wat vaak gebeurt en staan zichtbaar vermeld, in het
  menu of de tooltip (`.ui-toets`). Losse letters werken niet tijdens het typen in een veld.
  Registreren met `UI.sneltoets`.
