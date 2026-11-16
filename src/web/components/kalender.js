// Weekendkalender (KAL-1 t/m KAL-4, KAL-7 t/m KAL-12): maandbladen met één tikbare balk per weekend, jaarstrook en legenda.
// Onder 768 pixels staan de bladen in een horizontale scroll-snap-strook (KAL-8, spec 7.3.7); daarboven blijft alles onder elkaar of in een raster.
import vakantieBestand from '../../../data/vakanties.json' with { type: 'json' };
import { h, icoon } from '../dom.js';
import { MAANDNAMEN, WEEKDAGEN, datumKort, datumPlus, dagVan, jaarVan, maandVan, maakIso, invulVrijdagen, weekdag } from '../../shared/datums.js';
import { feestdagTabel } from '../../shared/feestdagen.js';
import { dagHeeftVakantie, maandNotities, weekendKenmerken } from '../../shared/vakanties.js';
import { WAARDEN, maandVullen, tel, volgendeWaarde, zetWaarde } from '../../shared/beschikbaarheid.js';
import { STIL_MS, startMaandIndex, swipeGezien, zetSwipeGezien } from '../swipe.js';

const SYMBOOL = { ja: '✓', misschien: '~', nee: '✕', leeg: '' };
const LABEL = { ja: 'ja', misschien: 'misschien', nee: 'nee', leeg: 'niet ingevuld' };
const KLASSE = { ja: 'st-ja', misschien: 'st-mis', nee: 'st-nee', leeg: 'st-leeg' };
const BALK = { ja: 'b-ja', misschien: 'b-mis', nee: 'b-nee', leeg: 'b-leeg' };
const STER = 'm12 4 2.4 4.9 5.3.8-3.9 3.8.9 5.3L12 16.3l-4.7 2.5.9-5.3-3.9-3.8 5.3-.8z';
const PIJL_LINKS = 'm14.5 6-6 6 6 6';
const PIJL_RECHTS = 'm9.5 6 6 6-6 6';
const MOBIEL = '(max-width: 767px)';
const mobiel = () => typeof matchMedia === 'function' && matchMedia(MOBIEL).matches;
const rustig = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const opslag = () => { try { return localStorage; } catch { return null; } };
const hoofdletter = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;

const status = (waarde, klasse = '') => h('span', { class: `st ${KLASSE[waarde]} st-sm ${klasse}`.trim(), role: 'img', 'aria-label': LABEL[waarde] }, SYMBOOL[waarde]);

export function maakKalender({ periodeVan, periodeTot, invulmaanden = [], voorkeursmaanden = [], waarden = {}, bijWijziging = () => {}, vakanties = vakantieBestand, alleenLezen = false }) {
  let huidig = { ...waarden };
  const weekenden = invulVrijdagen({ periodeVan, periodeTot, invulmaanden }); // KAL-1, KAL-10: alleen de invulbare maanden
  const weekendSet = new Set(weekenden);
  const feest = feestdagTabel(jaarVan(periodeVan), jaarVan(periodeTot) + 1);
  const maanden = [];
  for (const v of weekenden) {
    const sleutel = v.slice(0, 7);
    if (!maanden.length || maanden[maanden.length - 1].sleutel !== sleutel) maanden.push({ sleutel, jaar: jaarVan(v), maand: maandVan(v), vrijdagen: [] });
    maanden[maanden.length - 1].vrijdagen.push(v);
  }

  const balken = new Map(); // vrijdag -> { knop, vierkant, aria }
  const teller = h('div', { class: 'tel', 'aria-live': 'polite' });
  const kop = h('p', { class: 't-num kal-kop' });

  function ariaVan(v, waarde) {
    const k = weekendKenmerken(v, feest, vakanties);
    const extra = [];
    if (voorkeursmaanden.includes(maandVan(v))) extra.push('voorkeursmaand');
    extra.push(...k.feestdagen);
    if (k.langWeekend) extra.push('lang weekend');
    if (k.regios.length) extra.push(`schoolvakantie regio ${k.regios.join(', ')}`);
    return `${datumKort(v)} tot ${datumKort(datumPlus(v, 2))}: ${LABEL[waarde]}${extra.length ? `. ${extra.join(', ')}` : ''}. Tik om te wisselen.`;
  }

  function ververs() {
    const t = tel(huidig, weekenden);
    kop.textContent = `${t.ja + t.misschien + t.nee} van ${weekenden.length} weekenden ingevuld`;
    teller.replaceChildren(
      ...['ja', 'misschien', 'nee'].map((w) => h('span', {}, status(w), h('b', { class: 't-num' }, String(t[w])))),
      h('span', {}, status('leeg'), h('b', { class: 't-num' }, String(t.leeg)), ' leeg'));
    for (const [v, b] of balken) {
      const w = huidig[v] || 'leeg';
      b.knop.className = `band ${BALK[w]}${b.vakantie ? ' vak' : ''}`;
      b.knop.setAttribute('aria-label', ariaVan(v, w));
      b.symbool.textContent = SYMBOOL[w];
      b.vierkant.className = `sq ${BALK[w]}`;
    }
  }

  function wijzig(nieuw) {
    huidig = nieuw;
    ververs();
    bijWijziging({ ...huidig });
  }

  function maakBalk(v) {
    const k = weekendKenmerken(v, feest, vakanties);
    const dagen = [v, datumPlus(v, 1), datumPlus(v, 2)];
    const nummers = h('span', { class: 'nums', 'aria-hidden': 'true' }, dagen.map((d) => h('span', { class: maandVan(d) === maandVan(v) ? 'bd' : 'bd o' }, String(dagVan(d)))));
    const symbool = h('span', { class: 'bs', 'aria-hidden': 'true' });
    const knop = h('button', { type: 'button', disabled: alleenLezen, onclick: () => wijzig(zetWaarde(huidig, v, volgendeWaarde(huidig[v]))) },
      nummers, symbool,
      k.feestdagen.length || k.langWeekend ? h('span', { class: 'bm', 'aria-hidden': 'true' }) : null,
      k.regios.length ? h('span', { class: 'bv', 'aria-hidden': 'true' }) : null);
    balken.set(v, { knop, symbool, vakantie: k.regios.length > 0, vierkant: h('span', { class: 'sq' }) });
    return knop;
  }

  function dagCel(d, maand) {
    if (maandVan(d) !== maand) return h('span', { class: 'dc', 'aria-hidden': 'true' });
    return h('span', { class: `dc${dagHeeftVakantie(d, vakanties) ? ' vak' : ''}${feest.has(d) ? ' fd' : ''}`, 'aria-hidden': 'true' }, String(dagVan(d)));
  }

  function maakMaand(m, i) {
    const eerste = maakIso(m.jaar, m.maand, 1);
    const laatste = maakIso(m.jaar, m.maand + 1, 0);
    const pref = voorkeursmaanden.includes(m.maand);
    const naam = MAANDNAMEN[m.maand - 1];
    const titel = hoofdletter(naam);
    const rijen = [];
    for (let s = datumPlus(eerste, -weekdag(eerste)); s <= laatste; s = datumPlus(s, 7)) {
      const cellen = [0, 1, 2, 3].map((j) => dagCel(datumPlus(s, j), m.maand));
      const vr = datumPlus(s, 4);
      if (weekendSet.has(vr) && maandVan(vr) === m.maand) cellen.push(maakBalk(vr));
      else cellen.push(...[4, 5, 6].map((j) => dagCel(datumPlus(s, j), m.maand)));
      rijen.push(h('div', { class: 'wr' }, cellen));
    }

    const keuze = h('div', { class: 'maandkeuze', hidden: true, role: 'group', 'aria-label': `Lege weekenden van ${naam}` },
      WAARDEN.map((w) => h('button', { type: 'button', class: 'btn-plain', 'aria-label': `Lege weekenden van ${naam} op ${LABEL[w]}`, onclick: () => { wijzig(maandVullen(huidig, m.vrijdagen, w)); } }, status(w), h('span', {}, LABEL[w]))));
    const hele = h('button', { type: 'button', class: 'btn-plain', 'aria-expanded': 'false' }, 'Hele maand');
    hele.addEventListener('click', () => {
      keuze.hidden = !keuze.hidden;
      hele.setAttribute('aria-expanded', String(!keuze.hidden));
    });

    // KAL-9: pijlen links en rechts (alleen onder 768 pixels zichtbaar); op de eerste en de laatste maand valt de pijl aan die kant weg.
    const pijl = (richting) => {
      const buur = maanden[i + richting];
      if (!buur) return h('span', { class: 'pijl-leeg', 'aria-hidden': 'true' });
      const label = `${richting < 0 ? 'Vorige' : 'Volgende'} maand: ${MAANDNAMEN[buur.maand - 1]}`;
      return h('button', { type: 'button', class: 'icon-btn pijl', 'aria-label': label, onclick: () => ga(i + richting) }, icoon(richting < 0 ? PIJL_LINKS : PIJL_RECHTS, 22));
    };

    return h('div', { class: 'blad' }, h('section', { class: `solid mcal${pref ? ' pref' : ''}`, 'aria-label': `${titel} ${m.jaar}` },
      h('div', { class: 'mh' },
        pijl(-1),
        h('h3', { class: 't-h3' }, titel),
        pref ? h('span', { class: 'prefmerk' }, icoon(STER, 16), 'voorkeursmaand') : null,
        alleenLezen ? null : hele,
        pijl(1)),
      keuze,
      h('p', { class: 'swipe-tekst' }, 'Veeg naar links voor de volgende maand'),
      h('div', { class: 'wd', 'aria-hidden': 'true' }, WEEKDAGEN.map((d, j) => h('span', { class: j >= 4 ? 'we' : '' }, d))),
      h('div', { class: 'mrows' }, rijen), // KAL-8: zes weekrijen gereserveerd, zodat het formulier niet verspringt
      maandNotities(m.jaar, m.maand, feest, vakanties).map((n) => h('p', { class: `mn mn-${n.soort}` }, n.tekst))));
  }

  const strook = h('div', { class: 'jaar-m' }, maanden.map(maakMaand));
  const bladen = [...strook.children];

  // Jaarstrook (KAL-9): per maand een tikbare kolom met één vierkantje per weekend; de maand in beeld krijgt een rand.
  const kolommen = maanden.map((m, i) => h('button', { type: 'button', class: 'col', 'aria-label': `${hoofdletter(MAANDNAMEN[m.maand - 1])} ${m.jaar}, ${m.vrijdagen.length} weekenden`, onclick: () => ga(i) },
    m.vrijdagen.map((v) => balken.get(v).vierkant),
    h('span', { class: 'ml' }, MAANDNAMEN[m.maand - 1].slice(0, 1).toUpperCase())));
  const strip = h('div', { class: 'strip', role: 'group' }, kolommen);
  const melding = h('p', { class: 'sr-only', 'aria-live': 'polite' });

  // KAL-8 t/m KAL-12: de maand in beeld volgt de scrollpositie van de strook; verschuiven gaat met scrollTo, nooit met een transform.
  let cur = startMaandIndex(maanden, huidig, alleenLezen); // KAL-10, AAN-91: eerste maand met een leeg weekend
  let klaar = false;
  let gezien = swipeGezien(opslag());
  const breedte = () => strook.clientWidth;

  function meld() {
    const m = maanden[cur];
    const leeg = m.vrijdagen.filter((v) => !huidig[v] || huidig[v] === 'leeg').length;
    melding.textContent = `${hoofdletter(MAANDNAMEN[m.maand - 1])} ${m.jaar}, ${m.vrijdagen.length} ${m.vrijdagen.length === 1 ? 'weekend' : 'weekenden'}, ${leeg} leeg`; // KAL-12
  }
  function markeer() {
    const aan = mobiel();
    kolommen.forEach((k, i) => {
      k.classList.toggle('cur', aan && i === cur);
      if (aan && i === cur) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current');
    });
  }
  // De hint verdwijnt en de vlag gaat aan bij de eerste wissel van maand.
  function hintGezien() {
    if (gezien) return;
    gezien = true;
    zetSwipeGezien(opslag());
    stopStil();
    el.classList.remove('swipe-nieuw', 'swipe-duw');
  }
  function zetCur(i) {
    if (i === cur) return;
    cur = i;
    markeer();
    meld();
    if (klaar) hintGezien();
  }
  function ga(i, direct = false) {
    const doel = Math.max(0, Math.min(maanden.length - 1, i));
    if (!mobiel()) { bladen[doel].scrollIntoView({ block: 'nearest' }); return; }
    strook.scrollTo({ left: doel * breedte(), behavior: direct || rustig() ? 'auto' : 'smooth' });
  }
  strook.addEventListener('scroll', () => {
    if (!mobiel() || !breedte()) return;
    zetCur(Math.max(0, Math.min(maanden.length - 1, Math.round(strook.scrollLeft / breedte()))));
  }, { passive: true });
  // KAL-12: Tab naar een weekend in een andere maand schuift die maand in beeld.
  strook.addEventListener('focusin', (e) => {
    const i = bladen.indexOf(e.target.closest?.('.blad'));
    if (mobiel() && i >= 0 && i !== cur) ga(i, true);
  });
  let laatsteBreedte = 0;
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      markeer();
      const w = breedte();
      if (!mobiel() || !w || w === laatsteBreedte) return;
      laatsteBreedte = w;
      strook.scrollLeft = cur * w; // de startmaand, en weer goed na het draaien van het scherm
    }).observe(strook);
  }

  const legenda = h('div', { class: 'legenda', 'aria-hidden': 'true' },
    ['ja', 'misschien', 'nee', 'leeg'].map((w) => h('span', { class: 't-small' }, status(w), w === 'leeg' ? 'nog leeg' : LABEL[w])),
    h('span', { class: 't-small' }, h('span', { class: 'leg-vak' }), 'schoolvakantie'),
    h('span', { class: 't-small' }, h('span', { class: 'leg-feest' }), 'feestdag of lang weekend'),
    h('span', { class: 't-small' }, icoon(STER, 16), 'voorkeursmaand'));

  // KAL-8: op mobiel eerst de maand om door te swipen, daarna het jaaroverzicht en de legenda; vanaf 768 pixels zet de CSS het overzicht weer bovenaan.
  const el = h('div', { class: `kal${gezien ? '' : ' swipe-nieuw'}` },
    strook,
    alleenLezen ? null : h('p', { class: 'hint' }, 'Tik op een weekend om te wisselen: leeg, ja, misschien, nee. Met het toetsenbord werkt spatie of enter.'),
    h('div', { class: 'solid panel kal-samen' }, kop, teller, strip, melding),
    legenda);
  ververs();
  strip.setAttribute('aria-label', 'Jaaroverzicht van je weekenden');
  markeer();
  meld();

  // AAN-92, KAL-11: bij het openen schuift het blad 48 px naar links, 16 px naar rechts en terug in ongeveer 1,1 s (CSS, --ww-duw-* en --ui-ease-uit); daarna opnieuw na elke 5 seconden zonder aanraking,
  // toets of scroll, zolang de maand in beeld is. Het stopt bij de eerste wissel van maand; die zet de vlag.
  // Met minder beweging beweegt er niets en staat er een tekst tot de eerste wissel.
  let stilTimer = 0;
  const ACTIVITEIT = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'];
  function stopStil() {
    clearTimeout(stilTimer);
    ACTIVITEIT.forEach((t) => removeEventListener(t, wachtStil, true));
  }
  function wachtStil() {
    clearTimeout(stilTimer);
    if (!gezien) stilTimer = setTimeout(duw, STIL_MS);
  }
  function beweeg() {
    if (gezien || !mobiel() || rustig()) return;
    const r = strook.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    el.classList.remove('swipe-duw');
    void el.offsetWidth; // de animatie opnieuw starten
    el.classList.add('swipe-duw');
  }
  function duw() {
    if (!el.isConnected || gezien) { stopStil(); return; }
    beweeg();
    wachtStil();
  }
  el.addEventListener('animationend', () => el.classList.remove('swipe-duw'));
  if (!gezien && typeof addEventListener === 'function') {
    ACTIVITEIT.forEach((t) => addEventListener(t, wachtStil, { capture: true, passive: true }));
    wachtStil();
    setTimeout(beweeg, 500);
  }
  klaar = true;
  return el;
}
