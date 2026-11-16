// Laden zonder flitsen (AFW-7, docs/ui/flows.md F4, naar UI.metSkelet uit docs/ui/recepten.js): tot 300 ms staat er niets,
// daarna een skelet in de vorm van de inhoud, minstens 400 ms. Alleen bij de eerste keer laden; bij verversen blijft
// staan wat er al staat. De schermlezer hoort meteen "Laden…". Alles via h() en textContent (NFR-3, NFR-5).
import { h } from '../dom.js';

export const SKELET_WACHT_MS = 300;
export const SKELET_MIN_MS = 400;

// Pure tijdlogica, ook in Node te testen. toon() zet het skelet neer; klaar() geeft een belofte die pas afloopt als het
// skelet (als het er stond) minstens SKELET_MIN_MS in beeld was.
export function skeletKlok({ toon, timers = { setTimeout: (f, ms) => setTimeout(f, ms), clearTimeout: (t) => clearTimeout(t) }, nu = () => Date.now() }) {
  let getoond = false;
  let getoondOp = 0;
  let af = null;
  const klok = timers.setTimeout(() => { getoond = true; getoondOp = nu(); toon(); }, SKELET_WACHT_MS);
  return {
    klaar() {
      if (af) return af;
      timers.clearTimeout(klok);
      const rest = getoond ? Math.max(0, SKELET_MIN_MS - (nu() - getoondOp)) : 0;
      af = rest ? new Promise((ok) => timers.setTimeout(ok, rest)) : Promise.resolve();
      return af;
    },
    getoond: () => getoond,
  };
}

const balk = (maat, extra = '') => h('span', { class: `skelet sk-${maat}${extra}` });

// Drie vormen: een kaart (Start), een lijst (Voortgang, Meenemen, Wie betaalt wat) en een kalender (Invullen, Weekendje prikker).
const VORMEN = {
  kaart: () => [h('div', { class: 'sk-kop' }, balk('30', ' sk-klein'), balk('70', ' sk-titel')),
    h('div', { class: 'glass card sk-blok' }, balk('60', ' sk-h'), balk('90'), balk('50', ' sk-knop'))],
  lijst: () => [h('div', { class: 'sk-kop' }, balk('30', ' sk-klein'), balk('60', ' sk-titel')),
    h('div', { class: 'solid list sk-lijst' }, [0, 1, 2, 3].map(() => h('div', { class: 'row sk-rij' }, balk('rond'), balk('60'))))],
  kalender: () => [h('div', { class: 'sk-kop' }, balk('30', ' sk-klein'), balk('70', ' sk-titel')),
    h('div', { class: 'solid panel sk-blok' }, balk('40', ' sk-h'), h('div', { class: 'sk-raster' }, Array.from({ length: 15 }, () => balk('vak'))))],
};

// Geeft { el, klaar() }: zet el op de plek van de inhoud; roep klaar() aan als de gegevens er zijn en teken daarna.
// klaar() haalt el weg, zodat ook een foutmelding niet naast een ademend skelet staat.
export function maakSkelet(vorm = 'kaart', opties = {}) {
  const sr = h('span', { class: 'sr-only' }, 'Laden…');
  const el = h('div', { class: 'skelet-plek', role: 'status', 'aria-busy': 'true', 'data-skelet': vorm }, sr);
  const klok = skeletKlok({ ...opties, toon: () => { const v = h('div', { class: 'sk-vorm', 'aria-hidden': 'true' }, ...(VORMEN[vorm] || VORMEN.kaart)()); el.append(v); } });
  return {
    el,
    async klaar() { await klok.klaar(); el.remove(); },
  };
}
