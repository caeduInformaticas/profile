import {mkdir, writeFile} from 'node:fs/promises';
import {contentEnvironment, loadPublishedContent} from './published-content.mjs';
const env = await contentEnvironment(process.cwd());
const content = await loadPublishedContent({...env, SEO_CONTENT_MODE: 'firebase'});
const directory = 'artifacts/editorial';
await mkdir(directory, {recursive: true});
// Exclusive creation keeps the reviewed baseline stable on later runs.
await writeFile(`${directory}/published-before.json`, JSON.stringify(content, null, 2), {flag: 'wx'});
console.log(JSON.stringify({projects: content.projects.length, experience: content.experience.length, education: content.education.length, media: content.media.length}));
for (const asset of content.media.filter(item => item.kind === 'image')) {
  const response = await fetch(asset.url, {signal: AbortSignal.timeout(20000)});
  if (!response.ok) throw new Error(`Image unavailable: ${asset.id}`);
  await writeFile(`${directory}/${asset.id}.png`, Buffer.from(await response.arrayBuffer()));
  console.log(`Image saved: ${asset.id}`);
}
