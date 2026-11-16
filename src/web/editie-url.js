// De gekozen editie in de URL (AFW-15, AAN-103): `#/scherm?editie=<id>`. Met history.replaceState, dus zonder nieuwe stap in de
// geschiedenis: terug in de browser gaat naar het vorige scherm en verversen toont dezelfde editie. Een hashwijziging door
// replaceState vuurt geen hashchange af, dus het scherm tekent niet opnieuw. Alleen de editieparameter verandert; id '' haalt hem weg.
export function hashMetEditie(hash, id) {
  const [pad, query = ''] = String(hash || '').split('?');
  const params = new URLSearchParams(query);
  if (id) params.set('editie', id); else params.delete('editie');
  const rest = params.toString();
  return rest ? `${pad}?${rest}` : pad;
}

export function zetEditieInUrl(id, venster = globalThis) {
  const loc = venster.location;
  const nieuw = hashMetEditie(loc.hash || '#/start', id);
  if (nieuw === loc.hash) return;
  venster.history.replaceState(venster.history.state, '', `${loc.pathname}${loc.search}${nieuw}`);
}
