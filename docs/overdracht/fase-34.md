# Overdracht fase 34 (swipen door de maanden)

Af: KAL-8 t/m KAL-12, AAN-91 en AAN-92 (status open). KAL-1 t/m KAL-7 en vanaf 768 px alles ongewijzigd.
- `src/web/components/kalender.js`: elke maand is een `.blad` (flex 0 0 100%, `scroll-snap-align: start`, `scroll-snap-stop: always`) in `.jaar-m`; onder 768 px een horizontale strook met `scroll-snap-type: x mandatory` en `overscroll-behavior-x: contain` (CSS onderaan het kalenderblok in `app.css`). Verschuiven alleen met `scrollTo` / `scrollLeft`, nooit met een transform.
- De maand in beeld volgt `scrollLeft / clientWidth` (scroll-event); `ResizeObserver` zet de startmaand en herstelt de positie bij draaien. Pijlen (`.pijl`), tikbare jaarstrook (`button.col.cur`, `aria-current`) en `aria-live`-regel (`.sr-only`) zijn er altijd in de DOM; CSS verbergt pijlen en rand vanaf 768 px.
- `src/web/swipe.js` (puur, unit-getest): `startMaandIndex` (AAN-91), `swipeGezien` en `zetSwipeGezien` met vlag `ww-swipe-gezien` in try/catch (AAN-92).
- Hint: klasse `swipe-nieuw` op `.kal`; CSS-animatie `ww-nudge` op `.blad .mcal` (binnenlaag), vlag gaat aan na 1,4 s of bij de eerste wissel; met `prefers-reduced-motion` staat `.swipe-tekst` er tot de eerste wissel.
- Zes weekrijen per blad via `.mrows` (min-height 282 px). Focus (`focusin`) op een weekend in een andere maand schuift die maand in beeld.
- e2e in `kalender.spec.mjs` op 390, 360 en 1280 px in alle vier de projecten (ook WebKit iPhone 13). De veeg: Chromium echte aanraakgebeurtenissen via CDP (met pauzes, anders snapt de strook niet), WebKit desktop het wiel, mobiel WebKit kent geen wiel en geen CDP en gebruikt `scrollBy`. Elke e2e-test op een telefoonbreedte start met de hint aan (verse context); `logIn` zet de vlag niet.
- Niet getest: een echte iPhone en Safari. Playwright-WebKit op Windows kent mogelijk `overscroll-behavior-x` niet (test accepteert `undefined`).
- Valkuil: `.jaar-m` en `.kal` hebben `min-width: 0` nodig, anders rekt een flex- of grid-ouder mee met de strook en valt er niets te scrollen.
