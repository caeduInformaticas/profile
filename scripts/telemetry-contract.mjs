import { readFile, writeFile } from 'node:fs/promises';
import { batchSchema } from '../packages/telemetry/src/index.ts';
const spec = {
  openapi: '3.1.0',
  info: { title: 'Portfolio basic telemetry', version: '1.0.0', description: 'Public, best-effort aggregate statistics. No authentication, cookies, visitor IDs or retries. Origin validation is not authentication.' },
  servers: [{ url: 'https://YOUR-PROJECT.web.app' }],
  paths: { '/api/telemetry': { post: {
    operationId: 'collectTelemetry', security: [],
    description: 'Same-origin JSON POST, maximum 16384 UTF-8 bytes and 20 events. No unknown fields or free text. 204 may also mean collection was administratively disabled. The client never retries. Technical infrastructure logs are separate from the statistical payload.',
    parameters: [{ name: 'Origin', in: 'header', required: true, schema: { type: 'string', format: 'uri' }, description: 'Must exactly match a configured production origin.' }],
    requestBody: { required: true, content: { 'application/json': { schema: batchSchema, example: { schema: 1, events: [{ name: 'contact_click', page: 'home', locale: 'es', version: '1.0.0', device: 'desktop', browser: 'chrome', params: { channel: 'linkedin' } }] } } } },
    responses: Object.fromEntries(Object.entries({ 204: 'Accepted, or collection disabled. No response body.', 400: 'Invalid JSON or schema.', 403: 'Origin or fetch metadata rejected.', 405: 'Method not allowed.', 413: 'Body exceeds 16 KiB.', 415: 'Unsupported content type.', 429: 'Per-instance rate limit exceeded. Retry-After: 1. Clients must not retry telemetry.', 503: 'Collector unavailable. Do not retry.' }).map(([status, description]) => [status, { description }])),
  } } },
};
const target = new URL('../docs/telemetry.openapi.json', import.meta.url);
const text = JSON.stringify(spec, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (await readFile(target, 'utf8') !== text) throw new Error('OpenAPI out of date: npm run telemetry:contract');
} else await writeFile(target, text);
