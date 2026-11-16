# Mobiel: de telefoon als volwaardig scherm

Life en Weekendje weg worden vooral op de iPhone gebruikt. Dit is de basis die elke webapp
op een telefoon nodig heeft, plus de regels voor gebaren.

## 1. Basis in elke app

In de `<head>`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="theme-color" content="#f6f5f1" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#15161a" media="(prefers-color-scheme: dark)">
```

In de CSS:

```css
html { color-scheme: light dark; -webkit-text-size-adjust: 100%; overscroll-behavior: none; }
body { -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent; }
button, a, [role="button"] { touch-action: manipulation; }
.app { min-height: 100dvh; padding-bottom: env(safe-area-inset-bottom); }
```

Wat dat doet:

- `viewport-fit=cover` met `env(safe-area-inset-*)`: de app loopt door tot de randen en
  houdt zelf afstand van de inkeping en de veegbalk onderaan. Elke balk die onderaan vastzit
  telt de veilige rand erbij op.
- `100dvh` voor de hoogte van de app. Nooit `100vh`: dat rekent de adresbalk van Safari mee
  en dan valt de onderkant buiten beeld.
- `interactive-widget=resizes-content`: als het toetsenbord opent, krimpt de pagina mee en
  blijft de knop onderaan zichtbaar.
- `touch-action: manipulation` haalt de vertraging van dubbeltikken weg.
- De grijze tikflits van iOS gaat uit en elke knop heeft zijn eigen `:active`.
- `overscroll-behavior: none` op de pagina en `contain` op elk scrollend vlak in een
  dialoog of sheet, zodat de pagina erachter niet meescrolt.
- Inzoomen blijft altijd mogelijk. Nooit `user-scalable=no`.

## 2. Velden op de telefoon

- Letter in een veld minstens 16 px, anders zoomt iOS in bij focus.
- Het juiste toetsenbord per veld: `inputmode="decimal"` voor bedragen, `numeric` voor
  codes, `type="email"`, `type="tel"`. `enterkeyhint` zegt wat de entertoets doet ("next",
  "done", "search"). `autocapitalize` uit voor codes en e-mail.
- `autocomplete` staat altijd ingevuld, zodat de telefoon naam, adres en eenmalige codes
  kan aanbieden.
- Plus en min voor kleine aantallen herhalen bij ingedrukt houden, zoals in Life.

## 3. Tikken

- Tikdoel minstens 44 px. Is het zichtbare element kleiner, vergroot dan het raakvlak met
  een onzichtbare `::before`.
- Hover bestaat niet. Alles wat op de pc bij hover verschijnt, is op de telefoon altijd
  zichtbaar of zit achter een tik. Hoverstijlen staan achter
  `@media (hover: hover) and (pointer: fine)`.
- De reactie op een tik komt bij het neerzetten van de vinger, in 100 tot 160 ms.
- De belangrijkste actie zit onderaan, onder de duim. Navigatie met twee tot vijf plekken
  is een balk onderaan; meer dan vijf gaat achter een menu.
- Gevaarlijke acties zitten niet naast veelgebruikte.

## 4. Gebaren

Een gebaar is altijd een extra weg en nooit de enige. Wat je kunt slepen of vegen, kan ook
met een knop. Dat is ook een eis van WCAG 2.2.

- **Tijdens het slepen** volgt het element de vinger één op één, zonder easing. Schrijf de
  `transform` direct, zonder tussenkomst van een framework per beweging. Geen keyframes op
  iets wat je kunt vastpakken, want die zijn niet te onderbreken.
- **Drempel:** pas na ongeveer 10 px beweging telt het als slepen. Daarvoor is het nog een
  tik.
- **Bij loslaten** beslist afstand of snelheid. De sheet in `recepten.js` sluit na 30% van
  zijn hoogte of bij een veeg sneller dan een halve pixel per milliseconde. Emil Kowalski
  houdt 40 tot 50% aan; 30% voelt bij lage sheets beter. Onder de drempel veert hij terug.
- **Voorbij het eind** trekken geeft weerstand: de beweging wordt steeds kleiner.
- **Veren** alleen na een gebaar, met weinig doorschot. Een paneel dat met een knop opent,
  veert niet.
- **Ingedrukt houden om te bevestigen** (voor iets gevaarlijks): een vlak vult zich
  gelijkmatig en schiet snel terug bij loslaten.
- **Vegen tussen maanden of dagen**, zoals de kalender van Weekendje weg: de inhoud volgt de
  vinger, klikt vast op een heel blad, en er zijn ook knoppen voor vorige en volgende.

## 5. Sheets en lagen

- Een dialoog op de pc is op de telefoon een sheet van onder. Zelfde inhoud, zelfde knoppen.
- Een sheet is nooit hoger dan 85% van het scherm, zodat de pagina erachter zichtbaar
  blijft en duidelijk is dat je terug kunt.
- De terugknop of het terugveeggebaar van de telefoon sluit de bovenste laag.
- Een halfdoorzichtige balk (`backdrop-filter`) mag, één laag tegelijk en met een effen
  terugval. Twee lichte doorzichtige lagen op elkaar worden onleesbaar.

## 6. Voorkeuren van het systeem

Naast `prefers-reduced-motion` volgen we er nog twee:

- `prefers-reduced-transparency`: glas en vervaging worden effen.
- `prefers-contrast: more`: randen worden duidelijker, zachte tekst donkerder.

## 7. Als app op het beginscherm

Een manifest met naam, iconen (ook een maskeerbare) en `display: standalone` maakt de app
installeerbaar. In die stand ontbreken de knoppen van de browser, dus de app heeft zelf een
weg terug op elk scherm.

## 8. Testen

Op een echte telefoon, in Safari. De simulator in de browser laat de veilige randen, het
toetsenbord en het gevoel van slepen niet zien.

## Bronnen

- Emil Kowalski, skills mobile-native, gestures en apple-design: https://github.com/emilkowalski/skills
- Vercel Web Interface Guidelines: https://github.com/vercel-labs/web-interface-guidelines
- WCAG 2.2, slepen (2.5.7) en tikdoelen (2.5.8): https://www.w3.org/WAI/WCAG22/Understanding/
