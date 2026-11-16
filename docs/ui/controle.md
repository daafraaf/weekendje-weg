# Controle: de lijst voor een scherm af is

Loop deze lijst langs aan het eind van elke bouwfase met een scherm, en bij een review van
een ontwerp. Elk punt is met ja of nee te beantwoorden. Een nee is een bevinding met het
bestand en de regel erbij. Achter elk blok staat waar de uitleg staat.

## Bouwstenen (bibliotheken.md)

- [ ] Geen zelfgebouwde toast, dialoog, drawer, menu, commandomenu of getalanimatie waar de
      library een bouwsteen voor aanwijst.
- [ ] Geen losse milliseconden, krommen, afstanden of schaduwen in componenten; alles via
      tokens.

## Toestanden (flows.md F4 en F5)

- [ ] Het scherm is bekeken met vijf sets gegevens: demo, ergste geval, leeg, precies één,
      duizend rijen.
- [ ] Leeg, laden, fout en vol zijn alle vier gebouwd.
- [ ] Geen "geen gegevens" tijdens het laden. Geen spinner die korter dan 300 ms flitst.
- [ ] Niets verspringt als inhoud binnenkomt, een knop van tekst wisselt of een fout
      verschijnt.

## Reactie (interactie.md)

- [ ] Elke knop heeft rust, hover (alleen met muis), ingedrukt, focus, bezig en uit.
- [ ] Elke actie geeft binnen 100 ms een zichtbare reactie.
- [ ] De bevestiging zit op de plek van de actie; meldingen alleen waar F7 het zegt.
- [ ] Wat terug kan heeft Ongedaan maken; wat niet terug kan vraagt bevestiging met de naam
      erbij.
- [ ] Formulieren: label boven het veld, controle bij verlaten, fout onder het veld, focus
      naar de eerste fout, invoer blijft staan.

## Beweging (beweging.md)

- [ ] Hooguit één opvallend moment op dit scherm, en de designbrief wijst het aan.
- [ ] Niets beweegt bij typen, sorteren, filteren of andere toetsenbordacties.
- [ ] Gewone overgangen onder de 300 ms; vertrekken sneller dan binnenkomen.
- [ ] Alleen `transform`, `opacity` en `filter` worden geanimeerd. Nergens `transition: all`.
- [ ] Met "minder beweging" aan blijft alleen vervagen over.

## Vorm (vormgeving.md, details.md)

- [ ] Eén hoofdactie per scherm is gevuld; de rest is stiller.
- [ ] Afstanden komen uit de schaal van 4. Groepen zijn herkenbaar aan ruimte.
- [ ] Tekstcontrast minstens 4,5 op 1, randen en iconen 3 op 1, in licht en in donker.
- [ ] Status is nooit alleen kleur.
- [ ] Geneste hoeken zijn concentrisch. Schaduwen hebben twee lagen en één lichtrichting.
- [ ] Getallen die veranderen of onder elkaar staan hebben `tabular-nums`.
- [ ] Koppen `text-wrap: balance`; lange tekst kapt netjes af en is volledig op te vragen.
- [ ] Geen kenmerk uit `details.md` §8 (het AI-uiterlijk).

## Toetsenbord en toegankelijkheid (interactie.md §7)

- [ ] Alles is met Tab te bereiken in een logische volgorde; focus is altijd zichtbaar en
      verdwijnt niet achter een vaste balk.
- [ ] Escape sluit de bovenste laag en de focus keert terug naar de knop.
- [ ] Klikbare dingen zijn `<button>` of `<a>`. Icoonknoppen hebben een `aria-label`.
- [ ] Slepen en vegen hebben een alternatief met een knop.
- [ ] Wat buiten beeld verandert meldt zich via `aria-live`.
- [ ] De pagina werkt op 200% zoom en plakken is nergens geblokkeerd.

## Telefoon (mobiel.md)

- [ ] Bekeken op een echte iPhone in Safari, staand, in licht en donker.
- [ ] Tikdoelen minstens 44 px; velden minstens 16 px letter.
- [ ] Hoogte in `dvh`; vaste balken houden afstand van de veilige rand.
- [ ] Het toetsenbord bedekt het actieve veld en de verzendknop niet; elk veld heeft het
      juiste `inputmode` en `autocomplete`.
- [ ] Een open sheet of dialoog scrollt de pagina erachter niet mee.

## Tekst (tekst.md)

- [ ] Knoppen beginnen met een werkwoord en zeggen wat er gebeurt.
- [ ] Foutmeldingen zeggen wat te doen, zonder "ongeldig" of "sorry".
- [ ] Geld, datums en meervoud lopen via `Intl` of `UI.opmaak`.
- [ ] Dezelfde zaak heet overal hetzelfde als in de GLOSSARY.

## Geheugen (details.md §6)

- [ ] Filter, tab, periode en sortering staan in de URL; verversen en de terugknop geven
      hetzelfde scherm.
- [ ] De titel van het tabblad zegt waar je bent.

## Geautomatiseerd waar het kan

In een repo met Playwright loopt een deel hiervan mee in de checks: axe voor contrast en
labels (zit al in STEP en Greenapples), een schermafdruk per toestand op 390 en 1440 px in
licht en donker, en een zoekopdracht op `transition: all`, `100vh` en losse `ms`-waarden
buiten `tokens.css`.
