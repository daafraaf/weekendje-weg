// Testmodus (DEV-1, DEV-3): `npm run demo` bouwt dist/demo en start één server met de app en de nepbackend op dezelfde
// origin, gevuld met de demo uit spec §11. `-- --lan` maakt hem bereikbaar op het wifi-netwerk (AAN-99).
// /demo/personen en /demo/zet bestaan alleen in deze server, buiten het API-contract; het script en src/server/ kennen ze niet.
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';
import { maakStatisch } from './statisch.mjs';
import { maakNepApi } from '../test/mock-backend/server.mjs';
import { maakVolledigeDemo } from '../test/mock-backend/demo.mjs';
import { STAPPEN } from '../src/shared/stappen.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEMO_WACHTWOORD = 'demo-wachtwoord-lang';
const MAX_BODY = 4096;

// Eén demo-omgeving: de nepbackend met de seed van de gekozen stap, of leeg voor de opzetwizard.
// zonderPin: Sanne heeft in editie 2027 nog geen pincode en kiest hem zelf via haar link (TOE-17).
export const KIEST_ZELF = 'Sanne';
// groot: de grote demo van AFW-16 (30 deelnemers, lange namen, 200 items, 150 uitgaven).
function maakOmgeving({ stap = 'invullen', leeg = false, zonderPin = false, groot = false } = {}) {
  const demo = maakVolledigeDemo({ stap, zonderPin: zonderPin ? [KIEST_ZELF] : [], groot });
  const nep = maakNepApi({ seed: leeg ? {} : demo.seed });
  const personen = [];
  if (!leeg) {
    const beheerToken = nep.beheerlink(demo.ledenIds.Anne, DEMO_WACHTWOORD);
    personen.push({ naam: 'Anne', label: 'Anne (organisator)', soort: 'beheer', token: beheerToken, geheim: DEMO_WACHTWOORD });
    for (const naam of demo.namen) if (!(zonderPin && naam === KIEST_ZELF)) personen.push({ naam, label: naam, soort: 'deelnemer', token: demo.tokens[2027][naam], geheim: demo.pin });
    personen.push({ naam: 'Bas', label: 'Bas (editie 2026)', soort: 'deelnemer', token: demo.tokens[2026].Bas, geheim: demo.pin });
    personen.push({ naam: KIEST_ZELF, label: `${KIEST_ZELF}, kiest zelf pincode`, soort: 'kiezen', token: demo.tokens[2027][KIEST_ZELF] });
  }
  return { demo, nep, personen, stap, zonderPin };
}

export function startDemo({ port = 0, host = '127.0.0.1', dir = path.join(root, 'dist', 'demo'), groot = false } = {}) {
  let omgeving = maakOmgeving({ groot });
  const statisch = maakStatisch(dir);
  const json = (res, antwoord) => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(antwoord)); };
  const stand = () => ({ scriptId: omgeving.demo.scriptId, stap: omgeving.stap, personen: omgeving.personen });

  const server = http.createServer((req, res) => {
    const pad = new URL(req.url, 'http://localhost').pathname;
    const isApi = /^\/macros\/s\/[^/]+\/exec$/.test(pad);
    if (req.method === 'GET' && pad === '/demo/personen') return json(res, stand());
    if (req.method === 'GET' && !isApi) { statisch(req, res); return; }
    if (req.method === 'GET') return json(res, omgeving.nep.api.verwerkGet());
    if (req.method !== 'POST' || !(isApi || pad === '/demo/zet')) { res.writeHead(405); return res.end(); }
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (stuk) => { body += stuk; if (body.length > (isApi ? 256 * 1024 : MAX_BODY)) req.destroy(); });
    req.on('end', () => {
      if (isApi) return json(res, omgeving.nep.api.verwerk(body));
      let keuze = {};
      try { keuze = JSON.parse(body); } catch { /* onbekend: terugzetten */ }
      if (keuze.leeg === true) {
        omgeving = maakOmgeving({ leeg: true, groot });
        return json(res, { scriptId: omgeving.demo.scriptId, code: omgeving.nep.setupcode() });
      }
      omgeving = maakOmgeving({ stap: STAPPEN.includes(keuze.stap) ? keuze.stap : 'invullen', zonderPin: keuze.zonderPin === true, groot });
      json(res, stand());
    });
  });
  return new Promise((resolve) => {
    server.listen(port, host, () => resolve({ server, url: `http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${server.address().port}`, port: server.address().port, zet: (o) => { omgeving = maakOmgeving({ groot, ...o }); }, nep: () => omgeving.nep }));
  });
}

// AAN-99: het netwerkadres van de pc voor de telefoon; geen QR-code.
export function netwerkAdressen() {
  return Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lan = process.argv.includes('--lan');
  const groot = process.argv.includes('--groot'); // AFW-16
  await build();
  const { port } = await startDemo({ port: Number(process.env.DEMO_PORT) || 4180, host: lan ? '0.0.0.0' : '127.0.0.1', groot });
  if (groot) console.log('Grote demo: 30 deelnemers, lange namen, 200 items en 150 uitgaven.');
  console.log(`Testmodus: http://127.0.0.1:${port}/#/demo`);
  if (lan) {
    for (const ip of netwerkAdressen()) console.log(`Op je telefoon (zelfde wifi): http://${ip}:${port}/#/demo`);
    console.log('Let op: iedereen op dit netwerk kan de demo openen. Stop de server (Ctrl+C) als je klaar bent.');
  }
}
