// Fase 41: restpunten van de afwerking (AFW-14, AFW-15, AFW-16, AAN-103). De schermen zelf staan in test/e2e/afwerking-rest*.spec.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashMetEditie } from '../../src/web/editie-url.js';
import { foutTekst, FOUT_STANDAARD } from '../../src/web/components/fout.js';
import { maakVolledigeDemo, GROOT } from '../mock-backend/demo.mjs';

test('AFW-15 AAN-103: de editie komt in de hash zonder andere parameters te raken en gaat er weer uit', () => {
  assert.equal(hashMetEditie('#/afrekening', 'edi1'), '#/afrekening?editie=edi1');
  assert.equal(hashMetEditie('#/afrekening?editie=oud', 'edi2'), '#/afrekening?editie=edi2');
  assert.equal(hashMetEditie('#/editie-nieuw?van=x', 'edi1'), '#/editie-nieuw?van=x&editie=edi1');
  assert.equal(hashMetEditie('#/afrekening?editie=oud', ''), '#/afrekening');
  assert.equal(hashMetEditie('#/editie-nieuw?van=x&editie=oud', ''), '#/editie-nieuw?van=x');
});

test('AFW-14: de fouttekst is de leesbare melding, met een standaardtekst als die ontbreekt', () => {
  assert.equal(foutTekst('Geen verbinding met internet.'), 'Geen verbinding met internet.');
  assert.equal(foutTekst({ code: 'ongeldig', message: 'Veld data.tekst: te kort.' }), 'Vul een tekst in.');
  assert.equal(foutTekst(null), FOUT_STANDAARD);
  assert.equal(foutTekst(''), FOUT_STANDAARD);
});

test('AFW-16: de grote demo heeft 30 deelnemers, een naam van 40 tekens, een accommodatie van 80 tekens, 200 items en 150 uitgaven', () => {
  const { seed, deelnemerIds } = maakVolledigeDemo({ stap: 'afrekenen', groot: true });
  assert.equal(Object.keys(deelnemerIds[2027]).length, GROOT.deelnemers);
  assert.ok(Object.keys(deelnemerIds[2027]).some((n) => n.length === 40));
  assert.ok(seed.Accommodaties.some((a) => a.naam.length === 80));
  assert.equal(seed.Items.filter((i) => i.id.startsWith('itmGroot')).length, GROOT.items);
  assert.equal(seed.Posten.filter((p) => p.id.startsWith('pstGroot')).length, GROOT.uitgaven);
  assert.equal(new Set(seed.Deelnemers.map((d) => d.id)).size, seed.Deelnemers.length, 'unieke deelnemer-ID\'s');
});
