// Fase 38: Sanne opent haar link, typt haar voornaam en kiest zelf een pincode; de organisator ziet dat bij Voortgang
// en reset hem (TOE-17 t/m TOE-20, EDI-5, AAN-96, AAN-97, AAN-98). Draait op 390 en 1280 pixels (projecten in de config).
import { test, expect } from '@playwright/test';
import { startServer } from '../mock-backend/server.mjs';
import { maakVolledigeDemo } from '../mock-backend/demo.mjs';
import { zetOnderdelen, kiesPincode, uitloggen } from './hulp.mjs';
import { MELDING_ZWAK } from '../../src/shared/pincode.js';

test.use({ serviceWorkers: 'block' });

const PIN = '482915';
const WACHTWOORD = 'demo-wachtwoord-lang';

async function opzet(context) {
  const demo = maakVolledigeDemo({ stap: 'invullen', zonderPin: ['Sanne'] });
  const nep = await startServer({ port: 0, seed: demo.seed });
  await zetOnderdelen(context);
  await context.route('https://script.google.com/**', async (route) => {
    const verzoek = { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: route.request().postData() || '' };
    const antwoord = await fetch(`${nep.url}/macros/s/x/exec`, verzoek).catch(() => fetch(`${nep.url}/macros/s/x/exec`, verzoek)).catch(() => null);
    if (!antwoord) { await route.abort().catch(() => {}); return; }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: await antwoord.text() });
  });
  await context.addInitScript(() => { localStorage.setItem('ww-rondleiding', '1'); localStorage.setItem('ww-route-gezien', '1'); });
  const fragment = demo.links[2027].find((l) => l.naam === 'Sanne').fragment;
  return { demo, nep, fragment };
}

const ingelogd = (page) => expect(page.getByRole('button', { name: 'Profiel en uitleg' })).toBeVisible();

test('TOE-17 TOE-20 EDI-5 AAN-96 AAN-98: Sanne kiest haar pincode, logt uit en weer in; de organisator ziet het bij Voortgang en reset hem', async ({ page, context }) => {
  const { demo, nep, fragment } = await opzet(context);
  try {
    // TOE-17: de link heeft nog geen pincode; het pinscherm vraagt voornaam, pincode en herhaling.
    await page.goto(`/${fragment}`);
    await expect(page.getByRole('heading', { name: 'Kies je pincode' })).toBeVisible();
    await expect(page.getByLabel('Herhaling 1', { exact: true })).toHaveAttribute('inputmode', 'numeric'); // TOE-13
    await expect(page.getByLabel('Je voornaam')).toHaveAttribute('data-lpignore', 'true');
    await kiesPincode(page, ' sanne ', PIN); // AAN-96: hoofdletters en spaties maken niet uit
    await ingelogd(page);
    await expect(page).toHaveURL(/#\/start$/);

    // Uitloggen en weer in met dezelfde link en de gekozen pincode.
    await uitloggen(page);
    await page.goto('about:blank');
    await page.goto(`/${fragment}`);
    await page.getByLabel('Cijfer 1', { exact: true }).click();
    await page.keyboard.type(PIN);
    await expect(page.getByRole('heading', { name: 'Kies je pincode' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Inloggen' }).click();
    await ingelogd(page);
    await uitloggen(page);

    // TOE-20: Anne logt in als organisator en ziet bij Voortgang dat Sanne een pincode koos.
    const token = nep.beheerlink(demo.ledenIds.Anne, WACHTWOORD);
    await page.goto('about:blank');
    await page.goto(`/#b=${demo.scriptId}&beheer=${token}`);
    await page.getByLabel('Wachtwoord', { exact: true }).fill(WACHTWOORD);
    await page.getByRole('button', { name: 'Inloggen' }).click();
    await expect(page).toHaveURL(/#\/start$/);
    await page.goto('/#/voortgang');
    const sanne = page.getByRole('main').locator('.row').filter({ hasText: 'Sanne' });
    await expect(sanne).toContainText('pincode gekozen');

    // EDI-5: resetten; de pincode is leeg, de link blijft gelijk.
    await sanne.getByRole('button', { name: 'Pincode van Sanne resetten' }).click();
    await expect(page.getByText('Pincode van Sanne gereset.')).toBeVisible();
    await expect(sanne).toContainText('nog niet ingelogd');
    nep.store.nieuwVerzoek();
    expect(nep.store.vind('Deelnemers', demo.deelnemerIds[2027].Sanne).pinHash).toBe('');
    await uitloggen(page);

    // Met dezelfde link kiest Sanne opnieuw.
    await page.goto('about:blank');
    await page.goto(`/${fragment}`);
    await kiesPincode(page, 'Sanne', '730264');
    await ingelogd(page);
  } finally {
    nep.server.close();
  }
});

test('TOE-17 TOE-18 AAN-97: herhaling, zwakke pincode en foute voornaam geven een leesbare melding', async ({ page, context }) => {
  const { nep, fragment } = await opzet(context);
  try {
    await page.goto(`/${fragment}`);
    const melding = page.getByRole('alert');
    const vul = async (voornaam, pin, herhaling = pin) => {
      await page.getByLabel('Je voornaam').fill(voornaam);
      await page.getByLabel('Cijfer 1', { exact: true }).click();
      await page.keyboard.type(pin);
      await page.getByLabel('Herhaling 1', { exact: true }).click();
      await page.keyboard.type(herhaling);
      await page.getByRole('button', { name: 'Pincode opslaan' }).click();
    };
    await expect(page.getByRole('heading', { name: 'Kies je pincode' })).toBeVisible();
    await vul('Sanne', PIN, '482916');
    await expect(melding).toContainText('De twee pincodes zijn niet gelijk.');
    await vul('Sanne', '123456');
    await expect(melding).toContainText(MELDING_ZWAK);
    await vul('Eva', PIN);
    await expect(melding).toContainText('Deze voornaam klopt niet.');
    await expect(melding).not.toContainText('Sanne');
    expect(nep.aanroepen('pincodeKiezen')).toBe(1); // herhaling en zwakke pincode controleert de voorkant al
  } finally {
    nep.server.close();
  }
});
