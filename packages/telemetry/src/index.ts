/** Shared, deliberately small wire contract. No free-text event properties. */
const enumeration = (...values: string[]) => ({ type: "string", enum: values });
const id = { type: "string", pattern: "^[a-zA-Z0-9_-]{1,64}$" };
const percent = { type: "integer", enum: [25, 50, 75, 90] };
export const operations = ["render", "global", "promise", "content_load", "resource_load", "login", "logout", "draft_load", "save", "publish", "upload", "import"] as const;
export const errorCodes = ["permission_denied", "network", "quota", "invalid_content", "not_published", "auth", "resource", "unknown"] as const;
export const eventSpecs = {
  page_view: {},
  project_view: { project_id: id },
  section_view: { section: enumeration("hero", "projects", "about", "experience", "education", "contact", "ai", "challenge", "role", "process", "results", "gallery") },
  scroll_depth: { percent },
  project_filter: { category: enumeration("all", "product", "fintech", "ai", "engineering", "b2b", "platform", "other") },
  experience_expand: { resource_id: id },
  language_change: { language: enumeration("es", "en") },
  resume_click: {},
  contact_click: { channel: enumeration("email", "linkedin", "github") },
  contact_copy: { channel: enumeration("email", "linkedin", "github") },
  resource_open: { resource_id: id, kind: enumeration("image", "video", "document", "link") },
  video_start: { resource_id: id },
  video_progress: { resource_id: id, percent: { type: "integer", enum: [25, 50, 75] } },
  video_complete: { resource_id: id },
  exception: { operation: enumeration(...operations), code: enumeration(...errorCodes), fatal: { type: "boolean" } },
  performance: { metric: enumeration("LCP", "CLS", "INP", "FCP", "TTFB", "content_load"), value: { type: "number", minimum: 0, maximum: 600000 } },
} as const;
export type EventName = keyof typeof eventSpecs;
export type PageKind = "home" | "project" | "privacy" | "not_found";
export type TelemetryEvent = {
  name: EventName;
  page: PageKind;
  locale: "es" | "en";
  version: string;
  device: "desktop" | "mobile" | "tablet";
  browser: "chrome" | "safari" | "firefox" | "edge" | "other";
  params: Record<string, string | number | boolean>;
};
export type Batch = { schema: 1; events: TelemetryEvent[] };
export const MAX_BYTES = 16 * 1024;
export const MAX_EVENTS = 20;

type Schema = { type?: string; enum?: readonly unknown[]; pattern?: string; minimum?: number; maximum?: number; properties?: Record<string, Schema>; required?: readonly string[]; additionalProperties?: boolean; items?: Schema; minItems?: number; maxItems?: number; oneOf?: Schema[] };
const object = (properties: Record<string, Schema>): Schema => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const eventSchema: Schema = {
  oneOf: Object.entries(eventSpecs).map(([name, params]) => object({
    name: enumeration(name),
    page: enumeration("home", "project", "privacy", "not_found"),
    locale: enumeration("es", "en"),
    version: { type: "string", pattern: "^[a-zA-Z0-9._-]{1,48}$" },
    device: enumeration("desktop", "mobile", "tablet"),
    browser: enumeration("chrome", "safari", "firefox", "edge", "other"),
    params: object(params),
  })),
};
export const batchSchema: Schema = object({
  schema: { type: "integer", enum: [1] },
  events: { type: "array", minItems: 1, maxItems: MAX_EVENTS, items: eventSchema },
});

function matches(value: unknown, schema: Schema): boolean {
  if (schema.oneOf) return schema.oneOf.filter((s) => matches(value, s)).length === 1;
  if (schema.enum && !schema.enum.includes(value)) return false;
  if (schema.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const obj = value as Record<string, unknown>;
    return Object.keys(obj).every((k) => Object.hasOwn(schema.properties!, k)) &&
      schema.required!.every((k) => Object.hasOwn(obj, k) && matches(obj[k], schema.properties![k]));
  }
  if (schema.type === "array") return Array.isArray(value) && value.length >= schema.minItems! && value.length <= schema.maxItems! && value.every((v) => matches(v, schema.items!));
  if (schema.type === "integer" && !Number.isInteger(value)) return false;
  if (schema.type === "number" || schema.type === "integer") return typeof value === "number" && Number.isFinite(value) && value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity);
  if (typeof value !== schema.type) return false;
  return !schema.pattern || new RegExp(schema.pattern).test(value as string);
}
export const isTelemetryEvent = (value: unknown): value is TelemetryEvent => matches(value, eventSchema);
export const isBatch = (value: unknown): value is Batch => matches(value, batchSchema);

export function aggregate(events: TelemetryEvent[]) {
  const groups = new Map<string, TelemetryEvent & { count: number }>();
  for (const event of events) {
    const normalized = { name: event.name, page: event.page, locale: event.locale, version: event.version, device: event.device, browser: event.browser, params: Object.fromEntries(Object.entries(event.params).sort(([a], [b]) => a.localeCompare(b))) };
    const key = JSON.stringify(normalized);
    const previous = groups.get(key);
    if (previous) previous.count++;
    else groups.set(key, { ...normalized, count: 1 });
  }
  return [...groups.values()];
}
