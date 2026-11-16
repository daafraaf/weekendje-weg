import { test as basis, expect } from '@playwright/test';
import { startNep } from './hulp.mjs';

// De kalender is sinds fase 7 het eerste blok van het formulier (AAN-50 vervalt); de test praat met de nepbackend.
const test = basis.extend({
  nep: async ({ context }, use) => { const nep = await startNep(context); await use(nep); nep.server.close(); },
  page: async ({ page, nep }, use) => { void nep; await use(page); },
});
test.use({ serviceWorkers: 'block' });

const april = (page) => page.getByRole('region', { name: 'April 2027' });
const weekend = (page, naam) => april(page).getByRole('button', { name: new RegExp(`^${naam}`) });

test('KAL-1 KAL-3 AAN-50: april 2027 met voorkeursmarkering en blanco weekenden', async ({ page }) => {
  await page.goto('/#/formulier');
  await expect(april(page)).toBeVisible();
  await expect(april(page).locator('.prefmerk')).toHaveText('voorkeursmaand');
  await expect(page.getByRole('region', { name: 'Maart 2027' }).locator('.prefmerk')).toHaveCount(0);
  await expect(april(page).locator('.band')).toHaveCount(5); // 2, 9, 16, 23 en 30 april
  await expect(page.getByText('0 van 53 weekenden ingevuld')).toBeVisible();
  await expect(page.getByText('voorkeursmaand').first()).toBeVisible(); // legenda
});

test('KAL-4: meivakantie per regio en Koningsdag onder april', async ({ page }) => {
  await page.goto('/#/formulier');
  await expect(april(page).getByText('Meivakantie, regio noord, midden, zuid: 24 apr tot en met 2 mei')).toBeVisible();
  await expect(april(page).getByText('Koningsdag: 27 apr')).toBeVisible();
  await expect(weekend(page, '23 apr')).toHaveAttribute('aria-label', /schoolvakantie regio noord, midden, zuid/);
  await expect(weekend(page, '23 apr').locator('.br')).toHaveCount(0); // bevinding 3: geen regioletters in de cel
  await expect(weekend(page, '23 apr')).toHaveClass(/\bvak\b/); // bevinding 4: zandkleur voor een leeg vakantieweekend
  await expect(april(page).locator('.dc.fd')).toHaveCount(1); // Koningsdag (maandag 26 apr, verzet) of 27 apr in de dagcellen
});

test('bevinding 4: een leeg weekend met schoolvakantie is zand, een gekozen weekend krijgt zijn eigen kleur', async ({ page }) => {
  await page.goto('/#/formulier');
  const knop = weekend(page, '23 apr');
  const achtergrond = () => knop.evaluate((e) => getComputedStyle(e).backgroundColor);
  const zand = await achtergrond();
  expect(zand).toBe('rgb(235, 221, 191)');
  await knop.click(); // ja
  await expect.poll(achtergrond).not.toBe(zand); // de achtergrond heeft een korte overgang
});

test('KAL-2 AAN-17: tikken doorloopt de vier waarden met kleur en symbool', async ({ page }) => {
  await page.goto('/#/formulier');
  const knop = weekend(page, '9 apr');
  const verwacht = [['ja', '✓'], ['misschien', '~'], ['nee', '✕'], ['niet ingevuld', '']];
  for (const [label, symbool] of verwacht) {
    await knop.click();
    await expect(knop).toHaveAttribute('aria-label', new RegExp(`: ${label}`));
    await expect(knop.locator('.bs')).toHaveText(symbool);
  }
  await expect(page.getByText('0 van 53 weekenden ingevuld')).toBeVisible();
});

test('KAL-2: het toetsenbord wisselt met spatie en enter', async ({ page }) => {
  await page.goto('/#/formulier');
  const knop = weekend(page, '16 apr');
  await knop.focus();
  await page.keyboard.press('Space');
  await expect(knop).toHaveAttribute('aria-label', /: ja/);
  await page.keyboard.press('Enter');
  await expect(knop).toHaveAttribute('aria-label', /: misschien/);
  await expect(page.getByText('1 van 53 weekenden ingevuld')).toBeVisible();
});

test('KAL-7: Hele maand vult alleen de lege weekenden', async ({ page }) => {
  await page.goto('/#/formulier');
  const weekenden = april(page).locator('.band');
  await weekend(page, '9 apr').click(); // ja
  await weekend(page, '9 apr').click(); // misschien
  await april(page).getByRole('button', { name: 'Hele maand' }).click();
  await april(page).getByRole('button', { name: 'Lege weekenden van april op nee' }).click();
  await expect(weekenden.nth(1)).toHaveAttribute('aria-label', /: misschien/);
  for (const i of [0, 2, 3, 4]) await expect(weekenden.nth(i)).toHaveAttribute('aria-label', /: nee/);
  await expect(page.getByText('5 van 53 weekenden ingevuld')).toBeVisible();
});

test('NFR-9: de kalender past op 360 pixels zonder horizontaal scrollen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/#/formulier');
  await expect(april(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

// Swipen door de maanden (KAL-8 t/m KAL-12, AAN-91, AAN-92) op 390 pixels, ook in WebKit (iPhone 13).
const SMAL = { width: 390, height: 844 };
const inBeeld = (page) => page.evaluate(() => [...document.querySelectorAll('.jaar-m .mcal')]
  .filter((m) => { const r = m.getBoundingClientRect(); return r.left >= -1 && r.right <= window.innerWidth + 1; })
  .map((m) => m.getAttribute('aria-label')));
const maandInBeeld = (page, naam) => expect.poll(() => inBeeld(page)).toEqual([naam]);
const randInStrook = (page) => page.locator('.strip .col.cur');
async function smal(page, opties = {}) {
  await page.setViewportSize(SMAL);
  if (opties.rustig) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/formulier');
  await expect(page.locator('.jaar-m .blad').first()).toBeAttached();
}
// Een horizontale veeg: in Chromium een echt aanraakgebaar via CDP, in WebKit het wiel; mobiel WebKit kent geen wiel en geen CDP, daar scrollt het script de strook.
async function veeg(page, van) {
  await van.scrollIntoViewIfNeeded();
  const doos = await van.boundingBox();
  const x = Math.round(doos.x + doos.width / 2);
  const y = Math.round(doos.y + doos.height / 2);
  if (page.context().browser().browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - i * 26, y }] });
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(150); // zonder pauze eindigt het gebaar als fling en snapt de strook niet
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.wheel(260, 0).catch(() => page.locator('.jaar-m').evaluate((e) => e.scrollBy({ left: 260, behavior: 'smooth' })));
  }
}

test('KAL-8 KAL-10 AAN-91: op 390 pixels staat één maandblad in beeld, de eerste maand met een leeg weekend', async ({ page }) => {
  await smal(page);
  await maandInBeeld(page, 'Januari 2027');
  await expect(randInStrook(page)).toHaveAttribute('aria-label', /^Januari 2027/);
  await expect(page.locator('.jaar-m .blad')).toHaveCount(12);
});

test('KAL-10 AAN-91: met januari helemaal ingevuld opent de kalender op februari', async ({ page }) => {
  await page.setViewportSize(SMAL);
  await page.goto('/#/formulier');
  for (const naam of ['1 jan', '8 jan', '15 jan', '22 jan', '29 jan']) await page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: new RegExp(`^${naam}`) }).click();
  await expect(page.getByText('Opgeslagen', { exact: true })).toBeVisible();
  await page.reload();
  await maandInBeeld(page, 'Februari 2027');
});

test('KAL-9 KAL-12: Volgende maand en Vorige maand wisselen van blad, de rand en de aria-live-regel volgen', async ({ page }) => {
  await smal(page);
  await expect(page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: /^Vorige maand/ })).toHaveCount(0);
  await page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: 'Volgende maand: februari' }).click();
  await maandInBeeld(page, 'Februari 2027');
  await expect(randInStrook(page)).toHaveAttribute('aria-label', /^Februari 2027/);
  await expect(page.locator('.kal [aria-live="polite"].sr-only')).toHaveText('Februari 2027, 4 weekenden, 4 leeg');
  await page.getByRole('region', { name: 'Februari 2027' }).getByRole('button', { name: 'Vorige maand: januari' }).click();
  await maandInBeeld(page, 'Januari 2027');
  await expect(page.getByRole('region', { name: 'December 2027' }).getByRole('button', { name: /^Volgende maand/ })).toHaveCount(0);
});

test('KAL-9: een tik op een kolom in de jaarstrook brengt die maand in beeld', async ({ page }) => {
  await smal(page);
  await page.getByRole('button', { name: /^Oktober 2027, / }).click();
  await maandInBeeld(page, 'Oktober 2027');
  await expect(randInStrook(page)).toHaveAttribute('aria-label', /^Oktober 2027/);
  await expect(randInStrook(page)).toHaveCount(1);
  await expect(page.locator('.kal [aria-live="polite"].sr-only')).toContainText('Oktober 2027');
});

test('KAL-8: een horizontale veeg gaat naar de volgende maand en wisselt geen weekend', async ({ page }) => {
  await smal(page);
  await maandInBeeld(page, 'Januari 2027');
  const balk = page.getByRole('region', { name: 'Januari 2027' }).locator('.band').nth(1);
  await veeg(page, balk);
  await maandInBeeld(page, 'Februari 2027');
  await expect(page.getByText('0 van 53 weekenden ingevuld')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Januari 2027' }).locator('.band').nth(1)).toHaveAttribute('aria-label', /: niet ingevuld/);
  await expect.poll(() => page.locator('.jaar-m').evaluate((e) => e.scrollLeft % e.clientWidth)).toBeLessThan(2); // mandatory snap: de strook staat op een heel blad
});

test('KAL-8: de strook kan horizontaal scrollen (WebKit en Chromium) met scroll-snap en zonder overscroll', async ({ page }) => {
  await smal(page);
  const m = await page.locator('.jaar-m').evaluate((e) => ({ breed: e.scrollWidth > e.clientWidth, snap: getComputedStyle(e).scrollSnapType, over: getComputedStyle(e).overscrollBehaviorX, uitlijn: getComputedStyle(e.querySelector('.blad')).scrollSnapAlign }));
  expect(m.breed).toBe(true);
  expect(m.snap).toMatch(/x mandatory/);
  expect([undefined, 'contain']).toContain(m.over); // sommige WebKit-builds kennen de eigenschap niet
  expect(m.uitlijn).toMatch(/start/);
});

test('KAL-8: verticaal scrollen van de pagina werkt en laat de maand staan', async ({ page }) => {
  await smal(page);
  await maandInBeeld(page, 'Januari 2027');
  await page.mouse.move(200, 600);
  await page.mouse.wheel(0, 400).catch(() => page.evaluate(() => window.scrollBy(0, 400)));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await maandInBeeld(page, 'Januari 2027');
});

test('KAL-2 KAL-7 KAL-8: op 390 pixels doorloopt tikken de vier waarden en werkt Hele maand', async ({ page }) => {
  await smal(page);
  const knop = weekend(page, '9 apr');
  for (const label of ['ja', 'misschien', 'nee', 'niet ingevuld']) {
    await knop.click();
    await expect(knop).toHaveAttribute('aria-label', new RegExp(`: ${label}`));
  }
  await maandInBeeld(page, 'April 2027');
  await april(page).getByRole('button', { name: 'Hele maand' }).click();
  await april(page).getByRole('button', { name: 'Lege weekenden van april op ja' }).click();
  await expect(april(page).locator('.band').first()).toHaveAttribute('aria-label', /: ja/);
  await expect(page.getByText('5 van 53 weekenden ingevuld')).toBeVisible();
});

test('KAL-12: focus op een weekend in een andere maand schuift die maand in beeld', async ({ page }) => {
  await smal(page);
  await maandInBeeld(page, 'Januari 2027');
  await weekend(page, '16 apr').focus();
  await maandInBeeld(page, 'April 2027');
  await expect(randInStrook(page)).toHaveAttribute('aria-label', /^April 2027/);
  await expect(page.locator('.kal [aria-live="polite"].sr-only')).toContainText('April 2027, 5 weekenden');
});

test('KAL-11 AAN-92: met minder beweging staat de tekst er en beweegt er niets, tot de eerste wissel', async ({ page }) => {
  await smal(page, { rustig: true });
  const tekst = page.locator('.swipe-tekst').first();
  await expect(tekst).toBeVisible();
  await expect(tekst).toHaveText('Veeg naar links voor de volgende maand');
  expect(await page.locator('.blad .mcal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
  await page.waitForTimeout(1600);
  expect(await page.evaluate(() => localStorage.getItem('ww-swipe-gezien'))).toBeNull();
  await page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: 'Volgende maand: februari' }).click();
  await expect(tekst).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('ww-swipe-gezien'))).toBe('1');
});

test('KAL-11 AAN-92: de kalender beweegt bij openen en na 5 seconden stilte opnieuw, tot de eerste wissel', async ({ page }) => {
  await page.clock.install();
  await smal(page);
  const kal = page.locator('.kal');
  await expect(kal).toHaveClass(/swipe-nieuw/);
  await page.clock.runFor(600);
  await expect(kal).toHaveClass(/swipe-duw/);
  expect(await page.locator('.blad .mcal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('ww-duw');
  await expect(kal).not.toHaveClass(/swipe-duw/, { timeout: 3000 }); // animationend
  expect(await page.evaluate(() => localStorage.getItem('ww-swipe-gezien'))).toBeNull();
  await page.clock.runFor(5000);
  await expect(kal).toHaveClass(/swipe-duw/);
  await page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: 'Volgende maand: februari' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ww-swipe-gezien'))).toBe('1');
  await expect(kal).not.toHaveClass(/swipe-duw|swipe-nieuw/);
  await page.clock.runFor(6000);
  await expect(kal).not.toHaveClass(/swipe-duw/);
});

// KAL-11, AAN-92: de hint verschuift 48 px en duurt ongeveer 1,1 s; met minder beweging geen verschuiving.
const meetDuw = (page) => page.evaluate(() => {
  const mcal = document.querySelector('.blad .mcal');
  const anim = mcal.getAnimations().find((a) => a.animationName === 'ww-duw');
  if (!anim) return { duur: 0, max: Math.abs(new DOMMatrix(getComputedStyle(mcal).transform).m41), rechts: 0 };
  anim.pause();
  const duur = anim.effect.getComputedTiming().duration;
  let max = 0;
  let rechts = 0;
  for (let i = 0; i <= 80; i++) {
    anim.currentTime = (duur * i) / 80;
    const x = new DOMMatrix(getComputedStyle(mcal).transform).m41;
    max = Math.max(max, -x);
    rechts = Math.max(rechts, x);
  }
  anim.cancel();
  return { duur, max, rechts };
});

test('KAL-11 AAN-92: de veeghint verschuift 48 px naar links en 16 px terug in ongeveer 1,1 s', async ({ page }) => {
  await page.clock.install();
  await smal(page);
  await page.clock.runFor(600);
  await expect(page.locator('.kal')).toHaveClass(/swipe-duw/);
  const { duur, max, rechts } = await meetDuw(page);
  expect(duur).toBeGreaterThanOrEqual(1000);
  expect(duur).toBeLessThanOrEqual(1200);
  expect(max).toBeGreaterThan(46);
  expect(max).toBeLessThanOrEqual(48.5);
  expect(rechts).toBeGreaterThan(14);
  expect(rechts).toBeLessThanOrEqual(16.5);
});

test('AAN-92: met minder beweging verschuift het maandblad niet', async ({ page }) => {
  await page.clock.install();
  await smal(page, { rustig: true });
  await page.clock.runFor(6000);
  const { duur, max } = await meetDuw(page);
  expect(duur).toBe(0);
  expect(max).toBe(0);
});

test('KAL-11 AAN-92: na een wissel komt de beweging niet terug, ook niet na een herlaad', async ({ page }) => {
  await page.clock.install();
  await smal(page);
  await page.getByRole('region', { name: 'Januari 2027' }).getByRole('button', { name: 'Volgende maand: februari' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ww-swipe-gezien'))).toBe('1');
  await page.reload();
  await expect(page.locator('.jaar-m .blad').first()).toBeAttached();
  await page.clock.runFor(6000);
  await expect(page.locator('.kal')).not.toHaveClass(/swipe-nieuw|swipe-duw/);
  expect(await page.locator('.blad .mcal').first().evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
});

test('KAL-8: op mobiel staat de maand boven jaaroverzicht en legenda, op desktop eronder', async ({ page }) => {
  const boven = (sel) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top);
  await smal(page);
  expect(await boven('.jaar-m')).toBeLessThan(await boven('.kal-samen'));
  expect(await boven('.kal-samen')).toBeLessThan(await boven('.kal > .legenda'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(async () => (await boven('.kal-samen')) < (await boven('.jaar-m'))).toBe(true);
  expect(await boven('.kal > .legenda')).toBeLessThan(await boven('.jaar-m'));
});

test('NFR-9 KAL-8: op 360 pixels geen horizontale scroll van de pagina, de strook scrollt wel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/#/formulier');
  await expect(page.locator('.jaar-m .blad').first()).toBeAttached();
  await page.getByRole('button', { name: /^September 2027, / }).click();
  await maandInBeeld(page, 'September 2027'); // met voorkeursmaand en Hele maand in de kop
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.locator('.jaar-m').evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
});

test('KAL-8: op 1280 pixels zijn alle twaalf maanden zichtbaar, zonder pijlen', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/formulier');
  await expect(april(page)).toBeVisible();
  await expect(page.locator('.jaar-m .mcal')).toHaveCount(12);
  await expect(page.locator('.pijl').first()).toBeHidden(); // wel in de DOM, maar verborgen
  expect(await page.locator('.jaar-m').evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.jaar-m')).overflowX)).toBe('visible');
});
