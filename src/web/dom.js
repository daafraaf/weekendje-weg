// Kleine DOM-hulp: elementen bouwen met textContent, nooit met HTML-tekst (NFR-3).
const SVG = 'http://www.w3.org/2000/svg';

export function h(tag, attrs = {}, ...kinderen) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  if (tag === 'input' || tag === 'textarea') veldStandaard(el, attrs);
  el.append(...kinderen.flat().filter((k) => k != null && k !== false));
  return el;
}

// AFW-13: elk tekstveld zegt wat erin hoort. Zonder eigen keuze geldt autocomplete="off" (vrije tekst) en krijgt een
// getalveld inputmode="numeric"; datum, tijd, keuzevakjes en schuiven hebben hun eigen toetsenbord of kiezer.
const ZONDER_STANDAARD = new Set(['checkbox', 'radio', 'range', 'hidden', 'button', 'submit', 'file']);
function veldStandaard(el, attrs) {
  const type = (attrs.type || 'text').toLowerCase();
  if (ZONDER_STANDAARD.has(type)) return;
  if (!('autocomplete' in attrs)) el.setAttribute('autocomplete', 'off');
  if (type === 'number' && !('inputmode' in attrs)) el.setAttribute('inputmode', 'numeric');
}

// AFW-12: een veld met een zichtbaar label; in een dichte rij een klein label boven het veld (t-small). De aria-label van
// het veld blijft, zodat een lijst met herhaalde velden per rij een eigen naam houdt voor de schermlezer.
export function metLabel(tekst, veld) {
  return h('label', { class: 'veld-label' }, h('span', { class: 't-small t-sec' }, tekst), veld);
}

// BV-02, STA-9: replaceChildren zet null, undefined en false om in tekst; vervang laat ze weg, net als h().
export function vervang(el, ...kinderen) {
  el.replaceChildren(...kinderen.flat().filter((k) => k != null && k !== false));
  return el;
}

// AFW-6: de fout van één veld, onder het veld. Met tekst krijgt het veld aria-invalid en aria-describedby naar de fouttekst;
// zonder tekst gaat beide weg. `controle(waarde)` geeft de fout van een waarde ('' als hij klopt): zolang de fout staat,
// controleert het veld tijdens typen en verdwijnt de fout zodra de waarde klopt. `na` is het element waarachter de fout
// komt (standaard het veld zelf, bijvoorbeeld de rij waar het veld in staat).
const foutVan = new WeakMap();
let foutTeller = 0;
export function veldFout(veld, tekst = '', { controle = null, na = null } = {}) {
  let f = foutVan.get(veld);
  if (!f) {
    if (!veld.id) veld.id = `veld-${++foutTeller}`;
    const p = h('p', { id: `${veld.id}-fout` });
    f = { el: h('div', { class: 'veld-fout' }, h('span', {}, p)), p, controle };
    foutVan.set(veld, f);
    veld.addEventListener('input', () => { if (f.controle && veld.getAttribute('aria-invalid') === 'true') veldFout(veld, f.controle(veld.value)); });
  }
  if (controle) f.controle = controle;
  // Staat het veld in zijn label, dan komt de fout na het label, zodat hij niet in de naam van het veld meetelt.
  if (!f.el.parentNode) (na || (veld.parentElement && veld.parentElement.tagName === 'LABEL' ? veld.parentElement : veld)).after(f.el);
  const anders = (veld.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== f.p.id);
  f.p.textContent = tekst || '';
  if (tekst) {
    veld.setAttribute('aria-invalid', 'true');
    veld.setAttribute('aria-describedby', [...anders, f.p.id].join(' '));
    void f.el.offsetHeight; // eerst dicht tekenen, dan klapt hij open (grid-template-rows)
    f.el.setAttribute('data-open', '');
  } else {
    veld.removeAttribute('aria-invalid');
    if (anders.length) veld.setAttribute('aria-describedby', anders.join(' ')); else veld.removeAttribute('aria-describedby');
    f.el.removeAttribute('data-open');
  }
  return Boolean(tekst);
}

// Controle voor een verplicht veld: de fouttekst als de waarde leeg is, anders ''.
export const verplicht = (tekst) => (waarde) => (String(waarde ?? '').trim() ? '' : tekst);

// AFW-6: opslaan met fouten zet de focus op het eerste foute veld binnen `wortel`.
export function focusEersteFout(wortel) {
  const veld = wortel.querySelector('[aria-invalid="true"]');
  if (veld) veld.focus();
  return Boolean(veld);
}

// Pictogram uit een vast pad (alleen letterlijke paden uit de code, geen gebruikerstekst).
export function icoon(pad, maat = 20) {
  const svg = document.createElementNS(SVG, 'svg');
  const attrs = { width: maat, height: maat, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, String(v));
  for (const d of [].concat(pad)) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}
