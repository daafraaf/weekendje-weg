// Fase 43: invulbare maanden kiezen (EDI-13, EDI-14, KAL-1, ACC-1, AAN-63, AAN-105).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { API_VERSIE } from '../../src/server/api.js';
import { hashToken, maakToken } from '../../src/server/crypto.js';
import { invulVrijdagen, maandenVan, maandenFout, vrijdagen } from '../../src/shared/datums.js';
import { maakNepApi } from '../mock-backend/server.mjs';
import { maakVolledigeDemo, DEMO_EDITIE_ID } from '../mock-backend/demo.mjs';
import { nodeRandom, nodeSha256 } from '../mock-backend/memorystore.mjs';

const NU = new Date('2026-12-01T12:00:00Z');
const WACHTWOORD = 'duinpan-kraanvogel';
const VIER = ['2027-04', '2027-05', '2027-09', '2027-10'];

function opzet({ invulmaanden = [], stap = 'invullen', aanpassen } = {}) {
  const d = maakVolledigeDemo({ stap, invulmaanden });
  if (aanpassen) aanpassen(d);
  const nep = maakNepApi({ seed: d.seed, nu: () => NU });
  const vraag = (v) => nep.api.verwerk(JSON.stringify({ apiVersie: API_VERSIE, ...v }));
  const deelnemer = (naam) => vraag({ actie: 'inloggenDeelnemer', data: { token: d.tokens[2027][naam], pin: d.pin } }).data.sessie;
  const beheer = vraag({ actie: 'inloggenBeheer', data: { token: nep.beheerlink(d.ledenIds.Anne, WACHTWOORD), wachtwoord: WACHTWOORD } }).data.sessie;
  const org = (actie, data, editieId = DEMO_EDITIE_ID) => vraag({ actie, sessie: beheer, editieId, data });
  const bas = deelnemer('Bas');
  const alsBas = (actie, data) => vraag({ actie, sessie: bas, editieId: DEMO_EDITIE_ID, data });
  const formulier = () => alsBas('scherm', { naam: 'formulier' }).data;
  const opgeslagen = () => { nep.store.nieuwVerzoek(); return nep.store.lees('Antwoorden').find((a) => a.deelnemerId === d.deelnemerIds[2027].Bas).data.beschikbaarheid; };
  return { d, nep, vraag, org, alsBas, formulier, opgeslagen, deelnemer };
}

const inMaand = (lijst, maand) => lijst.filter((v) => v.startsWith(maand));

test('AAN-105: een editie zonder kolom invulmaanden toont alle maanden van de periode', () => {
  const periode = { periodeVan: '2027-01-01', periodeTot: '2027-12-31' };
  assert.deepEqual(invulVrijdagen(periode), vrijdagen('2027-01-01', '2027-12-31'));
  assert.deepEqual(invulVrijdagen({ ...periode, invulmaanden: null }), vrijdagen('2027-01-01', '2027-12-31'));
  assert.deepEqual(invulVrijdagen({ ...periode, invulmaanden: [] }).length, 53);
  assert.equal(maandenVan(periode.periodeVan, periode.periodeTot).length, 12);
  // De demo zonder invulmaanden: het formulier krijgt alle twaalf maanden en alle antwoorden.
  const { formulier, d } = opzet();
  const f = formulier();
  assert.equal(f.editie.invulmaanden.length, 12);
  assert.deepEqual(f.antwoorden.data.beschikbaarheid, d.seed.Antwoorden.find((a) => a.deelnemerId === d.deelnemerIds[2027].Bas).data.beschikbaarheid);
});

test('AAN-105: een vrijdag telt bij zijn eigen maand, ook als het weekend in de volgende maand eindigt', () => {
  const e = { periodeVan: '2027-01-01', periodeTot: '2027-12-31', invulmaanden: ['2027-04'] };
  assert.ok(invulVrijdagen(e).includes('2027-04-30')); // vrijdag 30 april, zondag 2 mei
  assert.ok(!invulVrijdagen({ ...e, invulmaanden: ['2027-05'] }).includes('2027-04-30'));
});

test('EDI-13: Nieuwe editie met april, mei, september en oktober; een vrijdag in juni geeft ongeldig', () => {
  const { nep, vraag, org, d } = opzet();
  const maanden = ['2028-04', '2028-05', '2028-09', '2028-10'];
  const r = org('editieAanmaken', {
    titel: 'Weekendje weg 2028', jaar: 2028, periodeVan: '2028-01-01', periodeTot: '2028-12-31', invulmaanden: maanden,
    voorkeursmaanden: [4, 5, 9, 10], deadline: '2028-03-01T23:59:00+01:00', deelnemers: [d.ledenIds.Bas], organisatoren: [],
  }, undefined);
  assert.equal(r.ok, true, JSON.stringify(r));
  const id = r.data.editie.id;
  nep.store.nieuwVerzoek();
  assert.deepEqual(nep.store.vind('Edities', id).invulmaanden, maanden);
  // Een sessie voor Bas in de nieuwe editie.
  const token = maakToken(nodeRandom);
  const basId = r.data.deelnemers.find((x) => x.lidId === d.ledenIds.Bas).id;
  nep.store.voegToe('Sessies', { tokenHash: hashToken(nodeSha256, token), soort: 'deelnemer', subjectId: basId, verloopt: '2099-01-01T00:00:00.000Z' });
  nep.store.flush();
  const f = vraag({ actie: 'scherm', sessie: token, editieId: id, data: { naam: 'formulier' } }).data;
  assert.deepEqual(f.editie.invulmaanden, maanden);
  assert.equal(invulVrijdagen(f.editie).length, inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-04').length + inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-05').length
    + inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-09').length + inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-10').length);
  const juni = inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-06')[0];
  const opslaan = (dag) => vraag({ actie: 'antwoordenOpslaan', sessie: token, editieId: id, data: { versie: 0, data: { beschikbaarheid: { [dag]: 'ja' } } } });
  assert.equal(opslaan(juni).fout, 'ongeldig');
  assert.equal(opslaan(inMaand(vrijdagen('2028-01-01', '2028-12-31'), '2028-05')[0]).ok, true);
});

test('EDI-13: zonder eigen voorkeur vallen standaardmaanden buiten de invulbare maanden weg; een voorkeur erbuiten geeft ongeldig', () => {
  const { org, d, nep } = opzet();
  const basis = { titel: 'X 2029', jaar: 2029, periodeVan: '2029-01-01', periodeTot: '2029-12-31', deadline: '2029-03-01T23:59:00+01:00', deelnemers: [d.ledenIds.Bas], organisatoren: [] };
  const r = org('editieAanmaken', { ...basis, invulmaanden: ['2029-05', '2029-06'] });
  assert.equal(r.ok, true, JSON.stringify(r));
  nep.store.nieuwVerzoek();
  assert.deepEqual(nep.store.vind('Edities', r.data.editie.id).voorkeursmaanden, [5]);
  assert.equal(org('editieAanmaken', { ...basis, titel: 'Y 2029', invulmaanden: ['2029-05'], voorkeursmaanden: [5, 9] }).fout, 'ongeldig');
  assert.equal(org('editieAanmaken', { ...basis, titel: 'Z 2029', invulmaanden: [] }).fout, 'ongeldig');
  assert.equal(org('editieAanmaken', { ...basis, titel: 'W 2029', invulmaanden: ['2030-05'] }).fout, 'ongeldig');
});

test('EDI-14 AAN-105: juni erbij is leeg voor Bas, zijn antwoorden blijven en hij telt nog als ingevuld', () => {
  const zonderJuni = (d) => {
    const a = d.seed.Antwoorden.find((x) => x.deelnemerId === d.deelnemerIds[2027].Bas);
    a.data = { ...a.data, beschikbaarheid: Object.fromEntries(Object.entries(a.data.beschikbaarheid).filter(([k]) => !k.startsWith('2027-06'))) };
  };
  const { org, formulier, alsBas } = opzet({ invulmaanden: VIER, aanpassen: zonderJuni });
  const voor = formulier();
  assert.deepEqual(voor.editie.invulmaanden, VIER);
  const r = org('invulmaandenZetten', { invulmaanden: [...VIER, '2027-06'], voorkeursmaanden: [4, 5, 9, 10] });
  assert.equal(r.ok, true, JSON.stringify(r));
  const na = formulier();
  assert.deepEqual(na.editie.invulmaanden, ['2027-04', '2027-05', '2027-06', '2027-09', '2027-10']);
  assert.deepEqual(Object.keys(na.antwoorden.data.beschikbaarheid).filter((k) => k.startsWith('2027-06')), []);
  assert.deepEqual(na.antwoorden.data.beschikbaarheid, voor.antwoorden.data.beschikbaarheid);
  const voortgang = alsBas('scherm', { naam: 'voortgang' }).data;
  assert.equal(voortgang.deelnemers.find((x) => x.voornaam === 'Bas').ingevuld, true);
});

test('EDI-14 AAN-105: mei eraf telt niet meer in top en heatmap; terugzetten toont de oude antwoorden weer', () => {
  const { org, formulier, alsBas, opgeslagen } = opzet({ invulmaanden: VIER });
  const overzicht = () => org('scherm', { naam: 'overzicht' }).data;
  assert.ok(overzicht().top.some((t) => t.vrijdag === '2027-05-21'));
  assert.equal(org('invulmaandenZetten', { invulmaanden: ['2027-04', '2027-09', '2027-10'], voorkeursmaanden: [4, 9, 10] }).ok, true);
  const o = overzicht();
  assert.deepEqual(inMaand(o.weekenden.map((w) => w.vrijdag), '2027-05'), []);
  assert.ok(!o.top.some((t) => t.vrijdag.startsWith('2027-05')));
  assert.ok(!o.detail.personen.some((p) => Object.keys((p.data && p.data.beschikbaarheid) || {}).some((k) => k.startsWith('2027-05'))));
  assert.equal(formulier().antwoorden.data.beschikbaarheid['2027-05-21'], undefined);
  // Bas slaat zijn kalender op zonder mei; het antwoord van mei blijft in de Sheet staan.
  const zichtbaar = formulier().antwoorden.data.beschikbaarheid;
  assert.equal(alsBas('antwoordZetten', { veld: 'beschikbaarheid', waarde: { ...zichtbaar, '2027-04-02': 'nee' } }).ok, true);
  assert.equal(opgeslagen()['2027-05-21'], 'ja');
  assert.equal(opgeslagen()['2027-04-02'], 'nee');
  assert.equal(org('invulmaandenZetten', { invulmaanden: VIER, voorkeursmaanden: [4, 5, 9, 10] }).ok, true);
  assert.equal(formulier().antwoorden.data.beschikbaarheid['2027-05-21'], 'ja');
  assert.ok(overzicht().top.some((t) => t.vrijdag === '2027-05-21'));
});

test('EDI-14: na een vastgelegd weekend gesloten, een deelnemer geen_toegang, een lege lijst en een voorkeur erbuiten ongeldig', () => {
  const { org, alsBas } = opzet({ invulmaanden: VIER, stap: 'overzicht' });
  const zet = (invulmaanden, voorkeursmaanden = []) => org('invulmaandenZetten', { invulmaanden, voorkeursmaanden });
  assert.equal(alsBas('invulmaandenZetten', { invulmaanden: VIER, voorkeursmaanden: [] }).fout, 'geen_toegang');
  assert.equal(zet([]).fout, 'ongeldig');
  assert.equal(zet(['2027-04'], [4, 5]).fout, 'ongeldig');
  assert.equal(zet(['2028-04']).fout, 'ongeldig');
  assert.equal(zet(['2027-4']).fout, 'ongeldig');
  assert.equal(zet(['2027-04'], [4]).ok, true); // ook in de stap Weekendje prikker
  assert.equal(org('weekendVastleggen', { vrijdag: '2027-04-16' }).ok, true);
  assert.equal(zet(VIER).fout, 'gesloten');
});

test('EDI-14: vanaf de stap Accommodatie zijn de maanden gesloten', () => {
  const { org } = opzet({ invulmaanden: VIER, stap: 'accommodatie', aanpassen: (d) => { d.seed.Edities.find((e) => e.id === DEMO_EDITIE_ID).vastgelegdWeekend = ''; } });
  assert.equal(org('invulmaandenZetten', { invulmaanden: VIER, voorkeursmaanden: [] }).fout, 'gesloten');
});

test('ACC-1 AAN-63: weekend vastleggen en de keuzelijst kennen alleen de invulbare maanden', () => {
  const { org } = opzet({ invulmaanden: VIER, stap: 'overzicht' });
  const acc = org('scherm', { naam: 'accommodaties' }).data;
  assert.ok(acc.weekenden.length > 0);
  assert.ok(acc.weekenden.every((w) => VIER.includes(w.slice(0, 7))));
  assert.equal(org('weekendVastleggen', { vrijdag: '2027-06-11' }).fout, 'ongeldig');
  assert.equal(maandenFout({ periodeVan: '2027-01-01', periodeTot: '2027-12-31' }, VIER, [4, 5]), '');
});
