import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildVoorkant } from '../../scripts/build.mjs';
import { checkDist } from '../../scripts/check-bronregels.mjs';
import { startDemo, netwerkAdressen, DEMO_WACHTWOORD } from '../../scripts/demo.mjs';
import { API_VERSIE } from '../../src/server/api.js';

// NFR-4 letterlijk, los van de bouwscripts, zodat een wijziging daar de test laat falen.
const CSP_NFR4 = "default-src 'self'; connect-src https://script.google.com https://script.googleusercontent.com; img-src 'self' data:; style-src 'self'; script-src 'self'; manifest-src 'self'; worker-src 'self'";

async function metBouw(fn) {
  const dir = await mkdtemp(path.join(tmpdir(), 'ww-demo-'));
  try {
    await buildVoorkant(path.join(dir, 'web'));
    await buildVoorkant(path.join(dir, 'demo'), { demo: true });
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('DEV-4: dist/web bevat geen democode en houdt de CSP van NFR-4', async () => {
  await metBouw(async (dir) => {
    const app = await readFile(path.join(dir, 'web/app.js'), 'utf8');
    for (const spoor of ['Testmodus', '/demo/personen', '/demo/zet', 'testbalk', 'inloggenBeheer, wachtwoord: p.geheim']) assert.ok(!app.includes(spoor), `dist/web/app.js bevat ${spoor}`);
    assert.ok(app.includes('https://script.google.com/macros/s/'));
    const html = await readFile(path.join(dir, 'web/index.html'), 'utf8');
    assert.ok(html.includes(`content="${CSP_NFR4}"`));
    await assert.rejects(readFile(path.join(dir, 'web/css/demo.css')));
  });
});

test('DEV-1: dist/demo praat met de eigen origin, heeft geen service worker en een CSP met alleen connect-src gewijzigd', async () => {
  await metBouw(async (dir) => {
    const html = await readFile(path.join(dir, 'demo/index.html'), 'utf8');
    assert.ok(html.includes(`content="${CSP_NFR4.replace('connect-src https://script.google.com https://script.googleusercontent.com', "connect-src 'self'")}"`));
    const app = await readFile(path.join(dir, 'demo/app.js'), 'utf8');
    assert.ok(app.includes('Testmodus') && app.includes('/macros/s/'));
    await assert.rejects(readFile(path.join(dir, 'demo/sw.js')));
    await readFile(path.join(dir, 'demo/css/demo.css'));
  });
});

test('DEV-4: de bronregels voor dist falen op democode, een andere CSP of een Pages-upload van dist/demo', async () => {
  const wortel = await mkdtemp(path.join(tmpdir(), 'ww-dist-'));
  try {
    await mkdir(path.join(wortel, 'dist/web'), { recursive: true });
    await mkdir(path.join(wortel, '.github/workflows'), { recursive: true });
    const schrijf = async (rel, tekst) => writeFile(path.join(wortel, rel), tekst);
    await schrijf('dist/web/app.js', 'var a = 1;');
    await schrijf('dist/web/index.html', `<meta content="${CSP_NFR4}">`);
    await schrijf('.github/workflows/pages.yml', '          path: dist/web\n');
    assert.deepEqual(await checkDist(wortel), []);
    await schrijf('dist/web/app.js', 'var a = "Testmodus";');
    await schrijf('dist/web/index.html', `<meta content="${CSP_NFR4.replace("connect-src https://script.google.com", "connect-src 'self'")}">`);
    await schrijf('.github/workflows/pages.yml', '          path: dist/demo\n');
    assert.deepEqual((await checkDist(wortel)).map((f) => f.regel), ['democode in dist/web', 'CSP wijkt af van NFR-4', 'Pages uploadt iets anders dan dist/web']);
  } finally {
    await rm(wortel, { recursive: true, force: true });
  }
});

async function post(url, body) {
  return (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })).json();
}

test('DEV-1, DEV-2: de demoserver geeft de personen, zet de stap en logt in met de gewone acties', async () => {
  const demo = await startDemo({ port: 0 });
  try {
    const { scriptId, stap, personen } = await (await fetch(`${demo.url}/demo/personen`)).json();
    assert.equal(stap, 'invullen');
    assert.deepEqual(personen.map((p) => p.label), ['Anne (organisator)', 'Anne', 'Bas', 'Daan', 'Eva', 'Joris', 'Sanne', 'Bas (editie 2026)', 'Sanne, kiest zelf pincode']);
    const exec = `${demo.url}/macros/s/${scriptId}/exec`;
    const joris = personen.find((p) => p.naam === 'Joris');
    const zonderStap = await post(exec, { actie: 'inloggenDeelnemer', data: { token: joris.token, pin: joris.geheim }, apiVersie: API_VERSIE });
    assert.equal(zonderStap.ok, true);

    // Afrekening: Joris heeft dan een saldo.
    const af = await (await fetch(`${demo.url}/demo/zet`, { method: 'POST', body: JSON.stringify({ stap: 'afrekenen' }) })).json();
    assert.equal(af.stap, 'afrekenen');
    const j2 = af.personen.find((p) => p.naam === 'Joris');
    const inlog = await post(exec, { actie: 'inloggenDeelnemer', data: { token: j2.token, pin: j2.geheim }, apiVersie: API_VERSIE });
    assert.equal(inlog.ok, true);
    const scherm = await post(exec, { actie: 'scherm', sessie: inlog.data.sessie, data: { naam: 'afrekening' }, apiVersie: API_VERSIE });
    assert.equal(scherm.ok, true);
    assert.ok(scherm.data.saldi.length >= 5);

    // Anne als organisator met de beheerlink en het demowachtwoord.
    const anne = af.personen.find((p) => p.soort === 'beheer');
    assert.equal(anne.geheim, DEMO_WACHTWOORD);
    const beheer = await post(exec, { actie: 'inloggenBeheer', data: { token: anne.token, wachtwoord: anne.geheim }, apiVersie: API_VERSIE });
    assert.equal(beheer.ok, true);

    // Terugzetten: oude sessies zijn weg en de stap is weer Invullen.
    const terug = await (await fetch(`${demo.url}/demo/zet`, { method: 'POST', body: JSON.stringify({ stap: 'invullen' }) })).json();
    assert.equal(terug.stap, 'invullen');
    const oud = await post(exec, { actie: 'scherm', sessie: inlog.data.sessie, data: { naam: 'afrekening' }, apiVersie: API_VERSIE });
    assert.equal(oud.ok, false);
  } finally {
    demo.server.close();
  }
});

test('DEV-2 TOE-17: met zonderPin heeft Sanne in 2027 geen pincode en kiest ze er zelf een; de rest blijft gelijk', async () => {
  const demo = await startDemo({ port: 0 });
  try {
    const r = await post(`${demo.url}/demo/zet`, { stap: 'weekend', zonderPin: true });
    assert.equal(r.stap, 'weekend');
    assert.ok(!r.personen.some((p) => p.label === 'Sanne'));
    const kies = r.personen.find((p) => p.label === 'Sanne, kiest zelf pincode');
    assert.equal(kies.soort, 'kiezen');
    assert.equal(kies.geheim, undefined);
    const exec = `${demo.url}/macros/s/${r.scriptId}/exec`;
    const peil = await post(exec, { actie: 'inloggenDeelnemer', data: { token: kies.token, pin: '' }, apiVersie: API_VERSIE });
    assert.deepEqual(peil.data, { pincodeKiezen: true });
    assert.equal((await post(exec, { actie: 'pincodeKiezen', data: { token: kies.token, voornaam: 'Sanne', pin: '482915' }, apiVersie: API_VERSIE })).ok, true);
    const bas = r.personen.find((p) => p.label === 'Bas');
    assert.equal((await post(exec, { actie: 'inloggenDeelnemer', data: { token: bas.token, pin: bas.geheim }, apiVersie: API_VERSIE })).ok, true);
  } finally {
    demo.server.close();
  }
});

test('DEV-2: Lege groep geeft een setupcode voor de opzetwizard', async () => {
  const demo = await startDemo({ port: 0 });
  try {
    const r = await post(`${demo.url}/demo/zet`, { leeg: true });
    assert.match(r.code, /^[A-Za-z0-9]{8}$/);
    const status = await post(`${demo.url}/macros/s/${r.scriptId}/exec`, { actie: 'status', data: {}, apiVersie: API_VERSIE });
    assert.equal(status.data.opgezet, false);
  } finally {
    demo.server.close();
  }
});

test('AAN-99, DEV-3: zonder --lan luistert de demo alleen op 127.0.0.1; met --lan staat het netwerkadres in de lijst', async () => {
  const demo = await startDemo({ port: 0 });
  try {
    assert.equal(demo.server.address().address, '127.0.0.1');
  } finally {
    demo.server.close();
  }
  for (const ip of netwerkAdressen()) assert.match(ip, /^\d+\.\d+\.\d+\.\d+$/);
});
