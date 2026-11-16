// Fase 41: tikdoelen en labels (AFW-12), toetsenbord (AFW-13).
import { test, expect } from '@playwright/test';
import { startDemo, zetOnderdelen } from './hulp.mjs';
import { startServer } from '../mock-backend/server.mjs';
import { maakVolledigeDemo } from '../mock-backend/demo.mjs';

test.use({ serviceWorkers: 'block' });
const alleenDesktop = () => test.skip(test.info().project.name.endsWith('mobiel'), 'het scherm krijgt zelf 390 px');

// Loopt over de zichtbare bediening en geeft de klikdoelen onder 44 px en de velden zonder zichtbaar label terug.
export function scan() {
  const zichtbaar = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.sr-only, .sr, [hidden], [inert]');
  };
  const beschrijf = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} "${(el.getAttribute('aria-label') || el.textContent || el.id || '').trim().slice(0, 30)}"`;
  const klein = [];
  const zonderLabel = [];
  const doelen = document.querySelectorAll('main button, main a[href], main input:not([type=hidden]), main select, main textarea, main summary, main [role=button], main [role=tab], main .col, main .post-rij, main .detail-knop');
  for (const el of doelen) {
    if (!zichtbaar(el)) continue;
    if (el.matches('a') && el.closest('p, li > span')) continue; // een link midden in een zin is vrijgesteld
    const isKeuze = el.matches('input[type=checkbox], input[type=radio]');
    const bron = isKeuze && el.closest('label') ? el.closest('label') : el;
    const r = bron.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) klein.push(`${beschrijf(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), select, textarea')) {
      const labels = [...(el.labels || [])].filter((l) => zichtbaar(l));
      if (!labels.length) zonderLabel.push(beschrijf(el));
    }
  }
  return { klein: [...new Set(klein)], zonderLabel: [...new Set(zonderLabel)] };
}

const SCHERMEN = [
  ['Meenemen', 'meenemen'], ['Kamers', 'kamers'], ['Carpool', 'carpool'], ['Kookbeurten', 'kookbeurten'],
  ['Wie betaalt wat', 'afrekening'], ['Uitgaven', 'posten'],
];
for (const [titel, route] of SCHERMEN) {
  test(`AFW-12: ${titel} heeft klikdoelen van minstens 44 x 44 px en elk veld een zichtbaar label (390 px)`, async ({ page, context }) => {
    alleenDesktop();
    const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true });
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/#/${route}`);
      await expect(page.locator('main h1').first()).toBeVisible();
      await expect(page.locator('main [data-skelet]')).toHaveCount(0);
      const r = await page.evaluate(scan);
      expect(r.klein, 'te kleine klikdoelen').toEqual([]);
      expect(r.zonderLabel, 'velden zonder zichtbaar label').toEqual([]);
    } finally { nep.server.close(); }
  });
}

// AFW-13: per invoerveld het toetsenbord dat bij de inhoud hoort.
const attrs = (loc) => loc.evaluate((el) => ({ inputmode: el.getAttribute('inputmode'), autocomplete: el.getAttribute('autocomplete'), type: el.getAttribute('type') }));

test('AFW-13: Invullen en Uitgaven hebben per veld inputmode en autocomplete naar hun inhoud', async ({ page, context }) => {
  alleenDesktop();
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Bas' });
  try {
    await page.goto('/#/formulier');
    const plaats = page.locator('#wp');
    await expect(plaats).toBeVisible();
    expect((await attrs(plaats)).autocomplete).toBe('address-level2');
    for (const v of await page.locator('main textarea').all()) expect((await attrs(v)).autocomplete).toBe('off');
    await page.goto('/#/posten');
    await page.getByRole('button', { name: 'Uitgave toevoegen' }).click();
    expect(await attrs(page.locator('#pb-bedrag'))).toMatchObject({ inputmode: 'decimal', autocomplete: 'off' });
    expect((await attrs(page.locator('#pb-omschrijving'))).autocomplete).toBe('off');
    for (const v of await page.locator('.verdeel-veld').all()) expect(await attrs(v)).toMatchObject({ inputmode: 'decimal' });
  } finally { nep.server.close(); }
});

test('AFW-13: Leden en de aantallen op Kamers en Carpool: namen uit, aantallen numeriek', async ({ page, context }) => {
  alleenDesktop();
  const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
  try {
    await page.goto('/#/leden');
    for (const id of ['#lid-naam', '#lid-plaats']) expect((await attrs(page.locator(id))).autocomplete).toBe('off');
    await page.goto('/#/kamers');
    const plaatsen = page.getByLabel('Slaapplaatsen van de nieuwe kamer');
    expect(await attrs(plaatsen)).toMatchObject({ inputmode: 'numeric', autocomplete: 'off' });
    await page.goto('/#/carpool');
    await expect(page.getByLabel('Vrije plaatsen')).toBeVisible();
    expect(await attrs(page.getByLabel('Vrije plaatsen'))).toMatchObject({ inputmode: 'numeric', autocomplete: 'off' });
  } finally { nep.server.close(); }
});

test('AFW-13: de pincodevakjes zijn numeriek en alleen het eerste vakje is een eenmalige code; de voornaam is given-name', async ({ page, context }) => {
  alleenDesktop();
  const demo = maakVolledigeDemo({ stap: 'invullen', zonderPin: ['Sanne'] });
  const nep = await startServer({ port: 0, seed: demo.seed });
  try {
    await zetOnderdelen(context);
    await context.route('https://script.google.com/**', async (route) => {
      const antwoord = await fetch(`${nep.url}/macros/s/x/exec`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: route.request().postData() || '' }).catch(() => null);
      if (!antwoord) { await route.abort().catch(() => {}); return; }
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: await antwoord.text() });
    });
    await context.addInitScript(() => { localStorage.setItem('ww-rondleiding', '1'); });
    await page.goto(`/${demo.links[2027].find((l) => l.naam === 'Sanne').fragment}`);
    await expect(page.getByRole('heading', { name: 'Kies je pincode' })).toBeVisible();
    expect((await attrs(page.getByLabel('Je voornaam'))).autocomplete).toBe('given-name');
    expect(await attrs(page.getByLabel('Cijfer 1', { exact: true }))).toMatchObject({ inputmode: 'numeric', autocomplete: 'one-time-code' });
    expect(await attrs(page.getByLabel('Cijfer 2', { exact: true }))).toMatchObject({ inputmode: 'numeric', autocomplete: 'off' });
    expect(await attrs(page.getByLabel('Herhaling 1', { exact: true }))).toMatchObject({ inputmode: 'numeric', autocomplete: 'off' });
  } finally { nep.server.close(); }
});

// AFW-13: op een aanraakscherm schuift het veld met focus naar het midden, zodat het toetsenbord het niet bedekt.
test.describe('toetsenbord op een telefoon', () => {
  test.skip(({ isMobile }) => !isMobile, 'alleen met een aanraakscherm');
  test('AFW-13: een veld onderaan schuift bij focus in beeld', async ({ page, context }) => {
    const { nep } = await startDemo(context, { stap: 'voorbereiding', als: 'Anne', beheer: true });
    try {
      await page.goto('/#/kamers');
      const veld = page.getByLabel('Naam van de nieuwe kamer');
      await expect(veld).toBeAttached();
      await veld.focus();
      await expect.poll(async () => veld.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; }), { timeout: 3000 }).toBe(true);
    } finally { nep.server.close(); }
  });
});

// AFW-12: een rij die opent krijgt bij indrukken de sluier, zonder schaal (interactie.md §6).
test('AFW-12: .post-rij en .detail-knop krijgen bij indrukken een sluier en schalen niet', async ({ page, context }) => {
  alleenDesktop();
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true });
  try {
    for (const [route, kiezer] of [['posten', '.post-rij'], ['detail', '.detail-knop']]) {
      await page.goto(`/#/${route}`);
      const rij = page.locator(`main ${kiezer}`).first();
      await expect(rij).toBeVisible();
      const voor = await rij.evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(voor).toBe('none');
      const vak = await rij.boundingBox();
      await page.mouse.move(vak.x + vak.width / 2, vak.y + vak.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(250);
      const stijl = await rij.evaluate((el) => ({ beeld: getComputedStyle(el).backgroundImage, vorm: getComputedStyle(el).transform }));
      await page.mouse.move(1, 1);
      await page.mouse.up();
      expect(stijl.beeld, `${kiezer} met sluier`).toContain('linear-gradient');
      expect(stijl.vorm, `${kiezer} zonder schaal`).toBe('none');
    }
  } finally { nep.server.close(); }
});
