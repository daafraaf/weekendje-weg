// Fase 40: laden met een skelet (AFW-7), meldingen die stapelen (AFW-8), verwijderen met Ongedaan maken (AFW-9, AAN-102)
// en Start met de eerstvolgende actie boven de route (AFW-10, UIT-1, AAN-85).
import { test, expect } from '@playwright/test';
import { startNep, startDemo } from './hulp.mjs';

test.use({ serviceWorkers: 'block' });

// Vertraagt het antwoord op `scherm` met deze naam; de rest gaat naar de gewone doorsturer van koppelNep.
async function vertraag(context, naam, ms) {
  await context.route('https://script.google.com/**', async (route) => {
    if ((route.request().postData() || '').includes(`"naam":"${naam}"`)) await new Promise((r) => setTimeout(r, ms));
    await route.fallback();
  });
}
// Legt vast wanneer het skelet in beeld kwam en weer verdween.
async function volgSkelet(context) {
  await context.addInitScript(() => {
    window.__skelet = { aan: 0, uit: 0 };
    new MutationObserver(() => {
      const er = Boolean(document.querySelector('.skelet-plek .sk-vorm'));
      if (er && !window.__skelet.aan) window.__skelet.aan = performance.now();
      if (!er && window.__skelet.aan && !window.__skelet.uit) window.__skelet.uit = performance.now();
    }).observe(document, { childList: true, subtree: true });
  });
}

test('AFW-7: een antwoord na 100 ms toont geen skelet', async ({ page, context }) => {
  const nep = await startNep(context);
  try {
    await vertraag(context, 'voortgang', 100);
    await volgSkelet(context);
    await page.goto('/#/voortgang');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wie heeft ingevuld');
    expect(await page.evaluate(() => window.__skelet.aan)).toBe(0);
  } finally { nep.server.close(); }
});

test('AFW-7: een antwoord na 800 ms toont het skelet, minstens 400 ms', async ({ page, context }) => {
  const nep = await startNep(context);
  try {
    await vertraag(context, 'voortgang', 800);
    await volgSkelet(context);
    await page.goto('/#/voortgang');
    await expect(page.locator('.skelet-plek .sk-vorm')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wie heeft ingevuld');
    const { aan, uit } = await page.evaluate(() => window.__skelet);
    expect(aan).toBeGreaterThan(0);
    expect(uit - aan).toBeGreaterThanOrEqual(395);
  } finally { nep.server.close(); }
});

const kamerNamen = (nep) => { nep.store.nieuwVerzoek(); return nep.store.lees('Kamers').map((k) => k.naam); };
const verwijderd = (nep) => { nep.store.nieuwVerzoek(); return nep.store.lees('Kamers').length; };

test('AFW-9 AAN-102: kamer verwijderen en binnen 8 s Ongedaan maken: hij staat er weer en het script kreeg niets', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
  try {
    await page.clock.install();
    await page.goto('/#/kamers');
    const naam = kamerNamen(nep)[0];
    const voor = verwijderd(nep);
    await page.getByRole('button', { name: `${naam} verwijderen`, exact: true }).click();
    await expect(page.locator(`[data-kamer="${naam}"]`)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Ja, verwijderen' })).toHaveCount(0); // geen tweede knop meer
    const meldingen = page.getByRole('region', { name: 'Meldingen' });
    await expect(meldingen.getByRole('status')).toContainText(`${naam} is verwijderd.`);
    await page.clock.runFor(3000);
    await meldingen.getByRole('button', { name: 'Ongedaan maken' }).click();
    await expect(page.locator(`[data-kamer="${naam}"]`)).toBeVisible();
    await page.clock.runFor(10000);
    expect(nep.aanroepen('kamersOpslaan')).toBe(0);
    expect(verwijderd(nep)).toBe(voor);
  } finally { nep.server.close(); }
});

test('AFW-9 AAN-102: zonder Ongedaan maken gaat kamersOpslaan met verwijderen na 8 s naar het script', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
  try {
    await page.clock.install();
    await page.goto('/#/kamers');
    const naam = kamerNamen(nep)[0];
    const voor = verwijderd(nep);
    await page.getByRole('button', { name: `${naam} verwijderen`, exact: true }).click();
    await page.clock.runFor(7000);
    expect(nep.aanroepen('kamersOpslaan')).toBe(0);
    await page.clock.runFor(1500);
    await expect.poll(() => nep.aanroepen('kamersOpslaan')).toBe(1);
    await expect.poll(() => verwijderd(nep)).toBe(voor - 1);
    await expect(page.getByRole('region', { name: 'Meldingen' }).getByRole('button', { name: 'Ongedaan maken' })).toHaveCount(0);
  } finally { nep.server.close(); }
});

test('AFW-9 AAN-102: verversen binnen 8 s voert de verwijdering alsnog uit', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
  try {
    await page.goto('/#/kamers');
    const naam = kamerNamen(nep)[0];
    const voor = verwijderd(nep);
    await page.getByRole('button', { name: `${naam} verwijderen`, exact: true }).click();
    await page.reload();
    await expect.poll(() => verwijderd(nep)).toBe(voor - 1);
    await expect(page.locator(`[data-kamer="${naam}"]`)).toHaveCount(0);
  } finally { nep.server.close(); }
});

test('AFW-9: de geboekte accommodatie vraagt nog steeds om bevestiging', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
  try {
    nep.store.nieuwVerzoek();
    const editie = nep.store.lees('Edities').find((e) => e.geboektAccommodatieId && e.stap === 'voorbereiding');
    const naam = nep.store.lees('Accommodaties').find((a) => a.id === editie.geboektAccommodatieId).naam;
    await page.goto('/#/accommodatie-beheer');
    await page.getByRole('button', { name: `${naam} verwijderen`, exact: true }).click();
    await expect(page.getByText('Dit is de geboekte.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: `${naam} definitief verwijderen` })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Meldingen' }).getByRole('button', { name: 'Ongedaan maken' })).toHaveCount(0);
    expect(nep.aanroepen('accommodatieVerwijderen')).toBe(0);
  } finally { nep.server.close(); }
});

test('AFW-8: vier meldingen kort na elkaar: drie zichtbaar, nieuwste voorop; hover houdt de klok stil', async ({ page, context, isMobile }) => {
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true, aanpassen: (seed) => {
    const editieId = seed.Kamers[0].editieId;
    for (const n of ['Serre', 'Schuur', 'Vliering', 'Kelder']) seed.Kamers.push({ id: `kmrExtra${n}0000000`.slice(0, 16), editieId, naam: n, slaapplaatsen: 2 });
  } });
  try {
    await page.clock.install();
    await page.goto('/#/kamers');
    for (const n of ['Serre', 'Schuur', 'Vliering', 'Kelder']) {
      await page.getByRole('button', { name: `${n} verwijderen`, exact: true }).click();
      await expect(page.locator(`[data-kamer="${n}"]`)).toHaveCount(0);
    }
    const stapel = page.locator('.melding-stapel');
    await expect(stapel.locator('.melding')).toHaveCount(4);
    await expect(stapel.locator('.melding').filter({ visible: true })).toHaveCount(3);
    await expect(stapel.locator('.melding').first()).toBeHidden(); // de oudste ligt onder de stapel
    const z = await stapel.locator('.melding').evaluateAll((els) => els.map((e) => [e.textContent, Number(getComputedStyle(e).zIndex), getComputedStyle(e).getPropertyValue('--i').trim()]));
    const voorop = z.reduce((a, b) => (b[1] > a[1] ? b : a));
    expect(voorop[0]).toContain('Kelder is verwijderd.');
    expect(voorop[2]).toBe('0');
    await expect(stapel.locator('.melding').first()).toHaveAttribute('role', 'status');
    if (isMobile) return; // hover alleen met een muis
    await stapel.locator('.melding').last().hover();
    await page.clock.runFor(12000);
    await expect(stapel.locator('.melding')).toHaveCount(4);
    expect(nep.aanroepen('kamersOpslaan')).toBe(0);
    await page.mouse.move(5, 5);
    await page.clock.runFor(9000);
    await expect(stapel.locator('.melding')).toHaveCount(0);
    await expect.poll(() => nep.aanroepen('kamersOpslaan')).toBe(4);
  } finally { nep.server.close(); }
});

test('AFW-10 UIT-1 AAN-85: bij het eerste bezoek staat de eerstvolgende actie boven de route in het eerste scherm; na sluiten en verversen is de route een dichte regel', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Anne', beheer: true, routeGezien: false });
  try {
    await page.setViewportSize({ width: 390, height: 812 });
    await page.goto('/#/start');
    const route = page.getByRole('region', { name: 'Zo gaat het weekend' });
    await expect(route).toBeVisible();
    await expect(route.locator('summary')).toContainText('Zo gaat het weekend · 6 stappen');
    expect(await route.locator('details').evaluate((d) => d.open)).toBe(true);
    const actie = page.locator('[data-boven] .btn').first();
    await expect(actie).toBeVisible();
    const a = await actie.boundingBox();
    const r = await route.boundingBox();
    expect(a.y + a.height).toBeLessThanOrEqual(812);
    expect(a.y).toBeLessThan(r.y);
    await route.getByRole('button', { name: 'Sluiten' }).click();
    expect(await page.evaluate(() => localStorage.getItem('ww-route-gezien'))).toBe('1');
    await page.reload();
    await expect(route).toBeVisible();
    expect(await route.locator('details').evaluate((d) => d.open)).toBe(false);
    await expect(route.getByText('Jij:').first()).toBeHidden();
    // UIT-3: Hoe werkt het? klapt dezelfde regel open.
    await page.getByRole('button', { name: 'Hoe werkt het?' }).click();
    expect(await route.locator('details').evaluate((d) => d.open)).toBe(true);
    await expect(route.getByText('Jij:').first()).toBeVisible();
  } finally { nep.server.close(); }
});
