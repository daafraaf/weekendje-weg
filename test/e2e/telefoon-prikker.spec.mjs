// Fase 42: feedback op de telefoon en Weekendje prikker (KAL-11, KAL-13, NAV-12, NAV-16, OVZ-5, OVZ-8, ACC-1, AFW-17,
// AFW-18, AAN-63, AAN-92, AAN-104).
import { test, expect } from '@playwright/test';
import { startDemo } from './hulp.mjs';

test.use({ serviceWorkers: 'block' });

const main = (page) => page.getByRole('main');
const editie2027 = (nep) => { nep.store.nieuwVerzoek(); return nep.store.lees('Edities').find((e) => e.jaar === 2027); };
const legVast = (page) => main(page).getByRole('button', { name: /^Leg .* vast$/ });

// Hoogte, regels en plek van de maandkop van één maand.
const maandKop = (page, naam) => page.getByRole('region', { name: `${naam} 2027` }).locator('.mh').evaluate((mh) => {
  const regels = (el) => {
    if (!el) return 0;
    const s = getComputedStyle(el);
    const lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.3;
    return Math.round(el.getBoundingClientRect().height / lh);
  };
  const titel = mh.querySelector('.t-h3');
  const pref = mh.querySelector('.prefmerk');
  return {
    hoogte: mh.getBoundingClientRect().height,
    titelRegels: regels(titel),
    titelBreed: titel.scrollWidth <= titel.clientWidth + 1,
    prefRegels: regels(pref),
    prefOnder: pref ? pref.getBoundingClientRect().top >= titel.getBoundingClientRect().bottom - 1 : null,
    prefMidden: pref ? Math.abs((pref.getBoundingClientRect().left + pref.getBoundingClientRect().right) / 2 - (mh.getBoundingClientRect().left + mh.getBoundingClientRect().right) / 2) : null,
  };
});

test('KAL-13: op 360 en 375 px staan maandnaam en voorkeursmaand elk op één regel en is de kop bij elke maand even hoog', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Bas' });
  try {
    for (const breedte of [360, 375]) {
      await page.setViewportSize({ width: breedte, height: 812 });
      await page.goto('about:blank');
      await page.goto('/#/formulier');
      await expect(page.locator('.jaar-m .blad').first()).toBeAttached();
      const maart = await maandKop(page, 'Maart');
      expect(maart.prefRegels).toBe(0);
      for (const naam of ['April', 'Mei', 'September']) {
        const kop = await maandKop(page, naam);
        const bij = `${breedte} ${naam}`;
        expect(kop.titelRegels, bij).toBe(1);
        expect(kop.titelBreed, `${bij} past`).toBe(true);
        expect(kop.prefRegels, bij).toBe(1);
        expect(kop.prefOnder, bij).toBe(true);
        expect(kop.prefMidden, `${bij} gecentreerd`).toBeLessThanOrEqual(2);
        expect(Math.abs(kop.hoogte - maart.hoogte), `${bij} even hoog als maart`).toBeLessThanOrEqual(1);
      }
    }
  } finally { nep.server.close(); }
});

test('NAV-12 NAV-16: op 375 px blijven alle zeven iconen bij elke wissel op hun plek en maat, zonder zichtbare tekst', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Bas' });
  try {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/#/start');
    const menu = page.getByRole('navigation', { name: 'Menu' });
    await expect(menu.getByRole('link')).toHaveCount(7);
    const hrefs = await menu.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    const meet = () => menu.evaluate((m) => ({
      iconen: [...m.querySelectorAll('a svg')].map((s) => { const r = s.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }),
      tekst: [...m.querySelectorAll('a')].filter((a) => [...a.querySelectorAll('span')].some((s) => s.getBoundingClientRect().width > 0)).length,
    }));
    let eerste = null;
    for (const href of hrefs) {
      await menu.locator(`a[href="${href}"]`).click();
      await expect(menu.locator(`a[href="${href}"]`)).toHaveAttribute('aria-current', 'page');
      await page.waitForTimeout(250); // overgangen van kleur en ovaal
      const nu = await meet();
      expect(nu.tekst, href).toBe(0);
      expect(nu.iconen).toHaveLength(7);
      if (!eerste) { eerste = nu.iconen; continue; }
      nu.iconen.forEach((doos, i) => doos.forEach((w, j) => expect(Math.abs(w - eerste[i][j]), `${href} icoon ${i}`).toBeLessThanOrEqual(1)));
    }
  } finally { nep.server.close(); }
});

test('AFW-17: op Uitgave toevoegen zijn omschrijving, bedrag en categorie even hoog, ook na het kiezen van een categorie', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'afrekenen', als: 'Bas' });
  try {
    await page.goto('/#/posten');
    await page.getByRole('button', { name: 'Uitgave toevoegen' }).click();
    const maten = () => page.evaluate(() => ['#pb-omschrijving', '#pb-bedrag', '#pb-categorie'].map((s) => {
      const el = document.querySelector(s);
      const c = getComputedStyle(el);
      return { h: el.getBoundingClientRect().height, radius: c.borderTopLeftRadius, rand: c.borderTopWidth, links: c.paddingLeft, pijl: c.backgroundImage };
    }));
    const controleer = (m) => {
      for (const v of m.slice(1)) {
        expect(Math.abs(v.h - m[0].h)).toBeLessThanOrEqual(1);
        expect(v.radius).toBe(m[0].radius);
        expect(v.rand).toBe(m[0].rand);
        expect(v.links).toBe(m[0].links);
      }
      expect(m[2].pijl).toMatch(/^url\("data:image\/svg\+xml/);
    };
    controleer(await maten());
    const opties = await page.locator('#pb-categorie option').evaluateAll((os) => os.map((o) => o.value));
    await page.locator('#pb-categorie').selectOption(opties[opties.length - 1]);
    controleer(await maten());
  } finally { nep.server.close(); }
});

test('AFW-18: enterkeyhint op Invullen en Uitgaven, codes en bedragen zonder hoofdletter, tooltip op icoonknoppen', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Bas' });
  try {
    const hints = () => main(page).locator('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=date]):not([readonly]):not([disabled])')
      .evaluateAll((els) => els.map((e) => e.getAttribute('enterkeyhint')));
    await page.goto('/#/formulier');
    await expect(page.locator('#wp')).toBeVisible();
    const invullen = await hints();
    expect(invullen.length).toBeGreaterThan(0);
    for (const h of invullen) expect(['next', 'done']).toContain(h);
    await page.goto('/#/posten');
    await page.getByRole('button', { name: 'Uitgave toevoegen' }).click();
    await expect(page.locator('#pb-omschrijving')).toHaveAttribute('enterkeyhint', 'next');
    const uitgave = await hints();
    for (const h of uitgave) expect(['next', 'done']).toContain(h);
    expect(uitgave[uitgave.length - 1]).toBe('done');
    await expect(page.locator('#pb-bedrag')).toHaveAttribute('autocapitalize', 'off');
    await expect(main(page).getByRole('button', { name: 'Sluiten' })).toHaveAttribute('title', 'Sluiten');
  } finally { nep.server.close(); }
});

test('AFW-18: op 1280 px is Naar de inhoud de eerste tabstop en zet de focus op de inhoud', async ({ page, context }) => {
  test.skip(test.info().project.name.endsWith('mobiel'), 'desktop');
  const { nep } = await startDemo(context, { stap: 'invullen', als: 'Bas' });
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/#/start');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const link = page.getByRole('link', { name: 'Naar de inhoud' });
    // De eerste bedienbare plek in de pagina. WebKit slaat links over met Tab (instelling van Safari), daar focust de test zelf.
    expect(await page.evaluate(() => document.querySelector('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').className)).toBe('naar-inhoud');
    if (test.info().project.name.startsWith('webkit')) await link.focus();
    else await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#inhoud')).toBeFocused();
    expect(page.url()).toContain('#/start');
  } finally { nep.server.close(); }
});

test('OVZ-5: de prikker toont de voorkeursdatum en precies drie blokken onder Ook goed, geen datum twee keer', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'overzicht', als: 'Bas' });
  try {
    await page.goto('/#/overzicht');
    const voorkeur = main(page).getByRole('region', { name: 'Voorkeursdatum' });
    await expect(voorkeur.locator('.wk-kaart')).toHaveCount(1);
    await expect(main(page).getByRole('list', { name: 'Ook goed' }).getByRole('listitem')).toHaveCount(3);
    const datums = await main(page).locator('.wk-kaart').evaluateAll((els) => els.map((e) => e.dataset.vrijdag));
    expect(datums).toHaveLength(4);
    expect(new Set(datums).size).toBe(4);
    // OVZ-8: een deelnemer kan niet tikken.
    await expect(legVast(page)).toHaveCount(0);
    await expect(main(page).getByRole('button', { name: 'Ander weekend kiezen' })).toHaveCount(0);
  } finally { nep.server.close(); }
});

test('OVZ-8 ACC-1 AAN-104: de organisator tikt op plek 3, het weekend ligt vast en Ongedaan maken maakt het weer los', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'overzicht', als: 'Anne', beheer: true });
  try {
    await page.goto('/#/overzicht');
    await expect(legVast(page)).toHaveCount(4);
    const plek3 = legVast(page).nth(2);
    await expect(plek3).toContainText('Leg vast');
    const vrijdag = await plek3.getAttribute('data-vrijdag');
    expect(await plek3.evaluate((e) => e.tagName)).toBe('BUTTON');
    await plek3.click();
    const meldingen = page.getByRole('region', { name: 'Meldingen' });
    await expect(meldingen.getByText(/^Het weekend is vastgelegd:/)).toBeVisible();
    expect(editie2027(nep).vastgelegdWeekend).toBe(vrijdag);
    // AAN-104: vastgelegd zijn de blokken geen knop meer; het blok van dat weekend zegt Vastgelegd.
    await expect(legVast(page)).toHaveCount(0);
    await expect(main(page).locator(`.wk-kaart[data-vrijdag="${vrijdag}"] .wk-vast`)).toHaveText('Vastgelegd');
    await meldingen.getByRole('button', { name: 'Ongedaan maken' }).click();
    await expect.poll(() => editie2027(nep).vastgelegdWeekend).toBe('');
    await expect(legVast(page)).toHaveCount(4);
  } finally { nep.server.close(); }
});

test('ACC-1 AAN-63 AAN-104: Ander weekend kiezen legt een weekend uit de lijst vast', async ({ page, context }) => {
  const { nep } = await startDemo(context, { stap: 'overzicht', als: 'Anne', beheer: true });
  try {
    await page.goto('/#/overzicht');
    const top = await legVast(page).evaluateAll((els) => els.map((e) => e.dataset.vrijdag));
    await main(page).getByRole('button', { name: 'Ander weekend kiezen' }).click();
    const keuze = main(page).getByRole('group', { name: 'Ander weekend kiezen' });
    const opties = await keuze.locator('select option').evaluateAll((os) => os.map((o) => o.value));
    const ander = opties.find((v) => !top.includes(v));
    await keuze.getByLabel('Kies uit alle weekenden').selectOption(ander);
    await keuze.getByRole('button', { name: 'Leg dit weekend vast' }).click();
    await expect(main(page).getByText(/^Het weekend is vastgelegd:/)).toBeVisible();
    expect(editie2027(nep).vastgelegdWeekend).toBe(ander);
    await expect(main(page).getByRole('region', { name: 'Vastgelegd weekend' }).locator('.wk-vast')).toBeVisible();
  } finally { nep.server.close(); }
});
