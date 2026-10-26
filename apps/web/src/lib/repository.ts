import { doc, getDoc, setDoc, writeBatch } from 'firebase/firestore';
import { demoContent, toPublishedContent, type PortfolioContent } from '@portfolio/content';
import { configured, db } from './firebase';
const LOCAL_DRAFT = 'portfolio-demo-draft-v1';
const LOCAL_LIVE = 'portfolio-demo-published-v1';
function safeParse(raw: string | null): PortfolioContent | null {
  if (!raw) return null;
  try {const data = JSON.parse(raw) as PortfolioContent; return validateContent(data) ? data : null;} catch {return null;}
}
export function validateContent(v: unknown): v is PortfolioContent {
  if (!v || typeof v !== 'object') return false;
  const c = v as Partial<PortfolioContent>;
  return c.version === 1 && !!c.profile && typeof c.profile.name === 'string'
    && !!c.profile.heroTitle?.es && !!c.profile.heroTitle?.en
    && Array.isArray(c.projects) && Array.isArray(c.experience) && Array.isArray(c.education) && Array.isArray(c.skills) && Array.isArray(c.media) && !!c.seo?.title?.es;
}
export async function loadPublished(): Promise<{data:PortfolioContent, demo:boolean, warning?:string}> {
  if (!configured || !db) return {data:toPublishedContent(safeParse(localStorage.getItem(LOCAL_LIVE)) || demoContent),demo:true};
  try {
    const snapshot = await getDoc(doc(db,'portfolio','published'));
    if (!snapshot.exists()) return {data:toPublishedContent(demoContent),demo:true,warning:'No hay contenido publicado aún. Publica desde /admin.'};
    if (!validateContent(snapshot.data())) throw new Error('El documento publicado tiene un formato no válido.');
    return {data:snapshot.data() as PortfolioContent,demo:false};
  } catch(err) {
    return {data:toPublishedContent(demoContent),demo:true,warning:'No se pudo leer Firestore; se muestran datos demostrativos. '+String(err)};
  }
}
export async function loadDraft(): Promise<PortfolioContent> {
  if (!configured || !db) return safeParse(localStorage.getItem(LOCAL_DRAFT)) || safeParse(localStorage.getItem(LOCAL_LIVE)) || structuredClone(demoContent);
  const draft = await getDoc(doc(db,'portfolio','draft'));
  if (draft.exists() && validateContent(draft.data())) return draft.data() as PortfolioContent;
  const published = await getDoc(doc(db,'portfolio','published'));
  if (published.exists() && validateContent(published.data())) return published.data() as PortfolioContent;
  return structuredClone(demoContent);
}
export async function saveDraft(content: PortfolioContent) {
  if (!validateContent(content)) throw new Error('Datos incorrectos. Verifica título y estructura de contenido.');
  const data = {...content, updatedAt:new Date().toISOString()};
  if (!configured || !db) {localStorage.setItem(LOCAL_DRAFT,JSON.stringify(data));return;}
  await setDoc(doc(db,'portfolio','draft'),data);
}
export async function publish(content:PortfolioContent) {
  if (!validateContent(content)) throw new Error('Datos incorrectos. Verifica el contenido.');
  const draft = {...content, updatedAt:new Date().toISOString()};
  const published = toPublishedContent(draft);
  if (!configured || !db) {
    localStorage.setItem(LOCAL_DRAFT,JSON.stringify(draft));localStorage.setItem(LOCAL_LIVE,JSON.stringify(published));return;
  }
  const batch = writeBatch(db);
  batch.set(doc(db,'portfolio','draft'),draft);
  batch.set(doc(db,'portfolio','published'),published);
  await batch.commit();
}
export function restoreDemo() {
  localStorage.removeItem(LOCAL_DRAFT);localStorage.removeItem(LOCAL_LIVE);
}
