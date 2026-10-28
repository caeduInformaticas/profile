export type Locale = 'es' | 'en';
export type I18nText = Record<Locale, string>;
export type ProjectCategory = 'product' | 'engineering' | 'ai';
export type AssetType = 'image' | 'video' | 'document' | 'link';
export type Profile = {
  name: string; location: string; email: string; linkedin: string; github: string; resumeUrl: string;
  portraitUrl: string; availability: boolean;
  eyebrow: I18nText; heroTitle: I18nText; heroDescription: I18nText;
  headline: I18nText; about: I18nText; cta: I18nText;
};
export type Project = {
  id: string; slug: string; category: ProjectCategory; tags: string[]; cover: string;
  tagsLocalized?: Record<Locale, string[]>;
  featured: boolean; published: boolean; year: string;
  title: I18nText; summary: I18nText; problem: I18nText; role: I18nText;
  approach: I18nText; outcome: I18nText; learnings: I18nText;
  mediaIds: string[];
};
export type Experience = {
  id: string; company: string; date: I18nText; position: I18nText; description: I18nText;
  highlights: I18nText[];
};
export type Education = { id: string; institution: string; degree: I18nText; date: I18nText; };
export type MediaAsset = {
  id: string; kind: AssetType; projectId: string;
  url: string; title: I18nText; alt: I18nText;
  /** Optional poster image used by native video playback. */
  posterUrl?: string;
};
export type SiteSEO = {
  title: I18nText; description: I18nText; keywords: I18nText; socialImage: string;
};
export type PortfolioContent = {
  version: 1; updatedAt?: string;
  profile: Profile; projects: Project[]; experience: Experience[]; education: Education[]; skills: I18nText[]; media: MediaAsset[]; seo: SiteSEO;
};
export const t = (value: I18nText, locale: Locale): string => value?.[locale] || value?.es || '';
export const projectTags = (project: Project, locale: Locale): string[] =>
  project.tagsLocalized?.[locale] ?? project.tags;
