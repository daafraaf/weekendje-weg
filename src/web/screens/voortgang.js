// Voortgang (OVZ-1, OVZ-2): wie heeft ingevuld, de deadline en voor de organisator de herinnering.
// Ontwerp: docs/design/Voortgang.dc.html. Alle tekst gaat via textContent (NFR-5).
import { h, icoon } from '../dom.js';
import { maakBeheerApi } from '../beheerapi.js';
import { maakSkelet } from '../components/skelet.js';
import { deelKnoppen } from '../delen.js';
import { STAPNAMEN } from '../../shared/stappen.js';
import { datumKort, datumLang } from '../../shared/datums.js';
import { herinneringTekst } from '../../shared/whatsapp.js';
import { zetEditieInUrl } from '../editie-url.js';

const WAARSCHUWING = ['M12 4 2.8 19.5h18.4z', 'M12 10v4M12 17h.01'];

// Kiezer voor een organisator met meer edities; ook gebruikt door overzicht en detail.
export function editieKeuze(edities, editieId, bijKeuze, id = 'ed-keuze') {
  // NAV-5: afgeronde edities staan in de sectie Afgelopen weekenden; de gekozen editie blijft altijd in de lijst.
  const lijst = (edities || []).filter((e) => e.stap !== 'afgerond' || e.id === editieId);
  if (lijst.length < 2) return null;
  const s = h('select', { id, class: 'field' }, lijst.map((e) => h('option', { value: e.id }, e.titel)));
  s.value = editieId;
  s.addEventListener('change', () => { zetEditieInUrl(s.value); bijKeuze(s.value); }); // AFW-15, AAN-103
  return h('div', {}, h('label', { class: 'label', for: id }, 'Editie'), s);
}

export function foutMelding() {
  const tekst = h('p', { class: 't-small' });
  const el = h('div', { class: 'melding-fout', role: 'alert', hidden: true }, h('span', { class: 'ico' }, icoon(WAARSCHUWING, 22)), tekst);
  return { el, toon: (t) => { tekst.textContent = t || ''; el.hidden = !t; }, tekst: () => tekst.textContent };
}

export function maakVoortgang({ sessie, params = {}, bijVerlopen, fetchFn }) {
  let editieId = params.editie || sessie.editieId || '';
  const wortel = h('section', { class: 'beheer voortgang' });
  const melding = foutMelding();
  const anroep = maakBeheerApi({ sessie, editieId: () => editieId, bijVerlopen, toonMelding: melding.toon, fetchFn });
  const zet = (...k) => wortel.replaceChildren(...k.flat().filter((x) => x != null && x !== false));

  let gereset = ''; // voornaam na een reset, voor de bevestiging

  // TOE-20, EDI-5: de organisator ziet of de deelnemer al een pincode koos en kan hem hier resetten.
  async function resetten(d) {
    melding.toon('');
    const r = await anroep('pincodeResetten', { deelnemerId: d.id }, true);
    if (!r) return;
    gereset = d.voornaam;
    await laad();
  }

  function toegang(d) {
    if (!('pincodeGekozen' in d)) return null;
    const tekst = !d.heeftLink ? 'nog geen link' : d.pincodeGekozen ? 'pincode gekozen' : 'nog niet ingelogd';
    return h('span', { class: 't-small t-sec' }, tekst);
  }

  function rij(d) {
    const status = d.afgehaakt ? 'Afgehaakt' : d.ingevuld ? (d.ingevuldOp ? `Ingevuld op ${datumKort(d.ingevuldOp.slice(0, 10))}` : 'Ingevuld') : 'Nog niet';
    const reset = d.pincodeGekozen
      ? h('button', { class: 'btn btn-sm btn-plain', type: 'button', 'data-schrijft': true, 'aria-label': `Pincode van ${d.voornaam} resetten`, onclick: () => resetten(d) }, 'Resetten')
      : null;
    return h('div', { class: `row${d.afgehaakt ? ' inactief' : ''}` },
      h('span', { class: 'av', 'aria-hidden': 'true' }, d.voornaam.slice(0, 1).toUpperCase()),
      h('span', { class: 'rij-tekst' }, h('span', { class: 'rij-naam' }, d.voornaam), h('span', { class: 't-small t-sec' }, status), toegang(d)),
      reset,
      d.ingevuld
        ? h('span', { class: 'st st-ja', role: 'img', 'aria-label': 'ingevuld' }, '✓')
        : h('span', { class: 'st st-leeg', role: 'img', 'aria-label': 'niet ingevuld' }));
  }

  function teken(g) {
    if (!g.editie) { zet(h('h1', { class: 't-title' }, 'Voortgang'), h('p', { class: 't-body t-sec' }, 'Je hebt nog geen editie.')); return; }
    editieId = g.editie.id;
    const meedoen = g.deelnemers.filter((d) => !d.afgehaakt);
    const klaar = meedoen.filter((d) => d.ingevuld).length;
    const deadline = g.editie.deadline ? `, deadline ${datumLang(g.editie.deadline.slice(0, 10))}` : '';
    const nogNiet = meedoen.filter((d) => !d.ingevuld).map((d) => d.voornaam);
    let herinnering = null;
    // OVZ-2: alleen de organisator ziet de herinneringsknop; zinvol zolang er nog ingevuld kan worden.
    if (g.organisator && g.editie.stap === 'invullen') {
      const tekst = herinneringTekst({ editieTitel: g.editie.titel, namen: nogNiet, deadline: g.editie.deadline });
      herinnering = h('section', { class: 'glass card beheer-blok', 'aria-labelledby': 'vg-herinnering' },
        h('h2', { class: 't-h3', id: 'vg-herinnering' }, 'Herinnering'),
        h('div', { class: 'solid panel' }, h('p', { class: 't-body wa-tekst' }, tekst)),
        deelKnoppen({ tekst, soort: 'Herinnering', naam: 'de groep' }));
    }
    zet(
      h('header', { class: 'wz-kop' }, h('p', { class: 't-cap' }, STAPNAMEN[g.editie.stap] || ''), h('h1', { class: 't-title' }, 'Wie heeft ingevuld'),
        h('p', { class: 't-body t-sec' }, `${klaar} van ${meedoen.length}${deadline}.`)),
      editieKeuze(g.edities, editieId, (id) => { editieId = id; laad(); }, 'vg-editie'),
      melding.el,
      gereset ? h('p', { class: 'hint', role: 'status' }, `Pincode van ${gereset} gereset. Bij de volgende keer inloggen kiest ${gereset} een nieuwe.`) : null,
      h('div', { class: 'solid list' }, g.deelnemers.map(rij)),
      herinnering);
  }

  async function laad() {
    const r = await anroep('scherm', { naam: 'voortgang' }, false);
    await laden.klaar();
    if (r) teken(r);
  }

  const laden = maakSkelet('lijst'); // AFW-7
  zet(laden.el, melding.el);
  laad();
  return wortel;
}
