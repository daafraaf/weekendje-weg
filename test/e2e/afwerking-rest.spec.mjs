// Fase 41: restpunten van de afwerking. Skelet op alle schermen (AFW-11), fouttoestand met Opnieuw proberen (AFW-14).
import { test, expect } from '@playwright/test';
import { startDemo } from './hulp.mjs';
import { DEMO_2026_ID } from '../mock-backend/demo.mjs';

test.use({ serviceWorkers: 'block' });

// Route, naam van het scherm bij het script en een kop of tekst die verschijnt als het scherm geladen is.
const SCHERMEN = [
  ['accommodaties', 'accommodaties'], ['accommodatie-beheer', 'accommodaties'], ['afrekening', 'afrekening'], ['archief', 'archief'],
  ['boodschappen', 'meenemen'], ['carpool', 'carpool'], ['detail', 'overzicht'], ['editie-nieuw', 'beheer'], ['kamers', 'kamers'],
  ['kookbeurten', 'kookbeurten'], ['leden', 'beheer'], ['lijsten-beheer', 'beheer'], ['programma', 'programma'],
  ['stappen', 'beheer'], ['uitnodigen', 'beheer'], ['vragen-beheer', 'beheer'],
];
const vraagNaam = (route) => (route.request().postData() || '');

for (const [scherm, naam] of SCHERMEN) {
  test(`AFW-11: ${scherm} toont met 800 ms vertraging een skelet en nergens "Laden…"`, async ({ page, context }) => {
    const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
    try {
      await context.route('https://script.google.com/**', async (route) => {
        if (vraagNaam(route).includes(`"naam":"${naam}"`)) await new Promise((r) => setTimeout(r, 800));
        await route.fallback();
      });
      await page.goto(`/#/${scherm}`);
      await expect(page.locator('main [data-skelet]').first()).toBeVisible();
      await expect(page.locator('main p', { hasText: 'Laden…' })).toHaveCount(0);
      await expect(page.locator('main [data-skelet]')).toHaveCount(0);
      await expect(page.locator('main h1').first()).toBeVisible();
    } finally { nep.server.close(); }
  });

  test(`AFW-14: ${scherm} toont een fout met Opnieuw proberen; één klik laadt het scherm`, async ({ page, context }) => {
    const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
    try {
      let stuk = true;
      await context.route('https://script.google.com/**', async (route) => {
        if (stuk && vraagNaam(route).includes(`"naam":"${naam}"`)) { stuk = false; await route.abort(); return; }
        await route.fallback();
      });
      await page.goto(`/#/${scherm}`);
      const fout = page.locator('main [data-laad-fout]');
      await expect(fout).toBeVisible();
      await expect(fout.getByRole('alert').or(fout)).toContainText(/verbinding|script|internet/i);
      await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible(); // menu blijft bruikbaar
      await fout.getByRole('button', { name: 'Opnieuw proberen' }).click();
      await expect(page.locator('main [data-laad-fout]')).toHaveCount(0);
      await expect(page.locator('main h1').first()).toBeVisible();
    } finally { nep.server.close(); }
  });
}

// AFW-15, AAN-103: de editiekeuze staat in de URL.
test('AFW-15 AAN-103: editie 2026 kiezen op Wie betaalt wat, verversen toont nog 2026, terug gaat naar het vorige scherm', async ({ page, context }) => {
  // 2026 staat hier nog open, zodat de kiezer twee edities toont (een afgeronde editie staat in het Archief).
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true, aanpassen: (seed, demo) => {
      seed.Edities.find((e) => e.id === DEMO_2026_ID).stap = 'afrekenen';
      for (const d of seed.Deelnemers) if (d.editieId === DEMO_2026_ID && d.lidId === demo.ledenIds.Anne) d.rol = 'organisator';
    } });
  try {
    await page.goto('/#/start');
    await expect(page.locator('main h1').first()).toBeVisible();
    await page.goto('/#/afrekening');
    const keuze = page.locator('#af-editie');
    await expect(keuze).toBeVisible();
    const titels = await keuze.locator('option').allTextContents();
    const oud = titels.find((t) => t.includes('2026'));
    expect(oud, `opties: ${titels.join(' | ')}`).toBeTruthy();
    await keuze.selectOption({ label: oud });
    await expect(page).toHaveURL(/#\/afrekening\?editie=/);
    await expect(page.locator('#af-editie')).toHaveValue(/.+/);
    const gekozen = await page.locator('#af-editie').inputValue();
    await page.reload();
    await expect(page.locator('#af-editie option:checked')).toHaveText(oud);
    expect(await page.locator('#af-editie').inputValue()).toBe(gekozen);
    await page.goBack(); // replaceState maakte geen stap: terug is het scherm daarvoor
    await expect(page).toHaveURL(/#\/start/);
  } finally { nep.server.close(); }
});

test('AFW-15 AAN-103: een onbekende editie in de URL valt stil terug op de bestaande keuze', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true });
  try {
    for (const onbekend of ['onbekende-editie-id', 'x']) { // een bestaand id-formaat en een rommelwaarde
    await page.goto('about:blank');
    await page.goto(`/#/afrekening?editie=${onbekend}`);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('main [data-laad-fout], main .melding-fout:not([hidden])')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Menu' })).toBeVisible(); // niet uitgelogd
    await expect(page).not.toHaveURL(/editie=/);
    }
  } finally { nep.server.close(); }
});
