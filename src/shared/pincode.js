// Regels voor een pincode die de deelnemer zelf kiest (spec §7.1.3, TOE-17, TOE-18). Puur; het script en het pinscherm
// gebruiken dezelfde controle, het script beslist.

export const PIN_LENGTE = 6;
export const MELDING_ZWAK = 'Kies een minder voorspelbare pincode, zonder zes gelijke cijfers, een reeks of een herhaling.';

// AAN-97: geweigerd zijn zes gelijke cijfers, een oplopende of aflopende reeks (ook over 9 naar 0, zoals 890123)
// en een herhaald paar of trio (121212, 123123).
export function zwakkePincode(pin) {
  const s = String(pin);
  if (!/^[0-9]{6}$/.test(s)) return true;
  const c = [...s].map(Number);
  const stappen = c.slice(1).map((x, i) => (x - c[i] + 10) % 10);
  if (stappen.every((x) => x === 0) || stappen.every((x) => x === 1) || stappen.every((x) => x === 9)) return true;
  if (s === s.slice(0, 2).repeat(3) || s === s.slice(0, 3).repeat(2)) return true;
  return false;
}
