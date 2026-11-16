// Stap zetten en de deadline verlengen (spec §7.2, EDI-7, EDI-10). De verwachte data per stap zijn vervallen (DDL-1); de kolom stapData blijft ongebruikt.
import { ApiFout } from '../fouten.js';
import { v } from '../validatie.js';
import { STAPPEN, stapMogelijk } from '../../shared/stappen.js';
import { deelvormVan } from '../../shared/accommodatie.js';
import { maandenFout, invulmaandenVan } from '../../shared/datums.js';

// Velden van `editieBijwerken` die bij de stappen horen; de rest staat in vragen.js.
export const stapVelden = {
  deadline: v.optioneel(v.isoTijd()),
};

// EDI-13: een invulbare maand is "JJJJ-MM"; de lijst en de voorkeursmaanden controleert maandenFout.
export const invulmaandenSchema = v.lijst(v.tekst({ min: 7, max: 7, patroon: /^\d{4}-(0[1-9]|1[0-2])$/ }), { max: 36 });
export const voorkeurSchema = v.lijst(v.getal({ min: 1, max: 12 }), { max: 12 });

// Wat de stappenschermen van een editie nodig hebben.
export const editieStappen = (e) => ({ id: e.id, titel: e.titel, jaar: e.jaar, stap: e.stap, deadline: e.deadline, versie: e.versie });

// EDI-10, AAN-57, DDL-1: verlengen kan alleen in de stap Invullen en alleen naar een latere deadline.
export function stapWijzigingen(editie, data) {
  const uit = {};
  if (data.deadline !== undefined) {
    if (editie.stap !== 'invullen') throw new ApiFout('gesloten', 'De deadline kan alleen verlengd worden zolang de stap Invullen is.');
    if (!(Date.parse(data.deadline) > Date.parse(editie.deadline || 0))) throw new ApiFout('ongeldig', 'Kies een latere deadline dan de huidige.');
    uit.deadline = data.deadline;
  }
  return uit;
}

// EDI-7: één stap vooruit of terug volgens §7.2.2. De voorkant toont daarna de WhatsApp-tekst van de nieuwe stap.
export const stapZetten = {
  schema: v.object({ stap: v.keuze(STAPPEN) }),
  uitvoeren({ store, editie, data }) {
    if (!stapMogelijk(editie.stap, data.stap)) {
      throw new ApiFout('ongeldig', data.stap === 'invullen' ? 'Terug naar Invullen kan niet meer vanaf Accommodatie.' : 'Je zet de stap één stap vooruit of één stap terug.');
    }
    const rij = store.werkBij('Edities', editie.id, { stap: data.stap }, editie.versie);
    return { editie: { ...editieStappen(rij), deelvorm: deelvormVan(rij.deelvorm) } }; // ACC-9: de WhatsApp-tekst hangt ervan af
  },
};

// EDI-14: de organisator wijzigt de invulbare maanden en de voorkeursmaanden tot en met Weekendje prikker en zolang
// er geen weekend vastligt. Antwoorden blijven staan; wat buiten de maanden valt, telt niet (shared/datums.js).
export const invulmaandenZetten = {
  schema: v.object({ invulmaanden: invulmaandenSchema, voorkeursmaanden: voorkeurSchema }),
  uitvoeren({ store, editie, data }) {
    if (!['invullen', 'overzicht'].includes(editie.stap) || editie.vastgelegdWeekend) {
      throw new ApiFout('gesloten', 'De maanden liggen vast zodra het weekend is gekozen.');
    }
    const invulmaanden = [...new Set(data.invulmaanden)].sort();
    const voorkeursmaanden = [...new Set(data.voorkeursmaanden)].sort((a, b) => a - b);
    const fout = maandenFout(editie, invulmaanden, voorkeursmaanden);
    if (fout) throw new ApiFout('ongeldig', fout);
    const rij = store.werkBij('Edities', editie.id, { invulmaanden, voorkeursmaanden }, editie.versie);
    return { editie: { ...editieStappen(rij), invulmaanden: invulmaandenVan(rij), voorkeursmaanden: rij.voorkeursmaanden } };
  },
};

export const stappenHandlers = { stapZetten, invulmaandenZetten };
