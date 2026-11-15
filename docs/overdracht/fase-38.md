# Overdracht fase 38 (eigen pincode kiezen)

Af: TOE-17 t/m TOE-20, TOE-1, TOE-4, TOE-8, EDI-4, EDI-5 aangepast, AAN-96 t/m AAN-98 (status open); `maakPincode` en zijn AAN-36-test zijn weg. `API_VERSIE` 5: de rollout vraagt voorkant en alle scripts samen (clasp push en deploy door David). Lopende uitnodigingen met een pincode blijven werken (AAN-98).
- `pincodeKiezen` (`{ token, voornaam, pin }`) in `src/server/acties/toegang.js`, open actie in `TOEGANG` van `rechten.js`; een foute voornaam telt via `telFout` als poging (AAN-01). `voornaamSleutel` is AAN-96.
- `inloggenDeelnemer` met `pin: ''` is een peiling: rij zonder pincode geeft `geen_toegang` met `{ pincodeKiezen: true }`, een blokkade `geblokkeerd`, anders `geen_toegang` zonder details; telt niet als poging. Het pinscherm peilt bij elke herkende link.
- `pincodeVernieuwen` heet `pincodeResetten` en maakt `pinHash`/`pinSalt` leeg; `linksMaken` en `linkVernieuwen` geven alleen een token. Melding na drie blokkades: "Vraag je organisator om je pincode te resetten".
- `src/shared/pincode.js`: `zwakkePincode` (AAN-97, ook voor het pinscherm) en `MELDING_ZWAK`. `pincodeTekst` in whatsapp.js is weg.
- Pinscherm (`screens/pincode.js`): toestand "Kies je pincode" met voornaam, vakjes `Cijfer N` en `Herhaling N`; de herhaling staat alleen in de DOM bij kiezen. e2e: `kiesPincode(page, voornaam, pin)` in `hulp.mjs`.
- TOE-20: `scherm beheer` geeft `pincodeGekozen`; `scherm voortgang` geeft de organisator per deelnemer `id`, `heeftLink`, `pincodeGekozen` (deelnemers niet). Resetten kan op Uitnodigen en op Voortgang.
- Demo: `maakVolledigeDemo({ zonderPin: ['Sanne'] })`; `/demo/zet` met `zonderPin: true` en de kiezerknop "Sanne, kiest zelf pincode" (soort `kiezen`) die haar link opent.
- Tests: `test/unit/eigen-pincode.test.mjs`, `test/e2e/eigen-pincode.spec.mjs` (390 en 1280), testmodus unit en e2e. Niet getest: echte Apps Script (`String.prototype.normalize` in AAN-96 vraagt de V8-runtime).
- Spec §7.12.2 noemt nog een pincodetekst per persoon; niet aangepast (buiten §7.1 0.14).
