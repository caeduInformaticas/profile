import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  BriefcaseBusiness,
  Check,
  Copy,
  ChevronDown,
  Code2,
  Download,
  Layers3,
  Mail,
  MapPin,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  copy,
  projectTags,
  t,
  type Locale,
  type PortfolioContent,
  type Project,
  type ProjectCategory,
} from "@portfolio/content";
import { usePortfolio } from "../hooks/usePortfolio";
import { useReveal } from "../hooks/useNavigation";
import { updateSEO } from "../lib/seo";
import { safeUrl } from "../lib/youtube";
import { Picture, isSample, portraitSource, words } from "../components/UI";
import { track } from "../lib/telemetry";

function CopyLinkButton({
  value,
  label,
  copiedLabel,
  channel,
}: {
  value: string;
  label: string;
  copiedLabel: string;
  channel: "email" | "linkedin" | "github";
}) {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const input = document.createElement("textarea");
        input.value = value;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.append(input);
        input.select();
        const copied = document.execCommand("copy");
        input.remove();
        if (!copied) throw new Error("clipboard/unavailable");
      }
      setCopied(true);
      track("contact_copy", { channel });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button
      className="copy-link-button"
      type="button"
      onClick={() => void copyLink()}
      aria-label={`${label}: ${value}`}
      title={label}
    >
      {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
const skillIcons = [Layers3, Code2, BriefcaseBusiness, BrainCircuit];

export default function Home() {
  const { content, locale } = usePortfolio();
  useEffect(() => updateSEO(content, locale), [content, locale]);
  useReveal(content);
  return <HomeContent content={content} locale={locale} />;
}

export function HomeContent({
  content,
  locale,
  onProject,
}: {
  content: PortfolioContent;
  locale: Locale;
  onProject?: (project: Project) => void;
}) {
  const c = copy[locale],
    p = content.profile,
    preview = Boolean(onProject),
    prefix = preview ? "preview-" : "";
  const portrait = portraitSource(p.portraitUrl);
  const [filter, setFilter] = useState<"all" | ProjectCategory>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const projects = content.projects
    .filter(
      (project) =>
        project.published && (filter === "all" || project.category === filter),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  const aiCase = content.projects.find(
    (project) => project.published && project.category === "ai",
  );
  const resume = safeUrl(p.resumeUrl),
    linkedin = safeUrl(p.linkedin),
    github = !p.github.includes("tu-usuario") && safeUrl(p.github);
  const sectionLink = (id: string) => ({
    href: preview ? `#${prefix}${id}` : `/${locale}/#${id}`,
    onClick: preview
      ? (event: React.MouseEvent<HTMLAnchorElement>) => {
          event.preventDefault();
          document
            .getElementById(`${prefix}${id}`)
            ?.scrollIntoView({ behavior: "smooth" });
        }
      : undefined,
  });
  const projectCard = (project: Project, index: number) => (
    <>
      <div className="project-visual">
        <Picture src={project.cover} alt={t(project.title, locale)} />
        <span className="project-number">
          {String(index + 1).padStart(2, "0")}
        </span>
        {project.featured && (
          <span className="project-featured">
            <Sparkles size={13} />
            {words(locale, "Destacado", "Featured")}
          </span>
        )}
        <span className="project-open">
          <ArrowUpRight aria-hidden="true" />
        </span>
      </div>
      <div className="project-info">
        <div className="project-meta">
          <span>{c[project.category]}</span>
          <span>{project.year}</span>
        </div>
        <h3>{t(project.title, locale)}</h3>
        <p>{t(project.summary, locale)}</p>
        <div className="project-bottom">
          <div className="tags">
            {projectTags(project, locale).slice(0, 3).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          <span className="project-read">
            {c.viewCase}
            <ArrowRight size={16} />
          </span>
        </div>
      </div>
    </>
  );
  return (
    <div className="public-content">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">{t(p.eyebrow, locale)}</span>
            <p className="hero-name">{p.name}</p>
            <h1>{t(p.heroTitle, locale)}</h1>
            <p className="hero-description">{t(p.heroDescription, locale)}</p>
            <div className="hero-actions">
              <a className="button button-lime" {...sectionLink("projects")}>
                {c.viewProjects}
                <ArrowUpRight size={19} />
              </a>
              {resume ? (
                <a
                  className="button button-on-dark"
                  href={resume}
                  onClick={() => track("resume_click")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Download size={18} />
                  {c.downloadCV}
                </a>
              ) : (
                <a
                  className="button button-on-dark"
                  {...sectionLink("contact")}
                >
                  {words(locale, "Conversemos", "Let’s talk")}
                  <ArrowRight size={18} />
                </a>
              )}
            </div>
            <div className="hero-location">
              <MapPin size={16} />
              <span>{p.location}</span>
              {p.availability && (
                <span className="availability">
                  <i aria-hidden="true" />
                  {c.available}
                </span>
              )}
            </div>
          </div>
          <div className="hero-portrait">
            <Picture
              src={portrait}
              alt={words(
                locale,
                `Retrato de ${p.name}`,
                `Portrait of ${p.name}`,
              )}
              priority
            />
            <div className="portrait-caption">
              <span>
                {words(locale, "VISIÓN DE PRODUCTO", "PRODUCT THINKING")}
              </span>
              <strong>
                {words(
                  locale,
                  "La tecnología con un propósito.",
                  "Technology with purpose.",
                )}
              </strong>
            </div>
            {isSample(portrait) && (
              <span className="sample-label">{c.demo}</span>
            )}
          </div>
        </div>
        <div className="container hero-foot">
          <span>
            {words(
              locale,
              "DEL CONTEXTO A LA EJECUCIÓN",
              "FROM CONTEXT TO EXECUTION",
            )}
          </span>
          <a {...sectionLink("projects")}>
            {words(locale, "Conoce mi trabajo", "Discover my work")}
            <ArrowDown size={16} />
          </a>
        </div>
      </section>
      {content.skills.length > 0 && (
        <section className="expertise-strip" aria-label={c.skills}>
          <div className="container expertise-grid">
            {content.skills.map((skill, index) => {
              const Icon = skillIcons[index % skillIcons.length];
              return (
                <div key={index}>
                  <Icon size={21} aria-hidden="true" />
                  <span>{t(skill, locale)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      <section className="section projects-section" id={`${prefix}projects`}>
        <div className="container">
          <div className="section-heading" data-reveal>
            <div>
              <span className="eyebrow">
                01 / {words(locale, "TRABAJO SELECCIONADO", "SELECTED WORK")}
              </span>
              <h2>
                {words(
                  locale,
                  "Problemas reales. Decisiones con intención.",
                  "Real problems. Intentional decisions.",
                )}
              </h2>
            </div>
            <p>{c.workDescription}</p>
          </div>
          <div
            className="filter-bar"
            role="group"
            aria-label={words(locale, "Filtrar proyectos", "Filter projects")}
          >
            {(["all", "product", "engineering", "ai"] as const).map(
              (category) => (
                <button
                  type="button"
                  key={category}
                  className={`filter-button ${filter === category ? "is-active" : ""}`}
                  aria-pressed={filter === category}
                  onClick={() => { setFilter(category); if (category !== filter) track("project_filter", { category }); }}
                >
                  {c[category]}
                </button>
              ),
            )}
          </div>
          <div className="projects-grid" aria-live="polite">
            {projects.length ? (
              projects.map((project, index) =>
                onProject ? (
                  <button
                    type="button"
                    className="project-card"
                    key={project.id}
                    onClick={() => onProject(project)}
                  >
                    {projectCard(project, index)}
                  </button>
                ) : (
                  <Link
                    className="project-card"
                    key={project.id}
                    to={`/${locale}/projects/${project.slug}`}
                  >
                    {projectCard(project, index)}
                  </Link>
                ),
              )
            ) : (
              <div className="empty-state">
                <Layers3 />
                <h3>
                  {words(
                    locale,
                    "Pronto habrá más proyectos aquí.",
                    "More projects are coming.",
                  )}
                </h3>
                <p>
                  {words(
                    locale,
                    "Mientras tanto, explora las otras categorías.",
                    "In the meantime, explore the other categories.",
                  )}
                </p>
                <button
                  className="button button-secondary"
                  onClick={() => { setFilter("all"); track("project_filter", { category: "all" }); }}
                >
                  {words(locale, "Ver todos", "View all")}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
      {aiCase && (
        <section className="container lab-section" data-reveal>
          <div className="lab-panel">
            <div>
              <span className="eyebrow">
                <BrainCircuit size={18} /> {c.lab}
              </span>
              <h2>{c.aiTitle}</h2>
              <p>{c.aiDesc}</p>
              {onProject ? (
                <button
                  className="button button-lime"
                  onClick={() => onProject(aiCase)}
                >
                  {c.seeLab}
                  <ArrowUpRight size={18} />
                </button>
              ) : (
                <Link
                  className="button button-lime"
                  to={`/${locale}/projects/${aiCase.slug}`}
                >
                  {c.seeLab}
                  <ArrowUpRight size={18} />
                </Link>
              )}
            </div>
            <div className="lab-side">
              <BrainCircuit size={74} strokeWidth={1} aria-hidden="true" />
              <span>
                {words(
                  locale,
                  "Explorar. Evaluar. Aprender.",
                  "Explore. Evaluate. Learn.",
                )}
              </span>
            </div>
          </div>
        </section>
      )}
      <section className="section about-section" id={`${prefix}about`}>
        <div className="container about-grid">
          <div className="section-heading" data-reveal>
            <div>
              <span className="eyebrow">02 / {c.aboutEyebrow}</span>
              <h2>{c.aboutTitle}</h2>
            </div>
          </div>
          <div className="about-copy" data-reveal>
            <p className="large-copy">{t(p.about, locale)}</p>
            <div className="about-skills">
              {content.skills.map((skill, index) => (
                <span key={index}>
                  <Check size={17} />
                  {t(skill, locale)}
                </span>
              ))}
            </div>
            <a className="text-link" {...sectionLink("experience")}>
              {c.more}
              <ArrowDown size={17} />
            </a>
          </div>
        </div>
      </section>
      <section
        className="section experience-section"
        id={`${prefix}experience`}
      >
        <div className="container">
          <div className="section-heading" data-reveal>
            <div>
              <span className="eyebrow">03 / {c.journeyEyebrow}</span>
              <h2>{c.journeyTitle}</h2>
            </div>
            <p>
              {words(
                locale,
                "Abre cada experiencia para conocer mis contribuciones.",
                "Open each experience to explore my contributions.",
              )}
            </p>
          </div>
          <div className="timeline">
            {content.experience.map((item, index) => {
              const open = expanded === item.id,
                detailsId = `${prefix}experience-${item.id}`;
              return (
                <article
                  className={`experience-item ${open ? "is-open" : ""}`}
                  key={item.id}
                >
                  <h3>
                    <button
                      type="button"
                      className="experience-trigger"
                      aria-expanded={open}
                      aria-controls={detailsId}
                      onClick={() => { setExpanded(open ? null : item.id); if (!open) track("experience_expand", { resource_id: item.id }); }}
                    >
                      <span className="experience-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="experience-company">
                        <strong>{item.company}</strong>
                        <span>{t(item.date, locale)}</span>
                      </span>
                      <span className="experience-role">
                        <strong>{t(item.position, locale)}</strong>
                        <span>
                          {words(
                            locale,
                            open
                              ? "Ocultar contribuciones"
                              : "Ver contribuciones",
                            open ? "Hide contributions" : "View contributions",
                          )}
                        </span>
                      </span>
                      <ChevronDown className="experience-chevron" size={23} />
                    </button>
                  </h3>
                  <div
                    id={detailsId}
                    className="experience-detail"
                    hidden={!open}
                  >
                    <p>{t(item.description, locale)}</p>
                    {item.highlights.some((highlight) =>
                      t(highlight, locale).trim(),
                    ) && (
                      <>
                        <h4>
                          {words(
                            locale,
                            "Logros y contribuciones",
                            "Achievements and contributions",
                          )}
                        </h4>
                        <ul>
                          {item.highlights
                            .filter((highlight) => t(highlight, locale).trim())
                            .map((highlight, number) => (
                              <li key={number}>{t(highlight, locale)}</li>
                            ))}
                        </ul>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {content.education.length > 0 && (
            <div className="education">
              <h3>
                <BriefcaseBusiness size={20} />
                {c.education}
              </h3>
              {content.education.map((item) => (
                <div className="education-item" key={item.id}>
                  <strong>{item.institution}</strong>
                  <span>{t(item.degree, locale)}</span>
                  <span>{t(item.date, locale)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="contact-section" id={`${prefix}contact`}>
        <div className="container contact-grid">
          <div>
            <span className="eyebrow">04 / {c.contactEyebrow}</span>
            <h2>{t(p.cta, locale)}</h2>
            <p>
              <MapPin size={17} />
              {p.location}
            </p>
          </div>
          <div className="contact-options">
            {p.email &&
              !p.email.includes("tu-dominio") &&
              /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) && (
                <div className="contact-option">
                  <a className="contact-option-link" href={`mailto:${p.email.trim()}`} onClick={() => track("contact_click", { channel: "email" })}>
                  <span>
                    <Mail size={20} />
                    {c.emailMe}
                    <small>{p.email}</small>
                  </span>
                  <ArrowUpRight />
                  </a>
                  <CopyLinkButton
                    value={p.email.trim()}
                    channel="email"
                    label={words(locale, "Copiar correo", "Copy email")}
                    copiedLabel={words(locale, "Correo copiado", "Email copied")}
                  />
                </div>
              )}
            {linkedin && (
              <div className="contact-option">
                <a className="contact-option-link" href={linkedin} target="_blank" rel="noopener noreferrer" onClick={() => track("contact_click", { channel: "linkedin" })}>
                <span>
                  LinkedIn
                  <small>
                    {words(
                      locale,
                      "Conectemos profesionalmente",
                      "Let’s connect professionally",
                    )}
                  </small>
                </span>
                <ArrowUpRight />
                </a>
                <CopyLinkButton
                  value={linkedin}
                  channel="linkedin"
                  label={words(locale, "Copiar enlace", "Copy link")}
                  copiedLabel={words(locale, "Enlace copiado", "Link copied")}
                />
              </div>
            )}
            {github && (
              <div className="contact-option">
                <a className="contact-option-link" href={github} target="_blank" rel="noopener noreferrer" onClick={() => track("contact_click", { channel: "github" })}>
                <span>
                  GitHub
                  <small>
                    {words(
                      locale,
                      "Explora mi trabajo técnico",
                      "Explore my technical work",
                    )}
                  </small>
                </span>
                <ArrowUpRight />
                </a>
                <CopyLinkButton
                  value={github}
                  channel="github"
                  label={words(locale, "Copiar enlace", "Copy link")}
                  copiedLabel={words(locale, "Enlace copiado", "Link copied")}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
