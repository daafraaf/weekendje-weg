# MEMORY.md — Weekendje weg

Laatst bijgewerkt: 2026-11-16 (fase 41 afwerking UI-library, restpunten)

## Status

Feedbackronde 2 (fase 29 t/m 33) klaar, groen en live (11 november); spec 0.11, aannames 0.28. Eerder: fase 23 (stappenbalk en menu) klaar; open staat de uitrol met David (fase 20) en de proef uit `docs/fasen/fase-22.md`. De repo bevat naast de opzet de docs uit de Werkplaats: spec v0.3, aannames
v0.2 (45), 21 fasen (0 tot en met 20), designbrief v0.3 en het ontwerp in `docs/design/`
(README, tokens.css, iconen en 37 artboards, stand 9 november 2026).

Vóór de run doet David eenmalig `npm ci` en `npx playwright install` (Node 22 of nieuwer),
zodra fase 0 `package.json` heeft neergezet.

## Open punten

- BV-32 (beslissing David): de rangorde volgens AAN-06 zet een weekend met 0 ja en 0 nee boven weekenden met 3 ja en 1 nee. Voorstel: niet-ingevuld als onzeker tellen, of sorteren op ja min nee en dan misschien. AAN-06 blijft tot dan ongewijzigd.
- Feedbackronde 2 gebouwd (fase 29 t/m 33, alle groen; overdracht `docs/overdracht/feedbackronde-2.md`). Uitgerold; open: Davids test op telefoon en laptop. Wisselen van script voor clasp: `Copy-Item .clasp-<sjabloon|test|leid0n>.json .clasp.json -Force` (bestanden buiten git).
- Kleine restpunten uit ronde 2: AAN-89 stelt in november nog het lopende jaar voor; melding "Boodschappen zijn definitief" onder Uit eigen keuken bij Boodschappen uit; afkorten stapnamen 768-1199 px.

- Feedbackronde gebouwd (fase 23 t/m 28, `docs/plan-feedbackronde.md`). Open: Davids test op toestel (telefoon en laptop), lijst in `docs/overdracht/fase-28.md`; daarna uitrol (fase 20) en proef (fase 22).

## Sessielog

Nieuwste bovenaan. Houd hier de laatste drie fasen; oudere regels naar
`docs/sessielog-archief.md`.

- 2026-11-16 fase 41: afwerking UI-library, restpunten: skelet en fouttoestand met Opnieuw proberen (`maakFout`) op alle schermen, tikdoelen van 44 px en zichtbare labels, `inputmode`/`autocomplete` per veld en focus naar het midden, editie in de URL (AAN-103), grote demo met `--groot`, lange tekst kapt af (AFW-11 t/m AFW-16); check groen; niet gepusht, niet op een echte iPhone getest; zie `docs/overdracht/fase-41.md`.
- 2026-11-16 fase 40: afwerking UI-library: skelet na 300 ms en minstens 400 ms op zes schermen, stapelende meldingen met offline en syncfout als vaste melding, verwijderen van kamer, rit, niet-geboekte accommodatie, meeneemitem en boodschap met 8 s Ongedaan maken via het uitstel (AAN-102), route op Start als uitklapregel onder de eerstvolgende actie, veeghint 24 px (AFW-7 t/m AFW-10, UIT-1, UIT-3, AAN-85, AAN-92); check groen; niet gepusht, niet op een echte iPhone getest; zie `docs/overdracht/fase-40.md`.
- 2026-11-16 fase 39: afwerking UI-library, basis: `beweging.css` met `--ui-*` (AAN-101), knoppen drukken in naar 0,97 met sluier, hover alleen met muis, uit op 0,45, bezig houdt de breedte, velden 16 px, `100dvh`, tabtitel per scherm, `veldFout` op alle formulieren, bronregel voor beweging (AFW-1 t/m AFW-6); check groen; niet gepusht, niet op een echte iPhone getest; zie `docs/overdracht/fase-39.md`.
- 2026-11-15 fase 34: swipen door de maanden: onder 768 px een scroll-snap-strook met één maandblad per scherm, pijlen, tikbare jaarstrook met rand, aria-live-regel, startmaand (AAN-91), hint met vlag `ww-swipe-gezien` of tekst bij minder beweging (AAN-92), zes weekrijen per blad, focus schuift de maand in beeld (KAL-8 t/m KAL-12); e2e ook in WebKit iPhone 13, check groen; niet gepusht, niet op een echte iPhone getest; zie `docs/overdracht/fase-34.md`.
- 2026-11-15 fase 38: eigen pincode kiezen: `pincodeKiezen` met voornaam (AAN-96), zwakke pincodes geweigerd (AAN-97), `pincodeResetten` maakt leeg (AAN-98), links zonder pincode, "Pincode gekozen" op Uitnodigen en Voortgang, demoknop "Sanne, kiest zelf pincode", API_VERSIE 5 (TOE-17 t/m TOE-20); check groen; niet gepusht, uitrol vraagt voorkant en scripts samen; zie `docs/overdracht/fase-38.md`.
- 2026-11-15 fase 37: beheerlinks intrekken (`beheerlinkIntrekken`, API_VERSIE 4), inactief maken trekt links in, reset geeft een nieuw token, Sheet-menu "Beheerlink intrekken", knop op Leden (TOE-14, TOE-15, TOE-16, GRP-9, AAN-94, AAN-95); check groen; niet gepusht, uitrol vraagt voorkant en scripts samen; zie `docs/overdracht/fase-37.md`.
- 2026-11-14 Leid0n-Sheet leeggehaald voor een nieuwe start; de opzetlink uit het menu had een webapp-ID dat 404 gaf (getUrl()). Fix 75260af: eigenschap `webappId` gaat voor `getUrl()` (AAN-79). Nog door David: clasp push en deploy op de bestaande implementaties, en in Leid0n de scripteigenschap `webappId` zetten op het …MMEbIJ-ID.
- 2026-11-14 uitrol fase 35 (API_VERSIE 3): voorkant gepusht naar Pages; deploy op de bestaande implementatie in Leid0n Test (…MMEbIJ @5, de link van de live groep), "Weekendje weg test" (…ZCTg) en de sjabloon (…Sohjd @5); alle drie bevraagd met versie 3; door David uitgevoerd. Let op: MMEbIJ hoort bij Leid0n Test, niet bij "test"; controleer na een deploy met een POST met `apiVersie`.
- 2026-11-14 fase 35: boodschappen als wensenlijst: Boodschappen aan als tab onder Meenemen, "Zet iets op de lijst" via de wachtrij (`boodschapToevoegen`, API_VERSIE 3), wie het toevoegde bij elk item, eigen item weghalen, wachttoestand zonder vastgelegd weekend, script weigert toevoegen met gesloten zonder weekend of na definitief (OND-1, MEE-11, MEE-12, MEE-13, AAN-80, AAN-93); check groen; niet gepusht, uitrol vraagt voorkant en drie scripts samen; zie `docs/overdracht/fase-35.md`.
- 2026-11-11 uitrol feedbackronde 2 (API_VERSIE 2): voorkant gepusht naar Pages; script met clasp push en deploy op de bestaande implementatie in de sjabloon, "Weekendje weg test" en "Leid0n Test"; door David uitgevoerd.
- 2026-11-11 fase 33: teksten, onderdelen en details: deadline-teksten "Graag ingevuld vóór", berichten en losmaakbevestiging volgen ONDERDELEN, Accommodatie zonder opties, na onthullen alleen de geboekte, Toewijzen aan … (`claimToewijzen`), geen categorie zonder Boodschappen, voorstel Nieuwe editie (AAN-89), niet zelf inactief (AAN-90), Bedrag voorgevuld (EDI-10, EDI-11, GRP-5, ACC-10, MEE-10, GELD-12; BV-09, 10, 11, 15, 27, 28, 29, 30, 31, 34); check groen; zie `docs/overdracht/fase-33.md`.
- 2026-11-11 fase 32: weekend en stappen: Leg vast en Ander weekend kiezen op Weekendje prikker (gedeeld met Accommodaties beheren), losmaken tot en met Meenemen, vanaf Weekend melding met link naar Stappen, bevestiging bij een stap vooruit (AAN-88), terug van Afgerond naar Afrekening, betalingen afvinken na Afgerond, bericht bij Afgerond zonder "afgerekend" als er nog open staat (ACC-1, ACC-7, EDI-7, GELD-9, AAN-88; BV-01, 25, 26); zie `docs/overdracht/fase-32.md`.
- 2026-11-11 fase 31: navigatie en layout: mobiel menu met alleen iconen en het actieve label, aria-label met de volle naam, bed-icoon voor Accommodatie, bovenschrift Meenemen, uitleg zegt dat Meenemen en Afrekening altijd open zijn, desktop met inhoud tot 900 px, kopregel met editienaam en stappenbalk zonder afkortingen (NAV-10, NAV-12, NAV-14, NAV-15, UIT-2; BV-16, 17, 18, 19); zie `docs/overdracht/fase-31.md`.
- 2026-11-11 uitrol feedbackronde (fase 23 t/m 28): voorkant gepusht naar Pages; script bijgewerkt in de sjabloon (@2) en in twee kopieën (@2), waaronder de kopie van de live groep (implementatie eindigt op MMEbIJ, script Leid0n Test); POST bundel geeft daar geen "onbekende keuze" meer.- 2026-11-15 uitrol fase 36 t/m 38 (API_VERSIE 5): voorkant gepusht naar Pages (bevat pincodeKiezen); clasp push en deploy @7 op de bestaande implementaties in Leid0n Test (…MMEbIJ), "Weekendje weg test" (…ZCTg) en de sjabloon (…Sohjd); alle drie geven status apiVersie 5; door David uitgevoerd. Open: test op telefoon en laptop.
- 2026-11-15 na fase 34: op mobiel de maand boven jaarstrook en legenda (KAL-8), schuifhint ook na 5 s stilte tot de eerste wissel (KAL-11, AAN-92), melding "Geen antwoord van het script" als het toestel online is maar het script niet antwoordt (NFR-12, AAN-100); check groen; niet gepusht.
