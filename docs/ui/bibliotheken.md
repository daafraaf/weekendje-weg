# Bibliotheken: welke bouwsteen wanneer

Status gecontroleerd op 15 november 2026 bij de bron (sites, GitHub, npm). Controleer
opnieuw bij de start van een project; dit veld beweegt snel.

De video verdeelt de libraries in drie soorten. Die indeling houden we aan.

## 1. Fundament: gedrag, zelf stijlen

Voor het grootste deel van een app: knoppen, velden, dialogen, menu's, tabs.

| Library | Wat | Status | Voor ons |
|---|---|---|---|
| [shadcn/ui](https://ui.shadcn.com) | Componentcode die de CLI in je project zet. React met Tailwind. | CLI 4.23, MIT. Sinds juli 2026 is Base UI de standaard bij `init`; Radix blijft ondersteund met `-b radix`. | **Standaard in React-projecten.** De code staat in de repo, dus Claude kan haar lezen en aanpassen. |
| [Base UI](https://base-ui.com) | Kale, toegankelijke React-primitieven. | `@base-ui/react` 1.9, MIT, stabiel sinds december 2025. Heeft een eigen Drawer. | Onder shadcn in nieuwe projecten. Los te gebruiken waar shadcn geen component heeft. |
| [Radix](https://www.radix-ui.com) | Kale React-primitieven, de voorganger onder shadcn. | `radix-ui` 1.8, MIT, krijgt nog releases. | Blijft in STEP en Greenapples. Migreren hoeft niet. |

Nieuwe React-projecten starten met `npx shadcn@latest init` (Base UI). Geef kleuren, letters
en radius vooraf mee uit de designbrief, dan stijlt Claude de componenten meteen goed.

## 2. Specialisten: één ding heel goed

Dit zijn de details die je pas mist als ze ontbreken: meldingen die over elkaar vallen, een
drawer die niet te slepen is, een commandomenu dat breekt op het toetsenbord.

| Behoefte | React | Zonder framework | Status en opmerking |
|---|---|---|---|
| Melding (toast) | [Sonner](https://sonner.emilkowal.ski) | `UI.melding` uit `recepten.js` | Sonner 2.0.8, MIT, onderhouden. Regelt stapelen, uitklappen bij hover, in en uit bewegen. |
| Drawer, sheet | shadcn Drawer (op Base UI) | `<dialog class="ui-sheet">` met `UI.sheet` | **[Vaul](https://vaul.emilkowal.ski) niet meer kiezen.** Laatste release 1.1.2 in december 2024, de README noemt de repo niet onderhouden. De video en de skill van Emil noemen Vaul nog wel. shadcn is zelf overgestapt op Base UI. |
| Commandomenu | [cmdk](https://cmdk.paco.me) | Zelden nodig; anders `<dialog>` met een gefilterde lijst en pijltjestoetsen | cmdk 1.1.1 uit maart 2025, MIT, sindsdien geen release. Werkt, maar beweegt langzaam. Zit al in STEP en Greenapples. |
| Getal dat verandert | [NumberFlow](https://number-flow.barvian.me) (`@number-flow/react`) | `number-flow` (custom element `<number-flow>`), of `UI.rolGetal` als er geen pakket bij mag | 0.6.2, MIT, zonder afhankelijkheden. Ook voor Vue en Svelte. |
| Dialoog, popover, menu, select | shadcn op Base UI | Native `<dialog>` en de Popover-API | Browsersteun is breed: dialog sinds Safari 15.4, Popover sinds Safari 17 en Firefox 125. |
| Animatie waar CSS niet volstaat | [Motion](https://motion.dev) | Motion heeft ook een gewone JavaScript-API (`animate`, ongeveer 3 kB) | 14.14, MIT. Eerst CSS proberen: hover, vervagen en binnenkomen hebben geen library nodig. |
| Tabel | TanStack Table | Eigen `<table>` | Zit al in drie projecten. |
| Grafiek | Recharts | Eigen SVG zoals in Life | Zit al in STEP en Greenapples. |
| Slepen en sorteren | dnd kit | Pointer events | Zit al in Greenapples. Altijd een toetsenbordalternatief erbij. |
| Datumkiezer | react-day-picker via shadcn Calendar | `<input type="date">` | |
| Eenmalige code (OTP) | input-otp | Eén veld met `autocomplete="one-time-code"` | |
| Iconen | lucide-react | Eigen SVG-set uit het ontwerp | Lijndikte 1,5 zoals in PLM-Lite en STEP. |

### De skill pick-ui-library

Emil Kowalski heeft een [verzameling skills](https://github.com/emilkowalski/skills) (MIT,
achttien stuks). `pick-ui-library` laat Claude eerst in `package.json` kijken, kiest dan één
library per behoefte en vervangt niets ongevraagd. De lijst komt grotendeels overeen met de
tabel hierboven. Twee kanttekeningen: hij schrijft Vaul nog voor, en alles is React. Daarom
is deze tabel bij ons leidend en de skill een aanvulling. Installeren in een React-repo kan
met `npx skills@latest add emilkowalski/skills`. De skill `emil-design-eng` uit dezelfde
verzameling bevat de animatieregels waar `beweging.md` op leunt.

## 3. Ontworpen componenten: klaar en gestijld

Kopieer je in je project. Bedoeld voor het ene opvallende moment, niet voor de hele app.
Alles hieronder is React met Tailwind en meestal Motion.

| Library | Waarvoor | Kosten en installatie |
|---|---|---|
| [Beautiful UI](https://beautifului.dev) | AI-interfaces: streamende tekst, goedkeuringskaarten voor een agent, diff-weergaven. Van studio Turbo. | MIT, 21 componenten. Eerst hier kijken als een app een AI-functie krijgt. |
| [Magic UI](https://magicui.design) | Geanimeerde componenten bovenop shadcn. | Gratis deel plus betaalde Pro. `npx shadcn@latest add @magicui/<naam>`. |
| [RareUI](https://rareui.in) | Opvallende knoppen, teksteffecten, interactieve achtergronden. | Gratis, eigen CLI. |
| [Aceternity UI](https://ui.aceternity.com) | Effecten voor een landingspagina: 3D-kaarten, lichtstralen. | Deels gratis. `npx shadcn@latest add @aceternity/<naam>`. |
| [21st.dev](https://21st.dev) | Marktplaats met componenten van veel makers. | Gratis beperkt tot twee kopieën per dag, daarna betaald. Goed om iets specifieks te zoeken. |

Voor Davids apps (administratie, planning, dashboards) is deze groep zelden nodig. Een
teksteffect of gloeiende achtergrond hoort bij een landingspagina. Neem je er iets uit over,
breng het dan terug naar de tokens uit `tokens.css` en haal lussen en gloed eruit.

## Material Design

In de comments onder de video wordt Material genoemd als degelijk alternatief. Als
componentenset raden we het niet aan: Material Web staat in onderhoudsmodus en het uiterlijk
is direct herkenbaar als Google. Als richtlijn is het wel waardevol. De duur- en
easingwaarden, de sluier bij hover en indrukken en de tikdoelmaten in `beweging.md` en
`interactie.md` zijn eraan getoetst.

## Wat de comments nog meer opleveren

- De meest gewaardeerde reactie: ontwerp je eigen componenten één keer goed en voer die aan
  elk project. Dat is wat deze map doet, en wat Claude Design per project aanvult.
- Meerdere mensen vinden libraries overbodig nu AI alles kan bouwen. Voor uiterlijk klopt
  dat. Voor gedrag (focus, toetsenbord, stapelen, slepen) blijft een beproefde bouwsteen
  beter dan een verse poging. In projecten zonder framework is "zelf bouwen" hier dus:
  overnemen uit `recepten.js`, en dat is ook zelf gebouwd maar dan één keer.
- Iemand merkt op dat alles zo op elkaar gaat lijken, net als vroeger met Bootstrap. Daarom
  principe 2: het thema komt van het project.

## Hoe je Claude ze laat gebruiken

De video geeft drie manieren en we gebruiken ze alle drie.

1. Noem de library in de opdracht of de spec: "shadcn voor de basis, Sonner voor meldingen".
   Bij ons staat dat in §3 van de bouwspec.
2. Installeer via de CLI of registry, zodat de code in de repo staat en Claude haar leest.
3. Leg het vast, zodat je er niet elke keer aan hoeft te denken. Bij ons is dat de
   standaardregel in CLAUDE.md met deze map in `docs/ui/`.
