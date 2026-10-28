import test from 'node:test';
import assert from 'node:assert/strict';
import {demoContent} from '../packages/content/src/defaults.ts';
import {projectTags} from '../packages/content/src/types.ts';
import {isPortfolioContent} from '../packages/content/src/validation.ts';
import {toPublishedContent} from '../packages/content/src/publication.ts';
import {mergeEditorialReview, isEditorialReview} from '../packages/content/src/editorial.ts';
import {decodeFirestore, loadPublishedContent} from '../scripts/published-content.mjs';

const review = () => {
  const baseline = structuredClone(demoContent), proposed = structuredClone(baseline);
  proposed.profile.heroTitle = {es: 'Texto revisado', en: 'Reviewed text'};
  proposed.projects[0].tagsLocalized = {es: ['Producto'], en: ['Product']};
  proposed.experience[0].highlights[0].en = 'Reviewed contribution';
  return {format: 'portfolio-editorial-v1', baseline, proposed};
};

test('localized tags preserve old JSONs and survive export, validation and publication', () => {
  const old = structuredClone(demoContent);
  assert.ok(isPortfolioContent(old));
  assert.deepEqual(projectTags(old.projects[0], 'en'), old.projects[0].tags);
  const data = review().proposed;
  const restored = JSON.parse(JSON.stringify(data));
  assert.ok(isPortfolioContent(restored));
  const published = toPublishedContent(restored);
  assert.deepEqual(projectTags(published.projects[0], 'en'), ['Product']);
  assert.deepEqual(projectTags(published.projects[0], 'es'), ['Producto']);
  published.projects[0].tagsLocalized.es.push('new');
  assert.deepEqual(restored.projects[0].tagsLocalized.es, ['Producto']);
  restored.projects[0].tagsLocalized.en = [3];
  assert.equal(isPortfolioContent(restored), false);
});

test('editorial merge keeps private records, media URLs, relationships and unrelated edits', () => {
  const bundle = review(), current = structuredClone(bundle.baseline);
  current.projects.push({...structuredClone(current.projects[0]), id: 'private', slug: 'private', published: false});
  current.media[0].url = 'https://example.com/new-image.png';
  current.profile.email = 'new@example.com';
  current.projects[0].mediaIds.push('new-asset');
  assert.ok(isEditorialReview(bundle));
  const merged = mergeEditorialReview(current, bundle);
  assert.deepEqual(merged.conflicts, []);
  assert.equal(merged.data.projects.at(-1).id, 'private');
  assert.equal(merged.data.media[0].url, current.media[0].url);
  assert.deepEqual(merged.data.projects[0].mediaIds, current.projects[0].mediaIds);
  assert.equal(merged.data.profile.email, current.profile.email);
  assert.equal(merged.data.profile.heroTitle.en, 'Reviewed text');
  assert.notEqual(current.profile.heroTitle.en, 'Reviewed text');
  assert.equal(mergeEditorialReview(merged.data, bundle).changes, 0);
});

test('newer text and tags block affected fields while extra contribution items survive', () => {
  for (const mutate of [
    data => {data.profile.heroTitle.es = 'Later edit';},
    data => {data.projects[0].tags.push('later');},
    data => {data.projects.shift();},
  ]) {
    const bundle = review(), current = structuredClone(bundle.baseline);
    mutate(current);
    const result = mergeEditorialReview(current, bundle);
    assert.ok(result.conflicts.length);
    assert.deepEqual(result.data, current);
  }
  const localizedBundle = review(), localizedCurrent = structuredClone(localizedBundle.baseline);
  localizedCurrent.experience[0].highlights[0].es = 'Later contribution';
  const localizedResult = mergeEditorialReview(localizedCurrent, localizedBundle);
  assert.equal(localizedResult.conflicts.length, 0);
  assert.equal(localizedResult.data.experience[0].highlights[0].es, 'Later contribution');
  assert.equal(localizedResult.data.experience[0].highlights[0].en, 'Reviewed contribution');
  const bundle = review(), current = structuredClone(bundle.baseline);
  current.experience[0].highlights.push({es: 'Nueva contribución', en: 'New contribution'});
  const result = mergeEditorialReview(current, bundle);
  assert.ok(result.conflicts.length === 0);
  assert.equal(result.data.experience[0].highlights.at(-1).es, 'Nueva contribución');
  assert.equal(result.data.experience[0].highlights[0].en, 'Reviewed contribution');
});

test('editorial imports cannot edit non-editorial fields', () => {
  const bundle = review();
  bundle.proposed.projects[0].published = false;
  bundle.proposed.media[0].url = 'https://example.com/changed';
  const result = mergeEditorialReview(bundle.baseline, bundle);
  assert.equal(result.data.projects[0].published, bundle.baseline.projects[0].published);
  assert.equal(result.data.media[0].url, bundle.baseline.media[0].url);
  assert.equal(isEditorialReview({...bundle, proposed: {}}), false);
});

function encode(value) {
  if (typeof value === 'number') return {integerValue: String(value)};
  if (typeof value === 'string') return {stringValue: value};
  if (typeof value === 'boolean') return {booleanValue: value};
  if (Array.isArray(value)) return {arrayValue: {values: value.map(encode)}};
  return {mapValue: {fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)]))}};
}
test('SEO loads current published data, filters hidden projects and supports empty arrays', async () => {
  const data = structuredClone(demoContent);
  data.profile.heroTitle.es = 'Published source, not demo';
  data.projects[0].slug = 'productos-registers';
  data.projects[1].published = false;
  data.projects[0].tagsLocalized = {es: [], en: []};
  let requested;
  const result = await loadPublishedContent({VITE_FIREBASE_PROJECT_ID: 'my-digital-self-77'}, async url => {
    requested = url;
    return {ok: true, json: async () => ({fields: encode(data).mapValue.fields})};
  });
  assert.match(requested, /\/documents\/portfolio\/published$/);
  assert.equal(result.profile.heroTitle.es, 'Published source, not demo');
  assert.equal(result.projects[0].slug, 'productos-registers');
  assert.equal(result.projects.some(project => project.published === false), false);
  assert.deepEqual(decodeFirestore({arrayValue: {}}), []);
  assert.equal(result.version, 1);
});

test('SEO fails closed on missing configuration, HTTP errors, malformed data and network failure', async () => {
  const env = {VITE_FIREBASE_PROJECT_ID: 'my-digital-self-77'};
  await assert.rejects(loadPublishedContent({}), /VITE_FIREBASE_PROJECT_ID/);
  await assert.rejects(loadPublishedContent({SEO_CONTENT_MODE: 'invalid'}), /SEO_CONTENT_MODE/);
  await assert.rejects(loadPublishedContent(env, async () => ({ok: false, status: 403})), /HTTP 403/);
  await assert.rejects(loadPublishedContent(env, async () => ({ok: true, json: async () => ({})})), /Invalid published/);
  await assert.rejects(loadPublishedContent(env, async () => {throw new Error('offline');}), /offline/);
  const demo = await loadPublishedContent({SEO_CONTENT_MODE: 'demo'}, async () => {throw new Error('should not fetch');});
  assert.ok(isPortfolioContent(demo));
});
