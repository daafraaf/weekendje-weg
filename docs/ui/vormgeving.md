# Vormgeving: hiërarchie, ruimte, letter, kleur en diepte

Kleur, letter en radius kiest elk project zelf in de designbrief. Dit bestand geeft de
regels waarbinnen die keuze valt en de structuur die overal gelijk blijft. De waarden staan
als tokens in `tokens.css`.

## 1. Hiërarchie

- Maak verschil eerst met gewicht en kleur, pas daarna met grootte. Twee gewichten (gewoon
  en halfvet) en drie tekstkleuren (hoofd, zacht, zachter) dragen bijna elk scherm.
- Per scherm is er één ding het belangrijkst. Dat krijgt het meeste contrast; al het andere
  doet een stap terug.
- Alleen de hoofdactie is een gevulde knop. De tweede keus heeft een rand, de derde is
  alleen tekst.
- Een label bij een waarde is ondergeschikt aan de waarde. "Uitgaven oktober" klein en
  zacht, "€ 2.342" groot en donker.
- Minder randen. Scheid met ruimte, een iets andere achtergrond of een zachte schaduw. Een
  lijn is het laatste middel.
- Geen grijze tekst op een gekleurd vlak. Neem een tint van die kleur.
- Iconen op de maat waarvoor ze getekend zijn (16 tot 24 px). Niet opblazen tot versiering.

## 2. Ruimte

- Alle afstanden komen uit één schaal met stappen van 4: 4, 8, 12, 16, 24, 32, 48, 64
  (`--ui-ruimte-1` tot `-8`). Geen 5, 10 of 15.
- Wat bij elkaar hoort staat dicht op elkaar, wat los staat krijgt duidelijk meer lucht.
  De ruimte tussen groepen is minstens het dubbele van die erbinnen.
- Begin ruim en haal weg tot het klopt. Krap beginnen leidt tot een vol scherm.
- Dichte schermen (tabellen, administratie) mogen compact zijn op de pc en ruimer op de
  telefoon. Het ritme blijft de schaal.

## 3. Letter

- Eén of twee families, elk met een rol. Een schreef of uitgesproken letter voor koppen en
  grote getallen kan een heel product karakter geven; lopende tekst blijft goed leesbaar.
- Weinig groottes: 12, 13, 15, 17, 20, 28 en 40 voor het ene grote getal
  (`--ui-tekst-xs` tot `-kpi`). Lopende tekst 15 px op de pc en 16 tot 17 px op de telefoon.
  Nooit kleiner dan 12.
- Regelhoogte 1,5 voor lopende tekst, rond 1,2 voor koppen, 1,3 tot 1,45 voor dichte
  interface-tekst.
- Een regel lopende tekst is 45 tot 90 tekens lang; `--ui-regelmaat` staat op 65.
- De indeling overleeft dat een gebruiker de tekst vergroot tot 200% en de regelafstand
  oprekt (WCAG 1.4.12). Dus geen vaste hoogtes op vlakken met tekst.
- Details zoals `text-wrap` en cijferbreedte staan in `details.md`.

## 4. Kleur

**Opbouw.** Een project heeft een neutrale reeks, één accentkleur en statuskleuren. De
schaal van Radix Colors is een bruikbaar denkraam met twaalf treden per kleur:

| Trede | Waarvoor |
|---|---|
| 1 en 2 | Achtergrond van de app en een subtiel vlak |
| 3, 4 en 5 | Component in rust, bij hover en ingedrukt of gekozen |
| 6, 7 en 8 | Zachte rand, rand van iets waar je op kunt klikken, sterke rand en focusring |
| 9 en 10 | Het volle vlak (de merkkleur) en zijn hover |
| 11 en 12 | Gekleurde tekst met minder en met vol contrast |

Wie een eigen palet maakt, legt alle treden vooraf vast en rekent ze niet ter plekke uit
met lichter of donkerder.

**OKLCH.** Definieer kleuren in `oklch()`. De helderheid is daar over alle tinten gelijk,
dus een trede "6" is in blauw even licht als in groen, en varianten voor hover zijn met een
formule te maken (`color-mix(in oklab, …)`). Alle huidige browsers kennen het.

**Contrast.** Tekst minstens 4,5 op 1. Grote tekst (vanaf 24 px, of 18,5 px vet) 3 op 1.
Randen van velden, iconen met betekenis en de focusring 3 op 1. Dit zijn de waarden van
WCAG 2.2 en daar houden we ons aan. APCA is een nieuwere rekenwijze die nog geen norm is;
bruikbaar als extra controle op zachte tekst, niet als vervanging.

**Gebruik.**

- De accentkleur is schaars. Hij wijst de hoofdactie en de huidige plek aan.
- Statuskleuren hebben in de hele app één betekenis en staan nooit alleen: er hoort tekst of
  een icoon bij. Hooguit vier.
- Hover, ingedrukt en focus hebben meer contrast dan rust, nooit minder.
- In een grafiek geeft lengte of positie de hoeveelheid aan. Kleur onderscheidt
  categorieën. Ongeveer één op de twaalf mannen ziet rood en groen slecht uit elkaar.

## 5. Donker

- Volg het systeem met `color-scheme: light dark` en `light-dark()`. Een eigen schakelaar
  mag erbij, hoeft niet.
- Donker is geen omkering. De achtergrond is heel donkergrijs en geen zwart. Tekst is geen
  zuiver wit: hoofdtekst rond 87% wit, zachte tekst rond 60%.
- Hoogte laat je zien met een lichter vlak. Schaduw doet in donker bijna niets, dus een
  kaart is iets lichter dan de achtergrond en een dialoog nog iets lichter.
- Accentkleuren worden lichter en minder verzadigd, anders vibreren ze.
- Witte vlakken in afbeeldingen en schermafdrukken krijgen een zachte rand of worden gedimd.
- Controleer het contrast opnieuw; goed in licht zegt niets over donker.

## 6. Diepte en vorm

- Drie niveaus: een kaart ligt net los (`--ui-schaduw-1`), een menu of popover zweeft
  (`-2`), een dialoog ligt bovenop (`-3`). Meer niveaus zijn niet nodig.
- Radius in drie maten: 6 voor knoppen en velden, 10 voor kaarten en menu's, 14 voor
  dialogen. Een project mag de reeks strakker of ronder zetten, de verhouding blijft.
- Recepten voor schaduw, randen en geneste hoeken staan in `details.md` §2.

## 7. Indeling en schermbreedte

- Twee breekpunten: 700 px van telefoon naar tablet en pc, 1100 px waar ruimte komt voor
  een zijpaneel. Material hanteert vergelijkbare grenzen (600, 840, 1200).
- Een component past zich aan zijn eigen ruimte aan met container queries, zodat dezelfde
  kaart in een smalle kolom en op een breed scherm goed staat.
- Het belangrijkste staat linksboven op de pc en bovenaan op de telefoon, met de acties
  onder de duim.
- Lopende tekst en formulieren hebben een maximale breedte. Tabellen en dashboards mogen de
  volle breedte nemen.
- Bekijk elk scherm op telefoon, laptop en een heel breed scherm.

## Bronnen

- Refactoring UI, zeven praktische tips: https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799886
- Refactoring UI, een kleurenpalet bouwen: https://www.refactoringui.com/previews/building-your-color-palette
- Butterick's Practical Typography: https://practicaltypography.com/summary-of-key-rules.html
- Radix Colors, de schaal begrijpen: https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale
- OKLCH in CSS: https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl
- WCAG 2.2 contrast: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html en https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Stand van APCA: https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html
- Apple over donker: https://developer.apple.com/design/human-interface-guidelines/dark-mode
- Material over donker: https://codelabs.developers.google.com/codelabs/design-material-darktheme
- Material breedteklassen: https://developer.android.com/develop/adaptive-apps/guides/use-window-size-classes
