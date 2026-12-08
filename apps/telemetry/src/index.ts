import { onRequest } from "firebase-functions/v2/https";
import { defineBoolean, defineString } from "firebase-functions/params";
import { createCollector } from "./handler.ts";

const enabled = defineBoolean("TELEMETRY_INGESTION_ENABLED", { default: true });
const origins = defineString("TELEMETRY_ALLOWED_ORIGINS", { default: "" });
const collect = createCollector({
  enabled: () => enabled.value(),
  origins: () => origins.value().split(",").map((s) => s.trim()).filter(Boolean),
  // Deliberately avoid the request-aware Firebase logger: no trace/IP/header context.
  log: (record) => { process.stdout.write(`${JSON.stringify(record)}\n`); },
});
export const telemetry = onRequest({
  region: "us-central1", minInstances: 0, maxInstances: 1, memory: "256MiB",
  concurrency: 20, timeoutSeconds: 10, invoker: "public", cors: false,
  labels: { purpose: "portfolio-telemetry" },
}, (req, res) => {
  const result = collect({ method: req.method, headers: req.headers, rawBody: req.rawBody || new Uint8Array() });
  res.set("Cache-Control", "no-store");
  for (const [key, value] of Object.entries(result.headers || {})) res.set(key, value);
  res.status(result.status).end();
});
