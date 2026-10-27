import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from "firebase/firestore";
import { configured, firebaseConfig } from "./firebaseSettings";
export { configured };
const env = import.meta.env;
export const app: FirebaseApp | null = configured
  ? getApps()[0] || initializeApp(firebaseConfig)
  : null;
export const db: Firestore | null = app ? getFirestore(app) : null;
if (env.DEV && env.VITE_USE_EMULATORS === "true" && db) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
