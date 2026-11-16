// Startscherm per stap voor de deelnemer (STA-3, STA-5), volgens de tabel in spec §7.14.
// De organisator heeft zijn eigen bovenkant in start-organisator.js. Alle tekst gaat via textContent (NFR-5).
import { h, vervang } from '../dom.js';
import { maakBeheerApi } from '../beheerapi.js';
import { STAPNAMEN } from '../../shared/stappen.js';
import { onderdeelAan } from '../../shared/onderdelen.js';
import { datumLang } from '../../shared/datums.js';
import { editieKeuze } from './voortgang.js';
import { lokaalNu, maakProgrammaVandaag } from './programma.js';
import { startOrganisator } from './start-organisator.js';
import { maakAfgelopen } from './archief.js';
import { maakRoute } from '../components/route.js';
import { maakSkelet } from '../components/skelet.js';
import { routeGezien, zetRouteGezien } from '../uitleg.js';
import { knop, kaart, tekst, klein, rij, lijst, aftelBlok, accommodatieRegel, weekendRegel, voorbereidingRijen, betalingRijen, samenvatting } from '../components/startblokken.js';

function programmaVandaag(ctx) {
  return maakProgrammaVandaag({ sessie: ctx.sessie, bijVerlopen: ctx.bijVerlopen, fetchFn: ctx.fetchFn, nu: ctx.nu });
}

// §7.14, kolom Deelnemer.
function startDeelnemer(g, ctx) {
  const e = g.editie;
  switch (e.stap) {
    case 'invullen': {
      const klaar = g.ik && g.ik.ingevuld;
      if (g.ik && g.ik.afgehaakt) return [kaart('Je doet niet mee', klein('Je hebt je afgemeld voor deze editie.'))];
      return [klaar
        ? kaart('Klaar, wacht op de rest', tekst(`${g.voortgang.ingevuld} van ${g.voortgang.aantal} hebben ingevuld.`), knop('Wie heeft ingevuld', '#/voortgang'))
        : kaart('Vul je beschikbaarheid en wensen in', tekst(`${g.voortgang.ingevuld} van ${g.voortgang.aantal} hebben ingevuld.`), knop('Formulier invullen', '#/formulier', 'primary'))];
    }
    case 'overzicht':
      return [kaart('Overlapoverzicht', tekst('Zie welke weekenden voor de groep werken en wat de voorkeursdatum is.'), knop(`Naar ${STAPNAMEN.overzicht}`, '#/overzicht', 'primary'))];
    case 'accommodatie':
      return [kaart('Accommodatie', tekst(weekendRegel(g)), tekst(accommodatieRegel(g)), knop('Bekijk de accommodaties', '#/accommodaties', 'primary'))];
    case 'voorbereiding':
      return [kaart('Voorbereiding', tekst(weekendRegel(g))), lijst('Voorbereiding', voorbereidingRijen(g))];
    case 'weekend':
      return [onderdeelAan('programma') ? programmaVandaag(ctx) : null, knop('Uitgave toevoegen', '#/posten', 'primary')]; // OND-2
    case 'afrekenen': {
      const regel = g.afrekening.open.length ? 'Dit staat er voor jou open.' : 'Voor jou staat er niets open.';
      return [kaart(STAPNAMEN.afrekenen, tekst(regel), g.afrekening.open.length ? h('div', { class: 'solid list', role: 'list' }, betalingRijen(g)) : null, knop('Naar de afrekening', '#/afrekening', 'primary'))];
    }
    default:
      return [samenvatting(g)];
  }
}

// sessie: { scriptId, sessie, editieId, soort }. bijStand(editie) geeft de editie door aan de schil (STA-8), alleen zolang
// er geen eigen editiekeuze is: dan is het dezelfde editie als die van balk en menu.
export function maakStart({ sessie, params = {}, bijVerlopen, bijStand = () => {}, fetchFn, nu = lokaalNu }) {
  let editieId = params.editie || sessie.editieId || '';
  let gekozen = Boolean(params.editie);
  const wortel = h('section', { class: 'beheer start' });
  const inhoud = h('div', { class: 'beheer' });
  const fout = h('p', { class: 't-small t-sec', hidden: true });
  const anroep = maakBeheerApi({ sessie, editieId: () => editieId, bijVerlopen, toonMelding: (t) => { fout.textContent = t || ''; fout.hidden = !t; }, fetchFn });
  // UIT-1, UIT-3: de route staat open zolang `ww-route-gezien` ontbreekt (AAN-85); "Hoe werkt het" haalt hem terug.
  let routeOpen = !routeGezien(window.localStorage);
  // STA-9, BV-22: geen "Je bent ingelogd." met Uitloggen; dat staat in het profielmenu (NAV-8).
  wortel.append(inhoud, fout);

  function teken(g) {
    if (!g.editie) {
      vervang(inhoud, h('header', { class: 'wz-kop' }, h('h1', { class: 't-title' }, 'Weekendje weg')),
        kaart('Nog geen editie', klein(g.organisator ? 'Maak de eerste editie van de groep.' : 'Je zit nog in geen enkele editie.'), g.organisator ? knop('Nieuwe editie maken', '#/editie-nieuw', 'primary') : null));
      return;
    }
    const e = g.editie;
    const ctx = { sessie: { ...sessie, editieId: e.id }, bijVerlopen, fetchFn, nu };
    const boven = g.organisator ? startOrganisator(g, ctx) : startDeelnemer(g, ctx);
    // STA-9, BV-21: een kleine tekstlink, geen brede knop boven de eerstvolgende actie; UIT-3: hij opent de route en zet hem in beeld.
    const hoe = h('button', { class: 'btn-plain route-terug', type: 'button', hidden: routeOpen, onclick: () => route.open() }, 'Hoe werkt het?');
    const route = maakRoute({ organisator: Boolean(g.organisator), open: routeOpen,
      bijDicht: () => zetRouteGezien(window.localStorage),
      bijWissel: (open) => { routeOpen = open; hoe.hidden = open; } });
    // BV-02: vervang laat null weg (geen editiekeuze, geen aftelteller); replaceChildren zou "null" tonen.
    // AFW-10, UIT-1: de eerstvolgende actie en de voortgang staan boven de route, zodat ze in het eerste scherm vallen.
    vervang(inhoud,
      h('header', { class: 'wz-kop' }, h('p', { class: 't-cap' }, STAPNAMEN[e.stap]), h('h1', { class: 't-title' }, e.titel),
        e.deadline && e.stap === 'invullen' ? klein(`Deadline ${datumLang(e.deadline.slice(0, 10))}.`) : null, hoe),
      editieKeuze(g.edities, e.id, (id) => { editieId = id; gekozen = true; laad(); }, 'start-editie'),
      e.stap === 'afgerond' ? null : aftelBlok(g, nu().datum), // STA-9, BV-33: geen aftelteller na Afgerond
      h('div', { class: 'beheer', 'data-boven': e.stap }, boven),
      route.el,
      maakAfgelopen({ sessie, bijVerlopen, fetchFn, open: e.stap === 'afgerond' })); // NAV-4
  }

  async function laad() {
    const g = await anroep('scherm', { naam: 'start' }, false);
    await laden.klaar();
    if (!g) return;
    if (g.editie) editieId = g.editie.id;
    if (!gekozen) bijStand(g.editie, g.ikNaam);
    teken(g);
  }

  // AFW-7: tot 300 ms niets, daarna een skelet in de vorm van een kaart.
  const laden = maakSkelet('kaart');
  inhoud.append(laden.el);
  laad();
  return wortel;
}
