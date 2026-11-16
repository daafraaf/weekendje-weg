// Weekend vastleggen en Ander weekend kiezen (ACC-1, ACC-6, ACC-7, OVZ-5, OVZ-8, §7.6.8, BV-01), gedeeld door Weekendje
// prikker en Accommodaties beheren. `g` is het antwoord van het scherm `accommodaties` voor de organisator. De acties
// wachten op de Sheet met data-schrijft (SYNC-8). Alle tekst gaat via textContent (NFR-5).
import { h, icoon } from '../dom.js';
import { STAPNAMEN, LOSMAKEN_STAPPEN, stapIndex, losmakenGevolgen } from '../../shared/stappen.js';
import { aftelTekst } from '../../shared/start.js';
import { weekendLang, weekendKort, tellers } from '../screens/overzicht.js';
import { lokaalNu } from '../screens/programma.js';
import { melding } from './melding.js';

const VINK = ['m5 12.5 4.5 4.5L19 7.5'];
const STER = 'm12 4 2.4 4.9 5.3.8-3.9 3.8.9 5.3L12 16.3l-4.7 2.5.9-5.3-3.9-3.8 5.3-.8z';

// OVZ-5: de voorkeursdatum en de plekken 2 tot en met 4, elke datum één keer.
export function vierBeste(top = []) {
  const gezien = new Set();
  const uit = [];
  for (const t of top) {
    if (!t || gezien.has(t.vrijdag)) continue;
    gezien.add(t.vrijdag);
    uit.push(t);
    if (uit.length === 4) break;
  }
  return uit;
}

// Eén blok van een weekend. Met `tik` is het hele blok een knop (OVZ-8); de naam is de tekst van het weekend.
function kaart(t, { groot, tik, vast, extra, vlak = 'glass' }) {
  const datum = groot ? weekendLang(t.vrijdag) : weekendKort(t.vrijdag);
  const tekst = h('span', { class: 'wk-tekst' },
    groot ? h('span', { class: 't-cap prefmerk' }, icoon(STER, 14), 'Voorkeursdatum') : null,
    h('span', { class: groot ? 't-title wk-datum' : 't-h3 wk-datum' }, datum),
    t.ja != null ? tellers(t) : null,
    extra ? extra(t) : null,
    groot && t.nee != null ? h('span', { class: 't-small t-sec' }, `${t.nee === 0 ? 'Niemand heeft nee gezegd.' : `${t.nee} keer nee.`}${t.voorkeursmaand ? ' Ligt in een voorkeursmaand.' : ''}`) : null,
    vast ? h('span', { class: 'tag tag-acc wk-vast' }, icoon(VINK, 14), 'Vastgelegd') : null);
  const klasse = `${vlak} card wk-kaart${groot ? ' ovz-voorkeur' : ''}`;
  if (!tik) return h('div', { class: klasse, 'data-vrijdag': t.vrijdag }, tekst);
  return h('button', { class: `${klasse} wk-tik`, type: 'button', 'data-schrijft': true, 'data-vrijdag': t.vrijdag, 'aria-label': `Leg ${weekendLang(t.vrijdag)} vast`, onclick: () => tik(t.vrijdag) },
    tekst, h('span', { class: 'wk-actie', 'aria-hidden': 'true' }, 'Leg vast'));
}

// OVZ-5, OVZ-8: het blok Voorkeursdatum en daaronder "Ook goed" met drie blokken. Zonder `tik` zijn het gewone blokken
// (deelnemers, of er ligt al een weekend vast). `vast` is het vastgelegde weekend; staat dat niet in de vier, dan komt
// het als eigen blok bovenaan.
export function weekendBlokken({ top, vast = '', tik = null, extra = null, vlak = 'glass' }) {
  const vier = vierBeste(top);
  if (!vier.length && !vast) return [];
  const opties = (t, groot) => ({ groot, tik, extra, vlak, vast: Boolean(vast) && t.vrijdag === vast });
  const eigen = vast && !vier.some((t) => t.vrijdag === vast)
    ? h('section', { class: 'wk-groep', 'aria-label': 'Vastgelegd weekend' }, kaart({ vrijdag: vast }, { groot: false, tik: null, vast: true, vlak }))
    : null;
  const [beste, ...rest] = vier;
  return [
    eigen,
    beste ? h('section', { class: 'wk-groep', 'aria-label': 'Voorkeursdatum' }, kaart(beste, opties(beste, true))) : null,
    rest.length ? h('section', { class: 'wk-groep', 'aria-labelledby': 'wk-ook-goed' },
      h('p', { class: 't-cap lijst-kop wk-kop', id: 'wk-ook-goed' }, 'Ook goed'),
      h('ul', { class: 'wk-lijst', 'aria-label': 'Ook goed' }, rest.map((t) => h('li', {}, kaart(t, opties(t, false)))))) : null,
  ].filter(Boolean);
}

// schrijf(actie, data, tekst, bijOk) doet de schrijfactie en laadt het scherm opnieuw; teken() tekent zonder te laden.
export function maakWeekendKeuze({ schrijf, teken }) {
  let losmaken = false; // de losmaakknop vraagt om bevestiging
  let kiezen = false; // "Ander weekend kiezen" zonder vastgelegd weekend opent de keuzelijst

  const losMaken = () => schrijf('weekendLosmaken', {}, 'Het weekend is losgemaakt. Kies een nieuw weekend.', () => { losmaken = false; });
  const legVast = (vrijdag) => schrijf('weekendVastleggen', { vrijdag }, `Het weekend is vastgelegd: ${weekendLang(vrijdag)}.`, () => { kiezen = false; });

  // AAN-104: een tik op een blok legt meteen vast, zonder bevestiging vooraf. De melding biedt 8 s Ongedaan maken, dat het
  // weekend losmaakt zonder de bevestiging van ACC-7: in die 8 s is nog niets op het weekend gebouwd.
  function tikVast(g) {
    return async (vrijdag) => {
      const ok = await schrijf('weekendVastleggen', { vrijdag }, '');
      if (!ok) return;
      melding(`Het weekend is vastgelegd: ${weekendLang(vrijdag)}.`, g.losmakenMogelijk
        ? { actie: 'Ongedaan maken', opActie: () => schrijf('weekendLosmaken', {}, 'Het weekend is weer los.') }
        : {});
    };
  }

  // ACC-7, AAN-81, K3: de bevestiging toont wat losmaken raakt. §7.6.8: vanaf Weekend een link naar Stappen.
  function losmakenBlok(g) {
    const stap = g.editie.stap;
    if (!g.losmakenMogelijk) {
      if (stapIndex(stap) > stapIndex('voorbereiding')) {
        const naarStappen = `#/stappen?editie=${encodeURIComponent(g.editie.id)}`;
        return h('p', { class: 'hint' }, `Het weekend wijzigen kan tot en met de stap ${STAPNAMEN.voorbereiding}. Zet de stap terug onder `, h('a', { href: naarStappen }, 'Stappen'), '.');
      }
      return h('p', { class: 'hint' }, `Het weekend losmaken kan in de stappen ${LOSMAKEN_STAPPEN.map((s) => STAPNAMEN[s]).join(', ').replace(/, ([^,]*)$/, ' en $1')}.`);
    }
    if (!losmaken) return h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => { losmaken = true; teken(); } }, 'Ander weekend kiezen');
    const geboekt = (g.accommodaties || []).find((a) => a.id === g.geboektId);
    // OND-2 (BV-27): alleen onderdelen die aan staan.
    const raakt = losmakenGevolgen({ aftellen: Boolean(aftelTekst(lokaalNu().datum, g.vastgelegdWeekend)), geboektNaam: geboekt ? geboekt.naam : '', weekendTekst: weekendLang(g.vastgelegdWeekend) });
    return h('div', { class: 'solid panel', role: 'group', 'aria-label': 'Ander weekend kiezen' },
      h('p', { class: 't-body' }, `Weet je zeker dat je ${weekendLang(g.vastgelegdWeekend)} wilt loslaten?`),
      raakt.length ? h('ul', { class: 't-small' }, raakt.map((t) => h('li', {}, t))) : null,
      h('div', { class: 'dl-knoppen' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-schrijft': true, onclick: losMaken }, 'Ja, maak los'),
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { losmaken = false; teken(); } }, 'Annuleren')));
  }

  // ACC-1, AAN-63: "Ander weekend kiezen" opent de keuzelijst met alle weekenden die deelnemers konden invullen.
  function keuzeBlok(g) {
    if (!g.weekenden.length) return null;
    if (!kiezen) return h('button', { class: 'btn btn-ghost', type: 'button', disabled: g.alleenLezen, onclick: () => { kiezen = true; teken(); } }, 'Ander weekend kiezen');
    const keuze = h('select', { id: 'acc-weekend', class: 'field' }, g.weekenden.map((w) => h('option', { value: w }, weekendLang(w))));
    return h('div', { class: 'solid panel wk-keuze', role: 'group', 'aria-label': 'Ander weekend kiezen' },
      h('label', { class: 'label', for: 'acc-weekend' }, 'Kies uit alle weekenden'), keuze,
      h('div', { class: 'dl-knoppen' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-schrijft': true, onclick: () => legVast(keuze.value) }, icoon(VINK, 20), 'Leg dit weekend vast'),
        h('button', { class: 'btn btn-plain', type: 'button', onclick: () => { kiezen = false; teken(); } }, 'Annuleren')));
  }

  // De blokken, de keuzelijst en het losmaken. `top` en `extra` mag het scherm zelf meegeven (Weekendje prikker heeft
  // de kenmerken per weekend); anders de top uit het scherm `accommodaties`.
  function blokken(g, { top = g.top, extra = null, vlak = 'glass' } = {}) {
    if (!g.vastgelegdWeekend) losmaken = false;
    const vast = g.vastgelegdWeekend || '';
    const tik = !vast && !g.alleenLezen ? tikVast(g) : null; // AAN-104: met een vastgelegd weekend geen knop
    return h('div', { class: 'wk' },
      weekendBlokken({ top, vast, tik, extra, vlak }),
      !vast && !top.length ? h('p', { class: 't-small t-sec' }, 'Er is nog geen weekend vastgelegd.') : null,
      vast ? null : keuzeBlok(g),
      vast && !g.alleenLezen ? losmakenBlok(g) : null);
  }

  // Accommodaties beheren: dezelfde blokken onder een eigen kop.
  function blok(g) {
    return h('section', { class: 'glass card beheer-blok', 'aria-labelledby': 'acc-weekend-kop' },
      h('h2', { class: 't-h3', id: 'acc-weekend-kop' }, 'Weekend vastleggen'),
      blokken(g, { vlak: 'solid' }));
  }

  return { blok, blokken, reset: () => { losmaken = false; kiezen = false; } };
}
