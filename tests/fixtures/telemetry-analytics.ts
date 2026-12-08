declare global { interface Window { __googleCalls: { type: string; value?: unknown }[]; __googleDelay?: number } }
window.__googleCalls ||= [];
window.__googleCalls.push({ type: 'analytics_loaded' });
export const isSupported = async () => { await new Promise((resolve) => setTimeout(resolve, window.__googleDelay || 0)); return true; };
export const initializeAnalytics = (_app: unknown, options: unknown) => { window.__googleCalls.push({ type: 'analytics_init', value: options }); return {}; };
export const setConsent = (value: unknown) => { window.__googleCalls.push({ type: 'consent', value }); };
export const setDefaultEventParameters = (value: unknown) => { window.__googleCalls.push({ type: 'defaults', value }); };
export const setAnalyticsCollectionEnabled = (_app: unknown, value: boolean) => { window.__googleCalls.push({ type: 'analytics_enabled', value }); };
export const logEvent = (_app: unknown, name: string, params: unknown) => { window.__googleCalls.push({ type: 'event', value: { name, params } }); };
