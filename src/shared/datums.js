// Datumhulp op ISO-datums (JJJJ-MM-DD), zonder tijdzones: alles rekent in UTC (spec §7.3).
import { datumPlus, MAANDNAMEN } from './editie.js';

export { datumPlus, MAANDNAMEN };
export const WEEKDAGEN = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
export const WEEKDAGNAMEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const MAANDEN_KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

export const maakIso = (jaar, maand, dag) => new Date(Date.UTC(jaar, maand - 1, dag)).toISOString().slice(0, 10);
export const jaarVan = (iso) => +iso.slice(0, 4);
export const maandVan = (iso) => +iso.slice(5, 7);
export const dagVan = (iso) => +iso.slice(8, 10);
export const dagenTussen = (van, tot) => Math.round((utc(tot) - utc(van)) / 86400000);

// 0 = maandag tot 6 = zondag.
export function weekdag(iso) {
  return (new Date(utc(iso)).getUTCDay() + 6) % 7;
}

export function dagenInMaand(jaar, maand) {
  return new Date(Date.UTC(jaar, maand, 0)).getUTCDate();
}

// '2027-04-27' wordt '27 apr'.
export function datumKort(iso) {
  return `${dagVan(iso)} ${MAANDEN_KORT[maandVan(iso) - 1]}`;
}

// '2027-04-27' wordt 'dinsdag 27 april'.
export function datumLang(iso) {
  return `${WEEKDAGNAMEN[weekdag(iso)]} ${dagVan(iso)} ${MAANDNAMEN[maandVan(iso) - 1]}`;
}

// Alle vrijdagen van `van` tot en met `tot` (spec §7.3.1: een weekend is een vrijdag).
export function vrijdagen(van, tot) {
  const lijst = [];
  let d = datumPlus(van, (4 - weekdag(van) + 7) % 7);
  while (d <= tot) {
    lijst.push(d);
    d = datumPlus(d, 7);
  }
  return lijst;
}

// De maanden ("JJJJ-MM") met minstens één vrijdag in de periode, in volgorde.
export function maandenVan(van, tot) {
  if (!van || !tot) return [];
  return [...new Set(vrijdagen(van, tot).map((d) => d.slice(0, 7)))];
}

const MAAND_SLEUTEL = /^\d{4}-(0[1-9]|1[0-2])$/;

// De invulbare maanden van een editie; leeg of ontbrekend betekent alle maanden van de periode.
export function invulmaandenVan(editie) {
  const alle = maandenVan(editie.periodeVan, editie.periodeTot);
  const eigen = Array.isArray(editie.invulmaanden) ? editie.invulmaanden : [];
  return eigen.length ? alle.filter((m) => eigen.includes(m)) : alle;
}

// AAN-105: de weekenden (vrijdagen) die deelnemers invullen. Een vrijdag telt bij zijn eigen maand. Antwoorden,
// overzicht, top, heatmap en weekend vastleggen gebruiken alleen deze lijst, nooit vrijdagen() van de periode los.
export function invulVrijdagen(editie) {
  if (!editie || !editie.periodeVan || !editie.periodeTot) return [];
  const maanden = new Set(invulmaandenVan(editie));
  return vrijdagen(editie.periodeVan, editie.periodeTot).filter((d) => maanden.has(d.slice(0, 7)));
}

// Alleen de antwoorden in de invulbare maanden; de rest blijft in de Sheet maar telt nergens (EDI-14).
export function binnenInvul(beschikbaarheid, editie) {
  const geldig = new Set(invulVrijdagen(editie));
  return Object.fromEntries(Object.entries(beschikbaarheid || {}).filter(([d]) => geldig.has(d)));
}

// EDI-13, EDI-14: minstens één invulbare maand binnen de periode; een voorkeursmaand ligt in een invulbare maand.
// Geeft de fouttekst of ''.
export function maandenFout(periode, invulmaanden, voorkeursmaanden = []) {
  const alle = maandenVan(periode.periodeVan, periode.periodeTot);
  if (!invulmaanden.length) return 'Kies minstens één maand om in te vullen.';
  if (invulmaanden.some((m) => !MAAND_SLEUTEL.test(m) || !alle.includes(m))) return 'Een gekozen maand ligt buiten de periode.';
  const nummers = new Set(invulmaanden.map((m) => +m.slice(5, 7)));
  if (voorkeursmaanden.some((n) => !nummers.has(n))) return 'Een voorkeursmaand moet ook een maand zijn om in te vullen.';
  return '';
}

// AAN-15: het venster van een editie is standaard het kalenderjaar.
export function standaardPeriode(jaar) {
  return { periodeVan: `${jaar}-01-01`, periodeTot: `${jaar}-12-31` };
}
