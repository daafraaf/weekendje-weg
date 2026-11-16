// Schermfoto's (DEV-5): `npm run schermen` start de demoserver, logt in via de kiezer en maakt van elk scherm uit het menu
// en de beheerschermen een foto per stap waar het scherm iets laat zien, op 390x844 en 1280x800, licht en donker.
// Uitvoer in schermen/ (niet in git) met een index.html die de foto's per scherm naast elkaar zet.
// Gericht: `npm run schermen -- --stap=afrekenen --scherm=afrekening` en `--geen-bouw` als dist/demo al klopt;
// `--groot` gebruikt de grote demo (AFW-16).
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { build } from './build.mjs';
import { startDemo } from './demo.mjs';
import { STAPPEN, STAPNAMEN } from '../src/shared/stappen.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const UIT = path.join(root, 'schermen');
const ALLE = STAPPEN;
const VANAF = (s) => STAPPEN.slice(STAPPEN.indexOf(s));
const VOORBEREID = ['voorbereiding', 'weekend'];
const GELD = ['afrekenen', 'afgerond'];

// Per scherm de rol, de route en de stappen waarin het iets laat zien.
export const SCHERMEN = [
  { naam: 'start', rol: 'deelnemer', route: 'start', stappen: ALLE },
  { naam: 'formulier', rol: 'deelnemer', route: 'formulier', stappen: ['invullen', 'overzicht'] },
  { naam: 'voortgang', rol: 'deelnemer', route: 'voortgang', stappen: ['invullen', 'overzicht'] },
  { naam: 'overzicht', rol: 'deelnemer', route: 'overzicht', stappen: ['overzicht', 'accommodatie'] },
  { naam: 'accommodaties', rol: 'deelnemer', route: 'accommodaties', stappen: ['accommodatie', 'voorbereiding'] },
  { naam: 'meenemen', rol: 'deelnemer', route: 'meenemen', stappen: VOORBEREID },
  { naam: 'boodschappen', rol: 'deelnemer', route: 'boodschappen', stappen: VOORBEREID },
  { naam: 'kookbeurten', rol: 'deelnemer', route: 'kookbeurten', stappen: VOORBEREID },
  { naam: 'programma', rol: 'deelnemer', route: 'programma', stappen: VOORBEREID },
  { naam: 'kamers', rol: 'deelnemer', route: 'kamers', stappen: VOORBEREID },
  { naam: 'carpool', rol: 'deelnemer', route: 'carpool', stappen: VOORBEREID },
  { naam: 'posten', rol: 'deelnemer', route: 'posten', stappen: GELD },
  { naam: 'afrekening', rol: 'deelnemer', route: 'afrekening', stappen: GELD },
  { naam: 'archief', rol: 'deelnemer', route: 'archief', stappen: ['afgerond'] },
  { naam: 'uitleg', rol: 'deelnemer', route: 'uitleg', stappen: ['invullen'] },
  { naam: 'beheer-start', rol: 'beheer', route: 'start', stappen: ALLE },
  { naam: 'beheren', rol: 'beheer', route: 'beheren', stappen: ['invullen'] },
  { naam: 'leden', rol: 'beheer', route: 'leden', stappen: ['invullen'] },
  { naam: 'editie-nieuw', rol: 'beheer', route: 'editie-nieuw', stappen: ['afgerond'] },
  { naam: 'uitnodigen', rol: 'beheer', route: 'uitnodigen', stappen: ['invullen'] },
  { naam: 'lijsten-beheer', rol: 'beheer', route: 'lijsten-beheer', stappen: ['invullen'] },
  { naam: 'vragen-beheer', rol: 'beheer', route: 'vragen-beheer', stappen: ['invullen'] },
  { naam: 'stappen', rol: 'beheer', route: 'stappen', stappen: ALLE },
  { naam: 'accommodatie-beheer', rol: 'beheer', route: 'accommodatie-beheer', stappen: VANAF('accommodatie') },
  { naam: 'beheer-afrekening', rol: 'beheer', route: 'afrekening', stappen: GELD },
];
export const FORMATEN = [
  { naam: '390', viewport: { width: 390, height: 844 } },
  { naam: '1280', viewport: { width: 1280, height: 800 } },
];
export const KLEUREN = ['licht', 'donker'];
const PERSOON = { deelnemer: 'Bas', beheer: 'Anne (organisator)' };

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// De overzichtspagina: per scherm en stap de vier foto's naast elkaar.
export function indexHtml(fotos) {
  const groepen = new Map();
  for (const f of fotos) {
    const sleutel = `${f.scherm}|${f.stap}`;
    if (!groepen.has(sleutel)) groepen.set(sleutel, []);
    groepen.get(sleutel).push(f);
  }
  const foto = (f) => `<figure><a href="${esc(f.bestand)}"><img loading="lazy" src="${esc(f.bestand)}" alt="${esc(`${f.scherm}, ${f.formaat}, ${f.kleur}`)}"></a><figcaption>${esc(f.formaat)} ${esc(f.kleur)}</figcaption></figure>`;
  const blokken = [...groepen.values()].map((lijst) => `<section><h2>${esc(lijst[0].scherm)} <small>stap ${esc(STAPNAMEN[lijst[0].stap])}</small></h2><div class="rij">${lijst.map(foto).join('')}</div></section>`).join('\n');
  const stijl = 'body{font:14px system-ui;margin:16px;background:#eee}h2{margin:24px 0 8px}small{font-weight:400;color:#555}.rij{display:flex;gap:12px;align-items:flex-start;overflow-x:auto}figure{margin:0}img{max-height:520px;width:auto;border:1px solid #bbb;background:#fff}figcaption{text-align:center}';
  return `<!doctype html><html lang="nl"><meta charset="utf-8"><title>Schermen</title><style>${stijl}</style><h1>Schermen (${fotos.length} foto's)</h1>\n${blokken}\n</html>\n`;
}

async function hoofd() {
  const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
  const stapFilter = arg('stap');
  const schermFilter = arg('scherm');
  if (stapFilter && !STAPPEN.includes(stapFilter)) throw new Error(`onbekende stap ${stapFilter}`);
  if (!process.argv.includes('--geen-bouw')) await build();
  await rm(UIT, { recursive: true, force: true });
  await mkdir(UIT, { recursive: true });
  const demo = await startDemo({ port: 0, groot: process.argv.includes('--groot') }); // AFW-16
  const browser = await chromium.launch();
  const fotos = [];
  try {
    for (const stap of STAPPEN.filter((s) => !stapFilter || s === stapFilter)) {
      const doel = SCHERMEN.filter((s) => s.stappen.includes(stap) && (!schermFilter || s.naam === schermFilter));
      if (!doel.length) continue;
      await fetch(`${demo.url}/demo/zet`, { method: 'POST', body: JSON.stringify({ stap }) });
      for (const rol of ['deelnemer', 'beheer']) {
        const schermen = doel.filter((s) => s.rol === rol);
        if (!schermen.length) continue;
        for (const formaat of FORMATEN) {
          for (const kleur of KLEUREN) {
            const context = await browser.newContext({ viewport: formaat.viewport, colorScheme: kleur === 'donker' ? 'dark' : 'light', serviceWorkers: 'block' });
            await context.addInitScript(() => { localStorage.setItem('ww-rondleiding', '1'); localStorage.setItem('ww-route-gezien', '1'); });
            const page = await context.newPage();
            await page.goto(`${demo.url}/#/demo`);
            await page.getByRole('button', { name: PERSOON[rol], exact: true }).click();
            await page.waitForFunction(() => location.hash === '#/start');
            for (const s of schermen) {
              await page.goto(`${demo.url}/#/${s.route}`);
              await page.waitForLoadState('networkidle');
              await page.waitForTimeout(300);
              const bestand = `${stap}/${s.naam}-${formaat.naam}-${kleur}.png`;
              await mkdir(path.join(UIT, stap), { recursive: true });
              await page.screenshot({ path: path.join(UIT, bestand), fullPage: true });
              fotos.push({ scherm: s.naam, stap, formaat: formaat.naam, kleur, bestand });
            }
            await context.close();
          }
        }
      }
    }
  } finally {
    await browser.close();
    demo.server.close();
  }
  await writeFile(path.join(UIT, 'index.html'), indexHtml(fotos));
  console.log(`${fotos.length} schermfoto's in schermen/index.html`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await hoofd();
