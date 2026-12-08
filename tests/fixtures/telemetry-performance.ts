window.__googleCalls ||= [];
window.__googleCalls.push({ type: 'performance_loaded' });
export const initializePerformance = (_app: unknown, options: object) => {
  window.__googleCalls.push({ type: 'performance_init', value: { ...options } });
  return new Proxy(options, { set(target, key, value) { window.__googleCalls.push({ type: `performance_${String(key)}`, value }); return Reflect.set(target, key, value); } });
};
export const trace = (_app: unknown, name: string) => ({ start() { window.__googleCalls.push({ type: 'trace_start', value: name }); }, stop() { window.__googleCalls.push({ type: 'trace_stop', value: name }); } });
