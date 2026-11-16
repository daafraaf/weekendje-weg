// Archief (ARC-1, spec §7.15): alle edities van de groep, nieuwste bovenaan.
// Alle tekst gaat via textContent; de link van een accommodatie alleen als hij met https:// begint (NFR-3).
import { h, icoon } from '../dom.js';
import { maakBeheerApi } from '../beheerapi.js';
import { maakSkelet } from '../components/skelet.js';
import { maakFout } from '../components/fout.js';
import { STAPNAMEN } from '../../shared/stappen.js';
import { weekendLang } from './overzicht.js';

const veiligeLink = (l) => /^https:\/\//.test(l || '');

export function editieKaart(e) {
  const acc = e.accommodatie;
  return h('section', { class: 'glass card beheer-blok', 'data-editie': e.titel },
    h('p', { class: 't-cap' }, `${e.jaar} · ${STAPNAMEN[e.stap] || e.stap}`),
    h('h2', { class: 't-h3' }, e.titel),
    h('p', { class: 't-body' }, e.vastgelegdWeekend ? `Weekend: ${weekendLang(e.vastgelegdWeekend)}` : 'Het weekend lag niet vast.'),
    acc && !acc.naam ? h('p', { class: 't-body' }, '✓ Accommodatie geregeld, nog een verrassing.') // ACC-9
      : acc
      ? h('p', { class: 't-body' }, `Accommodatie: ${acc.naam}${acc.plaats ? `, ${acc.plaats}` : ''}`, veiligeLink(acc.link) ? ' · ' : null, veiligeLink(acc.link) ? h('a', { href: acc.link, target: '_blank', rel: 'noopener noreferrer' }, 'Link') : null)
      : h('p', { class: 't-body' }, 'Geen accommodatie geboekt.'),
    h('p', { class: 't-small t-sec' }, `Organisatie: ${e.organisatoren.join(', ') || 'onbekend'}`),
    h('p', { class: 't-small t-sec' }, `Deelnemers: ${e.deelnemers.join(', ')}`),
    e.id ? h('a', { class: 'btn btn-ghost', href: `#/start?editie=${encodeURIComponent(e.id)}` }, 'Bekijk') : null); // NAV-4
}

// NAV-4: de sectie Afgelopen weekenden op de startpagina. Dicht bij een lopende editie en open bij een afgeronde; de lijst laadt bij het openen.
export function maakAfgelopen({ sessie, bijVerlopen, fetchFn, open = false }) {
  const lijst = h('div', { class: 'beheer' });
  const fout = h('p', { class: 't-small t-sec', hidden: true });
  const anroep = maakBeheerApi({ sessie, editieId: () => '', bijVerlopen, toonMelding: (t) => { fout.textContent = t || ''; fout.hidden = !t; }, fetchFn });
  // BV-23: de kop heeft een klapicoon; leeg zegt "Nog geen afgelopen weekenden."
  const sectie = h('details', { class: 'afgelopen', open }, h('summary', { class: 't-h3' }, h('span', {}, 'Afgelopen weekenden'), h('span', { class: 'afgelopen-pijl' }, icoon('m6 9.5 6 6 6-6'))), fout, lijst);
  let geladen = false;
  async function laad() {
    geladen = true;
    fout.hidden = true;
    const laden = maakSkelet('lijst'); // AFW-11
    lijst.replaceChildren(laden.el);
    const g = await anroep('scherm', { naam: 'archief' }, false);
    await laden.klaar();
    if (!g) { geladen = false; lijst.replaceChildren(maakFout({ fout: fout.textContent, opnieuw: laad })); fout.hidden = true; return; } // AFW-14
    const klaar = g.edities.filter((e) => e.stap === 'afgerond');
    lijst.replaceChildren(...(klaar.length ? klaar.map(editieKaart) : [h('p', { class: 't-body t-sec' }, 'Nog geen afgelopen weekenden.')]));
  }
  sectie.addEventListener('toggle', () => { if (sectie.open && !geladen) laad(); });
  if (open) laad();
  return sectie;
}

export function maakArchief({ sessie, bijVerlopen, fetchFn }) {
  const wortel = h('section', { class: 'beheer archief' });
  const fout = h('p', { class: 't-small t-sec', hidden: true });
  // Zonder editieId: het archief hoort bij de groep, ook voor een organisator.
  const anroep = maakBeheerApi({ sessie, editieId: () => '', bijVerlopen, toonMelding: (t) => { fout.textContent = t || ''; fout.hidden = !t; }, fetchFn });
  const kop = h('header', { class: 'wz-kop' }, h('p', { class: 't-cap' }, 'Groep'), h('h1', { class: 't-title' }, 'Archief'));
  let laden = null; // AFW-11
  const laad = () => {
    fout.hidden = true;
    laden = maakSkelet('lijst');
    wortel.replaceChildren(kop, fout, laden.el);
    return anroep('scherm', { naam: 'archief' }, false).then(async (g) => {
    await laden.klaar();
    if (!g) { const t = fout.textContent; wortel.replaceChildren(kop, maakFout({ fout: t, opnieuw: laad })); return; } // AFW-14
    wortel.replaceChildren(kop, fout, ...(g.edities.length ? g.edities.map(editieKaart) : [h('p', { class: 't-body t-sec' }, 'Er zijn nog geen edities.')]));
    });
  };
  laad();
  return wortel;
}
