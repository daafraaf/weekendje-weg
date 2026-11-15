import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakApi, OFFLINE_TEKST, ONBEREIKBAAR_TEKST } from '../../src/web/api.js';

const stuk = async () => { throw new TypeError('Failed to fetch'); };

test('AAN-100: online maar geen antwoord van het script geeft de melding over de link', async () => {
  const api = maakApi({ basisUrl: 'https://script.google.com/macros/s/x/exec', fetchFn: stuk, online: () => true });
  await assert.rejects(api.anroep('status'), (f) => f.code === 'offline' && f.message === ONBEREIKBAAR_TEKST);
});

test('AAN-100: offline houdt de melding Geen verbinding', async () => {
  const api = maakApi({ basisUrl: 'https://script.google.com/macros/s/x/exec', fetchFn: stuk, online: () => false });
  await assert.rejects(api.anroep('status'), (f) => f.code === 'offline' && f.message === OFFLINE_TEKST);
});

test('AAN-100: een antwoord zonder JSON (404-pagina) geeft ook de melding over de link', async () => {
  const fetchFn = async () => ({ json: async () => { throw new SyntaxError('geen json'); } });
  const api = maakApi({ basisUrl: 'https://script.google.com/macros/s/x/exec', fetchFn, online: () => true });
  await assert.rejects(api.anroep('status'), (f) => f.message === ONBEREIKBAAR_TEKST);
});
