import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'telemetry-test' ? [{
    name: 'local-telemetry-test-adapters',
    enforce: 'pre' as const,
    resolveId(source: string, importer?: string) {
      if (!importer?.endsWith('/telemetryGoogle.ts')) return;
      const fixture = source === './firebase' ? 'firebase' : source === 'firebase/analytics' ? 'analytics' : source === 'firebase/performance' ? 'performance' : null;
      if (fixture) return fileURLToPath(new URL(`../../tests/fixtures/telemetry-${fixture}.ts`, import.meta.url));
    },
  }] : [])],
  build: { sourcemap: false },
}));
