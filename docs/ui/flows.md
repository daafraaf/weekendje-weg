# Flows: vaste afspraken voor veelvoorkomende situaties

Dit zijn de standaarden. In `/grill-spec` komen alleen de afwijkingen aan bod; in de spec
volstaat "volgens flows.md" met het nummer.

## F1. Bewaren

- **Direct bewaren** is de standaard voor losse instellingen, schakelaars, afvinken en
  velden in een lijst. De wijziging is meteen zichtbaar; een rustige regel toont "Opslaan…"
  en daarna "Opgeslagen". Mislukt het, dan staat er "Niet opgeslagen, opnieuw proberen" en
  blijft de invoer staan.
- **Bewaren met een knop** is voor formulieren waar de velden samen één geheel vormen
  (factuur, nieuwe editie). De knop staat niet vooraf uit: ontbreekt er iets, dan toont
  bewaren de fouten. Hij staat alleen uit terwijl het verzoek loopt en bevestigt daarna in
  de knop zelf.
- Weggaan met onbewaarde wijzigingen vraagt één keer om bevestiging.

## F2. Optimistisch bijwerken

De interface doet alsof het gelukt is en corrigeert als het misgaat. Geschikt voor alles wat
bijna altijd lukt en makkelijk terug te draaien is: afvinken, volgorde wijzigen, status
zetten. Bij een fout gaat de wijziging zichtbaar terug en zegt een melding wat er gebeurde.
Niet geschikt voor betalingen, versturen of alles met gevolgen buiten de app.

## F3. Verwijderen en andere gevaarlijke acties

Drie treden, kies de lichtste die past.

1. **Ongedaan maken.** De rij verdwijnt direct, een melding biedt 8 seconden "Ongedaan
   maken". Voor alles wat terug kan. Dit is de standaard.
2. **Bevestigen.** Een dialoog noemt bij naam wat er verdwijnt en wat er nog meer mee
   verdwijnt. De knop herhaalt de actie ("Editie verwijderen"). Voor wat niet terug kan.
3. **Naam overtypen.** Alleen voor het weggooien van een hele dataset.

Archiveren gaat boven verwijderen waar dat kan.

## F4. Laden

| Wachttijd | Wat de gebruiker ziet |
|---|---|
| Tot 300 ms | Niets. Geen spinner die flitst. |
| 300 ms tot een paar seconden | Een skelet in de vorm van de inhoud, minstens 400 ms zichtbaar. |
| Langer, of werk met stappen | Voortgang met tekst: wat er gebeurt en hoeveel er nog komt. |

Ter vergelijking de grenzen van Nielsen: tot een tiende seconde voelt iets direct, tot een
seconde blijft de gedachte heel, na tien seconden is de aandacht weg en hoort er een
voortgangsbalk met annuleren te staan.

Wat al op het scherm staat blijft staan tijdens verversen. Een knop die werk start, toont
het in de knop (interactie.md §1). Uitvoering van de drempels: `UI.metSkelet`.

## F5. De vier toestanden van elk scherm

- **Leeg:** zegt wat hier komt te staan en heeft één knop voor de eerste stap. Geen
  illustratie nodig. Leeg na filteren is iets anders: toon dan "Geen resultaten" met een
  knop om het filter te wissen.
- **Laden:** zie F4.
- **Fout:** zegt in gewone taal wat er misging en wat de gebruiker kan doen, met een knop
  "Opnieuw proberen". Geen foutcodes als hoofdtekst. De rest van het scherm blijft bruikbaar.
- **Vol:** werkt ook met honderd keer zoveel gegevens en met een hele lange naam.

## F6. Formulier

Labels boven de velden, één kolom, verplicht is de standaard en "optioneel" staat erbij.
Controle volgens interactie.md §2. Enter verzendt. Na verzenden gaat de gebruiker naar het
resultaat, niet naar een leeg formulier. Lange formulieren in stappen met de voortgang in
beeld en zonder verlies bij teruggaan.

## F7. Terugkoppeling kiezen

| Situatie | Vorm |
|---|---|
| De gebruiker deed iets en ziet het resultaat | Geen melding, hooguit bevestiging in de knop |
| Het resultaat valt buiten beeld of komt later | Melding |
| Iets is ongedaan te maken | Melding met actie |
| Een veld klopt niet | Fout onder het veld |
| Het hele scherm kan niet laden | Fouttoestand op het scherm |
| Er is een keuze nodig voor het verder kan | Dialoog |
| Achtergrondinformatie | Regel op de pagina, nooit een dialoog |

## F8. Navigatie

- De plek waar je bent is altijd zichtbaar in het menu.
- Terug doet wat de gebruiker verwacht, ook de terugknop van de browser. Een open sheet of
  dialoog sluit bij terug.
- Filters, periode en tab staan in de URL waar dat kan, zodat verversen en delen werken.
- Op de telefoon staan de hoofdacties onder de duim.

## F9. Eerste gebruik

Geen rondleiding. De lege toestanden leggen uit wat een scherm doet. Voorbeelddata is als
zodanig herkenbaar en in één keer te wissen.
