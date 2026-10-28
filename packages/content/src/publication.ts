import type { I18nText, PortfolioContent } from './types';

const publicText = (value: I18nText): I18nText => ({es: value.es, en: value.en});

/** Only data intended for the public Firestore document may cross this boundary. */
export function toPublishedContent(content: PortfolioContent): PortfolioContent {
  const mediaById = new Set(content.media.map(asset => asset.id));
  const projects = content.projects
    .filter(project => project.published)
    .map(project => ({
      id: project.id,
      slug: project.slug,
      category: project.category,
      tags: [...project.tags],
      ...(project.tagsLocalized ? {tagsLocalized: {
        es: [...project.tagsLocalized.es], en: [...project.tagsLocalized.en]
      }} : {}),
      cover: project.cover,
      featured: project.featured,
      published: true,
      year: project.year,
      title: publicText(project.title),
      summary: publicText(project.summary),
      problem: publicText(project.problem),
      role: publicText(project.role),
      approach: publicText(project.approach),
      outcome: publicText(project.outcome),
      learnings: publicText(project.learnings),
      mediaIds: project.mediaIds.filter(id => mediaById.has(id))
    }));
  const publishedProjectIds = new Set(projects.map(project => project.id));
  const publishedMediaIds = new Set(projects.flatMap(project => project.mediaIds));

  return {
    version: content.version,
    ...(content.updatedAt ? {updatedAt: content.updatedAt} : {}),
    profile: {
      name: content.profile.name,
      location: content.profile.location,
      email: content.profile.email,
      linkedin: content.profile.linkedin,
      github: content.profile.github,
      resumeUrl: content.profile.resumeUrl,
      portraitUrl: content.profile.portraitUrl,
      availability: content.profile.availability,
      eyebrow: publicText(content.profile.eyebrow),
      heroTitle: publicText(content.profile.heroTitle),
      heroDescription: publicText(content.profile.heroDescription),
      headline: publicText(content.profile.headline),
      about: publicText(content.profile.about),
      cta: publicText(content.profile.cta)
    },
    projects,
    experience: content.experience.map(item => ({
      id: item.id,
      company: item.company,
      date: publicText(item.date),
      position: publicText(item.position),
      description: publicText(item.description),
      highlights: item.highlights.map(publicText)
    })),
    education: content.education.map(item => ({
      id: item.id,
      institution: item.institution,
      degree: publicText(item.degree),
      date: publicText(item.date)
    })),
    skills: content.skills.map(publicText),
    media: content.media
      .filter(asset => publishedMediaIds.has(asset.id))
      .map(asset => ({
        id: asset.id,
        kind: asset.kind,
        projectId: publishedProjectIds.has(asset.projectId) ? asset.projectId : '',
        url: asset.url,
        title: publicText(asset.title),
        alt: publicText(asset.alt),
        ...(asset.posterUrl ? {posterUrl: asset.posterUrl} : {})
      })),
    seo: {
      title: publicText(content.seo.title),
      description: publicText(content.seo.description),
      keywords: publicText(content.seo.keywords),
      socialImage: content.seo.socialImage
    }
  };
}
