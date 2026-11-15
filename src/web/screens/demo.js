// Testmodus (DEV-2): de kiezer op #/demo en de balk "Testmodus". Alleen in de demobouw (DEMO), nooit in dist/web (DEV-4).
// Wat de kiezer doet, kan een gebruiker met link en pincode ook: ingelogd wordt met de gewone acties
// inloggenDeelnemer en inloggenBeheer. De kiezer slaat alleen het typen over. Alle tekst gaat via textContent (NFR-5).
// De `fetch` naar de eigen origin (/demo/personen, /demo/zet) is de enige uitzondering op NFR-5 en staat in
// DEMOBESTAND van scripts/check-bronregels.mjs.
import { h } from '../dom.js';
import { maakApi } from '../api.js';
import { scriptUrl } from '../sessie.js';
import { STAPPEN, STAPNAMEN } from '../../shared/stappen.js';

const vraag = (pad, body) => fetch(pad, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) } : {}).then((r) => r.json());

// De vaste balk bovenaan elk scherm, met een link terug naar de kiezer.
export function maakTestbalk() {
  document.head.append(h('link', { rel: 'stylesheet', href: 'css/demo.css' }));
  return h('div', { class: 'testbalk', role: 'region', 'aria-label': 'Testmodus' },
    h('span', { class: 'testbalk-naam' }, 'Testmodus'),
    h('a', { href: '#/demo' }, 'Naar de kiezer'));
}

export function maakDemoScherm({ bijIngelogd, wis }) {
  let gegevens = null; // { scriptId, stap, personen: [{ naam, label, soort, token, geheim }] }
  const status = h('p', { class: 't-small t-sec', role: 'status' });
  const personen = h('div', { class: 'demo-knoppen' });
  const stappen = h('div', { class: 'demo-knoppen' });
  const zet = (tekst) => { status.textContent = tekst; };

  function teken() {
    personen.replaceChildren(...gegevens.personen.map((p) => h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => inloggen(p) }, p.label)));
    stappen.replaceChildren(...STAPPEN.map((s) => h('button', { class: 'btn btn-ghost', type: 'button', 'aria-pressed': String(s === gegevens.stap), onclick: () => zetStap(s) }, STAPNAMEN[s])));
  }
  async function laad() {
    try { gegevens = await vraag('/demo/personen'); teken(); } catch { zet('De demoserver antwoordt niet. Start hem met npm run demo.'); }
  }
  async function inloggen(p) {
    if (p.soort === 'kiezen') { kiesZelf(p); return; }
    zet(`Inloggen als ${p.naam}…`);
    try {
      const api = maakApi({ basisUrl: scriptUrl(gegevens.scriptId) });
      const r = p.soort === 'beheer'
        ? await api.anroep('inloggenBeheer', { token: p.token, wachtwoord: p.geheim }, { schrijft: true })
        : await api.anroep('inloggenDeelnemer', { token: p.token, pin: p.geheim }, { schrijft: true });
      bijIngelogd({ scriptId: gegevens.scriptId, sessie: r.sessie, soort: r.soort, verloopt: r.verloopt, editieId: r.editieId });
    } catch (f) {
      zet(`Inloggen lukte niet: ${f.message}`);
    }
  }
  // TOE-17: de demo zet de pincode van deze persoon leeg en opent zijn link; het pinscherm vraagt voornaam en pincode.
  async function kiesZelf(p) {
    wis();
    gegevens = await vraag('/demo/zet', { stap: gegevens.stap, zonderPin: true });
    location.hash = `#b=${gegevens.scriptId}&t=${p.token}`;
  }
  async function zetStap(stap) {
    wis();
    const r = await vraag('/demo/zet', { stap });
    gegevens = r;
    teken();
    zet(`Editie 2027 staat nu in stap ${STAPNAMEN[stap]}. Kies een persoon.`);
  }
  async function terugzetten() {
    wis();
    gegevens = await vraag('/demo/zet', { stap: 'invullen' });
    teken();
    zet('De demo staat weer zoals bij de start. Kies een persoon.');
  }
  async function leeg() {
    wis();
    const r = await vraag('/demo/zet', { leeg: true });
    location.hash = `#/opzetten?b=${r.scriptId}&code=${r.code}`;
  }

  laad();
  return h('main', { class: 'binnen demo-kiezer' },
    h('h1', { class: 't-title' }, 'Testmodus'),
    h('p', { class: 't-body t-sec' }, 'Kies een persoon om in te loggen met de demodata uit de spec, zonder link of pincode.'),
    status,
    h('h2', { class: 't-h2' }, 'Inloggen als'),
    personen,
    h('h2', { class: 't-h2' }, 'Stap van editie 2027'),
    stappen,
    h('h2', { class: 't-h2' }, 'Opnieuw beginnen'),
    h('div', { class: 'demo-knoppen' },
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: terugzetten }, 'Demo terugzetten'),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: leeg }, 'Lege groep')));
}
