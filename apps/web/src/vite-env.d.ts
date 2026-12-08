/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_SITE_URL?: string;
  readonly VITE_USE_EMULATORS?: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string;
  readonly VITE_BASIC_TELEMETRY_ENABLED?: string;
  readonly VITE_ANALYTICS_ENABLED?: string;
  readonly VITE_PERFORMANCE_ENABLED?: string;
  readonly VITE_APP_VERSION?: string;
}
