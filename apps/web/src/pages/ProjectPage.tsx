import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Lightbulb,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { useEffect, useRef } from "react";
import { markProjectViewed } from "../lib/telemetry";
import {
  copy,
  projectTags,
  t,
  type Locale,
  type PortfolioContent,
  type Project,
} from "@portfolio/content";
import { usePortfolio } from "../hooks/usePortfolio";
import { useActiveSection, useReveal } from "../hooks/useNavigation";
import { updateSEO } from "../lib/seo";
import { MediaCard } from "../components/Media";
import { Picture, isSample, words } from "../components/UI";
import { NotFound } from "./NotFound";

export default function ProjectPage() {
  const { slug } = useParams(),
    { content, locale } = usePortfolio();
  const project = content.projects.find(
    (item) => item.slug === slug && item.published,
  );
  const lastProject = useRef("");
  useEffect(() => {
    if (project && lastProject.current !== `${locale}:${project.id}`) {
      lastProject.current = `${locale}:${project.id}`;
      markProjectViewed(project.id);
    }
  }, [project, locale]);
  useEffect(() => {
    if (project) updateSEO(content, locale, project);
  }, [content, locale, project]);
  useReveal(project?.id);
  return project ? (
    <ProjectContent content={content} project={project} locale={locale} />
  ) : (
    <NotFound locale={locale} />
  );
}

export function ProjectContent({
  content,
  project,
  locale,
  onBack,
  onProject,
}: {
  content: PortfolioContent;
  project: Project;
  locale: Locale;
  onBack?: () => void;
  onProject?: (project: Project) => void;
}) {
  const c = copy[locale],
    prefix = onBack ? "preview-case-" : "";
  const sections = [
    { id: "challenge", label: c.challenge, text: project.problem },
    { id: "role", label: c.contribution, text: project.role },
    { id: "process", label: c.process, text: project.approach },
    { id: "results", label: c.results, text: project.outcome },
  ];
  const media = content.media.filter((item) =>
    project.mediaIds.includes(item.id),
  );
  const active = useActiveSection(
    [...sections.map((section) => section.id), "gallery"],
    !onBack,
  );
  const next = content.projects.find(
    (item) => item.published && item.id !== project.id,
  );
  return (
    <article className="case-study" key={project.id}>
      <header className="case-hero">
        <div className="container">
          {onBack ? (
            <button className="back-link" onClick={onBack}>
              <ArrowLeft size={18} />
              {c.back}
            </button>
          ) : (
            <Link className="back-link" to={`/${locale}/#projects`}>
              <ArrowLeft size={18} />
              {c.back}
            </Link>
          )}
          <div className="case-meta">
            <span>{words(locale, "CASO DE ESTUDIO", "CASE STUDY")}</span>
            <span>{project.year}</span>
            <span>{c[project.category]}</span>
          </div>
          <h1>{t(project.title, locale)}</h1>
          <p>{t(project.summary, locale)}</p>
          <div className="tags tags-dark">
            {projectTags(project, locale).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </div>
      </header>
      <div className="container case-cover">
        <Picture src={project.cover} alt={t(project.title, locale)} priority />
        {isSample(project.cover) && (
          <span className="sample-label">{c.demo}</span>
        )}
      </div>
      <div className="container case-layout">
        <aside className="case-index">
          <span className="eyebrow">
            {words(locale, "EN ESTE PROYECTO", "IN THIS PROJECT")}
          </span>
          <nav
            aria-label={words(
              locale,
              "Índice del caso de estudio",
              "Case study contents",
            )}
          >
            {[...sections, { id: "gallery", label: c.gallery }].map(
              (section, index) => (
                <a
                  key={section.id}
                  href={`#${prefix}${section.id}`}
                  className={active === section.id ? "active" : ""}
                  aria-current={active === section.id ? "location" : undefined}
                  onClick={
                    onBack
                      ? (event) => {
                          event.preventDefault();
                          document
                            .getElementById(`${prefix}${section.id}`)
                            ?.scrollIntoView({ behavior: "smooth" });
                        }
                      : undefined
                  }
                >
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {section.label}
                </a>
              ),
            )}
          </nav>
        </aside>
        <div className="case-body">
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={`${prefix}${section.id}`}
              className="case-section"
              data-reveal
            >
              <span className="eyebrow">
                0{index + 1} / {section.label}
              </span>
              <h2>{section.label}</h2>
              <p>{t(section.text, locale)}</p>
              {section.id === "results" && t(project.learnings, locale) && (
                <div className="learning-note">
                  <Lightbulb size={23} />
                  <div>
                    <h3>{c.learning}</h3>
                    <p>{t(project.learnings, locale)}</p>
                  </div>
                </div>
              )}
            </section>
          ))}
          <section id={`${prefix}gallery`} className="case-section">
            <span className="eyebrow">
              05 / {words(locale, "MATERIAL", "MATERIAL")}
            </span>
            <h2>{c.gallery}</h2>
            {media.length ? (
              <div className="media-grid">
                {media.map((item) => (
                  <MediaCard media={item} locale={locale} key={item.id} />
                ))}
              </div>
            ) : (
              <p className="muted">
                {words(
                  locale,
                  "No hay recursos adicionales para este proyecto.",
                  "There are no additional resources for this project.",
                )}
              </p>
            )}
          </section>
          {next && (
            <div className="next-project">
              <span className="eyebrow">
                <Check size={16} />
                {words(locale, "SIGUE EXPLORANDO", "KEEP EXPLORING")}
              </span>
              <h3>{t(next.title, locale)}</h3>
              {onProject ? (
                <button className="text-link" onClick={() => onProject(next)}>
                  {c.viewCase}
                  <ArrowUpRight size={19} />
                </button>
              ) : (
                <Link
                  className="text-link"
                  to={`/${locale}/projects/${next.slug}`}
                >
                  {c.viewCase}
                  <ArrowUpRight size={19} />
                </Link>
              )}
            </div>
          )}
          <div className="case-end">
            {onBack ? (
              <button className="button button-secondary" onClick={onBack}>
                {c.additional}
                <ArrowRight size={18} />
              </button>
            ) : (
              <Link
                className="button button-secondary"
                to={`/${locale}/#projects`}
              >
                {c.additional}
                <ArrowRight size={18} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
