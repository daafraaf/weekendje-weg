// Afwerking volgens de UI-library, basis (fase 39): knoppen, velden, tabtitel en veldfouten (AFW-2, AFW-3, AFW-5, AFW-6).
import { test, expect } from '@playwright/test';
import { startNep, startDemo, naarLeden } from './hulp.mjs';

test.use({ serviceWorkers: 'block' });

const menu = (page, naam) => page.getByRole('navigation', { name: 'Menu' }).getByRole('link', { name: naam, exact: true });

// Drukt elke zichtbare, bruikbare .btn in, leest de berekende transform en laat los buiten de knop (geen klik op de knop).
async function schalenBijIndrukken(page) {
  const knoppen = page.locator('.btn:visible:not([disabled])');
  const n = await knoppen.count();
  expect(n).toBeGreaterThan(0);
  const uit = [];
  for (let i = 0; i < n; i += 1) {
    const knop = knoppen.nth(i);
    await knop.scrollIntoViewIfNeeded();
    const vak = await knop.boundingBox();
    await page.mouse.move(vak.x + vak.width / 2, vak.y + vak.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(160); // --ui-dur-1 is 100 ms
    uit.push(await knop.evaluate((el) => { const m = getComputedStyle(el).transform; return m === 'none' ? 1 : Number(m.match(/^matrix\(([^,]+)/)[1]); }));
    await page.mouse.move(1, 1);
    await page.mouse.up();
  }
  return uit;
}

test.describe('indrukken', () => {
  test.skip(({ isMobile }) => isMobile, 'muis en :active alleen op desktop; mobiel volgt uit dezelfde CSS');

  test('AFW-2 AAN-101: elke zichtbare knop schaalt bij indrukken naar 0,97', async ({ page, context }) => {
    const nep = await startNep(context, { posten: true, stap: 'weekend' });
    try {
      await page.goto('/#/start');
      await expect(page.locator('main .btn').first()).toBeVisible();
      for (const s of await schalenBijIndrukken(page)) expect(s).toBeCloseTo(0.97, 3);
      await menu(page, 'Afrekening').click();
      await page.getByRole('button', { name: 'Uitgave toevoegen' }).click();
      await page.getByLabel('Omschrijving').fill('Taxi');
      for (const s of await schalenBijIndrukken(page)) expect(s).toBeCloseTo(0.97, 3);
    } finally { nep.server.close(); }
  });

  test.describe('minder beweging', () => {
    test.use({ reducedMotion: 'reduce' });
    test('AFW-1 AFW-2 AAN-101: met minder beweging schaalt een knop niet, de spinner blijft draaien', async ({ page, context }) => {
      const nep = await startNep(context);
      try {
        await page.goto('/#/start');
        await expect(page.locator('main .btn').first()).toBeVisible();
        for (const s of await schalenBijIndrukken(page)) expect(s).toBe(1);
        const draait = await page.evaluate(() => {
          const el = document.createElement('span');
          el.className = 'lader-draai';
          document.body.append(el);
          const naam = getComputedStyle(el).animationName;
          el.remove();
          return naam;
        });
        expect(draait).toBe('lader-draai');
      } finally { nep.server.close(); }
    });
  });
});

test.describe('390 pixels', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const kleinste = (page) => page.evaluate(() => Math.min(...[...document.querySelectorAll('input, select, textarea')]
    .filter((el) => el.type !== 'hidden' && el.getClientRects().length)
    .map((el) => parseFloat(getComputedStyle(el).fontSize))));

  test('AFW-3: elk invoerveld op Pincode, Invullen, Uitgaven en Leden heeft minstens 16 px letter', async ({ page, context }) => {
    // Pincode: zonder sessie staat het pinscherm met plakveld en pinvakjes.
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await kleinste(page)).toBeGreaterThanOrEqual(16);

    // Daarna met een sessie (het initscript van startNep geldt vanaf de volgende navigatie).
    const nep = await startNep(context, { posten: true, stap: 'weekend' });
    try {
      const invullen = page;
      await invullen.goto('about:blank'); // een hashwissel laadt de pagina niet opnieuw
      await invullen.goto('/#/formulier');
      await expect(invullen.getByLabel('Vertrek vanuit')).toBeVisible();
      expect(await kleinste(invullen)).toBeGreaterThanOrEqual(16);

      await invullen.goto('/#/posten');
      await invullen.getByRole('button', { name: 'Uitgave toevoegen' }).click();
      await expect(invullen.getByLabel('Omschrijving')).toBeVisible();
      expect(await kleinste(invullen)).toBeGreaterThanOrEqual(16);
    } finally { nep.server.close(); }
  });

  test('AFW-3: de velden op Leden hebben minstens 16 px letter', async ({ page, context }) => {
    const { nep } = await startDemo(context, { stap: 'invullen', als: 'Anne', beheer: true });
    try {
      await naarLeden(page);
      await expect(page.getByLabel('Naam', { exact: true })).toBeVisible();
      expect(await kleinste(page)).toBeGreaterThanOrEqual(16);
    } finally { nep.server.close(); }
  });
});

test('AFW-5: de tabtitel zegt het scherm en de editie op Start en Weekendje prikker', async ({ page, context }) => {
  const nep = await startNep(context);
  try {
    await page.goto('/#/start');
    await expect(page).toHaveTitle(/^Start · .+ · Weekendje weg$/);
    const editie = (await page.title()).split(' · ')[1];
    await page.goto('/#/overzicht');
    await expect(page).toHaveTitle(`Weekendje prikker · ${editie} · Weekendje weg`);
  } finally { nep.server.close(); }
});

test('AFW-5: de tabtitel op Leden en zonder sessie', async ({ page, context }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Weekendje weg');
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Anne', beheer: true });
  try {
    await page.goto('about:blank');
    await naarLeden(page);
    await expect(page).toHaveTitle('Leden · Weekendje weg 2027 · Weekendje weg');
  } finally { nep.server.close(); }
});

test('AFW-6: opslaan zonder bedrag zet de fout onder het bedragveld en de focus erop; een geldig bedrag haalt hem weg', async ({ page, context }) => {
  const nep = await startNep(context, { posten: true, stap: 'weekend' });
  try {
    await page.goto('/#/posten');
    await page.getByRole('button', { name: 'Uitgave toevoegen' }).click();
    await page.getByLabel('Omschrijving').fill('Taxi');
    const bedrag = page.getByLabel('Bedrag', { exact: true });
    await bedrag.fill('veel');
    await page.getByRole('button', { name: 'Opslaan' }).click();
    await expect(bedrag).toHaveAttribute('aria-invalid', 'true');
    await expect(bedrag).toBeFocused();
    await expect(bedrag).toHaveAccessibleDescription('Vul een bedrag in, bijvoorbeeld 84,60.');
    const id = await bedrag.getAttribute('aria-describedby');
    await expect(page.locator(`[id="${id}"]`)).toBeVisible();
    // Tijdens typen verdwijnt de fout zodra het bedrag klopt; er komt niets bij in de lijst.
    await bedrag.fill('84,60');
    await expect(bedrag).not.toHaveAttribute('aria-invalid', 'true');
    await expect(bedrag).not.toHaveAttribute('aria-describedby', /.+/);
    expect(nep.store.lees('Posten').some((p) => p.omschrijving === 'Taxi')).toBe(false);
  } finally { nep.server.close(); }
});

test('AFW-6: Vertrek vanuit met één letter geeft bij verlaten een fout onder het veld, die verdwijnt bij een geldige plaats', async ({ page, context }) => {
  const nep = await startNep(context);
  try {
    await page.goto('/#/formulier');
    const plaats = page.getByLabel('Vertrek vanuit');
    await plaats.fill('A');
    await expect(plaats).not.toHaveAttribute('aria-invalid', 'true'); // niet tijdens het typen
    await plaats.blur();
    await expect(plaats).toHaveAttribute('aria-invalid', 'true');
    await expect(plaats).toHaveAccessibleDescription(/Vul een woonplaats in/);
    await plaats.fill('Assen');
    await expect(plaats).not.toHaveAttribute('aria-invalid', 'true');
  } finally { nep.server.close(); }
});

test('AFW-6: in de opzetwizard staat elke fout onder zijn veld en krijgt het eerste foute veld de focus', async ({ page }) => {
  await page.goto('/#/opzetten');
  await page.getByRole('button', { name: 'Ik heb de URL en de setupcode al' }).click();
  await page.getByRole('button', { name: 'Volgende: leden' }).click();
  const url = page.getByLabel('Script-URL');
  await expect(url).toHaveAttribute('aria-invalid', 'true');
  await expect(url).toBeFocused();
  await expect(page.getByLabel('Groepsnaam')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Groepsnaam').fill('Studievrienden');
  await expect(page.getByLabel('Groepsnaam')).not.toHaveAttribute('aria-invalid', 'true');
});
