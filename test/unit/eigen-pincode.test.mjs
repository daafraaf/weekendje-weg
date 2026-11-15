// Fase 38: de deelnemer kiest zelf zijn pincode met zijn voornaam als controle
// (TOE-17 t/m TOE-20, TOE-1, TOE-4, TOE-8, EDI-4, EDI-5, AAN-01, AAN-96, AAN-97, AAN-98).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { API_VERSIE } from '../../src/server/api.js';
import { MAX_FOUT, BLOKKADE_MS, voornaamSleutel } from '../../src/server/acties/toegang.js';
import { zwakkePincode, MELDING_ZWAK } from '../../src/shared/pincode.js';
import { maakNepApi } from '../mock-backend/server.mjs';
import { maakVolledigeDemo } from '../mock-backend/demo.mjs';

const START = Date.parse('2027-01-10T12:00:00Z');
const PIN = '482915';
const WACHTWOORD = 'demo-wachtwoord-lang';

function opzet({ zonderPin = ['Sanne'], aanpassen } = {}) {
  const demo = maakVolledigeDemo({ zonderPin });
  if (aanpassen) aanpassen(demo.seed, demo);
  const klok = { ms: START };
  const nep = maakNepApi({ seed: demo.seed, nu: () => new Date(klok.ms) });
  const antwoorden = [];
  const vraag = (verzoek) => {
    const r = nep.api.verwerk(JSON.stringify({ apiVersie: API_VERSIE, ...verzoek }));
    antwoorden.push(r);
    return r;
  };
  const token = (naam) => demo.tokens[2027][naam];
  const kies = (voornaam, pin = PIN, naam = 'Sanne') => vraag({ actie: 'pincodeKiezen', data: { token: token(naam), voornaam, pin } });
  const login = (naam, pin) => vraag({ actie: 'inloggenDeelnemer', data: { token: token(naam), pin } });
  const editieId = demo.seed.Edities.find((e) => e.jaar === 2027).id;
  const beheer = () => vraag({ actie: 'inloggenBeheer', data: { token: nep.beheerlink(demo.ledenIds.Anne, WACHTWOORD), wachtwoord: WACHTWOORD } }).data.sessie;
  return { demo, nep, klok, vraag, kies, login, editieId, beheer, antwoorden, token };
}

test('TOE-17: een nieuwe link met de juiste voornaam en 482915 geeft een sessie; daarna werkt inloggen met die pincode', () => {
  const { kies, login, vraag, demo } = opzet();
  // Het pinscherm vraagt met een lege pincode welke toestand hoort; dat telt niet als poging.
  const vooraf = login('Sanne', '');
  assert.equal(vooraf.fout, 'geen_toegang');
  assert.deepEqual(vooraf.data, { pincodeKiezen: true });
  const r = kies('Sanne');
  assert.equal(r.ok, true);
  assert.equal(r.data.soort, 'deelnemer');
  assert.equal(r.data.editieId, demo.seed.Edities.find((e) => e.jaar === 2027).id);
  assert.equal(vraag({ actie: 'scherm', sessie: r.data.sessie, data: { naam: 'start' } }).ok, true);
  assert.equal(login('Sanne', PIN).ok, true);
  assert.equal(login('Sanne', '000000').fout, 'geen_toegang');
});

test('AAN-96: hoofdletters, spaties (ook binnen de naam) en accenten maken bij de voornaam niet uit', () => {
  for (const invoer of ['SANNE', 'sanne', 'Sanne', ' Sanne ', 'Sánne', 'San ne']) {
    assert.equal(opzet().kies(invoer).ok, true, invoer);
  }
  const janWillem = (seed) => { seed.Leden.find((l) => l.voornaam === 'Sanne').voornaam = 'Jan Willem'; };
  for (const invoer of ['janwillem', 'Jan Willem', 'JANWILLEM', 'jan  willem']) {
    assert.equal(opzet({ aanpassen: janWillem }).kies(invoer).ok, true, invoer);
  }
  assert.equal(voornaamSleutel(' Jan Willem '), 'janwillem');
  assert.equal(voornaamSleutel('Zoë'), 'zoe');
  assert.equal(opzet().kies('Sam').fout, 'geen_toegang');
  assert.equal(opzet().kies('Sanna').fout, 'geen_toegang');
});

test('AAN-01 TOE-17: vijf keer een foute voornaam blokkeert de link 15 minuten, ook voor de juiste voornaam', () => {
  const { kies, klok } = opzet();
  for (let i = 1; i < MAX_FOUT; i++) {
    const r = kies('Eva');
    assert.equal(r.fout, 'geen_toegang');
    assert.equal(r.data.resterend, MAX_FOUT - i);
    assert.doesNotMatch(r.melding, /Eva|Sanne/); // NFR-16: geen voornaam in de foutmelding
  }
  const blok = kies('Eva');
  assert.equal(blok.fout, 'geblokkeerd');
  assert.equal(Date.parse(blok.data.tot), START + BLOKKADE_MS);
  assert.equal(kies('Sanne').fout, 'geblokkeerd');
  klok.ms += BLOKKADE_MS + 1000;
  assert.equal(kies('Sanne').ok, true);
});

test('TOE-19 TOE-1: pincodeKiezen op een rij met pincode of met een onbekend token geeft geen_toegang zonder details', () => {
  const { vraag, kies, token } = opzet();
  const bas = vraag({ actie: 'pincodeKiezen', data: { token: token('Bas'), voornaam: 'Bas', pin: PIN } });
  assert.equal(bas.fout, 'geen_toegang');
  assert.equal(bas.data, undefined);
  const onbekend = vraag({ actie: 'pincodeKiezen', data: { token: 'A'.repeat(22), voornaam: 'Bas', pin: PIN } });
  assert.deepEqual([onbekend.fout, onbekend.data], [bas.fout, bas.data]);
  assert.equal(onbekend.melding, bas.melding);
  const leeg = vraag({ actie: 'inloggenDeelnemer', data: { token: 'A'.repeat(22), pin: '' } });
  assert.equal(leeg.fout, 'geen_toegang');
  assert.equal(leeg.data, undefined);
  // Na het kiezen kan het niet nog eens, ook niet met de juiste voornaam.
  assert.equal(kies('Sanne').ok, true);
  assert.equal(kies('Sanne', '730264').fout, 'geen_toegang');
});

test('AAN-97 TOE-18: zwakke pincodes weigert het script met een leesbare melding', () => {
  for (const pin of ['111111', '123456', '654321', '121212', '123123', '890123', '000000']) {
    assert.equal(zwakkePincode(pin), true, pin);
    const r = opzet().kies('Sanne', pin);
    assert.equal(r.fout, 'ongeldig', pin);
    assert.equal(r.melding, MELDING_ZWAK);
    assert.doesNotMatch(r.melding, new RegExp(pin));
  }
  for (const pin of ['482915', '730264', '112233', '135790']) assert.equal(zwakkePincode(pin), false, pin);
  // Een geweigerde zwakke pincode telt niet als foute poging en laat de rij leeg.
  const { kies } = opzet();
  for (let i = 0; i < MAX_FOUT; i++) assert.equal(kies('Sanne', '111111').fout, 'ongeldig');
  assert.equal(kies('Sanne').ok, true);
});

test('AAN-98: een pincode van vóór deze fase werkt nog, ook als hij nu zwak zou heten', () => {
  const { login, demo } = opzet();
  assert.equal(demo.pin, '123456');
  assert.equal(login('Bas', demo.pin).ok, true);
  assert.equal(opzet({ zonderPin: [] }).login('Sanne', demo.pin).ok, true); // standaard heeft iedereen een pincode
});

test('TOE-20: Voortgang en het beheerscherm tonen de organisator per deelnemer of de pincode gekozen is, een deelnemer niet', () => {
  const { vraag, kies, beheer, login, demo } = opzet();
  const s = beheer();
  const stand = () => vraag({ actie: 'scherm', sessie: s, data: { naam: 'voortgang' } }).data.deelnemers;
  const sanne = () => stand().find((d) => d.voornaam === 'Sanne');
  assert.equal(sanne().pincodeGekozen, false);
  assert.equal(sanne().heeftLink, true);
  assert.equal(stand().find((d) => d.voornaam === 'Bas').pincodeGekozen, true);
  kies('Sanne');
  assert.equal(sanne().pincodeGekozen, true);
  const beheerScherm = vraag({ actie: 'scherm', sessie: s, data: { naam: 'beheer' } }).data;
  const e27 = beheerScherm.edities.find((e) => e.jaar === 2027);
  assert.ok(e27.deelnemers.every((d) => d.pincodeGekozen === true));
  // Een deelnemer krijgt geen ID's en niet wie al ingelogd is.
  const bas = login('Bas', demo.pin).data.sessie;
  for (const d of vraag({ actie: 'scherm', sessie: bas, data: { naam: 'voortgang' } }).data.deelnemers) {
    assert.equal('pincodeGekozen' in d, false);
    assert.equal('id' in d, false);
  }
});

test('EDI-5 AAN-98: na een reset kiest de deelnemer opnieuw; na drie blokkades meldt het script de reset', () => {
  const { vraag, kies, login, beheer, editieId, demo, klok } = opzet();
  kies('Sanne');
  for (let ronde = 0; ronde < 3; ronde++) {
    for (let i = 0; i < MAX_FOUT; i++) login('Sanne', '000000');
    klok.ms += BLOKKADE_MS + 1000;
  }
  const dicht = login('Sanne', PIN);
  assert.equal(dicht.fout, 'geblokkeerd');
  assert.match(dicht.melding, /Vraag je organisator om je pincode te resetten/);
  const s = beheer();
  const r = vraag({ actie: 'pincodeResetten', sessie: s, editieId, data: { deelnemerId: demo.deelnemerIds[2027].Sanne } });
  assert.equal(r.ok, true);
  assert.deepEqual(login('Sanne', PIN).data, { pincodeKiezen: true });
  assert.equal(kies('Sanne', '730264').ok, true);
  assert.equal(login('Sanne', '730264').ok, true);
});

test('TOE-8 NFR-16: geen antwoord en geen logregel bevat een pincode of de getypte voornaam', () => {
  const { vraag, kies, login, beheer, editieId, demo, antwoorden, nep } = opzet();
  kies('Evelien');
  kies('Sánne');
  login('Sanne', PIN);
  const s = beheer();
  const ids = demo.deelnemerIds[2027];
  vraag({ actie: 'pincodeResetten', sessie: s, editieId, data: { deelnemerId: ids.Sanne } });
  vraag({ actie: 'linkVernieuwen', sessie: s, editieId, data: { deelnemerId: ids.Joris } });
  vraag({ actie: 'linksMaken', sessie: s, editieId, data: {} });
  for (const naam of ['beheer', 'voortgang', 'start']) vraag({ actie: 'scherm', sessie: s, data: { naam } });
  const tekst = JSON.stringify(antwoorden);
  for (const geheim of [PIN, demo.pin, 'Sánne', 'Evelien', 'pinHash', 'pinSalt']) assert.ok(!tekst.includes(geheim), geheim);
  for (const a of antwoorden) if (a.ok && a.data && a.data.links) for (const l of a.data.links) assert.equal('pin' in l, false);
  nep.store.nieuwVerzoek();
  const log = JSON.stringify(nep.store.lees('Log'));
  assert.ok(log.includes('pincodeKiezen'));
  for (const geheim of [PIN, 'Sánne', 'Evelien']) assert.ok(!log.includes(geheim), geheim);
});
