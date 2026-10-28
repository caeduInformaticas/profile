import { defineConfig } from "@playwright/test";
const emulators = process.env.UI_EMULATORS === "true";
const port = emulators ? 4176 : 4175;
export default defineConfig({
  testDir: "./tests/browser",
  testMatch: emulators ? "admin-security.spec.ts" : ["ui.spec.ts", "editorial.spec.ts"],
  timeout: 60000,
  expect: { timeout: 10000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  outputDir: "artifacts/test-results",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1440, height: 1000 },
    browserName: "chromium",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run dev --workspace @portfolio/web -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    env: {
      VITE_FIREBASE_API_KEY: emulators ? "fake-api-key" : "",
      VITE_FIREBASE_PROJECT_ID: emulators ? "demo-portfolio-security" : "",
      VITE_FIREBASE_APP_ID: emulators ? "demo-web" : "",
      VITE_FIREBASE_AUTH_DOMAIN: "demo-portfolio-security.firebaseapp.com",
      VITE_FIREBASE_STORAGE_BUCKET:
        "demo-portfolio-security.firebasestorage.app",
      VITE_USE_EMULATORS: emulators ? "true" : "false",
    },
  },
});
