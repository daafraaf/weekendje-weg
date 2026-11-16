// Binnenkomen: link plakken en pincode, of bij de eerste keer zelf een pincode kiezen (TOE-1 t/m TOE-4, TOE-11,
// TOE-13, TOE-17). Ontwerp: docs/design/Binnenkomen.dc.html en T-Blokkade.dc.html. Alle tekst gaat via textContent
// (NFR-5); zonder sessie staat hier geen naam of editie.
import { h, icoon } from '../dom.js';
import { maakApi } from '../api.js';
import { leesLink, scriptUrl } from '../sessie.js';
import { PIN_LENGTE as LENGTE, zwakkePincode, MELDING_ZWAK } from '../../shared/pincode.js';

const SLOT = ['M5 10.5h14v10H5z', 'M8 10.5V8a4 4 0 0 1 8 0v2.5'];
const WAARSCHUWING = ['M12 4 2.8 19.5h18.4z', 'M12 10v4M12 17h.01'];
const VINKJE = 'm5 12.5 4.5 4.5L19 7.5';

// TOE-13, BV-06: een wachtwoordmanager ziet hier geen inlogformulier. De pinvakjes zijn tekstvelden en alle velden
// dragen de negeer-attributen van 1Password, LastPass en Bitwarden.
const NEGEER = { 'data-1p-ignore': true, 'data-lpignore': 'true', 'data-bwignore': true };

export function tijdTekst(iso) {
  return new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
}

// Zes losse vakjes: cijfers schuiven door; plakken en automatisch invullen verdelen de cijfers.
function maakPinVelden({ legenda, label, eersteAutocomplete, bijWijziging }) {
  const velden = Array.from({ length: LENGTE }, (_, i) => h('input', {
    type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: String(LENGTE), autocomplete: i === 0 ? eersteAutocomplete : 'off', 'aria-label': label(i + 1), ...NEGEER,
  }));
  const legend = h('legend', { class: 'label' }, legenda);
  const groep = h('fieldset', { class: 'pin-groep' }, legend, h('div', { class: 'pin' }, velden));
  function vul(vanaf, cijfers) {
    for (let k = 0; k < cijfers.length && vanaf + k < LENGTE; k++) velden[vanaf + k].value = cijfers[k];
    velden[Math.min(vanaf + cijfers.length, LENGTE - 1)].focus();
    bijWijziging();
  }
  velden.forEach((el, i) => {
    el.addEventListener('focus', () => el.select());
    el.addEventListener('input', () => {
      const cijfers = el.value.replace(/\D/g, '');
      el.value = '';
      if (cijfers) vul(i, cijfers); else bijWijziging();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !el.value && i > 0) { velden[i - 1].value = ''; velden[i - 1].focus(); bijWijziging(); e.preventDefault(); }
    });
    el.addEventListener('paste', (e) => {
      e.preventDefault();
      vul(i, (e.clipboardData ? e.clipboardData.getData('text') : '').replace(/\D/g, ''));
    });
  });
  return {
    groep,
    legend,
    waarde: () => velden.map((x) => x.value).join(''),
    wis: (focus = true) => { velden.forEach((x) => { x.value = ''; }); if (focus) velden[0].focus(); },
  };
}

// beginLink: { scriptId, soort, token } uit het fragment, of null als er geplakt moet worden.
// startTekst: de tekst die in het veld staat. bijIngelogd(sessie) krijgt { scriptId, sessie, soort, verloopt, editieId }.
export function maakBinnenkomen({ link: beginLink = null, startTekst = '', bijIngelogd, bijBeheerlink = () => {}, fetchFn }) {
  let link = beginLink;
  let timer = null;
  let kiezen = false; // TOE-17: deze link heeft nog geen pincode; de deelnemer kiest er een
  let peiling = 0;

  const veld = h('input', { id: 'plak-link', class: 'field', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'https://…/#b=…', ...NEGEER });
  veld.value = startTekst;
  const herkend = h('p', { class: 'hint' });
  const bijwerkenLater = () => bijwerken();
  const pin = maakPinVelden({ legenda: 'Je pincode, zes cijfers', label: (n) => `Cijfer ${n}`, eersteAutocomplete: 'one-time-code', bijWijziging: bijwerkenLater });
  const herhaling = maakPinVelden({ legenda: 'Herhaal je pincode', label: (n) => `Herhaling ${n}`, eersteAutocomplete: 'off', bijWijziging: bijwerkenLater });
  const voornaam = h('input', { id: 'kies-voornaam', class: 'field', type: 'text', autocomplete: 'given-name', autocapitalize: 'words', spellcheck: 'false', maxlength: '80', 'aria-describedby': 'kies-voornaam-uitleg', ...NEGEER });
  voornaam.addEventListener('input', bijwerkenLater);
  const kiesBlok = h('div', { class: 'kies-blok' },
    h('h2', { class: 't-h2' }, 'Kies je pincode'),
    h('p', { class: 't-small t-sec' }, 'Je opent deze link voor het eerst. Kies zelf een pincode van zes cijfers; die heb je voortaan nodig bij deze link.'),
    h('label', { class: 'label', for: 'kies-voornaam' }, 'Je voornaam'), voornaam,
    h('p', { class: 'hint', id: 'kies-voornaam-uitleg' }, 'Zoals je organisator hem bij de leden heeft gezet. Hoofdletters en spaties maken niet uit.'));
  const knop = h('button', { class: 'btn btn-primary', type: 'submit', 'data-schrijft': true }, 'Inloggen');
  const meldingTekst = h('p', { class: 't-small' });
  const melding = h('div', { class: 'melding-fout', role: 'alert', hidden: true }, h('span', { class: 'ico' }, icoon(WAARSCHUWING, 22)), meldingTekst);

  function bijwerken() {
    const deelnemer = Boolean(link) && link.soort === 'deelnemer';
    pin.groep.hidden = Boolean(link) && !deelnemer;
    knop.hidden = Boolean(link) && !deelnemer;
    const vol = pin.waarde().length === LENGTE && (!kiezen || (herhaling.waarde().length === LENGTE && voornaam.value.trim() !== ''));
    knop.disabled = !(deelnemer && vol && !pin.groep.disabled);
  }
  const toonMelding = (tekst) => {
    meldingTekst.textContent = tekst || '';
    melding.hidden = !tekst;
  };

  // Voornaam en herhaling staan alleen in het scherm als er gekozen wordt; zo zijn er nooit twee sets pinvakjes
  // voor een gewone login (TOE-13).
  function zetKiezen(aan) {
    kiezen = aan;
    pin.legend.textContent = aan ? 'Kies een pincode van zes cijfers' : 'Je pincode, zes cijfers';
    knop.textContent = aan ? 'Pincode opslaan' : 'Inloggen';
    if (aan) { pin.groep.before(kiesBlok); pin.groep.after(herhaling.groep); } else { kiesBlok.remove(); herhaling.groep.remove(); }
    bijwerken();
  }

  function zetHerkend() {
    herkend.replaceChildren();
    herkend.className = 'hint';
    if (link) {
      herkend.classList.add('herkend');
      herkend.append(icoon(VINKJE, 16), 'Link herkend');
    } else if (veld.value.trim()) {
      herkend.classList.add('niet-herkend');
      herkend.append('Dit lijkt geen persoonlijke link.');
    }
  }

  const api = () => maakApi({ basisUrl: scriptUrl(link.scriptId), ...(fetchFn ? { fetchFn } : {}) });

  // TOE-3: toont tot wanneer het token geblokkeerd is. TOE-4: bij een permanente blokkade volgt de melding van het script.
  function blokkeer(f) {
    clearTimeout(timer);
    const zet = (dicht) => { pin.groep.disabled = dicht; herhaling.groep.disabled = dicht; voornaam.disabled = dicht; };
    zet(true);
    const d = f.data || {};
    if (d.tot) {
      const tot = Date.parse(d.tot);
      const minuten = Math.max(1, Math.ceil((tot - Date.now()) / 60000));
      const wat = kiezen ? 'Vijf keer een verkeerde voornaam.' : 'Vijf keer een verkeerde pincode.';
      toonMelding(`${wat} Probeer het om ${tijdTekst(d.tot)} opnieuw, over ${minuten} ${minuten === 1 ? 'minuut' : 'minuten'}.`);
      timer = setTimeout(() => { zet(false); toonMelding(''); bijwerken(); }, Math.max(0, tot - Date.now()));
    } else {
      toonMelding(f.message);
    }
    pin.wis(false);
    herhaling.wis(false);
    bijwerken();
  }

  // TOE-17: een lege pincode vraagt het script welke toestand hoort; dat telt niet als poging. Zo ziet een nieuwe
  // deelnemer meteen "Kies je pincode" en een geblokkeerde link meteen de blokkade.
  async function peil() {
    const nr = ++peiling;
    if (kiezen) zetKiezen(false);
    if (!link || link.soort !== 'deelnemer') return;
    try {
      await api().anroep('inloggenDeelnemer', { token: link.token, pin: '' });
    } catch (f) {
      if (nr !== peiling) return;
      if (f.code === 'geblokkeerd') blokkeer(f);
      else if (f.data && f.data.pincodeKiezen) zetKiezen(true);
    }
  }

  veld.addEventListener('input', () => {
    link = leesLink(veld.value);
    if (link && link.soort === 'beheer') { bijBeheerlink(link); return; } // TOE-5, TOE-11: de beheerlogin neemt het over
    zetHerkend();
    toonMelding('');
    bijwerken();
    peil();
  });

  // TOE-13: staat de link al in het fragment, dan alleen "Link herkend", zonder plakveld.
  const plakBlok = beginLink ? h('div', {}, herkend) : h('div', {}, h('label', { class: 'label', for: 'plak-link' }, 'Plak je persoonlijke link'), veld, herkend);
  const formulier = h('form', { class: 'glass card binnen-kaart', novalidate: true, autocomplete: 'off' },
    plakBlok, melding, pin.groep, knop);

  const ingelogd = (r) => bijIngelogd({ scriptId: link.scriptId, sessie: r.sessie, soort: r.soort, verloopt: r.verloopt, editieId: r.editieId }, link);

  async function kies() {
    // De herhaling vergelijkt alleen de voorkant; het script krijgt één pincode.
    if (pin.waarde() !== herhaling.waarde()) { toonMelding('De twee pincodes zijn niet gelijk. Typ ze nog een keer.'); pin.wis(); herhaling.wis(false); bijwerken(); return; }
    if (zwakkePincode(pin.waarde())) { toonMelding(MELDING_ZWAK); pin.wis(); herhaling.wis(false); bijwerken(); return; }
    try {
      ingelogd(await api().anroep('pincodeKiezen', { token: link.token, voornaam: voornaam.value, pin: pin.waarde() }, { schrijft: true }));
    } catch (f) {
      if (f.code === 'geblokkeerd') { blokkeer(f); return; }
      if (f.code === 'geen_toegang' && !(f.data && f.data.resterend)) {
        // Intussen koos iemand met deze link een pincode: inloggen met die pincode, of de organisator vragen.
        zetKiezen(false);
        pin.wis();
        toonMelding('Voor deze link is al een pincode gekozen. Log in met die pincode of vraag je organisator om een nieuwe link.');
        return;
      }
      toonMelding(f.message || 'Er ging iets mis. Probeer het later opnieuw.');
      if (f.code === 'geen_toegang') voornaam.focus();
      bijwerken();
    }
  }

  formulier.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (knop.disabled || !link) return;
    toonMelding('');
    knop.disabled = true;
    if (kiezen) { await kies(); return; }
    try {
      ingelogd(await api().anroep('inloggenDeelnemer', { token: link.token, pin: pin.waarde() }, { schrijft: true }));
    } catch (f) {
      if (f.code === 'geblokkeerd') {
        blokkeer(f);
      } else if (f.data && f.data.pincodeKiezen) {
        // TOE-17, EDI-5: de pincode is gereset; de deelnemer kiest een nieuwe.
        pin.wis(false);
        zetKiezen(true);
        voornaam.focus();
      } else {
        toonMelding(f.message || 'Er ging iets mis. Probeer het later opnieuw.');
        pin.wis();
        bijwerken();
      }
    }
  });

  zetHerkend();
  bijwerken();
  peil();

  return h('main', { class: 'binnen' },
    h('div', { class: 'binnen-kop' },
      h('img', { src: 'icons/icon-192.png', width: 72, height: 72, alt: 'App-icoon Weekendje weg' }),
      h('h1', { class: 't-title' }, 'Weekendje weg'),
      h('p', { class: 't-body t-sec' }, 'Plan samen één weekend per jaar, van datum tot afrekening.')),
    formulier,
    h('p', { class: 'priv' }, icoon(SLOT, 16), h('span', {}, 'Je persoonlijke link krijg je van je organisator. De pincode kies je zelf; link en sessie blijven alleen op dit apparaat.')),
    h('p', { class: 't-small t-sec binnen-opzet' }, 'Eigenaar van een nieuwe groep? ', h('a', { href: '#/opzetten' }, 'Groep opzetten')));
}
