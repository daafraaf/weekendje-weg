// Bewaakt de harde bronregels (NFR-3). Gebruik: node scripts/check-bronregels.mjs [wortel]
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { CSP_WEB } from './build.mjs';

// AAN-37: de navigatielijst met vaste externe links is dit ene bestand in src/web.
export const NAVIGATIELIJST = 'src/web/navigatie.js';

// DEV-2: de kiezer van de testmodus haalt /demo/personen op bij de eigen origin; dit bestand zit nooit in dist/web (DEV-4).
export const DEMOBESTAND = 'src/web/screens/demo.js';

const CODE_EXT = new Set(['.js', '.mjs', '.html', '.css']);
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', 'test-results', 'playwright-report']);
const SECRET_SKIP = new Set(['test/unit/bronregels.test.mjs']);

const GEHEIMEN = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /\bghp_[A-Za-z0-9]{30,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b(secret|password|passwd|token|api[_-]?key)\w*\s*[:=]\s*['"][^'"\s]{8,}['"]/i,
];

async function* walk(dir, root) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(full, root);
    else if (CODE_EXT.has(path.extname(e.name)) || e.name.endsWith('.json')) {
      yield { full, rel: path.relative(root, full).split(path.sep).join('/') };
    }
  }
}

function isLiteralZonderVariabelen(rhs) {
  const m = rhs.trim().match(/^(['"`])((?:\\.|(?!\1).)*)\1\s*;?\s*(\/\/.*)?$/);
  return Boolean(m) && !(m[1] === '`' && m[2].includes('${'));
}

function controleerCode(rel, regels, out) {
  const web = rel.startsWith('src/web/');
  regels.forEach((tekst, i) => {
    const meld = (regel) => out.push({ file: rel, line: i + 1, regel, tekst: tekst.trim() });

    const inner = tekst.match(/\.(innerHTML|outerHTML)\s*\+?=(?!=)\s*(.*)$/);
    if (inner && !isLiteralZonderVariabelen(inner[2])) meld('innerHTML met variabele inhoud');
    if (/\binsertAdjacentHTML\s*\(|\bdocument\.write(ln)?\s*\(/.test(tekst)) meld('ruwe HTML-invoer');
    if (/\beval\s*\(/.test(tekst)) meld('eval');
    if (/\bnew\s+Function\b/.test(tekst)) meld('new Function');
    if (/<script\b[^>]*\bsrc\s*=\s*["']?\s*(https?:)?\/\//i.test(tekst)) meld('externe script-src');
    // NFR-4: de CSP staat geen inline stijl toe; een style-attribuut doet niets. Gebruik een klasse of el.style (CSSOM).
    if (web && (/\bstyle\s*:\s*['"`]/.test(tekst) || /setAttribute\(\s*['"]style['"]/.test(tekst) || /<[a-z][^>]*\sstyle\s*=/i.test(tekst))) meld('style-attribuut (CSP)');

    for (const m of tekst.matchAll(/\bfetch\s*\(\s*(['"`])([^'"`]*)\1/g)) {
      if (rel !== DEMOBESTAND && !m[2].startsWith('https://script.google.com/')) meld('fetch buiten script.google.com');
    }
    if (web && /\b(XMLHttpRequest|sendBeacon|WebSocket|EventSource)\b/.test(tekst)) meld('netwerk buiten fetch');
    if (web && rel !== NAVIGATIELIJST && /\b(wa\.me|maps\.google\.com)\b/.test(tekst)) meld('vaste link buiten de navigatielijst');
  });
}

// AFW-1, AFW-4: beweging alleen via de tokens van beweging.css. In elke stijl geen `transition: all` en geen 100vh zonder
// 100dvh erna; in app.css geen losse duur, kromme of easing-woord, behalve de spinner (lader-draai).
export const BEWEGING_BESTAND = 'src/web/css/app.css';
export function controleerCss(rel, bron, out) {
  const zonderCommentaar = bron.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  zonderCommentaar.split(/\r?\n/).forEach((tekst, i) => {
    const meld = (regel) => out.push({ file: rel, line: i + 1, regel, tekst: tekst.trim().slice(0, 80) });
    if (/\btransition(-property)?\s*:\s*all\b/.test(tekst)) meld('transition: all');
    const vh = tekst.search(/\b100vh\b/);
    if (vh >= 0 && !/\b100dvh\b/.test(tekst.slice(vh))) meld('100vh zonder 100dvh erna');
    if (rel !== BEWEGING_BESTAND || /\blader-draai\b/.test(tekst)) return;
    if (/(?<![\w.-])\d*\.?\d+m?s\b/.test(tekst)) meld('losse duur buiten de tokens');
    const kaal = tekst.replace(/var\([^)]*\)/g, '');
    if (/\bcubic-bezier\s*\(|\blinear\s*\(/.test(kaal)) meld('losse kromme buiten de tokens');
    else if (/\b(transition|animation)/.test(kaal) && /\b(ease(-in-out|-in|-out)?|linear)\b(?!-)/.test(kaal)) meld('losse kromme buiten de tokens');
  });
}

export async function checkBronregels(root) {
  const out = [];
  for (const top of ['src', 'scripts', 'test', 'data']) {
    for await (const { full, rel } of walk(path.join(root, top), root)) {
      const bron = await readFile(full, 'utf8');
      const regels = bron.split(/\r?\n/);
      if (rel.startsWith('src/') && rel.endsWith('.css')) controleerCss(rel, bron, out);
      if (rel.startsWith('src/') && !rel.endsWith('.json')) controleerCode(rel, regels, out);
      if (SECRET_SKIP.has(rel)) continue;
      regels.forEach((tekst, i) => {
        if (GEHEIMEN.some((re) => re.test(tekst))) out.push({ file: rel, line: i + 1, regel: 'geheimen-achtige string', tekst: tekst.trim().slice(0, 60) });
      });
    }
  }
  return out;
}

// DEV-4: de gebouwde dist/web bevat geen democode en houdt de CSP van NFR-4; Pages uploadt alleen dist/web.
export async function checkDist(root) {
  const out = [];
  const meld = (file, regel) => out.push({ file, line: 0, regel, tekst: '' });
  const app = await readFile(path.join(root, 'dist/web/app.js'), 'utf8');
  if (/Testmodus|\/demo\b|\bDEMO\b/.test(app)) meld('dist/web/app.js', 'democode in dist/web');
  const html = await readFile(path.join(root, 'dist/web/index.html'), 'utf8');
  if (!html.includes(`content="${CSP_WEB}"`)) meld('dist/web/index.html', 'CSP wijkt af van NFR-4');
  for (const f of ['css/demo.css', 'sw.js']) {
    const tekst = await readFile(path.join(root, 'dist/web', f), 'utf8').catch(() => '');
    if (/Testmodus|testbalk/.test(tekst)) meld(`dist/web/${f}`, 'democode in dist/web');
  }
  const pages = await readFile(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  if (/dist\/demo/.test(pages) || !/path:\s*dist\/web\s*$/m.test(pages)) meld('.github/workflows/pages.yml', 'Pages uploadt iets anders dan dist/web');
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  const fouten = process.argv.includes('--dist') ? await checkDist(root) : await checkBronregels(root);
  for (const f of fouten) console.error(`${f.file}:${f.line}  ${f.regel}  ${f.tekst}`);
  if (fouten.length) { console.error(`bronregels: ${fouten.length} overtreding(en)`); process.exit(1); }
  console.log(process.argv.includes('--dist') ? 'bronregels (dist): groen' : 'bronregels: groen');
}
