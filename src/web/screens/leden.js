// Beheerscherm: leden toevoegen, woonplaats wijzigen, inactief maken (GRP-5) en beheerlinks van anderen intrekken (TOE-14). Leden worden nooit verwijderd.
// Alle tekst gaat via textContent (NFR-5).
import { h, icoon, veldFout, verplicht } from '../dom.js';
import { maakApi } from '../api.js';
import { maakSkelet } from '../components/skelet.js';
import { maakFout } from '../components/fout.js';
import { scriptUrl } from '../sessie.js';
import { leesbareMelding } from '../foutteksten.js';
import { zelfdeNaam } from '../../shared/leden.js';

const PLUS = 'M12 5v14M5 12h14';
const POTLOOD = 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4';
const WAARSCHUWING = ['M12 4 2.8 19.5h18.4z', 'M12 10v4M12 17h.01'];

// sessie: { scriptId, sessie, editieId }. bijVerlopen() wordt aangeroepen als de beheersessie niet meer geldt.
export function maakLeden({ sessie, uitloggen, bijVerlopen, fetchFn }) {
  const api = maakApi({ basisUrl: scriptUrl(sessie.scriptId), sessie: () => sessie.sessie, editieId: () => sessie.editieId, ...(fetchFn ? { fetchFn } : {}) });
  let gegevens = null;
  let wijzigId = null;
  let intrekId = null; // beheerlink waarvoor de bevestiging openstaat

  const wortel = h('section', { class: 'beheer' });
  const meldingTekst = h('p', { class: 't-small' });
  const melding = h('div', { class: 'melding-fout', role: 'alert', hidden: true }, h('span', { class: 'ico' }, icoon(WAARSCHUWING, 22)), meldingTekst);
  const toonMelding = (t) => { meldingTekst.textContent = t || ''; melding.hidden = !t; };

  async function anroep(actie, data, schrijft) {
    try {
      return await api.anroep(actie, data, { schrijft });
    } catch (f) {
      if (f.code === 'verlopen' || f.code === 'geen_toegang') { bijVerlopen(); return null; }
      toonMelding(leesbareMelding(f.code, f.message, actie) || 'Er ging iets mis. Probeer het later opnieuw.');
      return null;
    }
  }

  async function laad() {
    const r = await anroep('scherm', { naam: 'beheer' }, false);
    await laden.klaar();
    if (r) { gegevens = r; toonMelding(''); teken(); } else if (!gegevens) wortel.replaceChildren(maakFout({ fout: meldingTekst.textContent, opnieuw: begin })); // AFW-14
  }

  async function wijzig(data) {
    toonMelding('');
    const r = await anroep('ledenBeheren', data, true);
    if (r) { wijzigId = null; await laad(); }
  }

  // TOE-14, AAN-94: een beheerlink van een ander lid intrekken, na bevestiging.
  async function trekIn(beheerlinkId) {
    toonMelding('');
    const r = await anroep('beheerlinkIntrekken', { beheerlinkId }, true);
    intrekId = null;
    if (r) await laad(); else teken();
  }

  const naam = h('input', { id: 'lid-naam', class: 'field', type: 'text', maxlength: '40', autocomplete: 'off' });
  const plaats = h('input', { id: 'lid-plaats', class: 'field', type: 'text', maxlength: '60', autocomplete: 'off' });
  // GRP-5: een dubbele voornaam geeft een waarschuwing, toevoegen blijft mogelijk (zelfdeNaam in shared/leden.js).
  const dubbel = h('p', { class: 'hint', role: 'status', id: 'lid-naam-dubbel', hidden: true });
  naam.setAttribute('aria-describedby', dubbel.id);
  naam.addEventListener('input', () => {
    const zelfde = gegevens && zelfdeNaam(gegevens.leden, naam.value);
    dubbel.textContent = zelfde ? `Er is al een lid dat ${naam.value.trim()} heet. Voeg bijvoorbeeld de eerste letter van de achternaam toe.` : '';
    dubbel.hidden = !zelfde;
  });
  const voeg = h('button', { class: 'btn btn-ghost', type: 'button', 'data-schrijft': true }, icoon(PLUS, 20), 'Lid toevoegen');
  voeg.addEventListener('click', async () => {
    if (veldFout(naam, verplicht('Vul een naam in.')(naam.value), { controle: verplicht('Vul een naam in.') })) { naam.focus(); return; }
    await wijzig({ soort: 'toevoegen', voornaam: naam.value.trim(), woonplaats: plaats.value.trim() });
    if (melding.hidden) { naam.value = ''; plaats.value = ''; dubbel.hidden = true; naam.focus(); }
  });
  // Enter in een van de velden voegt toe; de klik loopt langs de schil, die hem negeert zolang er wordt opgeslagen.
  for (const veld of [naam, plaats]) veld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); voeg.click(); } });
  const nieuw = h('section', { class: 'solid panel wz-nieuw' },
    h('h2', { class: 't-h2' }, 'Lid toevoegen'),
    h('div', { class: 'wz-twee' },
      h('div', {}, h('label', { class: 'label', for: 'lid-naam' }, 'Naam'), naam, dubbel),
      h('div', {}, h('label', { class: 'label', for: 'lid-plaats' }, 'Woonplaats'), plaats)),
    voeg);

  function rij(l) {
    const eigen = l.id === gegevens.eigenLidId;
    if (wijzigId === l.id) {
      const veld = h('input', { class: 'field', type: 'text', maxlength: '60', value: l.woonplaats, 'aria-label': `Woonplaats van ${l.voornaam}` });
      return [h('div', { class: 'row' },
        h('span', { class: 'av', 'aria-hidden': 'true' }, l.voornaam.slice(0, 1).toUpperCase()),
        h('span', { class: 'rij-tekst' }, h('span', { class: 'rij-naam' }, l.voornaam), veld),
        h('button', { class: 'btn-plain', type: 'button', 'data-schrijft': true, onclick: () => wijzig({ soort: 'woonplaats', id: l.id, woonplaats: veld.value.trim() }) }, 'Opslaan'),
        h('button', { class: 'btn-plain', type: 'button', onclick: () => { wijzigId = null; teken(); } }, 'Annuleer'))];
    }
    const link = gegevens.beheerlinks.find((b) => b.lidId === l.id && b.actief);
    const hoofd = h('div', { class: l.actief ? 'row' : 'row inactief' },
      h('span', { class: 'av', 'aria-hidden': 'true' }, l.voornaam.slice(0, 1).toUpperCase()),
      h('span', { class: 'rij-tekst' },
        h('span', { class: 'rij-naam' }, l.voornaam, eigen ? h('span', { class: 'chip' }, 'jij') : null, l.actief ? null : h('span', { class: 'chip chip-n' }, 'inactief')),
        h('span', { class: 't-small t-sec' }, l.woonplaats || 'Woonplaats onbekend')),
      l.actief ? h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Woonplaats van ${l.voornaam} wijzigen`, onclick: () => { wijzigId = l.id; teken(); } }, icoon(POTLOOD, 18)) : null,
      // GRP-5, AAN-90: geen knop om jezelf inactief te maken.
      l.actief && !eigen ? h('button', { class: 'btn-plain', type: 'button', 'data-schrijft': true, 'aria-label': `${l.voornaam} inactief maken`, onclick: () => wijzig({ soort: 'inactief', id: l.id }) }, 'Inactief') : null,
      link && !eigen ? h('button', { class: 'btn-plain', type: 'button', 'aria-label': `Beheerlink van ${l.voornaam} intrekken`, onclick: () => { intrekId = link.id; teken(); } }, 'Beheerlink intrekken') : null);
    if (!link || intrekId !== link.id) return [hoofd];
    return [hoofd, h('div', { class: 'melding-fout', role: 'alert' },
      h('p', { class: 't-small' }, `Beheerlink van ${l.voornaam} intrekken? Dit kan niet ongedaan worden. Maak een nieuwe beheerlink als ${l.voornaam} weer organisator wordt.`),
      h('button', { class: 'btn-plain', type: 'button', 'data-schrijft': true, 'aria-label': `Beheerlink van ${l.voornaam} definitief intrekken`, onclick: () => trekIn(link.id) }, 'Intrekken'),
      h('button', { class: 'btn-plain', type: 'button', onclick: () => { intrekId = null; teken(); } }, 'Annuleer'))];
  }

  function teken() {
    wortel.replaceChildren(
      h('div', { class: 'wz-kop' },
        h('p', { class: 't-cap' }, 'Beheren'),
        h('h1', { class: 't-title' }, 'Leden'),
        h('p', { class: 't-body t-sec' }, `Groep ${gegevens.groep.naam}. Leden worden nooit verwijderd, alleen inactief gemaakt.`)),
      melding,
      h('div', { class: 'solid list' }, gegevens.leden.flatMap(rij)),
      nieuw,
      h('div', { class: 'start-acties' }, h('button', { class: 'btn btn-ghost', type: 'button', onclick: uitloggen }, 'Uitloggen')));
  }

  let laden = null; // AFW-11
  function begin() { toonMelding(''); laden = maakSkelet('lijst'); wortel.replaceChildren(laden.el, melding); laad(); }
  begin();
  return wortel;
}
