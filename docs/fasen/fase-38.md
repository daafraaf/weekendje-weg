# Fase 38: Eigen pincode kiezen

Hoort bij `docs/03-fasen.md`, toegevoegd op 15 november 2026 op verzoek van David (spec 0.14, aannames 0.31).
Model: Opus (toegang en hashing).

**Doel.** Een deelnemer kiest bij de eerste keer inloggen zelf zijn pincode. De organisator stuurt alleen de link;
de pincode gaat nooit meer via WhatsApp. Ter controle typt de deelnemer zijn voornaam zoals de organisator die bij
de leden heeft ingevoerd. De echte beveiliging blijft het token van 128 bits in de link: de voornaam houdt alleen
iemand tegen die een doorgestuurde link opent.

- **Eisen:** TOE-17, TOE-18, TOE-19, TOE-20 (nieuw); TOE-1, TOE-4, TOE-8, EDI-4, EDI-5 (aangepast)
- **Aannames:** AAN-96, AAN-97, AAN-98 (nieuw); AAN-36 vervalt; AAN-01 blijft gelden
- **Leest:** spec §7.1 (vooral 3, 5, 7), §7.12.3, §8 TOE, EDI-4, EDI-5; `src/server/acties/toegang.js`, `editie.js`
  (`linksMaken`, `pincodeVernieuwen`, `linkVernieuwen`), `src/shared/whatsapp.js`, `src/web/screens/pincode.js`,
  `uitnodigen.js`, `voortgang.js`; overdracht van fase 36 en 37; artboard Pincode uit `docs/design/README.md`
  (het pinscherm en zijn toestanden).
- **Raakt:**
  - `inloggenDeelnemer`: een rij zonder `pinHash` geeft `geen_toegang` met `{ pincodeKiezen: true }`, zoals een
    beheerlink zonder wachtwoord (`wachtwoordInstellen: true`). Een onbekend token houdt het antwoord zonder
    details (TOE-1);
  - de actie `pincodeKiezen` (`{ token, voornaam, pin }`) in `src/server/acties/toegang.js`, in `TOEGANG` van
    `rechten.js`. Alleen zolang `pinHash` leeg is. De voornaam moet passen bij het lid van die deelnemer (AAN-96);
    een foute voornaam telt als foute poging in `Pogingen` met dezelfde blokkade als de pincode (AAN-01). Zwakke
    pincodes weigert het script (AAN-97). Bij succes de hash met salt en meteen een deelnemerssessie;
  - `linksMaken` en `linkVernieuwen`: alleen een token, geen pincode meer; `linkVernieuwen` maakt de pincode leeg
    en trekt de sessies in, zoals nu;
  - `pincodeVernieuwen` heet `pincodeResetten`: de pincode wordt leeg, de link blijft gelijk, de teller gaat op
    nul en de deelnemer kiest bij de volgende login opnieuw (AAN-98). Na drie blokkades meldt het pinscherm
    "Vraag je organisator om je pincode te resetten";
  - `API_VERSIE` 5 aan beide kanten met een nieuwe snapshot (nieuwe en hernoemde actie);
  - `src/shared/whatsapp.js`: de uitnodiging zegt "Je kiest zelf een pincode als je de link opent";
    `pincodeTekst` vervalt;
  - het pinscherm: met `pincodeKiezen` de toestand "Kies je pincode" met voornaam, zes cijfers en herhaling
    (alleen in de voorkant vergeleken), daarna meteen Start. Vakjes houden TOE-13;
  - Uitnodigen en Voortgang: per deelnemer "pincode gekozen" of "nog niet ingelogd" (TOE-20), zodat de
    organisator een link die door een ander is geclaimd snel opmerkt en vernieuwt;
  - demo: `maakVolledigeDemo` krijgt de optie `zonderPin: ['Sanne']` (standaard leeg, zodat oude tests gelijk
    blijven) en de demokiezer van fase 36 een knop "Sanne, kiest zelf pincode". Bestaande demopincodes blijven
    `123456`.
- **Klaar als:** `npm run check` groen, en tests voor:
  - een nieuwe link plus juiste voornaam plus `482915` geeft een sessie; daarna werkt inloggen met die pincode;
  - een foute voornaam vijf keer blokkeert de link 15 minuten; `SANNE`, `sanne`, `Sanne`, ` Sanne `, `Jan Willem`
    tegen `janwillem` en een accent (`Sánne`) tellen als goed (AAN-96). Alle spaties gaan eruit, ook binnen de naam;
  - `pincodeKiezen` op een rij met pincode geeft `geen_toegang`; `111111` en `123456` geven `ongeldig` met een
    leesbare melding (AAN-97);
  - een bestaande pincode van vóór deze fase werkt nog (AAN-98);
  - `linksMaken` geeft geen veld `pin` meer terug en geen enkel antwoord bevat een pincode;
  - Playwright op 390 en 1280 pixels: Sanne opent haar link, typt haar voornaam en kiest een pincode, logt uit en
    weer in; de organisator ziet bij Voortgang dat ze een pincode heeft gekozen en reset hem.

## Bouwen

Per eis eerst een test, dan de bouw. Hash de gekozen pincode met `hashGeheim` en een nieuwe salt, zoals nu. Geen
pincode of voornaam in het log of in een foutmelding (NFR-16). Pas §7.1 van de spec niet verder aan dan in versie
0.14 staat.

## Afsluiten

`npm run check` groen; commit `fase 38: eigen pincode kiezen (TOE-17, TOE-18, TOE-19, TOE-20, AAN-96, AAN-97,
AAN-98)`; `docs/overdracht/fase-38.md`; één regel in het sessielog van MEMORY.md. Meld David dat de rollout een
nieuwe scriptversie vraagt (API_VERSIE 5) en dat lopende uitnodigingen met een pincode blijven werken.
