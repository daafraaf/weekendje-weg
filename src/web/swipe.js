// Swipen door de maanden (KAL-8 t/m KAL-11): vlag en startmaand, zonder DOM zodat de unittests ze kunnen draaien.

export const SWIPE_SLEUTEL = 'ww-swipe-gezien';
// Na zoveel milliseconden zonder aanraking, toets of scroll beweegt de kalender opnieuw (zie kalender.js).
export const STIL_MS = 5000;

// AAN-92: lezen en schrijven in try/catch, zoals routeGezien in uitleg.js. Zonder opslag komt de hint bij elk bezoek.
export function swipeGezien(opslag) {
  try { return opslag.getItem(SWIPE_SLEUTEL) === '1'; } catch { return false; }
}
export function zetSwipeGezien(opslag) {
  try { opslag.setItem(SWIPE_SLEUTEL, '1'); } catch { /* geen opslag: de hint komt bij het volgende bezoek terug */ }
}

// AAN-91: de eerste maand met minstens één leeg weekend; alles ingevuld of alleen-lezen geeft de eerste maand (index 0).
export function startMaandIndex(maanden, waarden, alleenLezen) {
  if (alleenLezen) return 0;
  const i = maanden.findIndex((m) => m.vrijdagen.some((v) => !waarden[v] || waarden[v] === 'leeg'));
  return i < 0 ? 0 : i;
}
