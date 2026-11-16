// Afwerking volgens de UI-library, basis (fase 39): bronregel voor beweging, tokens en tabtitel (AFW-1, AFW-4, AFW-5, AAN-101).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { controleerCss, BEWEGING_BESTAND } from '../../scripts/check-bronregels.mjs';
import { tabTitel } from '../../src/shared/start.js';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lees = (rel) => readFile(path.join(repo, rel), 'utf8');
const regels = (rel, css) => { const out = []; controleerCss(rel, css, out); return out.map((o) => o.regel); };

test('AFW-1 AFW-4: de bronregel weigert transition: all, 100vh zonder dvh en losse duur of kromme in app.css', () => {
  assert.deepEqual(regels(BEWEGING_BESTAND, '.a { transition: all .2s; }'), ['transition: all', 'losse duur buiten de tokens']);
  assert.deepEqual(regels('src/web/css/ander.css', '.a { transition: all var(--ui-dur-1); }'), ['transition: all']);
  assert.deepEqual(regels(BEWEGING_BESTAND, 'body { min-height: 100vh; }'), ['100vh zonder 100dvh erna']);
  assert.deepEqual(regels(BEWEGING_BESTAND, 'body { min-height: 100vh; min-height: 100dvh; }'), []);
  assert.deepEqual(regels(BEWEGING_BESTAND, '.a { transition: opacity 150ms; }'), ['losse duur buiten de tokens']);
  assert.deepEqual(regels(BEWEGING_BESTAND, '.a { animation: x var(--d) cubic-bezier(.3, .7, .4, 1); }'), ['losse kromme buiten de tokens']);
  assert.deepEqual(regels(BEWEGING_BESTAND, '.a { transition: color var(--ui-dur-2) ease-in-out; }'), ['losse kromme buiten de tokens']);
  assert.deepEqual(regels(BEWEGING_BESTAND, '.a { transition: transform var(--ui-dur-1) var(--ui-ease-uit); background: linear-gradient(red, blue); }'), []);
  // De spinner mag zijn eigen duur houden; commentaar telt niet mee.
  assert.deepEqual(regels(BEWEGING_BESTAND, '.lader-draai { animation: lader-draai .8s linear infinite; } /* 1.1s ease */'), []);
  // In beweging.css mogen duur en krommen staan: daar staan de tokens.
  assert.deepEqual(regels('src/web/css/beweging.css', ':root { --ui-dur-1: 100ms; --e: cubic-bezier(0.2, 0.8, 0.2, 1); }'), []);
});

test('AFW-1 AFW-4: app.css, tokens.css en beweging.css houden zich aan de bronregel', async () => {
  for (const rel of [BEWEGING_BESTAND, 'src/web/css/tokens.css', 'src/web/css/beweging.css']) {
    assert.deepEqual(regels(rel, await lees(rel)), [], rel);
  }
});

test('AAN-101: beweging.css neemt alleen beweging en reactie van de library over, geen ruimte, tekst, radius, schaduw of z-index', async () => {
  const css = await lees('src/web/css/beweging.css');
  const library = await lees('docs/ui/tokens.css');
  const namen = [...css.matchAll(/(--ui-[\w-]+)\s*:/g)].map((m) => m[1]);
  for (const naam of ['--ui-dur-1', '--ui-dur-2', '--ui-dur-3', '--ui-ease-uit', '--ui-ease-weg', '--ui-druk-schaal', '--ui-laag-hover', '--ui-laag-druk', '--ui-uit-dekking', '--ui-focus-dikte', '--ui-focus-afstand']) {
    assert.ok(namen.includes(naam), naam);
    // Dezelfde waarde als in de library.
    const waarde = (bron) => (bron.match(new RegExp(`${naam}:\\s*([^;]+);`)) || [])[1];
    assert.equal(waarde(css), waarde(library), naam);
  }
  assert.ok(!namen.some((n) => /^--ui-(ruimte|tekst|regel|radius|schaduw|z-|rij|doel|melding|stagger|rijs)/.test(n)), namen.join(' '));
  // Minder beweging: drukschaal 1 en geen duur van nul voor vervagen.
  const minder = css.slice(css.indexOf('prefers-reduced-motion'));
  assert.match(minder, /--ui-druk-schaal:\s*1;/);
  assert.match(minder, /--ui-dur-2:\s*120ms;/);
  // De app laadt beweging.css tussen tokens.css en app.css, en de service worker cachet hem.
  const html = await lees('src/web/index.html');
  assert.ok(html.indexOf('css/tokens.css') < html.indexOf('css/beweging.css') && html.indexOf('css/beweging.css') < html.indexOf('css/app.css'));
  assert.match(await lees('src/web/sw.js'), /'css\/beweging\.css'/);
  // Niets zet beweging nog helemaal uit.
  for (const rel of ['src/web/css/app.css', 'src/web/css/tokens.css']) assert.doesNotMatch(await lees(rel), /transition:\s*none\s*!important/, rel);
});

test('AFW-5: de tabtitel is Schermnaam · Editietitel · Weekendje weg, met de namen uit het menu', () => {
  assert.equal(tabTitel('start', 'Start', 'Weekendje weg 2027'), 'Start · Weekendje weg 2027 · Weekendje weg');
  assert.equal(tabTitel('overzicht', 'Weekendje prikker', 'Weekendje weg 2027'), 'Weekendje prikker · Weekendje weg 2027 · Weekendje weg');
  assert.equal(tabTitel('meenemen', 'Meenemen', ''), 'Meenemen · Weekendje weg');
  assert.equal(tabTitel('leden', 'Leden', 'Weekendje weg 2027'), 'Leden · Weekendje weg 2027 · Weekendje weg');
  assert.equal(tabTitel('posten', 'Wie betaalt wat', ''), 'Wie betaalt wat · Weekendje weg');
});
