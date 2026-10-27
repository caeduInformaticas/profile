import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, expect } from "@playwright/test";

// Read-only smoke check of a built preview or the deployed public website.
const origin = new URL(process.argv[2] || "https://my-digital-self-77.web.app")
  .origin;
const label = (process.argv[3] || "production").replace(/[^a-z0-9-]/gi, "");
const directory = `artifacts/ui/${label}`;
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
const exceptions = [];
page.on("pageerror", (error) => exceptions.push(error.message));
try {
  await page.goto(`${origin}/es`, { waitUntil: "domcontentloaded" });
  await expect(page.locator(".hero h1")).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const initialTitle = await page.locator(".hero h1").textContent();
  const projects = await page.locator(".project-card").count();
  assert.ok(projects > 0, "Expected published projects");
  await expect(page.locator(".hero-portrait img")).toBeVisible();
  await expect.poll(() => page.locator(".hero-portrait img").evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await page.screenshot({ path: `${directory}/desktop.png` });
  await page.screenshot({
    path: `${directory}/desktop-full.png`,
    fullPage: true,
  });
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Experiencia" })
    .click();
  await expect(page).toHaveURL(/#experience$/);
  const experiences = await page.locator(".experience-trigger").count();
  assert.ok(experiences > 0);
  await page.locator(".experience-trigger").first().click();
  await expect(page.locator(".experience-detail").first()).toBeVisible();
  assert.ok(
    (await page.locator(".experience-detail").first().textContent()).trim()
      .length > 0,
  );
  await page.screenshot({ path: `${directory}/experience.png` });
  const firstProject = await page
    .locator(".project-card")
    .first()
    .getAttribute("href");
  await page.goto(new URL(firstProject, origin).href, {waitUntil: "domcontentloaded"});
  await expect(page.locator(".case-hero h1")).toBeVisible();
  await page.screenshot({ path: `${directory}/project.png` });
  await page.getByRole("link", { name: "Cambiar a inglés" }).click();
  await expect(page).toHaveURL(/\/en\/projects\//);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/es`, {waitUntil: "domcontentloaded"});
  await expect(page.locator(".hero h1")).toHaveText(initialTitle);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "Mobile layout overflows",
  );
  await page.screenshot({ path: `${directory}/mobile.png` });
  await page.screenshot({
    path: `${directory}/mobile-full.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Menú", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Navegación móvil" }),
  ).toBeVisible();
  await page.screenshot({ path: `${directory}/mobile-menu.png` });
  await page.keyboard.press("Escape");
  await page.goto(`${origin}/es/experience`, {waitUntil: "domcontentloaded"});
  await expect(page).toHaveURL(/#experience$/);
  await page.goto(`${origin}/es/admin`, {waitUntil: "domcontentloaded"});
  await expect(
    page.getByRole("button", { name: "Continuar con Google", exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await expect(
    page.getByRole("button", { name: "Guardar borrador", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({ path: `${directory}/admin-sign-in.png` });
  await page.goto(`${origin}/es/pagina-inexistente`, {waitUntil: "domcontentloaded"});
  await expect(
    page.getByRole("heading", { name: "Este camino no lleva a un proyecto." }),
  ).toBeVisible();
  assert.deepEqual(exceptions, [], "Browser runtime exceptions");
  console.log(
    JSON.stringify({
      origin,
      projects,
      experiences,
      browserErrors: exceptions.length,
      screenshots: directory,
      status: "passed",
    }),
  );
} finally {
  await context.close();
  await browser.close();
}
