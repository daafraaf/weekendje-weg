# Beweging

De toon is die van de designbrief van Life: het mag leven, maar rustig. Elk effect is kort,
eenmalig en helpt het oog.

## 1. Eerst de vraag of het moet bewegen

| Hoe vaak gebeurt het | Wat doen we |
|---|---|
| Heel vaak, of gestart met het toetsenbord (typen, sorteren, filteren, tab wisselen, commandomenu) | Geen beweging |
| Tientallen keren per dag (hover, rij openen, afvinken) | Kort, 100 tot 160 ms, of niets |
| Af en toe (dialoog, sheet, melding, scherm openen) | Standaard, 240 tot 320 ms |
| Zelden (iets afgerond, eerste keer openen) | Hier mag het ene opvallende moment zitten |

## 2. Duur

| Token | Waarde | Voor |
|---|---|---|
| `--ui-dur-1` | 100 ms | indrukken, focusring |
| `--ui-dur-2` | 160 ms | hover, kleurwissel, schakelaar, tooltip, alles wat vertrekt |
| `--ui-dur-3` | 240 ms | popover, menu, dialoog, melding, rij die dichtklapt |
| `--ui-dur-4` | 320 ms | sheet, zijpaneel, cijfer dat rolt |
| `--ui-dur-5` | 500 ms | scherm bouwt op, één keer |
| `--ui-dur-getal` | 700 ms | groot getal telt op, één keer |

Vuistregels: gewone UI blijft onder de 300 ms. Vertrekken gaat sneller dan binnenkomen. Hoe
groter het vlak dat beweegt, hoe langer het mag duren. Ter vergelijking: Material 3 kent
dezelfde opbouw met korte stappen van 50 tot 200 ms, middellange van 250 tot 400 en lange
vanaf 450.

## 3. Easing

| Token | Kromme | Voor |
|---|---|---|
| `--ui-ease-uit` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | De standaard. Binnenkomen en reageren: snel weg, zacht landen. |
| `--ui-ease-weg` | `cubic-bezier(0.4, 0, 1, 1)` | Vertrekken, altijd met een korte duur. |
| `--ui-ease-heen` | `cubic-bezier(0.65, 0, 0.35, 1)` | Iets wat op het scherm van plek naar plek gaat. |
| `--ui-veer` | `linear(...)` met een paar procent doorschot | Alleen kleine dingen die je aanraakt: vinkje, schakelaar. |

`--ui-ease-uit` is de kromme die Life al gebruikt en ligt dicht bij de "emphasized
decelerate" van Material (`0.05, 0.7, 0.1, 1`). Geen `ease-in` voor iets wat binnenkomt: dat
voelt traag omdat het begin aarzelt. Geen stuiterende veren op panelen of pagina's.

## 4. Getallen en tekst

**Getal telt op.** Het ene grote getal op een kaart telt van 0 naar zijn waarde in 700 ms en
remt af. Alleen bij het openen van het scherm of het wisselen van periode. De schermlezer
krijgt direct de eindwaarde via `aria-label`. Uitvoering: `UI.telOp`.

**Getal dat verandert terwijl je kijkt.** Een prijs, teller of saldo springt niet: de
cijfers die wijzigen rollen in 320 ms, omhoog bij een stijging en omlaag bij een daling.
Ongewijzigde cijfers blijven staan. In React is dit NumberFlow, zonder framework het pakket
`number-flow` of `UI.rolGetal`.

**Altijd `tabular-nums`** op elk getal dat kan veranderen of onder een ander getal staat.
Zonder gelijke cijferbreedte schuift de hele regel bij elke wijziging.

**Tekst die wisselt.** Twee teksten liggen op elkaar in één rastercel, zodat de breedte die
van de langste is. De oude vervaagt met 4 px verschuiving en 2 px onscherpte, de nieuwe komt
in 160 ms. Die lichte onscherpte verbergt de rommelige overgang tussen twee woorden.
Uitvoering: `.ui-wissel` met `UI.wisselTekst`.

**Geen typemachine, geen woord-voor-woord onthulling, geen kleurverloop door tekst.** Lopende
tekst staat er gewoon. De uitzondering is tekst die echt binnenstroomt, zoals een antwoord
van een AI.

**Verschilpil.** Een stijging of daling naast een getal verschijnt na het optellen, met
vervagen en schaal 0,94 naar 1 in 400 ms. Kleur plus pijl of teken, nooit kleur alleen.

## 5. Opbouw en overgang

- **Scherm opent:** kaarten komen 10 px omhoog met vervagen, 50 ms na elkaar, hooguit acht.
  Daarna alles tegelijk. Eén keer per scherm, niet bij elke ophaling of filterwissel.
  Uitvoering: `UI.rijsIn`.
- **Grafiek:** balken groeien en lijnen tekenen zich één keer bij openen, in 700 ms.
- **Tussen schermen:** waar het helpt te zien dat je dieper gaat of terugkomt, een View
  Transition (`UI.overgang`). Werkt binnen één document in alle browsers; valt anders
  gewoon terug op direct wisselen. Geen overgang tussen tabs van hetzelfde niveau.
- **Iets wat uitklapt:** hoogte via `grid-template-rows` van `0fr` naar `1fr`, zodat er
  geen vaste hoogte nodig is.
- **Skelet:** ademt rustig (dekking naar 0,5 en terug in 1,6 s). Geen glans die voorbij
  schuift.

## 6. Techniek

- Animeer alleen `transform`, `opacity` en waar nodig `filter`. Die drie blijven soepel op
  een telefoon. Breedte, hoogte, marge en `top` animeren laat de pagina opnieuw indelen.
- Nooit `transition: all`. Noem de eigenschappen.
- Binnenkomen van iets wat net in de pagina komt: `@starting-style`. Vertrekken van een
  dialoog of popover: `transition-behavior: allow-discrete` op `display` en `overlay`.
  Firefox ondersteunt dat laatste nog niet volledig; daar verdwijnt de laag dan direct, wat
  prima is.
- Liever een transition dan keyframes voor alles wat halverwege kan omkeren (hover, sheet,
  stapel meldingen). Een transition pakt de beweging op waar hij was.
- Een popover of menu heeft zijn `transform-origin` bij de knop die hem opent.
- Een veer in CSS schrijf je met `linear()`. Voor slepen met echte snelheid is Motion de
  aangewezen library.

## 7. Minder beweging

`prefers-reduced-motion: reduce` betekent: vervagen en kleur blijven, verschuiven, schalen
en optellen gaan uit, een bewegende achtergrond staat stil. Voortgang die informatie geeft
(spinner, voortgangsbalk) blijft. `tokens.css` zet daarvoor de duur en afstanden om; wie de
tokens gebruikt, heeft het meeste dus vanzelf goed. In JavaScript vraag je het met
`UI.rustig()`.

## 8. Wat we niet doen

Geen confetti, geen geluid, geen trillen. Geen gloed, lichtstralen of bewegende
kleurverlopen. Geen parallax. Geen lus behalve een spinner of een skelet. Geen beweging die
een klik vertraagt: de gebruiker hoeft nooit op een animatie te wachten.
