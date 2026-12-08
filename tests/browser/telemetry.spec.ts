import { test, expect, type Page } from '@playwright/test';
import { demoContent } from '../../packages/content/src/defaults';
import { createCollector } from '../../apps/telemetry/src/handler';

type WireEvent = { name: string; page: string; params: Record<string, unknown>; count?: number };
async function setup(page: Page, preferences?: { basic: boolean; optional: string }, gpc = false) {
  const logs: { events: WireEvent[] }[] = [];
  const requests: string[] = [];
  let now = 0;
  const collect = createCollector({ origins: () => ['http://127.0.0.1:4177'], enabled: () => true, now: () => { now += 1000; return now; }, log: (entry) => logs.push(entry as { events: WireEvent[] }) });
  await page.route('**/api/telemetry', async (route) => {
    const request = route.request();
    requests.push(request.postData() || '');
    const result = collect({ method: request.method(), headers: await request.allHeaders(), rawBody: Buffer.from(request.postData() || '') });
    await route.fulfill({ status: result.status, headers: { 'Cache-Control': 'no-store' } });
  });
  await page.addInitScript(({ content, preferences, gpc }) => {
    content.profile.email = 'public@example.com'; content.profile.linkedin = 'https://linkedin.com/in/public-example';
    content.profile.github = 'https://github.com/public-example'; content.profile.resumeUrl = '/assets/resume.pdf?token=DO_NOT_COLLECT';
    localStorage.setItem('portfolio-demo-published-v1', JSON.stringify(content));
    localStorage.setItem('portfolio-demo-draft-v1', JSON.stringify(content));
    if (preferences && !sessionStorage.getItem('preference-seeded')) {
      localStorage.setItem('portfolio-privacy-v1', JSON.stringify({ ...preferences, expiresAt: Date.now() + 86400000 }));
      sessionStorage.setItem('preference-seeded', 'true');
    }
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: gpc });
  }, { content: structuredClone(demoContent), preferences, gpc });
  return { logs, requests, events: () => logs.flatMap((entry) => entry.events) };
}
async function flush(page: Page) {
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.waitForTimeout(150);
}
async function googleCalls(page: Page) { return page.evaluate(() => (window as unknown as { __googleCalls?: { type: string; value?: unknown }[] }).__googleCalls || []); }
async function preferences(page: Page) {
  await page.getByRole('button', { name: 'Preferencias de privacidad', exact: true }).first().click();
  return page.getByRole('dialog', { name: 'Preferencias de privacidad' });
}

test('pending and rejected Google consent still collect basic clicks without identifiers', async ({ page, context }) => {
  const observed = await setup(page);
  await page.goto('/es?email=PRIVATE@example.com&token=DO_NOT_COLLECT');
  await expect(page.locator('.project-card').first()).toBeVisible();
  await page.getByRole('button', { name: 'Rechazar analítica opcional', exact: true }).click();
  await page.getByRole('button', { name: 'Ingeniería', exact: true }).click();
  await flush(page);
  expect(observed.events().filter((e) => e.name === 'page_view')).toHaveLength(1);
  expect(observed.events().some((e) => e.name === 'project_filter')).toBe(true);
  expect(await googleCalls(page)).toEqual([]);
  expect(observed.requests.join('')).not.toMatch(/PRIVATE|DO_NOT_COLLECT|email=|user_id|client_id|cookie|remoteIp/);
  expect(await context.cookies()).toEqual([]);
  const saved = await page.evaluate(() => Object.keys(localStorage).filter((key) => !key.startsWith('portfolio-demo-')));
  expect(saved).toEqual(['portfolio-privacy-v1']);
});

for (const basic of [false, true]) for (const optional of ['rejected', 'accepted']) {
  test(`independent preferences basic=${basic} optional=${optional}`, async ({ page }) => {
    const observed = await setup(page, { basic, optional });
    await page.goto('/es');
    await expect(page.locator('.project-card').first()).toBeVisible();
    if (optional === 'accepted') await expect.poll(async () => (await googleCalls(page)).some((c) => c.type === 'analytics_init')).toBe(true);
    await flush(page);
    expect(observed.events().some((e) => e.name === 'page_view')).toBe(basic);
    expect((await googleCalls(page)).some((c) => c.type === 'analytics_init')).toBe(optional === 'accepted');
  });
}

test('withdrawal empties queue, disables Google and persists independently', async ({ page }) => {
  const observed = await setup(page, { basic: true, optional: 'accepted' });
  await page.goto('/es');
  await expect.poll(async () => (await googleCalls(page)).some((c) => c.type === 'performance_init')).toBe(true);
  await flush(page);
  const dialog = await preferences(page);
  await dialog.getByRole('checkbox', { name: 'Estadísticas básicas' }).uncheck();
  await dialog.getByRole('checkbox', { name: 'Analítica opcional de Google' }).uncheck();
  await dialog.getByRole('button', { name: 'Guardar preferencias' }).click();
  const before = observed.requests.length;
  await page.getByRole('button', { name: 'Ingeniería', exact: true }).click();
  await flush(page);
  expect(observed.requests).toHaveLength(before);
  const calls = await googleCalls(page);
  expect(calls.some((c) => c.type === 'analytics_enabled' && c.value === false)).toBe(true);
  expect(calls.some((c) => c.type === 'performance_instrumentationEnabled' && c.value === false)).toBe(true);
  await page.reload(); await expect(page.locator('.project-card').first()).toBeVisible(); await flush(page);
  expect(observed.requests).toHaveLength(before);
  expect(await googleCalls(page)).toEqual([]);
});

test('withdrawing while Google loads prevents initialization', async ({ page }) => {
  await setup(page);
  await page.addInitScript(() => { (window as unknown as { __googleDelay: number }).__googleDelay = 1200; });
  await page.goto('/es');
  await page.getByRole('button', { name: 'Aceptar analítica opcional', exact: true }).click();
  const dialog = await preferences(page);
  await dialog.getByRole('checkbox', { name: 'Analítica opcional de Google' }).uncheck();
  await dialog.getByRole('button', { name: 'Guardar preferencias' }).click();
  await page.waitForTimeout(1400);
  expect((await googleCalls(page)).some((c) => c.type === 'analytics_init' || c.type === 'performance_init')).toBe(false);
});

test('SPA navigation excludes anchors and private preview; GPC disables browser measurement', async ({ page }) => {
  const observed = await setup(page, { basic: true, optional: 'rejected' });
  await page.goto('/es');
  await page.locator('.desktop-nav a').first().click();
  await flush(page);
  expect(observed.events().filter((e) => e.name === 'page_view')).toHaveLength(1);
  await page.locator('a.project-card').first().click();
  await expect(page).toHaveURL(/projects/);
  await expect(page.locator('.case-study h1')).toBeVisible();
  await flush(page);
  expect(observed.events().filter((e) => e.name === 'page_view')).toHaveLength(2);
  expect(observed.events().some((e) => e.name === 'project_view')).toBe(true);
  await page.goBack(); await expect(page.locator('.projects-grid')).toBeVisible(); await flush(page);
  expect(observed.events().filter((e) => e.name === 'page_view')).toHaveLength(3);
  const before = observed.requests.length;
  await page.goto('/es/admin');
  await expect(page.locator('.admin-app')).toBeVisible();
  await flush(page);
  expect(observed.requests).toHaveLength(before);
});

test('GPC overrides stored acceptance; privacy works without content and on mobile', async ({ page }) => {
  const observed = await setup(page, { basic: true, optional: 'accepted' }, true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/es/privacy');
  await expect(page.getByRole('heading', { name: 'Privacidad y medición' })).toBeVisible();
  const dialog = await preferences(page);
  await expect(dialog.getByRole('checkbox', { name: 'Estadísticas básicas' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Guardar preferencias' }).click();
  await flush(page);
  expect(observed.requests).toHaveLength(0);
  expect(await googleCalls(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
