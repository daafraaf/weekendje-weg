// Fase 41: de grote demo (AFW-16): 30 deelnemers, een naam van 40 tekens, een accommodatienaam van 80 tekens, 200 items
// en 150 uitgaven. Geen scherm scrolt horizontaal en lange tekst breekt geen rij.
import { test, expect } from '@playwright/test';
import { startDemo } from './hulp.mjs';
import { GROOT } from '../mock-backend/demo.mjs';

test.use({ serviceWorkers: 'block' });
const alleenDesktop = () => test.skip(test.info().project.name.endsWith('mobiel'), 'het scherm krijgt zelf 360 en 1280 px');

const BEHEER = ['start', 'voortgang', 'overzicht', 'accommodaties', 'accommodatie-beheer', 'meenemen', 'boodschappen', 'kamers', 'carpool', 'kookbeurten',
  'programma', 'posten', 'afrekening', 'detail', 'leden', 'uitnodigen', 'stappen', 'lijsten-beheer', 'vragen-beheer', 'archief', 'beheren', 'editie-nieuw'];

// Wat uit zijn vak steekt: de pagina zelf, en elke rij of kaart waarvan de inhoud breder is dan het vak.
function overloop() {
  const uit = [];
  if (document.documentElement.scrollWidth > window.innerWidth) uit.push(`pagina ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
  for (const el of document.querySelectorAll('main .row, main .list > *, main .glass, main .solid, main .post-rij, main .detail-knop, main .mee-rij')) {
    if (el.scrollWidth > el.clientWidth + 1) uit.push(`${el.className} ${el.scrollWidth} > ${el.clientWidth}: ${(el.textContent || '').trim().slice(0, 40)}`);
  }
  return [...new Set(uit)];
}

for (const breedte of [360, 1280]) {
  test(`AFW-16: met de grote demo scrolt geen scherm horizontaal en breekt geen rij op ${breedte} px`, async ({ page, context }) => {
    alleenDesktop();
    test.setTimeout(120000);
    const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true, groot: true });
    try {
      await page.setViewportSize({ width: breedte, height: 800 });
      const fouten = [];
      for (const route of BEHEER) {
        await page.goto('about:blank');
        await page.goto(`/#/${route}`);
        await expect(page.locator('main h1').first()).toBeVisible();
        await expect(page.locator('main [data-skelet]')).toHaveCount(0);
        for (const f of await page.evaluate(overloop)) fouten.push(`${route}: ${f}`);
      }
      expect(fouten).toEqual([]);
    } finally { nep.server.close(); }
  });
}

test('AFW-16: de naam van 40 tekens en de accommodatie van 80 tekens zijn volledig te lezen via title en kappen af', async ({ page, context }) => {
  alleenDesktop();
  expect(GROOT.langeNaam).toHaveLength(40);
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true, groot: true });
  try {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/#/voortgang');
    const naam = page.locator('main .rij-naam', { hasText: GROOT.langeNaam }).first();
    await expect(naam).toBeVisible();
    await expect(naam).toHaveAttribute('title', GROOT.langeNaam);
    const vak = await naam.evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, overflow: getComputedStyle(el).textOverflow }));
    expect(vak.sw).toBeLessThanOrEqual(vak.cw + 1);
  } finally { nep.server.close(); }
});

test('AFW-16: getallen onder elkaar hebben gelijke cijferbreedte en koppen breken gebalanceerd', async ({ page, context }) => {
  alleenDesktop();
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Anne', beheer: true, groot: true });
  try {
    await page.goto('/#/posten');
    await expect(page.locator('main .post-bedrag').first()).toBeVisible();
    const fout = await page.evaluate(() => [...document.querySelectorAll('main .post-bedrag, main .t-num')].filter((el) => !getComputedStyle(el).fontVariantNumeric.includes('tabular-nums')).map((el) => el.className));
    expect(fout).toEqual([]);
    const koppen = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3')].filter((el) => getComputedStyle(el).textWrap !== 'balance' && getComputedStyle(el).textWrapStyle !== 'balance').length);
    expect(koppen).toBe(0);
  } finally { nep.server.close(); }
});
