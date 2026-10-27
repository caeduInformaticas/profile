import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  connectAuthEmulator,
  signInWithCustomToken,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  writeBatch,
} from "firebase/firestore";
import { demoContent } from "../../packages/content/src/defaults";
import { toPublishedContent } from "../../packages/content/src/publication";

const projectId = "demo-portfolio-security";
const app = initializeApp(
  { projectId, apiKey: "fake-api-key", appId: "test-owner-ui" },
  "owner-ui-tests",
);
const auth = getAuth(app),
  db = getFirestore(app);
connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
connectFirestoreEmulator(db, "127.0.0.1", 8080);
let ownerUid = "";
const initial = structuredClone(demoContent);
initial.projects.push({
  ...structuredClone(initial.projects[0]),
  id: "private-project",
  slug: "private-project",
  published: false,
  mediaIds: ["private-asset"],
});
initial.media.push({
  ...structuredClone(initial.media[0]),
  id: "private-asset",
  projectId: "private-project",
  url: "https://example.test/private.png",
});

async function signInBrowser(page: Page, uid: string) {
  await page.goto("/es/admin");
  await expect(
    page.getByRole("button", { name: "Continuar con Google", exact: true }),
  ).toBeVisible();
  // Use the app's SDK instance against the Auth emulator, never production credentials.
  const moduleSource = await (
    await page.request.get("/src/lib/adminFirebase.ts")
  ).text();
  const sdk = moduleSource.match(
    /from\s+["']([^"']*firebase_auth[^"']*)["']/,
  )?.[1];
  expect(sdk).toBeTruthy();
  await page.evaluate(
    async ({ sdkPath, uidValue }) => {
      const appModule = "/src/lib/adminFirebase.ts";
      const [{ auth: browserAuth }, { signInWithCustomToken: signIn }] =
        await Promise.all([import(appModule), import(sdkPath)]);
      await signIn(browserAuth, JSON.stringify({ uid: uidValue }));
    },
    { sdkPath: sdk!, uidValue: uid },
  );
}
test.beforeAll(async () => {
  const rules = await readFile("firestore.rules", "utf8");
  ownerUid = rules.match(/request\.auth\.uid\s*==\s*'([^']+)'/)![1];
  await signInWithCustomToken(auth, JSON.stringify({ uid: ownerUid }));
  const batch = writeBatch(db);
  batch.set(doc(db, "portfolio", "draft"), initial);
  batch.set(doc(db, "portfolio", "published"), toPublishedContent(initial));
  await batch.commit();
});
test.afterAll(async () => {
  await deleteApp(app);
});

test("an authenticated non-owner sees an access screen instead of editing controls", async ({
  page,
}) => {
  await signInBrowser(page, "unauthorized-ui-user");
  await expect(
    page.getByRole("heading", { name: "Esta cuenta no tiene acceso." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Guardar borrador", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
});

test("owner edits privately, previews, uploads and publishes a filtered document", async ({
  page,
}) => {
  await signInBrowser(page, ownerUid);
  await expect(
    page.getByRole("heading", { name: "Tu perfil profesional" }),
  ).toBeVisible();
  await page
    .getByLabel("Titular principal · ES", { exact: true })
    .fill("Un borrador que sólo puede ver el dueño.");
  await page
    .getByRole("button", { name: "Guardar borrador", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Guardar borrador", exact: true }),
  ).toBeDisabled();
  expect(
    (await getDoc(doc(db, "portfolio", "draft"))).data()!.profile.heroTitle.es,
  ).toBe("Un borrador que sólo puede ver el dueño.");
  expect(
    (await getDoc(doc(db, "portfolio", "published"))).data()!.profile.heroTitle
      .es,
  ).toBe(initial.profile.heroTitle.es);
  await page.getByRole("button", { name: "Vista previa", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { level: 1 }),
  ).toHaveText("Un borrador que sólo puede ver el dueño.");
  expect(
    (await getDoc(doc(db, "portfolio", "published"))).data()!.profile.heroTitle
      .es,
  ).toBe(initial.profile.heroTitle.es);
  await expect(page.getByRole("dialog").locator(".project-card")).toHaveCount(
    3,
  );
  await page
    .getByRole("button", { name: "Cerrar / Close", exact: true })
    .click();
  await page
    .locator(".admin-sidebar")
    .getByRole("button", { name: /Recursos/ })
    .click();
  await page.locator(".editor-record summary").first().click();
  await page
    .locator('input[accept^="image/"]')
    .first()
    .setInputFiles("apps/web/public/assets/og-default.png");
  await expect(
    page.getByRole("status").filter({ hasText: "Archivo subido." }),
  ).toBeVisible();
  await expect(
    page.getByLabel("URL del recurso", { exact: true }).first(),
  ).toHaveValue(/127\.0\.0\.1:9199/);
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await page
    .getByRole("button", { name: "Confirmar publicación", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const published = (await getDoc(doc(db, "portfolio", "published"))).data()!;
  const draft = (await getDoc(doc(db, "portfolio", "draft"))).data()!;
  expect(
    published.projects.some(
      (item: { id: string }) => item.id === "private-project",
    ),
  ).toBe(false);
  expect(
    published.media.some((item: { id: string }) => item.id === "private-asset"),
  ).toBe(false);
  expect(
    draft.projects.some(
      (item: { id: string }) => item.id === "private-project",
    ),
  ).toBe(true);
  expect(
    draft.media.some((item: { id: string }) => item.id === "private-asset"),
  ).toBe(true);
  expect(published.profile.heroTitle.es).toBe(
    "Un borrador que sólo puede ver el dueño.",
  );
  const publicImage = await page.request.get(published.media[0].url);
  expect(publicImage.ok()).toBe(true);
  await page.getByRole("button", { name: "Ver web", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Un borrador que sólo puede ver el dueño.",
  );
});

test("invalid published data shows a recoverable error instead of demo content", async ({
  page,
}) => {
  await setDoc(doc(db, "portfolio", "published"), {
    ...toPublishedContent(initial),
    profile: { ...initial.profile, name: 123 },
  });
  await page.goto("/es");
  await expect(
    page.getByRole("heading", { name: "No pudimos cargar el contenido." }),
  ).toBeVisible();
  await expect(page.locator(".hero")).toHaveCount(0);
  await setDoc(doc(db, "portfolio", "published"), toPublishedContent(initial));
  await page.getByRole("button", { name: "Reintentar", exact: true }).click();
  await expect(page.locator(".hero h1")).toHaveText(
    initial.profile.heroTitle.es,
  );
});
