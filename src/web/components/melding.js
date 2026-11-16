// Meldingen die stapelen (AFW-8, docs/ui/interactie.md §3, naar UI.melding uit docs/ui/recepten.js), met h() en
// textContent in plaats van HTML (NFR-3, NFR-5). Alleen voor wat flows.md F7 een melding noemt: een resultaat buiten
// beeld, Ongedaan maken, en de vaste meldingen voor sync en offline. Een bevestiging van wat je net deed staat bij de knop.
import { h } from '../dom.js';

export const MELDING_MS = 4000;
export const MELDING_ACTIE_MS = 8000;
export const MELDING_MAX = 3;
export const MELDING_WEG_MS = 180; // --ui-dur-2 plus wat marge, daarna gaat het element uit de DOM

let bak = null;
let stapel = null;
const lijst = [];

function zorgVoorBak() {
  if (bak && bak.isConnected) return bak;
  stapel = h('div', { class: 'melding-stapel' });
  bak = h('div', { class: 'meldingen', role: 'region', 'aria-label': 'Meldingen' }, stapel);
  document.body.append(bak);
  // Boven de stapel of met focus erin staat de klok stil.
  // Met een aanraakscherm blijft de laatste muispositie hangen na een tik (een melding verschijnt dan 'onder de muis'); daar telt alleen focus.
  const muis = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  for (const e of ['mouseenter', 'focusin']) stapel.addEventListener(e, () => { if (e === 'focusin' || muis()) lijst.forEach(houdStil); });
  for (const e of ['mouseleave', 'focusout']) stapel.addEventListener(e, (ev) => {
    if (ev.type === 'focusout' && stapel.contains(ev.relatedTarget)) return;
    if (ev.type === 'focusout' && stapel.matches(':hover')) return;
    if (ev.type === 'mouseleave' && stapel.contains(document.activeElement)) return;
    lijst.forEach(startKlok);
  });
  return bak;
}

function herstapel() {
  lijst.forEach((m, i) => {
    const plek = lijst.length - 1 - i; // 0 is de nieuwste
    m.el.style.setProperty('--i', String(plek));
    m.el.style.zIndex = String(lijst.length - plek);
    m.el.style.visibility = plek >= MELDING_MAX ? 'hidden' : '';
    m.el.toggleAttribute('data-achter', plek > 0);
  });
}

function houdStil(m) {
  if (!m.klok) return;
  clearTimeout(m.klok);
  m.klok = 0;
  m.rest = Math.max(0, m.rest - (Date.now() - m.gestart));
}

function startKlok(m) {
  if (m.dicht || m.klok || !Number.isFinite(m.rest)) return;
  m.gestart = Date.now();
  m.klok = setTimeout(() => sluit(m, 'tijd'), m.rest);
}

function sluit(m, reden) {
  if (m.dicht) return;
  m.dicht = true;
  clearTimeout(m.klok);
  m.el.setAttribute('data-weg', '');
  const i = lijst.indexOf(m);
  if (i >= 0) lijst.splice(i, 1);
  herstapel();
  setTimeout(() => m.el.remove(), MELDING_WEG_MS);
  m.bijSluiten(reden);
}

// melding('Kamer verwijderd', { actie: 'Ongedaan maken', opActie, fout, duur, bijSluiten(reden) }).
// reden is 'actie', 'tijd' of 'weg' (sluiten van buitenaf). Geeft een functie die de melding sluit.
export function melding(tekst, opties = {}) {
  zorgVoorBak();
  const el = h('div', { class: 'glass melding', role: opties.fout ? 'alert' : 'status' },
    h('p', { class: 'melding-tekst t-small' }, tekst));
  const m = { el, rest: opties.duur || (opties.actie ? MELDING_ACTIE_MS : MELDING_MS), klok: 0, gestart: 0, dicht: false, bijSluiten: opties.bijSluiten || (() => {}) };
  if (opties.actie) {
    el.append(h('button', { class: 'btn-plain melding-actie', type: 'button', onclick: () => { if (opties.opActie) opties.opActie(); sluit(m, 'actie'); } }, opties.actie));
  }
  stapel.append(el);
  lijst.push(m);
  herstapel();
  if (!stapel.matches(':hover') && !stapel.contains(document.activeElement)) startKlok(m);
  return () => sluit(m, 'weg');
}

// De vaste meldingen (offline, sync terug) gaan in dezelfde hoek, boven de stapel; ze verdwijnen niet vanzelf.
export function vasteMelding(el) {
  zorgVoorBak();
  bak.insertBefore(el, stapel);
  return el;
}

// AFW-9 (AAN-102 in wachtrij.js): verwijderen van wat terug kan. De rij klapt dicht in --ui-dur-3, daarna tekent het scherm
// zonder het item (teken); de melding biedt 8 s Ongedaan maken. Sluit de melding zonder Ongedaan maken, dan gaat de
// verwijderactie via het uitstel naar de server. Voert het uitstel hem eerder uit (ander scherm), dan sluit de melding.
export const KLAP_MS = 260; // --ui-dur-3 plus marge
// bijOngedaan: hoe het item terugkomt; standaard opnieuw tekenen.
export function verwijderMetOngedaan({ uitstel, rij, tekst, actie, data, editieId = '', sleutel, teken, bijOngedaan = teken }) {
  const id = uitstel.zet({ actie, data, editieId, sleutel });
  let sluitMelding = () => {};
  const af = uitstel.bij((e) => {
    if (!e.item || e.item.id !== id || e.soort === 'gezet') return;
    af();
    if (e.soort !== 'ongedaan') sluitMelding();
  });
  const rustig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rij && rij.isConnected && !rustig) {
    const klap = h('div', { class: 'klap', 'aria-hidden': 'true' });
    rij.replaceWith(klap);
    klap.append(rij);
    void klap.offsetWidth; // de overgang laten beginnen vanaf open
    klap.setAttribute('data-dicht', '');
    setTimeout(teken, KLAP_MS);
  } else teken();
  sluitMelding = melding(tekst, {
    actie: 'Ongedaan maken',
    opActie: () => { if (uitstel.ongedaan(id)) bijOngedaan(); },
    bijSluiten: (reden) => { if (reden !== 'actie') uitstel.voer(id); },
  });
  return id;
}
