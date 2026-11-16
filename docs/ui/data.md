# Gegevens: tabellen, lijsten en dashboards

Bijna al Davids apps draaien om gegevens: uren, facturen, onderdelen, uitgaven, een
afrekening. Dit zijn de vaste keuzes. Voor grafieken zelf geldt daarnaast de skill dataviz.

## 1. Tabel

- Tekst links, getallen rechts, en de kop lijnt uit met zijn kolom. Niets gecentreerd.
- Getallen met gelijke cijferbreedte en overal hetzelfde aantal decimalen, zodat de komma's
  onder elkaar staan.
- Rijen scheiden met een lichte lijn of alleen ruimte. Een rij licht op onder de muis.
  Zebrastrepen alleen bij heel brede tabellen.
- Rijhoogte 34 px in een dichte tabel op de pc, 44 px op een aanraakscherm
  (`--ui-rij-dicht`, `--ui-rij`).
- De kop blijft staan bij scrollen. Bij een brede tabel ook de eerste kolom.
- Sorteren per kolom met een klik op de kop. De kolom waarop gesorteerd is toont de
  richting (`aria-sort`). Sorteren en filteren gebeuren zonder animatie.
- Staat er een filter aan, dan is dat zichtbaar, met het aantal resultaten en een knop om
  het te wissen.
- Hooguit één of twee acties in de rij zelf. De rest zit achter een menu of op het
  detailscherm.
- Meerdere rijen kiezen met vinkjes; er verschijnt een balk met het aantal en de acties.
- Een rij bewerken in een zijpaneel of op de plek zelf, zodat de tabel in beeld blijft. Een
  dialoog over de tabel heen is de laatste keus.
- Lijsten waarin iemand iets zoekt of vergelijkt krijgen pagina's of "Meer laden". Eindeloos
  scrollen is voor bladeren zonder doel en komt bij ons niet voor.
- Op de telefoon wordt een tabel een lijst van kaarten met de twee of drie belangrijkste
  velden. Zijwaarts scrollen in een tabel is een noodoplossing.
- Uitvoering: `.ui-tabel`, `.ui-tabelbak`, `.ui-keuzebalk`. In React: TanStack Table met
  dezelfde regels.

## 2. Lijst

- Elk item heeft één hoofdregel en hooguit één bijregel. Rechts staat één waarde of status.
- Het hele item is klikbaar en er is geen ruimte tussen items waar een klik niets doet.
- Lange namen breken af volgens `details.md` §4.
- Een lijst die langer wordt dan een paar schermen krijgt zoeken of filteren bovenaan.

## 3. Dashboard

- Eén scherm, in één oogopslag. Wie moet scrollen om het antwoord te vinden, kijkt naar een
  rapport.
- Begin met de vraag die het scherm beantwoordt. Bovenaan staan een paar kerngetallen, elk
  met een vergelijking erbij (vorige periode, doel). Een getal zonder vergelijking zegt
  weinig.
- Eén getal per kaart is het grootst. Dat is ook het getal dat mag optellen bij openen.
- Hoeveelheden toon je met lengte of positie: balken en lijnen. Geen taart, donut, meter of
  3D. Kleur onderscheidt categorieën en geeft geen hoeveelheid aan.
- Een grafiek heeft een titel die de conclusie zegt ("Boodschappen dalen sinds augustus") en
  assen die bij nul beginnen als het balken zijn.
- De periode is één keuze bovenaan die voor het hele scherm geldt (`.ui-segment` of een
  periodekiezer), en staat in de URL.
- Geen gegevens is iets anders dan nul. Toon "nog geen gegevens over deze periode" en geen
  lege grafiek of € 0.

## 4. Status

- Een status is een pil met kleur, bolletje en tekst (`.ui-pil`). De tekst is het
  bijvoeglijk naamwoord of voltooid deelwoord: Betaald, Open, Verlopen.
- Dezelfde status heeft overal dezelfde kleur en hetzelfde woord. De lijst staat in de
  GLOSSARY van het project.
- Een status die actie vraagt valt meer op dan een die klaar is.
- Datums dichtbij schrijf je relatief ("gisteren", "over 2 dagen"), verder weg als datum
  (`UI.opmaak.relatief`, `UI.opmaak.datum`).

## 5. Leeg, laden en fout bij gegevens

- Toon nooit "geen gegevens" terwijl er nog geladen wordt.
- Leeg na een filter: "Geen resultaten voor …" met een knop om het filter te wissen.
- Echt leeg: één zin over wat hier komt en één knop voor de eerste stap (`.ui-leeg`).
- Bij een fout blijft staan wat al geladen was, met een regel erboven en "Opnieuw proberen".

## 6. Invoer van veel gegevens

- Importeren toont eerst wat er gaat gebeuren: hoeveel rijen, wat nieuw is, wat botst.
  Daarna pas uitvoeren, met voortgang en een samenvatting na afloop.
- Typen in een rooster (uren, bedragen) werkt met Tab en pijltjes zoals in een spreadsheet,
  en bewaart per cel met de statusregel (`.ui-status`).
- Bulkacties zijn ongedaan te maken of vragen bevestiging met het aantal erbij.

## Bronnen

- NN/g over tabellen: https://www.nngroup.com/articles/data-tables/
- Matthew Ström over tabellen: https://mattstromawn.com/writing/tables/
- NN/g over dashboards: https://www.nngroup.com/articles/dashboards-preattentive/
- NN/g over eindeloos scrollen: https://www.nngroup.com/articles/infinite-scrolling-tips/
- NN/g over lege toestanden: https://www.nngroup.com/articles/empty-state-interface-design/
