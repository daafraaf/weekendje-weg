# Details: de afwerking die AI overslaat

Kleine dingen die elk afzonderlijk niet opvallen en samen bepalen of een app af voelt. De
lijst komt uit de richtlijnen van Vercel, Rauno Freiberg, Jakub Krehel, Emil Kowalski en
Josh Comeau, teruggebracht tot wat voor onze apps telt. Bronnen staan onderaan.

## 1. Tekst

- Koppen krijgen `text-wrap: balance`, lopende tekst `text-wrap: pretty`. Geen los woord op
  de laatste regel. Klassen: `.ui-kop`, `.ui-lees`.
- `-webkit-font-smoothing: antialiased` op de body.
- Grote koppen iets strakker gespatieerd (rond `-0.01em` tot `-0.02em`) met een regelhoogte
  rond 1,1. Lopende tekst zonder extra spatiëring op 1,5.
- Het gewicht van een letter verandert nooit bij hover of selectie. Dat verschuift de
  breedte en dus de hele rij. Gebruik kleur of een vlak.
- Geen gewicht onder 400. Koppen op 550 tot 650.
- Echte tekens: het beletselteken `…`, gekrulde aanhalingstekens, een vaste spatie tussen
  getal en eenheid (`12 km`, `€ 40`) en binnen een sneltoets.
- Een actie die eerst nog iets vraagt eindigt op een beletselteken ("Hernoemen…"). Een
  lopende actie ook ("Opslaan…").
- `tabular-nums` op elk getal dat verandert of onder een ander getal staat.
- Datums, getallen en geld altijd via `Intl` in het Nederlands, nooit met de hand
  opgebouwd. Eén plek: `UI.opmaak`. Bedragen overal met twee decimalen of overal zonder,
  niet door elkaar. Meervoud via `Intl.PluralRules` of een eigen functie, nooit "rij(en)".
- Selectiekleur (`::selection`) in de accentkleur van het project.

## 2. Randen, diepte en hoeken

- Schaduw bestaat uit minstens twee lagen: een strakke dichtbij en een zachte verder weg.
  Eén lichtbron voor de hele app, van boven. Hoger betekent meer afstand, meer vervaging en
  minder dekking tegelijk. Drie niveaus volstaan: `--ui-schaduw-1` tot `-3`.
- Schaduw is nooit zuiver zwart. De tint volgt de achtergrond, donkerder en minder
  verzadigd (`--ui-schaduw-tint`).
- Een rand die half doorzichtig is, of een schaduwring van 1 px
  (`0 0 0 1px` op ongeveer 6% zwart, in donker 8% wit), geeft een scherpere kant dan een
  effen grijze lijn, zeker op een getinte achtergrond.
- Op een gekleurde achtergrond kleuren rand, schaduw en zachte tekst mee naar die tint.
- Geneste hoeken zijn concentrisch: binnenradius is buitenradius min de opvulling.
- Een afbeelding of avatar krijgt een binnenlijn van 1 px op 10% (`outline` met
  `outline-offset: -1px`), zodat een lichte foto niet wegvalt tegen een lichte kaart.
- Gelaagde schaduwen animeren we niet. Voor optillen bij hover wisselt de dekking van een
  tweede schaduwlaag, of beweegt alleen de `transform`.

## 3. Uitlijnen

- Alles lijnt bewust uit met iets anders. Bij twijfel een hulplijn trekken.
- Optisch gaat boven rekenkundig. Een knop met een icoon links krijgt aan die kant iets
  minder opvulling. Een pijl of afspeeldriehoek schuift een pixel op tot het klopt.
- De lijndikte van een icoon past bij het gewicht van de tekst ernaast (1,5 bij gewone
  tekst).
- Lijstitems sluiten op elkaar aan met opvulling in het item, zonder tussenruimte. Zo is er
  geen dode zone tussen twee rijen waar een klik niets doet.
- Een icoon voor of achter in een veld ligt over het veld heen en geeft bij een klik focus
  aan het veld.

## 4. Inhoud die het ontwerp breekt

Ontwerpen gaan uit van nette voorbeelddata. Test daarom elk scherm met vijf sets: de demo,
het ergste geval (hele lange namen, grote bedragen), leeg, precies één, en duizend rijen.
Bekijk het op de echte breedte, op 320 px, op 200% zoom en in donker.

Vaste oplossingen:

- `min-width: 0` op de tekstkolom in een flex- of rasterrij (`minmax(0, 1fr)` in een
  raster), anders duwt een lange naam de rij uit beeld.
- `flex-shrink: 0` op avatar, icoon, pil en de knoppen achteraan.
- Een pil breekt nooit (`white-space: nowrap`). Een e-mailadres of link mag overal breken
  (`overflow-wrap: anywhere`).
- Per soort veld: een naam loopt door op de volgende regel, bijzaken worden afgekapt aan
  het eind, een bestandsnaam in het midden, een voorvertoning na twee regels. Een getal of
  datum wordt nooit afgekapt.
- Afgekapte tekst is volledig te lezen via `title` of een tooltip.
- Een avatar zonder foto of met een kapotte link valt terug op initialen.

## 5. Kleine reacties

- De bevestiging zit op de plek van de actie. Na kopiëren wisselt het icoon in de knop naar
  een vinkje; daar is geen melding voor nodig. Het wisselen gaat met dekking, schaal en een
  lichte onscherpte tegelijk.
- Een schakelaar werkt direct. Een menu opent bij het indrukken van de muis en wacht niet
  op loslaten.
- Geen tooltip op een knop die uit staat. Zeg ernaast waarom hij uit staat.
- De verzendknop van een formulier staat niet vooraf uit. Hij staat alleen uit terwijl het
  verzoek loopt; ontbreekt er iets, dan toont verzenden de fouten.
- In een tekstvak met meerdere regels verzendt Ctrl+Enter.
- Plakken en inzoomen worden nooit geblokkeerd. Toetsaanslagen ook niet: controleer achteraf.
- Tijdens slepen is tekst niet te selecteren.
- Binnen een knop is de tekst niet te selecteren (`user-select: none`). Versiering zoals een
  gloed vangt geen klikken (`pointer-events: none`).
- Navigatie is een `<a>`, zodat openen in een nieuw tabblad werkt.

## 6. Toestand en geheugen

- Filter, tab, pagina, sortering en opengeklapte panelen staan in de URL. Verversen, delen
  en de terugknop geven hetzelfde scherm terug, met de scrollpositie.
- Een kop waar je naartoe springt heeft `scroll-margin-top`, zodat hij niet achter een vaste
  balk verdwijnt.
- De titel van het tabblad zegt waar je bent.
- Wisselen tussen licht en donker gaat in één keer, zonder dat alle overgangen afspelen.
- `color-scheme` staat op `<html>` en `<meta name="theme-color">` volgt de achtergrond, per
  kleurenschema één.

## 7. Snelheid die je voelt

- Een wijziging is binnen een halve seconde rond, of de interface loopt optimistisch vooruit.
- Lange lijsten worden gevirtualiseerd. Afbeeldingen hebben vaste afmetingen, zodat de
  pagina niet verspringt bij het laden.
- Een lus die buiten beeld staat pauzeert. Grote waarden voor `blur()` zijn traag op een
  telefoon.
- Test één keer met een vertraagd netwerk en op de iPhone in de energiebesparingsstand.

## 8. Het AI-uiterlijk herkennen

De ontwerpskill van Anthropic noemt de patronen waaraan je een gegenereerde interface
herkent. Staat er één in een ontwerp, dan is dat een reden om opnieuw te kiezen.

- Crèmekleurige achtergrond met een schreefletter voor koppen en een terracotta accent.
- Bijna zwart met één felgroen accent.
- Overal dezelfde afgeronde kaart met dezelfde schaduw en een kleurverloop erachter.
- Kleine labels in hoofdletters met wijde spatiëring boven elke kop.
- Monospace voor gewone labels, pijltjes achter elke link, 01/02/03 voor dingen die geen
  volgorde hebben, één gekleurd woord in een kop.
- Elke sectie die omhoog schuift bij scrollen en elke kaart die optilt bij hover.

Het middel is hetzelfde als in de video: kies vooraf vier tot zes kleuren bij naam, één of
twee lettertypes met een rol, en één idee voor de indeling. Wees op één plek uitgesproken en
haal daarna nog iets weg.

De voorbeeldpagina in deze map gebruikt zelf een warm lichte achtergrond met een schreef in
de koppen. Dat is alleen het jasje van de galerij en geen voorstel voor een project.

## Bronnen

- Vercel Web Interface Guidelines: https://github.com/vercel-labs/web-interface-guidelines
- Rauno Freiberg, Interfaces: https://github.com/raunofreiberg/interfaces
- Jakub Krehel, Details that make interfaces feel better: https://jakub.kr/writing/details-that-make-interfaces-feel-better
- Josh Comeau, Designing Beautiful Shadows: https://www.joshwcomeau.com/css/designing-shadows/
- Emil Kowalski, skills break-ui, choreograph en apple-design: https://github.com/emilkowalski/skills
- Anthropic, skill frontend-design: https://github.com/anthropics/skills/tree/main/skills/frontend-design
