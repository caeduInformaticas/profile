import type {PortfolioContent} from './types';
import {isPortfolioContent} from './validation.ts';

export type EditorialReview = {
  format: 'portfolio-editorial-v1';
  baseline: PortfolioContent;
  proposed: PortfolioContent;
};
export const isEditorialReview = (value: unknown): value is EditorialReview => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<EditorialReview>;
  return candidate.format === 'portfolio-editorial-v1' &&
    isPortfolioContent(candidate.baseline) && isPortfolioContent(candidate.proposed);
};

/** Text-only merge against the loaded draft. Never replaces private records or URLs. */
export function mergeEditorialReview(current: PortfolioContent, review: EditorialReview) {
  const result = structuredClone(current);
  const conflicts: string[] = [];
  let changes = 0;
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  type RecordValue = Record<string, unknown>;
  const record = (value: unknown) => value as RecordValue;
  const merge = (target: RecordValue, before: RecordValue, after: RecordValue, field: string, path: string) => {
    if (equal(before[field], after[field]) || equal(target[field], after[field])) return;
    if (!equal(target[field], before[field])) { conflicts.push(`${path}.${field}`); return; }
    target[field] = structuredClone(after[field]);
    changes++;
  };
  const bilingual = (target: RecordValue, before: RecordValue, after: RecordValue, fields: string[], path: string) => {
    for (const field of fields) for (const locale of ['es', 'en']) {
      merge(record(target[field]), record(before[field]), record(after[field]), locale, `${path}.${field}`);
    }
  };
  const localizedList = (target: unknown, before: unknown, after: unknown, path: string) => {
    if (!Array.isArray(target) || !Array.isArray(before) || !Array.isArray(after)) {
      conflicts.push(`${path}: invalid list`);
      return;
    }
    if (target.length < before.length) conflicts.push(`${path}: deleted baseline item`);
    for (let index = 0; index < after.length; index++) {
      const beforeItem = before[index], afterItem = after[index], targetItem = target[index];
      if (!beforeItem || !afterItem || !targetItem) {
        conflicts.push(`${path}[${index}]`);
        continue;
      }
      if (typeof beforeItem !== 'object' || typeof afterItem !== 'object' || typeof targetItem !== 'object') {
        if (!equal(beforeItem, afterItem) && !equal(targetItem, beforeItem)) conflicts.push(`${path}[${index}]`);
        else if (!equal(beforeItem, afterItem)) { target[index] = structuredClone(afterItem); changes++; }
        continue;
      }
      for (const locale of ['es', 'en']) {
        merge(record(targetItem), record(beforeItem), record(afterItem), locale, `${path}[${index}]`);
      }
    }
    // Items appended to the current draft are intentionally retained.
  };
  bilingual(record(result.profile), record(review.baseline.profile), record(review.proposed.profile),
    ['eyebrow', 'heroTitle', 'heroDescription', 'headline', 'about', 'cta'], 'profile');
  bilingual(record(result.seo), record(review.baseline.seo), record(review.proposed.seo),
    ['title', 'description', 'keywords'], 'seo');
  localizedList(result.skills, review.baseline.skills, review.proposed.skills, 'portfolio.skills');
  const collections = {
    projects: ['title', 'summary', 'problem', 'role', 'approach', 'outcome', 'learnings'],
    experience: ['position', 'description', 'date'],
    education: ['degree', 'date'],
    media: ['title', 'alt'],
  };
  for (const [collection, fields] of Object.entries(collections)) {
    const key = collection as keyof typeof collections;
    for (const after of review.proposed[key]) {
      const before = review.baseline[key].find(item => item.id === after.id);
      if (!before) { conflicts.push(`${key}[${after.id}]: no baseline`); continue; }
      const target = result[key].find(item => item.id === after.id);
      const path = `${key}[${after.id}]`;
      if (!target) { conflicts.push(`${path}: missing record`); continue; }
      bilingual(record(target), record(before), record(after), fields, path);
      if (key === 'experience') localizedList(record(target).highlights, record(before).highlights, record(after).highlights, `${path}.highlights`);
      if (key === 'projects') {
        // Old tags may have changed after the snapshot even when localized tags are absent.
        if (!equal(record(before).tagsLocalized, record(after).tagsLocalized) &&
          !equal(record(target).tags, record(before).tags)) {
          conflicts.push(`${path}.tags`);
        } else {
          merge(record(target), record(before), record(after), 'tagsLocalized', path);
        }
      }
    }
  }
  return {data: conflicts.length ? structuredClone(current) : result, conflicts, changes};
}
