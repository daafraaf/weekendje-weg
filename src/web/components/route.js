// UIT-1, UIT-3, AFW-10: de route van het weekend op Start, onder de eerstvolgende actie en de voortgang, als één
// uitklapregel "Zo gaat het weekend · 6 stappen" (<details>). Dichtklappen zet de vlag; uitleg.js leest hem.
// Alle tekst gaat via textContent (NFR-5).
import { h } from '../dom.js';
import { STAPNAMEN } from '../../shared/stappen.js';
import { ROUTE_STAPPEN, uitlegVoor } from '../uitleg.js';

// open: hoe de regel begint. bijDicht(): de gebruiker klapte hem dicht. Geeft { el, open() } terug; open() klapt
// hem open en zet hem in beeld (UIT-3).
export function maakRoute({ organisator, open = false, bijDicht = () => {}, bijWissel = () => {} }) {
  const stappen = ROUTE_STAPPEN.map((s, i) => {
    const u = uitlegVoor(s, organisator);
    return h('li', { class: 'route-stap' },
      h('span', { class: 'route-nr', 'aria-hidden': 'true' }, String(i + 1)),
      h('div', { class: 'route-kaartje' },
        h('h3', { class: 't-h3' }, STAPNAMEN[s]),
        h('p', { class: 't-body' }, u.gebeurt),
        h('p', { class: 't-small t-sec' }, `Levert op: ${u.oplevert}`),
        h('p', { class: 't-small' }, `Jij: ${u.jij}`)));
  });
  const details = h('details', { class: 'route-regel' },
    h('summary', { class: 'route-kop' },
      h('span', { class: 't-h3', id: 'route-kop' }, 'Zo gaat het weekend'),
      h('span', { class: 't-small t-sec' }, ` · ${ROUTE_STAPPEN.length} stappen`),
      h('span', { class: 'route-pijl', 'aria-hidden': 'true' })),
    // Hoogte via grid-template-rows (docs/ui/beweging.md §5), geen vaste hoogte.
    h('div', { class: 'route-klap' },
      h('div', {},
        h('p', { class: 't-small t-sec' }, 'Zes stappen van uitnodiging tot afrekening. Zo weet je steeds waar we zijn en wat er van jou komt.'),
        h('ol', { class: 'route-lijst' }, stappen),
        h('button', { class: 'btn btn-ghost route-sluit', type: 'button', onclick: () => { details.open = false; bijDicht(); } }, 'Sluiten'))));
  details.open = Boolean(open);
  details.addEventListener('toggle', () => {
    if (!details.open) bijDicht();
    bijWissel(details.open);
  });
  const el = h('section', { class: 'glass card beheer-blok route', 'aria-labelledby': 'route-kop' }, details);
  return {
    el,
    open() {
      details.open = true;
      const rustig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ block: 'start', behavior: rustig ? 'auto' : 'smooth' });
      details.querySelector('summary').focus({ preventScroll: true });
    },
    isOpen: () => details.open,
  };
}
