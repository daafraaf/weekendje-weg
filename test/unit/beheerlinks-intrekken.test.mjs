// Fase 37: beheerlinks intrekken (TOE-14, TOE-15, TOE-16, GRP-9, AAN-94, AAN-95).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { API_VERSIE } from '../../src/server/api.js';
import { wachtwoordResetten, beheerlinkIntrekken } from '../../src/server/acties/opzet.js';
import { nodeSha256, nodeRandom } from '../mock-backend/memorystore.mjs';
import { maakNepApi } from '../mock-backend/server.mjs';
import { maakDemo } from '../mock-backend/demo.mjs';

const WACHTWOORD = 'duinpan-kraanvogel';
const NIEUW_WACHTWOORD = 'kastanje-ooievaar-9';

// Eva en Anna hebben elk een beheerlink met wachtwoord; Bram is gewoon deelnemer.
function groep() {
  const demo = maakDemo();
  const nep = maakNepApi({ seed: demo.seed });
  const vraag = (verzoek) => nep.api.verwerk(JSON.stringify({ apiVersie: API_VERSIE, ...verzoek }));
  nep.store.nieuwVerzoek();
  const [eva, anna, bram] = nep.store.lees('Leden');
  const tokenEva = nep.beheerlink(eva.id, WACHTWOORD);
  const tokenAnna = nep.beheerlink(anna.id, WACHTWOORD);
  const login = (token, wachtwoord = WACHTWOORD) => vraag({ actie: 'inloggenBeheer', data: { token, wachtwoord } });
  const linkVan = (lid) => { nep.store.nieuwVerzoek(); return nep.store.lees('Beheerlinks').find((b) => b.lidId === lid.id); };
  return { demo, nep, vraag, eva, anna, bram, tokenEva, tokenAnna, login, linkVan };
}

test('TOE-14 AAN-94: een ingetrokken beheerlink geeft geen toegang meer, ook niet met een bestaande sessie', () => {
  const { vraag, login, tokenEva, tokenAnna, anna, linkVan } = groep();
  const sEva = login(tokenEva).data.sessie;
  const sAnna = login(tokenAnna).data.sessie;
  assert.equal(vraag({ actie: 'scherm', sessie: sAnna, data: { naam: 'beheer' } }).ok, true);
  const r = vraag({ actie: 'beheerlinkIntrekken', sessie: sEva, data: { beheerlinkId: linkVan(anna).id } });
  assert.equal(r.ok, true);
  assert.equal(linkVan(anna).actief, false);
  assert.equal(login(tokenAnna).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'wachtwoordInstellen', data: { token: tokenAnna, nieuw: NIEUW_WACHTWOORD } }).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'scherm', sessie: sAnna, data: { naam: 'beheer' } }).fout, 'geen_toegang');
  // Definitief: nog eens intrekken verandert niets, en de link wordt niet weer actief.
  assert.equal(vraag({ actie: 'beheerlinkIntrekken', sessie: sEva, data: { beheerlinkId: linkVan(anna).id } }).ok, true);
  assert.equal(linkVan(anna).actief, false);
});

test('TOE-14 AAN-94: de eigen beheerlink intrekken kan niet, een deelnemer of gast mag niets, het Log houdt geen token', () => {
  const { vraag, login, demo, tokenEva, eva, anna, linkVan, nep } = groep();
  const sEva = login(tokenEva).data.sessie;
  assert.equal(vraag({ actie: 'beheerlinkIntrekken', sessie: sEva, data: { beheerlinkId: linkVan(eva).id } }).fout, 'geen_toegang');
  assert.equal(linkVan(eva).actief, true);
  const dn = vraag({ actie: 'inloggenDeelnemer', data: { token: demo.tokens[1], pin: demo.pin } }).data.sessie;
  assert.equal(vraag({ actie: 'beheerlinkIntrekken', sessie: dn, data: { beheerlinkId: linkVan(anna).id } }).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'beheerlinkIntrekken', data: { beheerlinkId: linkVan(anna).id } }).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'beheerlinkIntrekken', sessie: sEva, data: { beheerlinkId: 'bestaat-niet-0000' } }).fout, 'ongeldig');
  assert.equal(linkVan(anna).actief, true);
  vraag({ actie: 'beheerlinkIntrekken', sessie: sEva, data: { beheerlinkId: linkVan(anna).id } });
  nep.store.nieuwVerzoek();
  const log = nep.store.lees('Log').filter((l) => l.actie === 'beheerlinkIntrekken');
  assert.equal(log.length, 1);
  assert.equal(log[0].detail, '');
});

test('TOE-15: een lid inactief maken trekt zijn beheerlinks in, ook de sessie; een beheersessie van een inactief lid werkt niet', () => {
  const { vraag, login, tokenEva, tokenAnna, anna, linkVan, nep } = groep();
  const sEva = login(tokenEva).data.sessie;
  const sAnna = login(tokenAnna).data.sessie;
  nep.beheerlink(anna.id); // een tweede link van hetzelfde lid
  assert.equal(vraag({ actie: 'ledenBeheren', sessie: sEva, data: { soort: 'inactief', id: anna.id } }).ok, true);
  nep.store.nieuwVerzoek();
  const links = nep.store.lees('Beheerlinks').filter((b) => b.lidId === anna.id);
  assert.equal(links.length, 2);
  assert.ok(links.every((b) => !b.actief));
  assert.equal(login(tokenAnna).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'scherm', sessie: sAnna, data: { naam: 'beheer' } }).fout, 'geen_toegang');
  assert.equal(linkVan(anna).actief, false);
});

test('TOE-15: vangnet, een actieve beheerlink van een inactief lid geeft een sessie zonder rechten', () => {
  const { vraag, login, tokenEva, tokenAnna, anna, nep } = groep();
  const sAnna = login(tokenAnna).data.sessie;
  nep.store.nieuwVerzoek();
  nep.store.werkBij('Leden', anna.id, { actief: false }); // buiten ledenBeheren om
  nep.store.flush();
  assert.equal(vraag({ actie: 'scherm', sessie: sAnna, data: { naam: 'beheer' } }).fout, 'geen_toegang');
  assert.equal(vraag({ actie: 'scherm', sessie: login(tokenEva).data.sessie, data: { naam: 'beheer' } }).ok, true);
});

test('TOE-16 AAN-95: een wachtwoordreset geeft de rij een nieuw token; het oude token werkt niet meer', () => {
  const { vraag, login, nep, tokenAnna, anna, linkVan } = groep();
  const sAnna = login(tokenAnna).data.sessie;
  login(tokenAnna, 'verkeerd-wachtwoord');
  const rijId = linkVan(anna).id;
  nep.store.nieuwVerzoek();
  const nieuw = wachtwoordResetten({ store: nep.store, deps: { sha256: nodeSha256, random: nodeRandom } }, rijId);
  nep.store.flush();
  assert.match(nieuw, /^[A-Za-z0-9_-]{22}$/);
  assert.notEqual(nieuw, tokenAnna);
  assert.equal(linkVan(anna).id, rijId); // dezelfde rij
  assert.equal(linkVan(anna).wachtwoordHash, '');
  assert.equal(vraag({ actie: 'scherm', sessie: sAnna, data: { naam: 'beheer' } }).fout, 'geen_toegang');
  // Het oude token: niet inloggen en geen nieuw wachtwoord kiezen.
  assert.equal(login(tokenAnna).fout, 'geen_toegang');
  assert.equal(login(tokenAnna).data, undefined);
  assert.equal(vraag({ actie: 'wachtwoordInstellen', data: { token: tokenAnna, nieuw: NIEUW_WACHTWOORD } }).fout, 'geen_toegang');
  // Het nieuwe token: het lid kiest een wachtwoord en logt daarna in.
  assert.deepEqual(login(nieuw, '').data, { wachtwoordInstellen: true });
  assert.equal(vraag({ actie: 'wachtwoordInstellen', data: { token: nieuw, nieuw: NIEUW_WACHTWOORD } }).ok, true);
  assert.equal(login(nieuw, NIEUW_WACHTWOORD).ok, true);
});

test('TOE-14 TOE-16: resetten of intrekken van een onbekende of al ingetrokken link geeft ongeldig', () => {
  const { nep, anna, linkVan } = groep();
  const h = { store: nep.store, deps: { sha256: nodeSha256, random: nodeRandom } };
  nep.store.nieuwVerzoek();
  assert.throws(() => wachtwoordResetten(h, 'bestaat-niet'), (e) => e.code === 'ongeldig');
  assert.throws(() => beheerlinkIntrekken(h, 'bestaat-niet'), (e) => e.code === 'ongeldig');
  beheerlinkIntrekken(h, linkVan(anna).id);
  assert.throws(() => wachtwoordResetten(h, linkVan(anna).id), (e) => e.code === 'ongeldig');
});
