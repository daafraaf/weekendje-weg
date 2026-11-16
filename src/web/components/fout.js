// Fouttoestand van een scherm dat niet kan laden (AFW-14, docs/ui/interactie.md §7): in gewone taal wat er mis is en
// een knop "Opnieuw proberen" die het laden herhaalt. Menu, stappenbalk en profielmenu staan buiten het scherm en
// blijven bruikbaar. Tekst via textContent (NFR-5). `fout` is de leesbare tekst of een fout met code en message.
import { h, icoon } from '../dom.js';
import { leesbareMelding } from '../foutteksten.js';

const WAARSCHUWING = ['M12 4 2.8 19.5h18.4z', 'M12 10v4M12 17h.01'];
export const FOUT_STANDAARD = 'Het laden lukte niet. Controleer je verbinding en probeer het opnieuw.';

export function foutTekst(fout) {
  if (!fout) return FOUT_STANDAARD;
  if (typeof fout === 'string') return fout;
  return leesbareMelding(fout.code, fout.message) || FOUT_STANDAARD;
}

export function maakFout({ fout, opnieuw }) {
  const knop = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => opnieuw() }, 'Opnieuw proberen');
  return h('div', { class: 'laad-fout', role: 'alert', 'data-laad-fout': 'true' },
    h('div', { class: 'melding-fout' }, h('span', { class: 'ico' }, icoon(WAARSCHUWING, 22)), h('p', { class: 't-small' }, foutTekst(fout))),
    knop);
}
