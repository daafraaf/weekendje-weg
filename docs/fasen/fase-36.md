# Fase 36: Testmodus

Hoort bij `docs/03-fasen.md`, toegevoegd op 15 november 2026 op verzoek van David (spec 0.14, aannames 0.31).
Model: Sonnet.

**Doel.** David test de voorkant op desktop en op zijn telefoon zonder Sheet, Apps Script, links of pincodes. Met
één commando draait de app tegen de nepbackend, en met één klik zit hij in elke rol en elke stap. Claude kan
dezelfde omgeving gebruiken voor schermfoto's en gerichte tests.

Nu kan dat niet: `npm run mock` start alleen de nepbackend, en de productiebouw praat alleen met
`script.google.com` (NFR-5). Alleen Playwright komt via `context.route` bij de nepbackend.

- **Eisen:** DEV-1, DEV-2, DEV-3, DEV-4, DEV-5 (nieuw); NFR-3, NFR-4, NFR-5 blijven gelden voor `dist/web`
- **Aannames:** AAN-99 (nieuw)
- **Leest:** spec §3, §8 DEV, §10 NFR-3 t/m NFR-5, §11; `test/mock-backend/server.mjs`, `scripts/build.mjs`,
  `scripts/serve-dist.mjs`, `test/fixtures/` (`maakVolledigeDemo`), `scripts/check-bronregels.mjs`; overdracht van
  de vorige fase. Geen artboard: de demokiezer is gereedschap en volgt de bestaande componentklassen.
- **Raakt:**
  - `scripts/build.mjs`: naast `dist/web` een tweede bouw `dist/demo` met `define: { DEMO: 'true' }`. In
    `dist/web` is `DEMO` false en haalt esbuild de democode eruit. De demobouw heeft `connect-src 'self'` in de CSP,
    een basis-URL op dezelfde origin (`/macros/s/<scriptId>/exec`) en geen service worker;
  - `scripts/demo.mjs` en `npm run demo`: bouwt, start één server die `dist/demo` en de nepbackend op dezelfde
    origin serveert, en toont het adres van `#/demo`. Met `-- --lan` luistert hij op het wifi-netwerk en toont
    hij het netwerkadres (AAN-99). Standaard alleen `127.0.0.1`;
  - de demo-eindpunten `/demo/personen` en `/demo/zet` (`{ stap }` of `{ leeg: true }`) alleen in die server,
    buiten het API-contract. Het Apps Script en `src/server/` krijgen niets;
  - `src/web/screens/demo.js` (alleen bij `DEMO`): de kiezer met een knop per persoon (de zes deelnemers van
    2027, Anne als organisator met beheerlink, een deelnemer van 2026), een stapkiezer van Invullen tot Afgerond,
    Demo terugzetten en Lege groep (opent de opzetwizard met de setupcode ingevuld). Inloggen gebeurt via de
    gewone acties `inloggenDeelnemer` en `inloggenBeheer`, met de demopincode en het demowachtwoord: de kiezer
    slaat alleen het typen over. Een vaste balk "Testmodus" bovenaan elk scherm met een link terug naar `#/demo`;
  - `scripts/schermen.mjs` en `npm run schermen`: Playwright tegen de demoserver, elk scherm uit het menu en de
    beheerschermen, per stap waar het scherm iets laat zien, op 390×844 en 1280×800, licht en donker. Uitvoer in
    `schermen/` (in `.gitignore`) met een `index.html` die de foto's per scherm naast elkaar zet. Niet in
    `npm run check`, want het duurt te lang;
  - `scripts/check-bronregels.mjs`: `dist/web` bevat geen `/demo`, geen `Testmodus` en de CSP van NFR-4
    letterlijk; `dist/demo` wordt nooit door `.github/workflows/pages.yml` geüpload;
  - CLAUDE.md, lijst Commando's: `npm run demo`, `npm run demo -- --lan` en `npm run schermen`.
- **Klaar als:** `npm run check` groen, en:
  - `npm run demo` opent zonder verdere stappen; een klik op Bas zet je op zijn Start van 2027;
  - stap Afrekening kiezen en dan Joris openen toont zijn saldo; Demo terugzetten zet alles terug;
  - Lege groep opent de opzetwizard met setupcode, en na het opzetten zit je op het beheerscherm;
  - met `--lan` opent de kiezer op een telefoon in hetzelfde netwerk (handmatig door David, meld het als
    niet getest);
  - `npm run schermen` maakt de foto's en de overzichtspagina;
  - een unittest bewijst dat `dist/web/app.js` geen democode bevat en dat de CSP ongewijzigd is.

## Bouwen

Eerst de test op `dist/web`, dan de tweede bouw. Gebruik `startServer` uit de nepbackend en geen nieuw pakket;
de server van `scripts/serve-dist.mjs` mag je hergebruiken. Hergebruik `maakVolledigeDemo({ stap })` voor de
seed, zodat de demo gelijk blijft aan de mock en de eindtest. Geen achterdeur in de API: wat de kiezer doet, kan
een gebruiker met link en pincode ook.

## Afsluiten

`npm run check` groen; commit `fase 36: testmodus (DEV-1, DEV-2, DEV-3, DEV-4, DEV-5, AAN-99)`;
`docs/overdracht/fase-36.md`; één regel in het sessielog van MEMORY.md; patroon in CLAUDE.md: "Handmatig testen:
`npm run demo`, schermfoto's: `npm run schermen`".
