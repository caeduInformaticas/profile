import {
  demoContent,
  toPublishedContent,
  isPortfolioContent,
  type PortfolioContent,
} from "@portfolio/content";
import { configured } from "./firebaseSettings";
async function remote() {
  const [{ db }, { doc, getDoc, getDocFromServer, setDoc, writeBatch }] =
    await Promise.all([import("./firebase"), import("firebase/firestore")]);
  if (!db) throw new Error("content/unavailable");
  return { db, doc, getDoc, getDocFromServer, setDoc, writeBatch };
}
const LOCAL_DRAFT = "portfolio-demo-draft-v1";
const LOCAL_LIVE = "portfolio-demo-published-v1";
function safeParse(raw: string | null): PortfolioContent | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as PortfolioContent;
    return validateContent(data) ? data : null;
  } catch {
    return null;
  }
}
export const validateContent = isPortfolioContent;
export async function loadPublished(): Promise<{
  data: PortfolioContent;
  demo: boolean;
  warning?: string;
}> {
  if (!configured)
    return {
      data: toPublishedContent(
        safeParse(localStorage.getItem(LOCAL_LIVE)) || demoContent,
      ),
      demo: true,
    };
  const { db, doc, getDoc } = await remote();
  const snapshot = await getDoc(doc(db, "portfolio", "published"));
  if (!snapshot.exists()) throw new Error("content/not-published");
  if (!validateContent(snapshot.data())) throw new Error("content/invalid");
  return { data: snapshot.data() as PortfolioContent, demo: false };
}
export async function loadDraft(): Promise<PortfolioContent> {
  if (!configured)
    return (
      safeParse(localStorage.getItem(LOCAL_DRAFT)) ||
      safeParse(localStorage.getItem(LOCAL_LIVE)) ||
      structuredClone(demoContent)
    );
  const { db, doc, getDocFromServer } = await remote();
  // A cached document must never be used to authorize access to the editor.
  const draft = await getDocFromServer(doc(db, "portfolio", "draft"));
  if (draft.exists()) {
    if (!validateContent(draft.data())) throw new Error("content/invalid");
    return draft.data() as PortfolioContent;
  }
  const published = await getDocFromServer(doc(db, "portfolio", "published"));
  if (published.exists()) {
    if (!validateContent(published.data())) throw new Error("content/invalid");
    return published.data() as PortfolioContent;
  }
  return structuredClone(demoContent);
}
export async function saveDraft(content: PortfolioContent) {
  if (!validateContent(content))
    throw new Error(
      "Datos incorrectos. Verifica título y estructura de contenido.",
    );
  const data = { ...content, updatedAt: new Date().toISOString() };
  if (!configured) {
    localStorage.setItem(LOCAL_DRAFT, JSON.stringify(data));
    return data;
  }
  const { db, doc, setDoc } = await remote();
  await setDoc(doc(db, "portfolio", "draft"), data);
  return data;
}
export async function publish(content: PortfolioContent) {
  if (!validateContent(content))
    throw new Error("Datos incorrectos. Verifica el contenido.");
  const draft = { ...content, updatedAt: new Date().toISOString() };
  const published = toPublishedContent(draft);
  if (!configured) {
    localStorage.setItem(LOCAL_DRAFT, JSON.stringify(draft));
    localStorage.setItem(LOCAL_LIVE, JSON.stringify(published));
    return draft;
  }
  const { db, doc, writeBatch } = await remote();
  const batch = writeBatch(db);
  batch.set(doc(db, "portfolio", "draft"), draft);
  batch.set(doc(db, "portfolio", "published"), published);
  await batch.commit();
  return draft;
}
export function restoreDemo() {
  localStorage.removeItem(LOCAL_DRAFT);
  localStorage.removeItem(LOCAL_LIVE);
}
