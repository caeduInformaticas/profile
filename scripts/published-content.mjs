import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { isPortfolioContent } from '../packages/content/src/validation.ts';
import { toPublishedContent } from '../packages/content/src/publication.ts';

export async function contentEnvironment(root) {
  let env = {};
  for (const file of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    try { env = {...env, ...parseEnv(await readFile(`${root}/apps/web/${file}`, 'utf8'))}; }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return {...env, ...process.env};
}

export function decodeFirestore(value) {
  if (value.mapValue) return Object.fromEntries(Object.entries(value.mapValue.fields || {}).map(([key, item]) => [key, decodeFirestore(item)]));
  if (value.arrayValue) return (value.arrayValue.values || []).map(decodeFirestore);
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  return value.stringValue;
}

export async function loadPublishedContent(env, request = fetch) {
  const mode = env.SEO_CONTENT_MODE || 'firebase';
  if (mode === 'demo') {
    const {demoContent} = await import('../packages/content/src/defaults.ts');
    return toPublishedContent(demoContent);
  }
  if (mode !== 'firebase') throw new Error('SEO_CONTENT_MODE must be firebase or demo.');
  const project = env.VITE_FIREBASE_PROJECT_ID;
  if (!project || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) {
    throw new Error('Set VITE_FIREBASE_PROJECT_ID for production or SEO_CONTENT_MODE=demo for an explicit demo build.');
  }
  const response = await request(`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/portfolio/published`, {signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error(`Cannot read portfolio/published for SEO (HTTP ${response.status}). Build stopped.`);
  const document = await response.json();
  const content = decodeFirestore({mapValue: {fields: document.fields}});
  if (!isPortfolioContent(content)) throw new Error('Invalid published content. Build stopped.');
  // Reapply the public boundary; never generate pages from a private draft.
  return toPublishedContent(content);
}
