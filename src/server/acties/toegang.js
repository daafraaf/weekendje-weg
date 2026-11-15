// Inloggen en uitloggen van deelnemers en het kiezen van de eigen pincode (spec §7.1, TOE-1 t/m TOE-4, TOE-9,
// TOE-17 t/m TOE-19). Link, voornaam en pincode worden hier gecontroleerd; de rechtenlaag laat deze acties altijd door.
// Pincode en voornaam komen nooit in een antwoord, een foutmelding of het Log (NFR-16).
import { ApiFout } from '../fouten.js';
import { v } from '../validatie.js';
import { hashToken, hashGeheim, gelijk, maakToken, maakSalt } from '../crypto.js';
import { zwakkePincode, MELDING_ZWAK } from '../../shared/pincode.js';

// AAN-01: vijf foute pogingen blokkeren het token 15 minuten; na drie blokkades is de pincode ongeldig.
export const MAX_FOUT = 5;
export const BLOKKADE_MS = 15 * 60 * 1000;
export const MAX_BLOKKADES = 3;
// AAN-02: een deelnemerssessie is 60 dagen geldig (beheer 12 uur, volgt met de beheerlogin).
export const SESSIE_DEELNEMER_MS = 60 * 24 * 60 * 60 * 1000;

export const MELDING_ONGELDIG = 'Je pincode werkt niet meer. Vraag je organisator om je pincode te resetten.';

const TOKEN = v.tekst({ min: 22, max: 22, patroon: /^[A-Za-z0-9_-]{22}$/ });
const PIN = v.tekst({ min: 6, max: 6, patroon: /^[0-9]{6}$/ });

// AAN-96: de voornaam telt zonder spaties (ook binnen de naam: "Jan Willem" is "janwillem"), zonder verschil tussen
// hoofdletters en kleine letters en zonder accenten.
export function voornaamSleutel(naam) {
  return String(naam || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
}

// TOE-4: een reset of nieuwe link zet de teller van dat token op nul.
export function resetPogingen(store, tokenHash) {
  if (store.vind('Pogingen', tokenHash)) store.werkBij('Pogingen', tokenHash, { fout: 0, geblokkeerdTot: '', blokkades: 0 });
}

function blokkadeFout(p, nuMs) {
  if (p.blokkades >= MAX_BLOKKADES) return new ApiFout('geblokkeerd', MELDING_ONGELDIG, { nieuwePincodeNodig: true });
  if (p.geblokkeerdTot && Date.parse(p.geblokkeerdTot) > nuMs) return new ApiFout('geblokkeerd', undefined, { tot: p.geblokkeerdTot });
  return null;
}

// Eén foute poging voor dit token (pincode of voornaam, AAN-01); gooit de fout die erbij hoort.
function telFout(store, hash, p, nuMs, melding) {
  const fout = (p ? p.fout : 0) + 1;
  const rij = { sleutel: hash, fout, geblokkeerdTot: '', blokkades: p ? p.blokkades : 0 };
  if (fout >= MAX_FOUT) Object.assign(rij, { fout: 0, geblokkeerdTot: new Date(nuMs + BLOKKADE_MS).toISOString(), blokkades: rij.blokkades + 1 });
  if (p) store.werkBij('Pogingen', hash, rij); else store.voegToe('Pogingen', rij);
  store.flush(); // de teller moet ook bewaard blijven als dit verzoek met een fout eindigt
  if (fout >= MAX_FOUT) throw blokkadeFout(rij, nuMs);
  throw new ApiFout('geen_toegang', melding, { resterend: MAX_FOUT - fout });
}

function startSessie(store, deps, d, hash, p) {
  const { sha256, random, nu } = deps;
  const nuMs = nu().getTime();
  if (p && (p.fout || p.geblokkeerdTot)) store.werkBij('Pogingen', hash, { fout: 0, geblokkeerdTot: '' });
  // Verlopen sessies opruimen bij elke login (§7.1.6).
  for (const s of store.lees('Sessies')) if (!(Date.parse(s.verloopt) > nuMs)) store.verwijder('Sessies', s.id);
  const sessie = maakToken(random);
  const verloopt = new Date(nuMs + SESSIE_DEELNEMER_MS).toISOString();
  store.voegToe('Sessies', { tokenHash: hashToken(sha256, sessie), soort: 'deelnemer', subjectId: d.id, verloopt });
  return { sessie, soort: 'deelnemer', verloopt, editieId: d.editieId };
}

export const inloggenDeelnemer = {
  // Een lege pin vraagt alleen welk scherm hoort (pincode invoeren of kiezen) en telt niet als poging.
  schema: v.object({ token: TOKEN, pin: v.tekst({ min: 0, max: 6, patroon: /^([0-9]{6})?$/ }) }),
  uitvoeren({ store, data, deps }) {
    const nuMs = deps.nu().getTime();
    const hash = hashToken(deps.sha256, data.token);
    // TOE-1: een onbekend token krijgt een antwoord zonder naam, editie of details.
    const d = store.lees('Deelnemers').find((r) => r.tokenHash === hash);
    if (!d) throw new ApiFout('geen_toegang');
    const p = store.vind('Pogingen', hash);
    const geblokkeerd = p && blokkadeFout(p, nuMs);
    if (geblokkeerd) throw geblokkeerd; // ook met de juiste pincode: raden tijdens de blokkade levert niets op
    // TOE-17: een link zonder pincode laat de deelnemer zelf kiezen, zoals een beheerlink zonder wachtwoord.
    if (!d.pinHash) throw new ApiFout('geen_toegang', 'Kies eerst je pincode.', { pincodeKiezen: true });
    if (data.pin === '') throw new ApiFout('geen_toegang');
    if (!gelijk(hashGeheim(deps.sha256, data.pin, d.pinSalt), d.pinHash)) telFout(store, hash, p, nuMs, 'Deze pincode klopt niet.');
    return startSessie(store, deps, d, hash, p);
  },
};

// TOE-17, TOE-18: de deelnemer kiest zijn pincode met zijn voornaam als controle, alleen zolang er geen pincode is.
export const pincodeKiezen = {
  schema: v.object({ token: TOKEN, voornaam: v.tekst({ min: 1, max: 80 }), pin: PIN }),
  uitvoeren({ store, data, deps }) {
    const nuMs = deps.nu().getTime();
    const hash = hashToken(deps.sha256, data.token);
    const d = store.lees('Deelnemers').find((r) => r.tokenHash === hash);
    // TOE-1, TOE-19: onbekend token of al een pincode: hetzelfde antwoord zonder details.
    if (!d || d.pinHash) throw new ApiFout('geen_toegang');
    const p = store.vind('Pogingen', hash);
    const geblokkeerd = p && blokkadeFout(p, nuMs);
    if (geblokkeerd) throw geblokkeerd;
    const lid = store.vind('Leden', d.lidId);
    // AAN-01: een foute voornaam telt als foute poging, met dezelfde blokkade als de pincode.
    if (!lid || voornaamSleutel(data.voornaam) !== voornaamSleutel(lid.voornaam)) telFout(store, hash, p, nuMs, 'Deze voornaam klopt niet. Typ hem zoals je organisator hem kent.');
    if (zwakkePincode(data.pin)) throw new ApiFout('ongeldig', MELDING_ZWAK);
    const pinSalt = maakSalt(deps.random);
    store.werkBij('Deelnemers', d.id, { pinSalt, pinHash: hashGeheim(deps.sha256, data.pin, pinSalt) });
    return startSessie(store, deps, d, hash, p);
  },
};

// TOE-9: de sessie verdwijnt uit de Sheet; de voorkant wist zijn eigen kopie.
export const uitloggen = {
  uitvoeren({ store, sessie }) {
    store.verwijder('Sessies', sessie.sessieId);
  },
};

export const toegangHandlers = { inloggenDeelnemer, pincodeKiezen, uitloggen };
