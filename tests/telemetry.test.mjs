import test from 'node:test';
import assert from 'node:assert/strict';
import { isBatch, aggregate, eventSpecs, MAX_BYTES } from '../packages/telemetry/src/index.ts';
import { readPreferences, SIX_MONTHS } from '../packages/telemetry/src/preferences.ts';
import { createQueue } from '../packages/telemetry/src/queue.ts';
import { createCollector } from '../apps/telemetry/src/handler.ts';

const event = (name = 'page_view', params = {}) => ({ name, page: 'home', locale: 'es', version: '1.0.0', device: 'desktop', browser: 'chrome', params });
const batch = (events = [event()]) => ({ schema: 1, events });
const origin = 'https://portfolio.example';
const input = (body = batch(), headers = {}) => ({ method: 'POST', headers: { origin, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json', ...headers }, rawBody: new TextEncoder().encode(JSON.stringify(body)) });
function collector() {
  const logs = []; let time = 0; let enabled = true;
  const collect = createCollector({ origins: () => [origin], enabled: () => enabled, now: () => time, log: (value) => logs.push(value) });
  return { logs, collect, advance: (ms) => { time += ms; }, disable: () => { enabled = false; } };
}
test('closed contract rejects PII, unknown keys, free text, unbounded values and oversized arrays', () => {
  assert.equal(isBatch(batch()), true);
  for (const bad of [
    { ...batch(), ip: '1.2.3.4' }, batch([{ ...event(), user_id: 'u1' }]),
    batch([event('contact_click', { channel: 'email', email: 'private@example.com' })]),
    batch([event('resource_open', { resource_id: 'https://host/file?token=secret', kind: 'document' })]),
    batch([event('exception', { operation: 'global', code: 'secret password', fatal: true })]),
    batch([event('performance', { metric: 'LCP', value: Infinity })]),
    batch([event('performance', { metric: 'LCP', value: 600001 })]),
    batch([event('page_view', { body: 'private' })]),
    batch([{ ...event(), page: '/es?email=private@example.com' }]),
    batch(Array.from({ length: 21 }, () => event())), batch([]), null,
  ]) assert.equal(isBatch(bad), false, JSON.stringify(bad));
});
test('all declared events accept their minimum valid data', () => {
  for (const [name, fields] of Object.entries(eventSpecs)) {
    const params = Object.fromEntries(Object.entries(fields).map(([key, rule]) => [key, rule.enum?.[0] ?? (rule.type === 'boolean' ? false : rule.type === 'number' ? 1 : 'public-id')]));
    assert.equal(isBatch(batch([event(name, params)])), true, name);
  }
});
test('collector status contract, isolation and sanitized aggregation', () => {
  const c = collector();
  assert.equal(c.collect(input(batch([event(), event()]))).status, 204);
  assert.equal(c.logs[0].events[0].count, 2);
  assert.deepEqual(Object.keys(c.logs[0]).sort(), ['events', 'message', 'schema', 'severity']);
  assert.equal(c.collect(input(batch(), { origin: 'https://evil.example' })).status, 403);
  assert.equal(c.collect(input(batch(), { origin: undefined })).status, 403);
  assert.equal(c.collect(input(batch(), { 'sec-fetch-site': 'cross-site' })).status, 403);
  assert.equal(c.collect(input(batch(), { 'content-type': 'text/plain' })).status, 415);
  assert.equal(c.collect({ ...input(), method: 'GET' }).status, 405);
  assert.equal(c.collect({ ...input(), rawBody: new Uint8Array(MAX_BYTES + 1) }).status, 413);
  assert.equal(c.collect({ ...input(), rawBody: new TextEncoder().encode('{bad') }).status, 400);
  assert.equal(c.collect(input({ ...batch(), cookie: 'secret' })).status, 400);
  assert.equal(c.logs.length, 1);
});
test('rate limit refills and administrative switch drops without logging', () => {
  const c = collector();
  for (let i = 0; i < 20; i++) assert.equal(c.collect(input()).status, 204);
  assert.equal(c.collect(input()).status, 429);
  c.advance(200); assert.equal(c.collect(input()).status, 204);
  c.disable(); const before = c.logs.length;
  assert.equal(c.collect(input()).status, 204);
  assert.equal(c.logs.length, before);
});
test('logging failure does not expose a request', () => {
  const collect = createCollector({ origins: () => [origin], enabled: () => true, log() { throw new Error('private upstream error'); } });
  assert.deepEqual(collect(input()), { status: 503 });
});
test('aggregation ignores parameter order', () => {
  const a = event('exception', { code: 'network', fatal: false, operation: 'content_load' });
  const b = event('exception', { operation: 'content_load', fatal: false, code: 'network' });
  assert.equal(aggregate([a, b])[0].count, 2);
});
test('preference expiry and corrupt storage fail closed for optional analytics', () => {
  for (const raw of [null, '{', '{}', JSON.stringify({ basic: true, optional: 'accepted', expiresAt: 10 }), JSON.stringify({ basic: true, optional: 'accepted', expiresAt: Infinity })]) assert.equal(readPreferences(raw, 100).optional, 'pending');
  assert.deepEqual(readPreferences(JSON.stringify({ basic: false, optional: 'rejected', expiresAt: SIX_MONTHS }), 100), { basic: false, optional: 'rejected', expiresAt: SIX_MONTHS });
});
test('queue never retries and obeys withdrawal, bounds and request byte size', async () => {
  const sent = [];
  let resolve;
  const queue = createQueue((body, signal) => { sent.push({ body, signal }); return new Promise((r) => { resolve = r; }); });
  queue.add(event()); assert.equal(queue.size, 0);
  queue.setEnabled(true);
  for (let i = 0; i < 150; i++) queue.add(event());
  assert.equal(sent.length, 1); assert.equal(queue.size, 100);
  assert.equal(JSON.parse(sent[0].body).events.length, 20);
  assert.ok(new TextEncoder().encode(sent[0].body).byteLength <= MAX_BYTES);
  queue.setEnabled(false); assert.equal(queue.size, 0); assert.equal(sent[0].signal.aborted, true);
  resolve(); await new Promise((r) => setImmediate(r)); assert.equal(sent.length, 1);
  const failed = []; const q2 = createQueue(async (body) => { failed.push(body); throw new Error('offline'); });
  q2.setEnabled(true); q2.add(event()); await q2.flush(); await q2.flush(); assert.equal(failed.length, 1);
});
