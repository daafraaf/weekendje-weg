# Tekst in de interface

De woorden zijn onderdeel van het ontwerp. Een goede knoptekst voorkomt een uitlegscherm.
UI-teksten zijn Nederlands; de schrijfregels uit Davids voorkeuren gelden hier ook.

## 1. Toon

- Aanspreekvorm "je", tenzij de designbrief voor een zakelijke klant "u" kiest. Eén vorm in
  de hele app.
- Korte zinnen, actieve werkwoorden, gewone woorden. Richtpunt is taalniveau B1: een zin
  blijft onder de vijftien tot twintig woorden.
- Geen "wij" voor de app ("Kan de lijst niet laden" in plaats van "We konden de lijst niet
  laden"). Geen "oeps", geen uitroeptekens, geen excuses.
- Koppen en knoppen met alleen een hoofdletter aan het begin. Geen punt achter een kop,
  label of knop.
- Dezelfde zaak heet overal hetzelfde. De woordenlijst is de GLOSSARY van het project.

## 2. Knoppen en acties

- Een knop begint met een werkwoord en zegt wat er gebeurt: "Editie archiveren", "Uren
  bewaren". Nooit "OK", "Ja" of "Verzenden" zonder lijdend voorwerp waar dat onduidelijk is.
- Hetzelfde werkwoord door de hele handeling: "Publiceren" op de knop, "Gepubliceerd" in de
  bevestiging.
- Opent de actie eerst nog een keuze, dan eindigt de tekst op een beletselteken:
  "Verplaatsen…".
- In een bevestiging beschrijven beide knoppen de uitkomst: "Editie verwijderen" en
  "Editie behouden". De gevaarlijke knop is nooit de standaard.

## 3. Foutmeldingen

Een fout zegt wat er aan de hand is en wat de gebruiker kan doen, in de woorden van het
label.

| Zo niet | Zo wel |
|---|---|
| Ongeldige invoer | Vul een bedrag in met een komma, zoals 12,50 |
| Dit veld is verplicht | Vul de naam van de editie in |
| Er is een fout opgetreden (500) | Bewaren is niet gelukt. Je wijzigingen staan er nog. Probeer het opnieuw. |
| Sorry, datum onjuist | De einddatum ligt voor de begindatum |

- Geen "ongeldig", "alstublieft" of "sorry". Geen foutcode als hoofdtekst; die mag klein
  eronder voor wie hem nodig heeft.
- De fout staat bij het veld, met kleur en icoon. De invoer blijft staan.
- Krijgt iemand dezelfde fout drie keer, dan ligt het aan het ontwerp van het veld.

## 4. Formulieren

- Label boven het veld, als zelfstandig naamwoord: "E-mailadres".
- Verplicht is de standaard. Wat mag ontbreken krijgt "(optioneel)" achter het label. Geen
  sterretjes.
- Een hulptekst onder het label legt uit wat niet vanzelf spreekt. Een placeholder is een
  voorbeeldwaarde en eindigt op een beletselteken.

## 5. Lege toestanden en meldingen

- Leeg: een kop die zegt wat er niet is ("Nog geen edities"), één zin over wat hier komt,
  één knop.
- Melding: één zin, het resultaat voorop. "Rij verwijderd", "3 facturen verstuurd".
- Laden met tekst als het langer duurt: wat er gebeurt, met een beletselteken. "Bankexport
  inlezen…".

## 6. Getallen, datums en eenheden

- Geld: `€ 1.248,50`, met een vaste spatie na het euroteken. In één overzicht overal centen
  of nergens.
- Datum: "15 nov 2026", zonder jaar als het dit jaar is. Dichtbij relatief: "gisteren",
  "over 2 dagen". Tijd in 24 uur: "14:30".
- Een vaste spatie tussen getal en eenheid: `12 km`, `20 kg`.
- Aantallen als cijfer: "3 rijen gekozen". Meervoud klopt altijd: "1 rij", "2 rijen".
- Alles via `UI.opmaak` of `Intl` met `nl-NL`.

## 7. Toegankelijke tekst

- Een icoonknop heeft een `aria-label` dat de actie noemt: "Rij verwijderen".
- Een schermlezer hoort de inhoud en niet de opmaak: een bewegend getal leest als zijn
  eindwaarde, een statuspil als "Status: betaald".
- Een link zegt waar hij heen gaat. Geen "klik hier".

## Bronnen

- Apple over schrijven: https://developer.apple.com/design/human-interface-guidelines/writing
- GOV.UK over foutmeldingen: https://design-system.service.gov.uk/components/error-message/
- NN/g over foutmeldingen: https://www.nngroup.com/articles/error-message-guidelines/
- NN/g over bevestigingsdialogen: https://www.nngroup.com/articles/confirmation-dialog/
- Schrijftips taalniveau B1: https://iplo.nl/digitaal-stelsel/toepasbare-regels/maken-testen/schrijfwijzer/schrijftips-taalniveau-b1/
- Baymard over verplicht en optioneel: https://baymard.com/blog/required-optional-form-fields
