import { aggregate, isBatch, MAX_BYTES } from "../../../packages/telemetry/src/index.ts";

export type Input = { method: string; headers: Record<string, string | string[] | undefined>; rawBody: Uint8Array };
export type Result = { status: number; headers?: Record<string, string> };
export function createCollector(options: { origins: () => string[]; enabled: () => boolean; log: (record: object) => void; now?: () => number }) {
  const now = options.now || Date.now;
  let tokens = 20;
  let last = now();
  return (request: Input): Result => {
    if (!options.enabled()) return { status: 204 };
    const current = now();
    tokens = Math.min(20, tokens + Math.max(0, current - last) * 0.005);
    last = current;
    if (tokens < 1) return { status: 429, headers: { "Retry-After": "1" } };
    tokens--;
    if (request.method !== "POST") return { status: 405, headers: { Allow: "POST" } };
    const origin = request.headers.origin;
    const site = request.headers["sec-fetch-site"];
    if (typeof origin !== "string" || !options.origins().includes(origin) || (site !== undefined && site !== "same-origin")) return { status: 403 };
    if (request.rawBody.byteLength > MAX_BYTES) return { status: 413 };
    const contentType = request.headers["content-type"];
    if (typeof contentType !== "string" || !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(contentType)) return { status: 415 };
    let data: unknown;
    try { data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(request.rawBody)); }
    catch { return { status: 400 }; }
    if (!isBatch(data)) return { status: 400 };
    try {
      options.log({ severity: "INFO", message: "portfolio_telemetry", schema: 1, events: aggregate(data.events) });
      return { status: 204 };
    } catch { return { status: 503 }; }
  };
}
