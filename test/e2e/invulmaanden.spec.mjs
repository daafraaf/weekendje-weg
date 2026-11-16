// Fase 43: invulbare maanden kiezen (EDI-13, EDI-14, KAL-1, KAL-10, AAN-105).
import { test, expect } from '@playwright/test';
import { startDemo, koppelNep, beheerNaar } from './hulp.mjs';
import { hashToken } from '../../src/server/crypto.js';
import { nodeSha256 } from '../mock-backend/memorystore.mjs';

test.use({ serviceWorkers: 'block' });

const BAS = 'lokaal-bas'; // sessie van Bas in de tweede context
const VIER = ['2027-04', '2027-05', '2027-09', '2027-10'];
const maand = (page, naam) => page.getByRole('region', { name: `${naam} 2027`, exact: true });
const maanden = (page) => page.getByRole('region', { name: /^[A-Z][a-z]+ 2027$/ });

for (const breedte of [390, 1280]) {
  test(`EDI-14 KAL-1 AAN-105: op ${breedte} px kiest de organisator juni erbij en ziet Bas juni na verversen`, async ({ page, context, browser }) => {
    test.skip(!test.info().project.name.endsWith('desktop'), 'de breedte zet de test zelf');
    const { nep, demo } = await startDemo(context, {
      stap: 'invullen', als: 'Anne', beheer: true,
      aanpassen: (seed, d) => {
        seed.Edities.find((e) => e.jaar === 2027).invulmaanden = VIER;
        // Bas vulde in toen juni nog niet kon: zijn antwoord van 11 juni gaat eruit.
        const a = seed.Antwoorden.find((x) => x.deelnemerId === d.deelnemerIds[2027].Bas);
        a.data = { ...a.data, beschikbaarheid: Object.fromEntries(Object.entries(a.data.beschikbaarheid).filter(([k]) => !k.startsWith('2027-06'))) };
      },
    });
    // Bas in een eigen context op dezelfde nepbackend.
    nep.store.nieuwVerzoek();
    nep.store.voegToe('Sessies', { tokenHash: hashToken(nodeSha256, BAS), soort: 'deelnemer', subjectId: demo.deelnemerIds[2027].Bas, verloopt: '2099-01-01T00:00:00.000Z' });
    nep.store.flush();
    const tweede = await browser.newContext({ baseURL: test.info().project.use.baseURL, serviceWorkers: 'block', viewport: { width: breedte, height: 844 } });
    try {
      await page.setViewportSize({ width: breedte, height: 844 });
      await koppelNep(tweede, nep, { token: BAS });
      const bas = await tweede.newPage();
      await bas.goto('/#/formulier');
      await expect(maand(bas, 'April')).toBeAttached();
      await expect(maanden(bas)).toHaveCount(4);
      await expect(maand(bas, 'Juni')).toHaveCount(0);
      await expect(bas.getByText('De maanden waarin het weekend kan vallen.', { exact: false })).toBeVisible();

      await page.goto('/#/start');
      await beheerNaar(page, 'Stappen');
      const blok = page.getByRole('region', { name: 'Maanden om in te vullen' });
      await expect(blok.getByLabel('April', { exact: true })).toBeChecked();
      await expect(blok.getByLabel('April voorkeursmaand')).toBeChecked();
      await expect(blok.getByLabel('Juni voorkeursmaand')).toBeDisabled();
      await blok.getByLabel('Juni', { exact: true }).check();
      await blok.getByRole('button', { name: 'Maanden opslaan' }).click();
      await expect(page.getByText('De maanden zijn opgeslagen.')).toBeVisible();
      nep.store.nieuwVerzoek();
      expect(nep.store.lees('Edities').find((e) => e.jaar === 2027).invulmaanden).toEqual(['2027-04', '2027-05', '2027-06', '2027-09', '2027-10']);

      await bas.reload();
      await expect(maand(bas, 'Juni')).toBeAttached();
      await expect(maanden(bas)).toHaveCount(5);
      await expect(maand(bas, 'Juni').locator('.band.b-leeg')).toHaveCount(4); // 4, 11, 18 en 25 juni, leeg
    } finally { await tweede.close(); nep.server.close(); }
  });
}

test('EDI-13: Nieuwe editie toont de maanden van de periode, standaard de voorkeursmaanden, en een uitgevinkte maand verliest de ster', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'afgerond', als: 'Anne', beheer: true });
  try {
    await page.goto('/#/start');
    await beheerNaar(page, 'Nieuwe editie');
    const blok = page.locator('.mr-raster');
    await expect(blok.locator('input[type=checkbox]:not([id$=voorkeur])')).toHaveCount(12);
    for (const naam of ['April', 'Mei', 'September', 'Oktober']) {
      await expect(blok.getByLabel(naam, { exact: true })).toBeChecked();
      await expect(blok.getByLabel(`${naam} voorkeursmaand`)).toBeChecked();
    }
    await expect(blok.getByLabel('Juni', { exact: true })).not.toBeChecked();
    await blok.getByLabel('Mei', { exact: true }).uncheck();
    await expect(blok.getByLabel('Mei voorkeursmaand')).not.toBeChecked();
    await expect(blok.getByLabel('Mei voorkeursmaand')).toBeDisabled();
  } finally { nep.server.close(); }
});
