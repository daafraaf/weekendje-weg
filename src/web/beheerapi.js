// Verbinding met het script voor de beheerschermen: geeft de uitkomst of null en meldt de fout zelf.
import { maakApi } from './api.js';
import { scriptUrl } from './sessie.js';
import { zetEditieInUrl } from './editie-url.js';

// sessie: { scriptId, sessie }. editieId() levert de gekozen editie. bijVerlopen() sluit de beheersessie af.
export function maakBeheerApi({ sessie, editieId = () => '', bijVerlopen, toonMelding, fetchFn }) {
  let zonderEditie = false; // AAN-103: een editie uit de URL die niet bestaat, wordt eenmalig overgeslagen
  const api = maakApi({ basisUrl: scriptUrl(sessie.scriptId), sessie: () => sessie.sessie, editieId: () => (zonderEditie ? '' : editieId()), ...(fetchFn ? { fetchFn } : {}) });
  // bijGesloten (optioneel): een scherm dat nog niet aan de beurt is, toont dat zelf in plaats van de foutmelding.
  return async function anroep(actie, data, schrijft, { bijGesloten } = {}) {
    try {
      return await api.anroep(actie, data, { schrijft });
    } catch (f) {
      // AAN-103: het script weigert een onbekende editie als geen_toegang (een id van de verkeerde vorm als ongeldig); bij het lezen van een scherm vallen we eenmalig terug op de bestaande keuze, zonder melding.
      if ((f.code === 'geen_toegang' || f.code === 'ongeldig') && actie === 'scherm' && editieId() && !zonderEditie) {
        zonderEditie = true;
        try {
          const r = await api.anroep(actie, data, { schrijft });
          zetEditieInUrl('');
          return r;
        } catch { /* de gewone afhandeling hieronder */ } finally { zonderEditie = false; }
      }
      if (f.code === 'verlopen' || f.code === 'geen_toegang') { bijVerlopen(); return null; }
      if (f.code === 'gesloten' && bijGesloten) { bijGesloten(); return null; }
      toonMelding(f.message || 'Er ging iets mis. Probeer het later opnieuw.');
      return null;
    }
  };
}
