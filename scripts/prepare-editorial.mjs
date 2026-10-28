import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {copy, reviewNotes} from './editorial-copy.mjs';
import {isPortfolioContent} from '../packages/content/src/validation.ts';
import {mergeEditorialReview} from '../packages/content/src/editorial.ts';

const dir = 'artifacts/editorial';
const baseline = JSON.parse(await readFile(`${dir}/published-before.json`, 'utf8'));
assert.ok(isPortfolioContent(baseline));
const proposed = structuredClone(baseline);
const rows = [];
const cell = value => (typeof value === 'string' ? value : JSON.stringify(value))
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '&#124;').replace(/\n/g, '<br>');
function reviewField(target, field, value, label) {
  const before = target[field];
  if (JSON.stringify(before) === JSON.stringify(value)) return;
  if (Array.isArray(value) && value.every(item => item && typeof item === 'object' && 'es' in item)) {
    value.forEach((item, index) => rows.push([`${label}.${field}[${index}]`, before?.[index], item]));
  } else rows.push([`${label}.${field}`, field === 'tagsLocalized' && !before ? {es: target.tags, en: target.tags} : before, value]);
  target[field] = structuredClone(value);
}
for (const section of ['profile', 'seo']) {
  for (const [field, value] of Object.entries(copy[section])) reviewField(proposed[section], field, value, section);
}
reviewField(proposed, 'skills', copy.skills, 'portfolio');
for (const section of ['projects', 'experience', 'education', 'media']) {
  for (const [id, changes] of Object.entries(copy[section])) {
    const item = proposed[section].find(item => item.id === id);
    assert.ok(item, `Missing record ${section}[${id}]; review the new baseline manually.`);
    for (const [field, value] of Object.entries(changes)) reviewField(item, field, value, `${section}[${id}]`);
  }
}
assert.ok(isPortfolioContent(proposed));
const bilingual = [];
function inspect(value, path = '') {
  if (!value || typeof value !== 'object') return;
  if ('es' in value && 'en' in value && typeof value.es === 'string') {
    assert.ok(value.es.trim() && value.en.trim(), `Missing translation: ${path}`);
    assert.ok(!/^(camp|none|regiter camp)$/i.test(value.en.trim()), `Placeholder: ${path}`);
    bilingual.push(path);
  } else for (const [key, item] of Object.entries(value)) inspect(item, `${path}.${key}`);
}
inspect(proposed);
const bundle = {format: 'portfolio-editorial-v1', baseline, proposed};
const merged = mergeEditorialReview(baseline, bundle);
assert.deepEqual(merged.conflicts, []);
assert.deepEqual(merged.data, proposed, 'The review must change only fields supported by the safe merge.');
await mkdir(dir, {recursive: true});
await writeFile(`${dir}/portfolio-corregido.json`, JSON.stringify(proposed, null, 2));
await writeFile(`${dir}/revision-editorial.json`, JSON.stringify(bundle, null, 2));
const intro = `# Revisión editorial ES/EN\n\nEstado: propuesta para revisión; no aplicada a Firebase.\n\nFuente: portfolio/published. Versión de origen: ${baseline.updatedAt}.\n\n${bilingual.length} campos bilingües revisados; ${rows.length} entradas en el comparativo. Se preservan identificadores, URLs, archivos, fechas originales, orden y relaciones. Las fechas EN antes vacías se completan sin alterar sus períodos.\n\n## Puntos que requieren revisión\n\n${reviewNotes.map(note => `- ${note}`).join('\n')}\n\n## Aplicación\n\nUsar revision-editorial.json con Importar JSON en el administrador actualizado. Compara contra el borrador cargado y bloquea la aplicación si detecta cambios posteriores en los campos afectados. No guarda ni publica automáticamente. Revisar ES/EN, guardar el borrador y publicar cuando esté aprobado.\n\nportfolio-corregido.json es una copia completa de la propuesta pública: no sustituir con ella un borrador que contenga proyectos privados.\n\n## Comparativo\n\n| Campo | Español actual | Inglés actual | Propuesta ES | Propuesta EN |\n| --- | --- | --- | --- | --- |\n`;
const table = rows.map(([label, before, after]) => [label, before?.es ?? '—', before?.en ?? '—', after.es, after.en].map(cell).join(' | ')).map(row => `| ${row} |`).join('\n');
await writeFile(`${dir}/revision-editorial.md`, intro + table + '\n');
console.log(JSON.stringify({bilingualFields: bilingual.length, comparisonEntries: rows.length, updatedFields: merged.changes, output: dir}));
