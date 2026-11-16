// Fase 40: de tijdlogica van het skelet (AFW-7) en het uitstel van verwijderen met Ongedaan maken (AFW-9, AAN-102).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skeletKlok, SKELET_WACHT_MS, SKELET_MIN_MS } from '../../src/web/components/skelet.js';
import { maakUitstel, UITSTEL_SLEUTEL } from '../../src/web/wachtrij.js';

// Nagebootste klok: timers lopen pas als de test de tijd verzet.
function nepKlok() {
  let tijd = 0;
  let timers = [];
  return {
    nu: () => tijd,
    timers: {
      setTimeout: (f, ms) => { const t = { f, op: tijd + ms }; timers.push(t); return t; },
      clearTimeout: (t) => { timers = timers.filter((x) => x !== t); },
    },
    async verzet(ms) {
      const eind = tijd + ms;
      for (;;) {
        const volgende = timers.filter((t) => t.op <= eind).sort((a, b) => a.op - b.op)[0];
        if (!volgende) break;
        timers = timers.filter((t) => t !== volgende);
        tijd = volgende.op;
        volgende.f();
        await Promise.resolve();
      }
      tijd = eind;
      await Promise.resolve();
    },
  };
}

test('AFW-7: een antwoord binnen 300 ms toont geen skelet', async () => {
  const k = nepKlok();
  let getoond = 0;
  const klok = skeletKlok({ toon: () => { getoond += 1; }, timers: k.timers, nu: k.nu });
  await k.verzet(100);
  await klok.klaar();
  await k.verzet(1000);
  assert.equal(getoond, 0);
  assert.equal(SKELET_WACHT_MS, 300);
});

test('AFW-7: na 300 ms staat het skelet er en blijft het minstens 400 ms staan', async () => {
  const k = nepKlok();
  let getoond = 0;
  const klok = skeletKlok({ toon: () => { getoond += 1; }, timers: k.timers, nu: k.nu });
  await k.verzet(350); // het antwoord komt 50 ms na het skelet
  assert.equal(getoond, 1);
  let klaar = false;
  klok.klaar().then(() => { klaar = true; });
  await k.verzet(SKELET_MIN_MS - 60);
  assert.equal(klaar, false, 'nog geen 400 ms in beeld');
  await k.verzet(20);
  assert.equal(klaar, true);
});

function nepOpslag() {
  const m = new Map();
  return { getItem: (s) => (m.has(s) ? m.get(s) : null), setItem: (s, w) => m.set(s, String(w)), removeItem: (s) => m.delete(s), m };
}

test('AAN-102: Ongedaan maken voor de melding sluit stuurt niets naar de server', async () => {
  const verstuurd = [];
  const u = maakUitstel({ opslag: nepOpslag(), eigenaar: () => 'x', voerUit: async (a) => { verstuurd.push(a); } });
  await u.start();
  const id = u.zet({ actie: 'kamersOpslaan', data: { id: 'k1', verwijderen: true }, sleutel: 'kamer:k1' });
  assert.equal(u.wacht('kamer:k1'), true);
  assert.equal(u.ongedaan(id), true);
  await u.nu();
  assert.deepEqual(verstuurd, []);
  assert.equal(u.wacht('kamer:k1'), false);
});

test('AAN-102: zonder Ongedaan maken gaat de bestaande verwijderactie naar de server en daarna kan het niet meer terug', async () => {
  const verstuurd = [];
  const u = maakUitstel({ opslag: nepOpslag(), eigenaar: () => 'x', voerUit: async (a) => { verstuurd.push(a); } });
  await u.start();
  const id = u.zet({ actie: 'itemVerwijderen', data: { id: 'i1', versie: 2 }, editieId: 'e1', sleutel: 'item:i1' });
  await u.voer(id);
  assert.deepEqual(verstuurd, [{ actie: 'itemVerwijderen', data: { id: 'i1', versie: 2 }, editieId: 'e1' }]);
  assert.equal(u.ongedaan(id), false);
});

test('AAN-102: herladen binnen 8 s raakt de verwijdering niet kwijt maar voert hem uit; een weigering valt dan stil weg', async () => {
  const opslag = nepOpslag();
  const eerst = maakUitstel({ opslag, eigenaar: () => 'x', voerUit: async () => {} });
  await eerst.start();
  eerst.zet({ actie: 'ritOpslaan', data: { id: 'r1', verwijderen: true }, sleutel: 'rit:r1' });
  assert.ok(opslag.getItem(`${UITSTEL_SLEUTEL}:x`));
  const verstuurd = [];
  const gebeurd = [];
  const daarna = maakUitstel({ opslag, eigenaar: () => 'x', voerUit: async (a) => { verstuurd.push(a.actie); throw Object.assign(new Error('al weg'), { code: 'ongeldig' }); } });
  daarna.bij((e) => gebeurd.push(e.soort));
  await daarna.start();
  assert.deepEqual(verstuurd, ['ritOpslaan']);
  assert.deepEqual(gebeurd, ['uitgevoerd']);
  assert.equal(opslag.getItem(`${UITSTEL_SLEUTEL}:x`), null);
});

test('AAN-102: een mislukte verwijdering in deze sessie meldt zich, zodat het scherm het item terugzet', async () => {
  const gebeurd = [];
  const u = maakUitstel({ opslag: nepOpslag(), eigenaar: () => 'x', voerUit: async () => { throw new Error('netwerk'); } });
  await u.start();
  u.bij((e) => gebeurd.push(e.soort));
  const id = u.zet({ actie: 'kamersOpslaan', data: { id: 'k2', verwijderen: true }, sleutel: 'kamer:k2' });
  await u.voer(id);
  assert.deepEqual(gebeurd, ['gezet', 'mislukt']);
  assert.equal(u.wacht('kamer:k2'), false);
});
