import { test, expect } from '@playwright/test';
import { startDemo } from '../../scripts/demo.mjs';

// DEV-1 t/m DEV-3: de testmodus draait op dist/demo (door `npm run build`) tegen één server met de nepbackend.
test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => { localStorage.setItem('ww-rondleiding', '1'); localStorage.setItem('ww-route-gezien', '1'); });
});

async function metDemo(fn) {
  const demo = await startDemo({ port: 0 });
  try { await fn(demo); } finally { demo.server.close(); }
}

test('DEV-1, DEV-2: een klik op Bas zet je op zijn Start van 2027, met de balk Testmodus', async ({ page }) => {
  await metDemo(async (demo) => {
    await page.goto(`${demo.url}/#/demo`);
    await expect(page.getByRole('heading', { level: 1, name: 'Testmodus' })).toBeVisible();
    await page.getByRole('button', { name: 'Bas', exact: true }).click();
    await expect(page).toHaveURL(/#\/start$/);
    await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Testmodus' })).toBeVisible();
    // De balk brengt je terug naar de kiezer, ook met een sessie.
    await page.getByRole('region', { name: 'Testmodus' }).getByRole('link', { name: 'Naar de kiezer' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Testmodus' })).toBeVisible();
    expect(await page.evaluate(() => navigator.serviceWorker?.controller ?? null)).toBeNull();
  });
});

test('DEV-2: stap Afrekening en dan Joris toont zijn saldo; Demo terugzetten zet alles terug', async ({ page }) => {
  await metDemo(async (demo) => {
    await page.goto(`${demo.url}/#/demo`);
    await page.getByRole('button', { name: 'Afrekening', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('stap Afrekening');
    await page.getByRole('button', { name: 'Joris', exact: true }).click();
    await expect(page).toHaveURL(/#\/start$/);
    await page.goto(`${demo.url}/#/afrekening`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Eindafrekening');
    await expect(page.locator('[data-saldo]').filter({ hasText: 'Joris' })).toContainText('€');

    await page.getByRole('region', { name: 'Testmodus' }).getByRole('link', { name: 'Naar de kiezer' }).click();
    await page.getByRole('button', { name: 'Demo terugzetten' }).click();
    await expect(page.getByRole('status')).toContainText('weer zoals bij de start');
    expect(await page.evaluate(() => localStorage.getItem('ww-sessie'))).toBeNull();
    await expect(page.getByRole('button', { name: 'Invullen', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });
});

test('DEV-2: Anne als organisator logt in met de beheerlink en kan beheren', async ({ page }) => {
  await metDemo(async (demo) => {
    await page.goto(`${demo.url}/#/demo`);
    await page.getByRole('button', { name: 'Anne (organisator)' }).click();
    await expect(page).toHaveURL(/#\/start$/);
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('ww-sessie'))).soort).toBe('beheer');
    await expect(page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: 'Beheren', exact: true })).toBeVisible();
  });
});

test('DEV-2: Lege groep opent de opzetwizard met setupcode en eindigt op het beheerscherm', async ({ page }) => {
  await metDemo(async (demo) => {
    await page.goto(`${demo.url}/#/demo`);
    await page.getByRole('button', { name: 'Lege groep' }).click();
    await expect(page.getByLabel('Setupcode')).toHaveValue(/^[A-Z0-9]{8}$/);
    await page.getByLabel('Groepsnaam').fill('Testgroep');
    await page.getByRole('button', { name: 'Volgende: leden' }).click();
    for (const [naam, plaats] of [['Eva', 'Nijmegen'], ['Anne', 'Utrecht']]) {
      await page.getByLabel('Naam', { exact: true }).fill(naam);
      await page.getByLabel('Woonplaats', { exact: true }).fill(plaats);
      await page.getByRole('button', { name: 'Lid toevoegen' }).click();
    }
    await page.getByRole('button', { name: 'Volgende: wachtwoord' }).click();
    await page.getByRole('button', { name: 'Eva: kies als eigenaar' }).click();
    await page.getByRole('button', { name: 'Volgende: wachtwoord' }).click();
    await page.getByLabel('Nieuw wachtwoord').fill('duinpan-kraanvogel');
    await page.getByLabel('Herhaal wachtwoord').fill('duinpan-kraanvogel');
    await page.getByRole('button', { name: 'Groep opzetten' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Je groep is opgezet');
    await page.getByRole('button', { name: 'Naar beheren' }).click();
    await expect(page).toHaveURL(/#\/start$/);
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('ww-sessie'))).soort).toBe('beheer');
  });
});

test('DEV-2 TOE-17: Sanne, kiest zelf pincode opent haar link met Kies je pincode en logt in', async ({ page }) => {
  await metDemo(async (demo) => {
    await page.goto(`${demo.url}/#/demo`);
    await page.getByRole('button', { name: 'Sanne, kiest zelf pincode' }).click();
    await expect(page.getByRole('heading', { name: 'Kies je pincode' })).toBeVisible();
    await page.getByLabel('Je voornaam').fill('Sanne');
    await page.getByLabel('Cijfer 1', { exact: true }).click();
    await page.keyboard.type('482915');
    await page.getByLabel('Herhaling 1', { exact: true }).click();
    await page.keyboard.type('482915');
    await page.getByRole('button', { name: 'Pincode opslaan' }).click();
    await expect(page).toHaveURL(/#\/start$/);
    await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible();
    // De andere personen blijven werken; de gewone knop van Sanne staat er in deze stand niet.
    await page.goto(`${demo.url}/#/demo`);
    await expect(page.getByRole('button', { name: 'Sanne', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Bas', exact: true }).click();
    await expect(page).toHaveURL(/#\/start$/);
  });
});
