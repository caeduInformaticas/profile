import type { PortfolioContent } from "./types";
type MapValue = Record<string, unknown>;
const object = (value: unknown): value is MapValue =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));
const strings = (value: MapValue, keys: string[]) =>
  keys.every((key) => typeof value[key] === "string");
const text = (value: unknown) => object(value) && strings(value, ["es", "en"]);
const localizedTags = (value: unknown) => object(value) &&
  ["es", "en"].every(locale => Array.isArray(value[locale]) &&
    value[locale].every((tag: unknown) => typeof tag === 'string'));
const texts = (value: MapValue, keys: string[]) =>
  keys.every((key) => text(value[key]));
const records = (
  value: unknown,
  check: (value: MapValue) => boolean,
): boolean =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      object(item) &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      check(item),
  ) &&
  new Set(value.map((item) => item.id)).size === value.length;

/** Validate imported/editorial data before rendering it or replacing a draft. */
export function isPortfolioContent(value: unknown): value is PortfolioContent {
  if (
    !object(value) ||
    value.version !== 1 ||
    !object(value.profile) ||
    !object(value.seo)
  )
    return false;
  const p = value.profile,
    s = value.seo;
  return (
    (value.updatedAt === undefined ||
      (typeof value.updatedAt === "string" &&
        Number.isFinite(Date.parse(value.updatedAt)))) &&
    strings(p, [
      "name",
      "location",
      "email",
      "linkedin",
      "github",
      "resumeUrl",
      "portraitUrl",
    ]) &&
    typeof p.availability === "boolean" &&
    texts(p, [
      "eyebrow",
      "heroTitle",
      "heroDescription",
      "headline",
      "about",
      "cta",
    ]) &&
    texts(s, ["title", "description", "keywords"]) &&
    typeof s.socialImage === "string" &&
    records(
      value.projects,
      (item) =>
        strings(item, ["slug", "cover", "year"]) &&
        ["product", "engineering", "ai"].includes(String(item.category)) &&
        typeof item.featured === "boolean" &&
        typeof item.published === "boolean" &&
        Array.isArray(item.tags) &&
        item.tags.every((tag) => typeof tag === "string") &&
        (item.tagsLocalized === undefined || localizedTags(item.tagsLocalized)) &&
        Array.isArray(item.mediaIds) &&
        item.mediaIds.every((id) => typeof id === "string") &&
        texts(item, [
          "title",
          "summary",
          "problem",
          "role",
          "approach",
          "outcome",
          "learnings",
        ]),
    ) &&
    records(
      value.experience,
      (item) =>
        typeof item.company === "string" &&
        texts(item, ["date", "position", "description"]) &&
        Array.isArray(item.highlights) &&
        item.highlights.every(text),
    ) &&
    records(
      value.education,
      (item) =>
        typeof item.institution === "string" && texts(item, ["degree", "date"]),
    ) &&
    records(
      value.media,
      (item) =>
        strings(item, ["projectId", "url"]) &&
        (item.posterUrl === undefined || typeof item.posterUrl === "string") &&
        ["image", "video", "document", "link"].includes(String(item.kind)) &&
        texts(item, ["title", "alt"]),
    ) &&
    Array.isArray(value.skills) &&
    value.skills.every(text)
  );
}
