import { isTelemetryEvent, MAX_BYTES, MAX_EVENTS, type TelemetryEvent } from "./index.ts";

/** In-memory, at-most-once delivery; no storage, identifiers or retries. */
export function createQueue(send: (body: string, signal: AbortSignal) => Promise<unknown>) {
  let events: TelemetryEvent[] = [];
  let active = false;
  let sending = false;
  let generation = 0;
  let abort: AbortController | undefined;
  let drain = false;
  async function flush(all = false): Promise<void> {
    drain ||= all;
    if (!active || sending || !events.length) return;
    const batch: TelemetryEvent[] = [];
    while (events.length && batch.length < MAX_EVENTS) {
      const next = events[0];
      const bytes = new TextEncoder().encode(JSON.stringify({ schema: 1, events: [...batch, next] })).byteLength;
      if (bytes > MAX_BYTES) break;
      batch.push(events.shift()!);
    }
    if (!batch.length) { events.shift(); return; }
    sending = true;
    const current = generation;
    abort = new AbortController();
    try { await send(JSON.stringify({ schema: 1, events: batch }), abort.signal); }
    catch { /* Telemetry must never affect the UI or report its own failures. */ }
    finally {
      sending = false;
      abort = undefined;
      if (current === generation && active && (events.length >= MAX_EVENTS || drain)) {
        if (events.length) void flush(drain);
        else drain = false;
      }
    }
  }
  return {
    setEnabled(enabled: boolean) {
      active = enabled;
      if (!enabled) { generation++; events = []; drain = false; abort?.abort(); }
    },
    add(event: TelemetryEvent) {
      if (!active || !isTelemetryEvent(event) || events.length >= 100) return;
      events.push(event);
      if (events.length >= MAX_EVENTS) void flush();
    },
    flush,
    get size() { return events.length; },
  };
}
