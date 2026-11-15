import test from 'node:test';
import assert from 'node:assert/strict';
import { SWIPE_SLEUTEL, startMaandIndex, swipeGezien, zetSwipeGezien } from '../../src/web/swipe.js';

const maanden = [
  { vrijdagen: ['2027-01-01', '2027-01-08'] },
  { vrijdagen: ['2027-02-05', '2027-02-12'] },
  { vrijdagen: ['2027-03-05'] },
];

test('AAN-91: de kalender opent op de eerste maand met een leeg weekend', () => {
  assert.equal(startMaandIndex(maanden, {}, false), 0);
  assert.equal(startMaandIndex(maanden, { '2027-01-01': 'ja', '2027-01-08': 'nee' }, false), 1);
  assert.equal(startMaandIndex(maanden, { '2027-01-01': 'ja', '2027-01-08': 'leeg', '2027-02-05': 'ja' }, false), 0);
});

test('AAN-91: alles ingevuld of alleen-lezen geeft de eerste maand van de periode', () => {
  const alles = { '2027-01-01': 'ja', '2027-01-08': 'ja', '2027-02-05': 'nee', '2027-02-12': 'ja', '2027-03-05': 'misschien' };
  assert.equal(startMaandIndex(maanden, alles, false), 0);
  assert.equal(startMaandIndex(maanden, { '2027-01-01': 'ja', '2027-01-08': 'ja' }, true), 0);
});

test('AAN-92: de vlag ww-swipe-gezien wordt geschreven en gelezen', () => {
  const opslag = new Map();
  const nep = { getItem: (k) => opslag.get(k) ?? null, setItem: (k, v) => opslag.set(k, v) };
  assert.equal(swipeGezien(nep), false);
  zetSwipeGezien(nep);
  assert.equal(opslag.get(SWIPE_SLEUTEL), '1');
  assert.equal(SWIPE_SLEUTEL, 'ww-swipe-gezien');
  assert.equal(swipeGezien(nep), true);
});

test('AAN-92: zonder opslag valt het lezen en schrijven niet om en komt de hint terug', () => {
  const stuk = { getItem() { throw new Error('geen opslag'); }, setItem() { throw new Error('geen opslag'); } };
  assert.equal(swipeGezien(stuk), false);
  assert.doesNotThrow(() => zetSwipeGezien(stuk));
  assert.equal(swipeGezien(null), false);
  assert.doesNotThrow(() => zetSwipeGezien(null));
});
