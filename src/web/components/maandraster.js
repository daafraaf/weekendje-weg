// Maanden om in te vullen en voorkeursmaanden (EDI-13, EDI-14): per maand van de periode een vinkje om in te vullen
// en een ster voor voorkeur. Een voorkeur kan alleen bij een maand die invulbaar is; uitvinken haalt de voorkeur weg.
// Gedeeld door Nieuwe editie en Deadline en stappen. Alle tekst via textContent (NFR-5).
import { h, icoon, vervang } from '../dom.js';
import { MAANDNAMEN, maandenVan } from '../../shared/datums.js';

const STER = 'm12 4 2.4 4.9 5.3.8-3.9 3.8.9 5.3L12 16.3l-4.7 2.5.9-5.3-3.9-3.8 5.3-.8z';
const hoofdletter = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;

// invulmaanden: lijst "JJJJ-MM" (leeg: alle maanden); voorkeursmaanden: maandnummers.
// bijWijziging() volgt elke klik. waarde() geeft { invulmaanden, voorkeursmaanden }.
export function maakMaandRaster({ id, periodeVan, periodeTot, invulmaanden = [], voorkeursmaanden = [], uit = false, bijWijziging = () => {} }) {
  const el = h('div', { class: 'mr-raster', role: 'group', 'aria-label': 'Maanden om in te vullen' });
  let gekozen = new Set(invulmaanden);
  let voorkeur = new Set(voorkeursmaanden);
  let rijen = [];

  function teken(van, tot) {
    const maanden = maandenVan(van, tot);
    // EDI-13: zonder keuze in deze periode staan de voorkeursmaanden aan, zonder voorkeur alle maanden.
    const binnen = [...gekozen].filter((m) => maanden.includes(m));
    const standaard = maanden.filter((m) => voorkeur.has(+m.slice(5, 7)));
    gekozen = new Set(binnen.length ? binnen : standaard.length ? standaard : maanden);
    const jaren = new Set(maanden.map((m) => m.slice(0, 4)));
    rijen = maanden.map((m) => {
      const nr = +m.slice(5, 7);
      const naam = `${hoofdletter(MAANDNAMEN[nr - 1])}${jaren.size > 1 ? ` ${m.slice(0, 4)}` : ''}`;
      const invul = h('input', { id: `${id}-${m}`, type: 'checkbox', disabled: uit });
      const ster = h('input', { id: `${id}-${m}-voorkeur`, type: 'checkbox', 'aria-label': `${naam} voorkeursmaand`, disabled: uit });
      invul.addEventListener('change', () => { if (invul.checked) gekozen.add(m); else gekozen.delete(m); bij(); });
      ster.addEventListener('change', () => { if (ster.checked) voorkeur.add(nr); else voorkeur.delete(nr); bij(); });
      const rij = h('div', { class: 'mr-rij' },
        h('label', { class: 'ed-vink', for: invul.id }, invul, h('span', {}, naam)),
        h('label', { class: 'ed-vink mr-ster', for: ster.id }, ster, icoon(STER, 16), h('span', { class: 't-small' }, 'voorkeur')));
      return { m, nr, invul, ster, rij };
    });
    ververs();
    vervang(el, rijen.map((r) => r.rij));
  }

  // Een voorkeursmaand hoort bij minstens één invulbare maand met dat nummer.
  function ververs() {
    const nummers = new Set([...gekozen].map((m) => +m.slice(5, 7)));
    voorkeur = new Set([...voorkeur].filter((n) => nummers.has(n)));
    for (const r of rijen) {
      r.invul.checked = gekozen.has(r.m);
      r.ster.checked = gekozen.has(r.m) && voorkeur.has(r.nr);
      r.ster.disabled = uit || !gekozen.has(r.m);
    }
  }
  function bij() { ververs(); bijWijziging(); }

  teken(periodeVan, periodeTot);
  return {
    el,
    // Een andere periode tekent de maanden opnieuw; wat buiten de periode valt, vervalt.
    zetPeriode(van, tot) { if (van && tot && van <= tot) teken(van, tot); },
    waarde: () => ({
      invulmaanden: rijen.filter((r) => gekozen.has(r.m)).map((r) => r.m),
      voorkeursmaanden: [...voorkeur].sort((a, b) => a - b),
    }),
  };
}
