import test from 'node:test';
import assert from 'node:assert/strict';
import { demoContent } from '../packages/content/src/defaults.ts';
import { toPublishedContent } from '../packages/content/src/publication.ts';

test('publication keeps hidden projects and unrelated media only in the draft', () => {
  const draft = structuredClone(demoContent);
  draft.projects.push({
    ...structuredClone(draft.projects[0]),
    id: 'hidden-project',
    slug: 'hidden-project',
    published: false,
    mediaIds: ['hidden-asset']
  });
  draft.media.push({
    ...structuredClone(draft.media[0]),
    id: 'hidden-asset',
    projectId: 'hidden-project',
    url: 'https://example.test/private.png'
  });
  draft.media.push({
    ...structuredClone(draft.media[0]),
    id: 'unlinked-asset',
    projectId: '',
    url: 'https://example.test/unlinked.png'
  });
  draft.projects[0].mediaIds.push('missing-asset');

  const published = toPublishedContent(draft);

  assert.equal(draft.projects.length, 4);
  assert.equal(draft.media.length, 6);
  assert.equal(published.projects.some(project => project.id === 'hidden-project'), false);
  assert.equal(published.media.some(asset => asset.id === 'hidden-asset' || asset.id === 'unlinked-asset'), false);
  assert.equal(published.projects[0].mediaIds.includes('missing-asset'), false);
  assert.deepEqual(published.profile, draft.profile);
  assert.deepEqual(published.seo, draft.seo);
});

test('publication does not reveal an unpublished project ID through shared media', () => {
  const draft = structuredClone(demoContent);
  draft.media[0].projectId = 'hidden-project';

  const published = toPublishedContent(draft);

  assert.equal(published.media[0].projectId, '');
  assert.equal(draft.media[0].projectId, 'hidden-project');
});

test('publication drops unexpected fields imported into public sections', () => {
  const draft = structuredClone(demoContent);
  draft.privateNote = 'private top-level note';
  draft.profile.privateNote = 'private profile note';
  draft.projects[0].privateNote = 'private project note';
  draft.media[0].privateNote = 'private media note';
  draft.experience[0].privateNote = 'private experience note';
  draft.seo.privateNote = 'private SEO note';

  const published = toPublishedContent(draft);

  assert.equal('privateNote' in published, false);
  assert.equal('privateNote' in published.profile, false);
  assert.equal('privateNote' in published.projects[0], false);
  assert.equal('privateNote' in published.media[0], false);
  assert.equal('privateNote' in published.experience[0], false);
  assert.equal('privateNote' in published.seo, false);
  assert.equal(draft.privateNote, 'private top-level note');
});
