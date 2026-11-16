# Overdracht fase 42 (feedback telefoon en Weekendje prikker)

Af: KAL-11, KAL-13, NAV-12, NAV-16, OVZ-5, OVZ-8, ACC-1, AFW-17, AFW-18, AAN-63, AAN-92, AAN-104 (status open). Alleen voorkant, geen nieuwe actie, geen `API_VERSIE`.
- KAL-13: onder 768 px is `.mh` een grid (pijl · maandnaam · Hele maand · pijl, daaronder een vaste rij van 18 px voor "voorkeursmaand"); `.blad .mcal` 8 px zijpadding zodat "September" op 360 px past.
- KAL-11, AAN-92: `ww-duw` 48 px links, 16 px rechts, 1,1 s, `--ui-ease-uit`; tokens `--ww-duw-heen/-terug/-duur` in `beweging.css` (`--ww-duw-afstand` is weg).
- NAV-12, NAV-16: mobiel menu zonder labels, ook actief; desktop houdt labels.
- AFW-17: `select.field` met `appearance: none` en eigen SVG-pijl (`data:`), licht en donker.
- AFW-18: `zetEnterHints` (`dom.js`, via de MutationObserver in `app.js`): per form/section/fieldset "next", laatste "done"; `autocapitalize="off"` bij email/url/password/numeriek/decimaal; `.icon-btn` met aria-label krijgt `title`; link "Naar de inhoud" (alleen ≥768 px) zet tijdelijk `tabindex=-1` op `main`.
- OVZ-5, OVZ-8, ACC-1, AAN-104: `weekendBlokken`/`blokken` in `components/weekendkeuze.js`; blok = `<button class="wk-tik">` met `aria-label` "Leg … vast"; tik legt vast, melding met 8 s Ongedaan maken (`weekendLosmaken`). "Ander weekend kiezen" opent de keuzelijst; vastgelegd blijft het de losmaakknop. Accommodaties beheren gebruikt `blok(g)` (solid kaarten onder de kop "Weekend vastleggen"). `knopBezig` houdt ook de hoogte vast.
- AAN-63: de keuzelijst toont nog `g.weekenden` (alle vrijdagen van de periode); `invulVrijdagen` (AAN-105) is fase 43.
- Tests: `test/e2e/telefoon-prikker.spec.mjs`; oude tests op "Top weekenden" en de regio "Weekend vastleggen" op de prikker zijn omgezet.
- controle.md nee: niet op een echte iPhone; prikker alleen met de demo bekeken, niet met leeg/één/ergste geval; op de prikker is geen blok gevuld als hoofdactie (vier gelijke randknoppen); keyframe-percentages 45/75 % zijn losse waarden; WebKit slaat de skiplink over met Tab (Safari-instelling); `style: 'min-height:44px'` als attribuut in carpool, kamers, kookbeurten en programma wordt door de CSP geblokkeerd (bestond al, niet aangepast).
