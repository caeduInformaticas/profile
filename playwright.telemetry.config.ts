import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser', testMatch: 'telemetry.spec.ts', workers: 1, fullyParallel: false,
  timeout: 45000, expect: { timeout: 7000 },
  outputDir: 'artifacts/telemetry-tests',
  use: { baseURL: 'http://127.0.0.1:4177', browserName: 'chromium', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run dev --workspace @portfolio/web -- --host 127.0.0.1 --port 4177 --strictPort --mode telemetry-test',
    url: 'http://127.0.0.1:4177', reuseExistingServer: false,
    env: { VITE_FIREBASE_API_KEY: '', VITE_FIREBASE_PROJECT_ID: '', VITE_FIREBASE_APP_ID: '', VITE_USE_EMULATORS: 'false', VITE_BASIC_TELEMETRY_ENABLED: 'true', VITE_ANALYTICS_ENABLED: 'true', VITE_PERFORMANCE_ENABLED: 'true', VITE_FIREBASE_MEASUREMENT_ID: 'G-TEST123', VITE_APP_VERSION: 'test' },
  },
});
