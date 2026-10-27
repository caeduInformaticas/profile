import { test, expect, type Page } from "@playwright/test";
import { demoContent } from "../../packages/content/src/defaults";
import { mkdir } from "node:fs/promises";

async function seed(
  page: Page,
  customize?: (data: typeof demoContent) => void,
) {
  const content = structuredClone(demoContent);
  content.profile.portraitUrl = "/assets/caedu-ia-profile.png";
  customize?.(content);
  await page.addInitScript((data) => {
    if (!localStorage.getItem("ui-seeded")) {
      localStorage.setItem("portfolio-demo-published-v1", JSON.stringify(data));
      localStorage.setItem("portfolio-demo-draft-v1", JSON.stringify(data));
      localStorage.setItem("ui-seeded", "true");
    }
  }, content);
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBeTruthy();
}

test("navigation, featured order, experience, resources and locale work together", async ({
  page,
}) => {
  await seed(page, (data) => {
    data.projects[0].featured = false;
    data.projects[1].featured = true;
    data.projects[2].featured = false;
    data.media[1].url = "https://drive.google.com/drive/folders/example";
  });
  await page.goto("/es");
  await expect(page.locator(".project-card").first()).toContainText("fintech");
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Experiencia" })
    .click();
  await expect(page).toHaveURL(/#experience$/);
  await page.locator(".experience-trigger").nth(1).click();
  await expect(
    page.locator(".experience-item").nth(1).getByRole("list"),
  ).toContainText("Entrevistas abiertas");
  await page.getByRole("link", { name: "Cambiar a inglés" }).click();
  await expect(page).toHaveURL(/\/en\/#experience$/);
  await expect(page.locator("#experience h2")).toContainText("From code");
  await page.goto("/es/projects/homengine");
  await expect(
    page.getByRole("link", { name: "Abrir recurso externo" }),
  ).toHaveAttribute("href", "https://drive.google.com/drive/folders/example");
  await page
    .getByRole("link", { name: "Volver a proyectos", exact: true })
    .click();
  await expect(page).toHaveURL(/#projects$/);
  await page.goto("/es/experience");
  await expect(page).toHaveURL(/#experience$/);
  await page.goto("/es/no-existe");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Este camino",
  );
});

test("mobile menu supports keyboard, escape, focus return and navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  await page.goto("/es");
  const button = page.getByRole("button", { name: "Menú", exact: true });
  await button.click();
  await expect(
    page.getByRole("navigation", { name: "Navegación móvil" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await button.click();
  await page
    .getByRole("navigation", { name: "Navegación móvil" })
    .getByRole("link", { name: /Experiencia/ })
    .click();
  await expect(page).toHaveURL(/#experience$/);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await noOverflow(page);
});

test("editor preserves translations, previews privately, saves draft and publishes", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/es/admin");
  await expect(
    page.getByRole("heading", { name: "Tu perfil profesional" }),
  ).toBeVisible();
  await page
    .getByLabel("Titular principal · ES", { exact: true })
    .fill("Diseño productos con claridad y propósito.");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page
    .getByLabel("Titular principal · EN", { exact: true })
    .fill("Building products with clarity and purpose.");
  await page.getByRole("button", { name: "Español", exact: true }).click();
  await expect(
    page.getByLabel("Titular principal · ES", { exact: true }),
  ).toHaveValue("Diseño productos con claridad y propósito.");
  await page.getByRole("button", { name: "Vista previa", exact: true }).click();
  const preview = page.getByRole("dialog", {
    name: "Vista previa del borrador",
  });
  await expect(preview.getByRole("heading", { level: 1 })).toHaveText(
    "Diseño productos con claridad y propósito.",
  );
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("portfolio-demo-published-v1")!).profile
          .heroTitle.es,
    ),
  ).toBe(demoContent.profile.heroTitle.es);
  await preview.locator(".project-card").first().click();
  await expect(preview.getByRole("heading", { level: 1 })).toContainText(
    "HomEngine",
  );
  await preview
    .getByRole("button", { name: "Cerrar / Close", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Guardar borrador", exact: true }),
  ).toBeDisabled();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("portfolio-demo-draft-v1")!).profile
          .heroTitle.en,
    ),
  ).toBe("Building products with clarity and purpose.");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Revisar publicación" }),
  ).toContainText("proyectos incluidos");
  await page
    .getByRole("button", { name: "Confirmar publicación", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Ver web", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Diseño productos con claridad y propósito.",
  );
});

test("editor prevents accidental discard and rejects malformed imports", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/es/admin");
  await page
    .getByLabel("Nombre completo", { exact: true })
    .fill("Edición sin guardar");
  await page.getByRole("button", { name: "Ver web", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "¿Salir sin guardar?" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Seguir editando", exact: true })
    .click();
  await expect(page.getByLabel("Nombre completo", { exact: true })).toHaveValue(
    "Edición sin guardar",
  );
  await page
    .locator('input[accept="application/json"]')
    .setInputFiles({
      name: "invalid.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({ ...demoContent, experience: [{ id: "bad" }] }),
      ),
    });
  await expect(page.getByRole("alert")).toContainText("No se pudo importar");
  await expect(page.getByLabel("Nombre completo", { exact: true })).toHaveValue(
    "Edición sin guardar",
  );
  await page.getByRole("button", { name: "Ver web", exact: true }).click();
  await page
    .getByRole("button", { name: "Descartar y salir", exact: true })
    .click();
  await expect(page).toHaveURL(/\/es$/);
});

test("filters show an empty state; invalid media is recoverable", async ({
  page,
}) => {
  await seed(page, (data) => {
    data.projects = data.projects.filter((item) => item.category !== "ai");
    data.media[0].url = "javascript:alert(1)";
  });
  await page.goto("/es");
  await page.getByRole("button", { name: "IA aplicada", exact: true }).click();
  await expect(
    page.getByText("Pronto habrá más proyectos aquí."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ver todos", exact: true }).click();
  await expect(page.locator(".project-card")).toHaveCount(2);
  await page.goto("/es/projects/homengine");
  await expect(page.getByText("El enlace no es válido.")).toBeVisible();
});

for (const width of [360, 390, 768, 1440]) {
  for (const locale of ["es", "en"]) {
    test(`responsive ${locale} at ${width}px with full content`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await seed(page);
      await mkdir("artifacts/ui", { recursive: true });
      await page.goto(`/${locale}`);
      await expect(page.locator(".hero h1")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await noOverflow(page);
      await page.screenshot({
        path: `artifacts/ui/home-${locale}-${width}.png`,
        fullPage: true,
      });
      await page.screenshot({
        path: `artifacts/ui/home-viewport-${locale}-${width}.png`,
      });
      await page.goto(`/${locale}/projects/homengine`);
      await expect(page.locator(".case-hero h1")).toBeVisible();
      await noOverflow(page);
      await page.screenshot({
        path: `artifacts/ui/project-${locale}-${width}.png`,
        fullPage: true,
      });
      await page.goto(`/${locale}/admin`);
      await expect(page.locator(".editor-surface")).toBeVisible();
      await noOverflow(page);
      if (width < 900)
        await page
          .getByLabel(
            locale === "es" ? "Sección del editor" : "Editor section",
            { exact: true },
          )
          .selectOption("experience");
      else
        await page
          .locator(".admin-sidebar")
          .getByRole("button", {
            name: locale === "es" ? "Experiencia" : "Experience",
            exact: true,
          })
          .click();
      await page.locator(".editor-record summary").nth(1).click();
      await noOverflow(page);
      await page.screenshot({
        path: `artifacts/ui/admin-${locale}-${width}.png`,
        fullPage: true,
      });
      await page
        .locator(".editor-record[open] textarea")
        .last()
        .scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `artifacts/ui/admin-viewport-${locale}-${width}.png`,
      });
    });
  }
}

test("200 percent layout and reduced motion preserve controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 720, height: 500 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page);
  await page.goto("/es");
  await noOverflow(page);
  expect(
    await page
      .locator(".public-content")
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe("none");
  await page.goto("/es/admin");
  await page
    .getByLabel("Sección del editor", { exact: true })
    .selectOption("projects");
  await page.locator(".editor-record summary").first().click();
  await noOverflow(page);
  await expect(
    page.getByRole("button", { name: "Publicar", exact: true }),
  ).toBeVisible();
});
