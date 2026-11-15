// Bouwt de voorkant naar dist/web en het Apps Script naar dist/gas (spec §3, NFR-20).
import { build as esbuild } from 'esbuild';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { INGANGEN } from '../src/server/gas/ingangen.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// De CSP van NFR-4, letterlijk; de demobouw (DEV-1) wijzigt alleen connect-src.
export const CSP_WEB = "default-src 'self'; connect-src https://script.google.com https://script.googleusercontent.com; img-src 'self' data:; style-src 'self'; script-src 'self'; manifest-src 'self'; worker-src 'self'";
export const CSP_DEMO = CSP_WEB.replace('connect-src https://script.google.com https://script.googleusercontent.com', "connect-src 'self'");

export async function build() {
  await rm(path.join(root, 'dist'), { recursive: true, force: true });
  await buildVoorkant(path.join(root, 'dist', 'web'));
  await buildVoorkant(path.join(root, 'dist', 'demo'), { demo: true }); // DEV-1: nooit in Pages (pages.yml uploadt dist/web)
  await buildGas();
}

// DEV-4: in de gewone bouw is DEMO false en haalt esbuild alle democode eruit. De demobouw (DEV-1) heeft connect-src 'self',
// geen service worker en de stijl van de testbalk.
export async function buildVoorkant(out, { demo = false } = {}) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  let html = await readFile(path.join(root, 'src/web/index.html'), 'utf8');
  if (demo) {
    if (!html.includes(CSP_WEB)) throw new Error('index.html heeft niet de CSP uit NFR-4');
    html = html.replace(CSP_WEB, CSP_DEMO);
  }
  await writeFile(path.join(out, 'index.html'), html);
  for (const f of demo ? ['manifest.webmanifest'] : ['manifest.webmanifest', 'sw.js']) await cp(path.join(root, 'src/web', f), path.join(out, f));
  await cp(path.join(root, 'src/web/css'), path.join(out, 'css'), { recursive: true });
  if (demo) await cp(path.join(root, 'src/demo/demo.css'), path.join(out, 'css', 'demo.css'));
  await cp(path.join(root, 'src/web/icons'), path.join(out, 'icons'), { recursive: true });
  await esbuild({
    entryPoints: [path.join(root, 'src/web/app.js')],
    outfile: path.join(out, 'app.js'),
    bundle: true,
    format: 'esm',
    target: 'es2022',
    legalComments: 'none',
    logLevel: 'warning',
    define: { DEMO: demo ? 'true' : 'false' },
  });
  if (demo) await alleOnderdelenAan(path.join(out, 'app.js'));
}

// DEV-2: de testmodus laat elk scherm zien, dus alle onderdelen van OND-1 staan aan (zoals zetOnderdelen in de e2e-tests).
async function alleOnderdelenAan(bestand) {
  const bron = await readFile(bestand, 'utf8');
  const nieuw = bron.replace(/var ONDERDELEN = {[^}]*};/, 'var ONDERDELEN = { boodschappen: true, kookbeurten: true, programma: true, kamers: true, carpool: true };');
  if (nieuw === bron) throw new Error('ONDERDELEN niet gevonden in de bundel');
  await writeFile(bestand, nieuw);
}

// Apps Script kent geen modules: één IIFE-bestand met globalName WW en top-level stubs per ingang.
export async function buildGas(out = path.join(root, 'dist', 'gas')) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await cp(path.join(root, 'appsscript.json'), path.join(out, 'appsscript.json'));
  await esbuild({
    entryPoints: [path.join(root, 'src/server/gas/main.js')],
    outfile: path.join(out, 'Code.js'),
    bundle: true,
    format: 'iife',
    globalName: 'WW',
    target: 'es2019',
    legalComments: 'none',
    logLevel: 'warning',
    footer: { js: INGANGEN.map((n) => `function ${n}(e){return WW.${n}(e)}`).join('\n') },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await build();
  console.log('build: dist/web, dist/demo en dist/gas klaar');
}
