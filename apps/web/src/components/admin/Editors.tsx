import { useState } from "react";
import { CloudUpload, FileImage, ImageIcon, Link as LinkIcon, Plus } from "lucide-react";
import {
  t,
  projectTags,
  type AssetType,
  type Experience,
  type I18nText,
  type Locale,
  type PortfolioContent,
  type Project,
  type Education,
  type MediaAsset,
} from "@portfolio/content";
import { Picture, portraitSource, words } from "../UI";
import {
  EditorRecord,
  EditorSection,
  Field,
  LocalField,
  OrderControls,
  RemoveButton,
} from "./EditorFields";

export type EditorSectionId =
  "profile" | "projects" | "experience" | "education" | "media" | "seo";
export type MutateContent = (
  operation: (content: PortfolioContent) => void,
) => void;
export type DeleteRequest = (name: string, operation: () => void) => void;
type Props = {
  data: PortfolioContent;
  locale: Locale;
  language: Locale;
  mutate: MutateContent;
  requestDelete: DeleteRequest;
};
const text = (): I18nText => ({ es: "", en: "" });
const newProject = (): Project => ({
  id: crypto.randomUUID(),
  slug: `proyecto-${Date.now()}`,
  category: "product",
  tags: [],
  cover: "",
  featured: false,
  published: false,
  year: String(new Date().getFullYear()),
  title: text(),
  summary: text(),
  problem: text(),
  role: text(),
  approach: text(),
  outcome: text(),
  learnings: text(),
  mediaIds: [],
});
const newExperience = (): Experience => ({
  id: crypto.randomUUID(),
  company: "",
  date: text(),
  position: text(),
  description: text(),
  highlights: [],
});
const newEducation = (): Education => ({
  id: crypto.randomUUID(),
  institution: "",
  degree: text(),
  date: text(),
});
const newAsset = (): MediaAsset => ({
  id: crypto.randomUUID(),
  kind: "image",
  projectId: "",
  url: "",
  title: text(),
  alt: text(),
});

export function ProfileEditor({
  data,
  locale,
  language,
  mutate,
  requestDelete,
}: Props) {
  const w = (es: string, en: string) => words(locale, es, en);
  const update = (field: keyof PortfolioContent["profile"], value: unknown) =>
    mutate((content) => {
      Object.assign(content.profile, { [field]: value });
    });
  const fields = [
    { key: "name", es: "Nombre completo", en: "Full name" },
    { key: "location", es: "Ubicación", en: "Location" },
    {
      key: "email",
      es: "Correo de contacto público",
      en: "Public contact email",
    },
    { key: "portraitUrl", es: "URL de la fotografía", en: "Portrait URL" },
    { key: "linkedin", es: "Perfil de LinkedIn", en: "LinkedIn profile" },
    { key: "github", es: "Perfil de GitHub", en: "GitHub profile" },
    { key: "resumeUrl", es: "Enlace al CV", en: "Resume link" },
  ] as const;
  const local = [
    {
      key: "eyebrow",
      es: "Especialidad en la portada",
      en: "Introductory label",
    },
    { key: "heroTitle", es: "Titular principal", en: "Main headline" },
    {
      key: "heroDescription",
      es: "Presentación breve",
      en: "Short introduction",
    },
    { key: "headline", es: "Titular profesional", en: "Professional headline" },
    { key: "about", es: "Sobre mí", en: "About me" },
    { key: "cta", es: "Invitación al contacto", en: "Contact invitation" },
  ] as const;
  return (
    <>
      <EditorSection
        title={w("Tu perfil profesional", "Your professional profile")}
        description={w(
          "La primera impresión: quién eres, qué aportas y cómo contactarte.",
          "The first impression: who you are, what you bring and how to reach you.",
        )}
      />
      <div className="profile-edit-intro">
        <Picture
          src={portraitSource(data.profile.portraitUrl)}
          alt={w("Vista previa de la fotografía", "Portrait preview")}
        />
        <p>
          {w(
            "Usa una fotografía clara y una presentación que explique tu aportación. Estos datos serán públicos al publicar.",
            "Use a clear portrait and an introduction that explains your contribution. These details become public when published.",
          )}
        </p>
      </div>
      <div className="editor-grid">
        {fields.map((field) => (
          <Field
            key={field.key}
            label={w(field.es, field.en)}
            value={data.profile[field.key]}
            onChange={(value) => update(field.key, value)}
            type={field.key === "email" ? "email" : "text"}
              hint={field.key === "portraitUrl" ? w("Si mantienes la imagen de ejemplo o dejas la URL vacía, se utiliza tu fotografía incluida.", "If you keep the sample image or leave the URL empty, your included portrait is used.") : undefined}
          />
        ))}
      </div>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={data.profile.availability}
          onChange={(event) => update("availability", event.target.checked)}
        />
        <span>
          {w(
            "Disponible para nuevas oportunidades",
            "Available for new opportunities",
          )}
        </span>
      </label>
      <div className="editor-divider" />
      {local.map((field) => (
        <LocalField
          key={field.key}
          label={w(field.es, field.en)}
          value={data.profile[field.key]}
          onChange={(value) => update(field.key, value)}
          language={language}
          multiline={[
            "heroTitle",
            "heroDescription",
            "about",
            "headline",
            "cta",
          ].includes(field.key)}
        />
      ))}
      <div className="editor-divider" />
      <EditorSection
        title={w("Áreas de enfoque", "Areas of focus")}
        description={w(
          "Competencias que aparecen en la portada y en Sobre mí.",
          "Skills displayed on the homepage and in About.",
        )}
        action={
          <button
            className="button button-small button-secondary"
            onClick={() => mutate((content) => content.skills.push(text()))}
          >
            <Plus size={17} />
            {w("Añadir competencia", "Add skill")}
          </button>
        }
      />
      {data.skills.map((skill, index) => (
        <div className="editor-inline-row" key={index}>
          <LocalField
            label={`${w("Competencia", "Skill")} ${index + 1}`}
            language={language}
            value={skill}
            onChange={(value) =>
              mutate((content) => {
                content.skills[index] = value;
              })
            }
          />
          <RemoveButton
            onClick={() =>
              requestDelete(
                t(skill, language) || w("esta competencia", "this skill"),
                () =>
                  mutate((content) => {
                    content.skills.splice(index, 1);
                  }),
              )
            }
          >
            {w("Eliminar", "Remove")}
          </RemoveButton>
        </div>
      ))}
    </>
  );
}

export function ProjectsEditor({
  data,
  locale,
  language,
  mutate,
  requestDelete,
}: Props) {
  const w = (es: string, en: string) => words(locale, es, en),
    [newId, setNewId] = useState("");
  const update = (id: string, operation: (item: Project) => void) =>
    mutate((content) => {
      const item = content.projects.find((project) => project.id === id);
      if (item) operation(item);
    });
  const move = (index: number, delta: number) =>
    mutate((content) => {
      const [item] = content.projects.splice(index, 1);
      content.projects.splice(index + delta, 0, item);
    });
  const fields = [
    { key: "title", es: "Nombre del proyecto", en: "Project title" },
    { key: "summary", es: "Resumen", en: "Summary" },
    { key: "problem", es: "El problema", en: "The problem" },
    { key: "role", es: "Tu contribución", en: "Your contribution" },
    { key: "approach", es: "Cómo lo abordaste", en: "Your approach" },
    {
      key: "outcome",
      es: "Resultados y evidencia",
      en: "Outcomes and evidence",
    },
    { key: "learnings", es: "Aprendizajes", en: "Lessons learned" },
  ] as const;
  return (
    <>
      <EditorSection
        title={w(
          "Proyectos que cuentan tu trabajo",
          "Projects that tell your story",
        )}
        description={w(
          "Define qué se publicará y vincula los recursos de cada caso. Los destacados aparecen primero.",
          "Choose what to publish and link resources to each case. Featured projects appear first.",
        )}
        action={
          <button
            className="button button-primary"
            onClick={() => {
              const item = newProject();
              mutate((content) => content.projects.unshift(item));
              setNewId(item.id);
            }}
          >
            <Plus size={18} />
            {w("Nuevo proyecto", "New project")}
          </button>
        }
      />
      {!data.projects.length && <EditorEmpty locale={locale} />}{" "}
      {data.projects.map((project, index) => (
        <EditorRecord
          key={project.id}
          title={
            t(project.title, language) ||
            w("Proyecto sin título", "Untitled project")
          }
          subtitle={`/${locale}/projects/${project.slug}`}
          initialOpen={project.id === newId}
          badge={
            <span
              className={`editor-badge ${project.published ? "badge-green" : ""}`}
            >
              {project.published
                ? w("Se publicará", "Included")
                : w("Borrador privado", "Private draft")}
            </span>
          }
        >
          <OrderControls
            index={index}
            length={data.projects.length}
            locale={locale}
            onMove={(delta) => move(index, delta)}
          />
          <div className="editor-grid">
            <Field
              label={w("Dirección del proyecto", "Project address")}
              value={project.slug}
              onChange={(value) =>
                update(project.id, (item) => {
                  item.slug = value.toLowerCase().replace(/[^a-z0-9-]/g, "-");
                })
              }
              hint={w(
                "Usa una dirección única, sin espacios ni tildes.",
                "Use a unique address without spaces or accents.",
              )}
            />
            <Field
              label={w("Año o período", "Year or period")}
              value={project.year}
              onChange={(value) =>
                update(project.id, (item) => {
                  item.year = value;
                })
              }
            />
            <Field
              label={w("URL de la imagen de portada", "Cover image URL")}
              value={project.cover}
              onChange={(value) =>
                update(project.id, (item) => {
                  item.cover = value;
                })
              }
              hint={w(
                "Copia la URL de una imagen de Recursos o usa /assets/archivo.png.",
                "Copy an image URL from Resources or use /assets/file.png.",
              )}
            />
            <Field
              label={`${w(
                "Etiquetas, separadas por comas",
                "Tags, separated by commas",
              )} · ${language.toUpperCase()}`}
              value={projectTags(project, language).join(", ")}
              onChange={(value) =>
                update(project.id, (item) => {
                  item.tagsLocalized ??= { es: [...item.tags], en: [...item.tags] };
                  item.tagsLocalized[language] = value.split(",").map((tag) => tag.trim());
                  if (language === "es") item.tags = [...item.tagsLocalized.es];
                })
              }
            />
          </div>
          <label className="editor-field">
            <span>{w("Categoría", "Category")}</span>
            <select
              value={project.category}
              onChange={(event) =>
                update(project.id, (item) => {
                  item.category = event.target.value as Project["category"];
                })
              }
            >
              <option value="product">{w("Producto", "Product")}</option>
              <option value="engineering">
                {w("Ingeniería", "Engineering")}
              </option>
              <option value="ai">{w("IA aplicada", "Applied AI")}</option>
            </select>
          </label>
          <div className="checkbox-row">
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={project.published}
                onChange={(event) =>
                  update(project.id, (item) => {
                    item.published = event.target.checked;
                  })
                }
              />
              <span>{w("Incluir al publicar", "Include when publishing")}</span>
            </label>
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={project.featured}
                onChange={(event) =>
                  update(project.id, (item) => {
                    item.featured = event.target.checked;
                  })
                }
              />
              <span>{w("Destacar en la portada", "Feature on homepage")}</span>
            </label>
          </div>
          <div className="editor-divider" />
          {fields.map((field) => (
            <LocalField
              key={field.key}
              label={w(field.es, field.en)}
              language={language}
              value={project[field.key]}
              multiline={field.key !== "title"}
              onChange={(value) =>
                update(project.id, (item) => {
                  item[field.key] = value;
                })
              }
            />
          ))}
          <div className="resource-picker">
            <h3>
              {w("Recursos de este proyecto", "Resources for this project")}
            </h3>
            <p className="field-hint">
              {w(
                "Selecciona los recursos que aparecerán dentro del caso.",
                "Select the resources that should appear inside this case.",
              )}
            </p>
            {data.media.length ? (
              data.media.map((asset) => (
                <label className="resource-choice" key={asset.id}>
                  <input
                    type="checkbox"
                    checked={project.mediaIds.includes(asset.id)}
                    onChange={(event) =>
                      update(project.id, (item) => {
                        item.mediaIds = event.target.checked
                          ? [...item.mediaIds, asset.id]
                          : item.mediaIds.filter((id) => id !== asset.id);
                      })
                    }
                  />
                  <FileImage size={19} />
                  <span>
                    {t(asset.title, language) ||
                      w("Recurso sin nombre", "Untitled resource")}
                    <small>{asset.kind}</small>
                  </span>
                </label>
              ))
            ) : (
              <p>
                {w(
                  "Primero agrega archivos o enlaces en la sección Recursos.",
                  "First add files or links in Resources.",
                )}
              </p>
            )}
          </div>
          <RemoveButton
            onClick={() =>
              requestDelete(
                t(project.title, language) ||
                  w("este proyecto", "this project"),
                () =>
                  mutate((content) => {
                    content.projects = content.projects.filter(
                      (item) => item.id !== project.id,
                    );
                  }),
              )
            }
          >
            {w("Eliminar proyecto del borrador", "Remove project from draft")}
          </RemoveButton>
        </EditorRecord>
      ))}
    </>
  );
}

export function ExperienceEditor({
  data,
  locale,
  language,
  mutate,
  requestDelete,
}: Props) {
  const w = (es: string, en: string) => words(locale, es, en),
    [newId, setNewId] = useState("");
  const update = (id: string, operation: (item: Experience) => void) =>
    mutate((content) => {
      const item = content.experience.find(
        (experience) => experience.id === id,
      );
      if (item) operation(item);
    });
  const fields = [
    { key: "date", es: "Período", en: "Period" },
    { key: "position", es: "Cargo", en: "Role" },
    {
      key: "description",
      es: "Descripción de tu trabajo",
      en: "Description of your work",
    },
  ] as const;
  return (
    <>
      <EditorSection
        title={w("Tu trayectoria", "Your experience")}
        description={w(
          "Describe tu responsabilidad y las contribuciones de cada etapa. Todo se verá al abrir la experiencia.",
          "Describe your responsibilities and contributions at each stage. Visitors can expand each experience.",
        )}
        action={
          <button
            className="button button-primary"
            onClick={() => {
              const item = newExperience();
              mutate((content) => content.experience.unshift(item));
              setNewId(item.id);
            }}
          >
            <Plus size={18} />
            {w("Añadir experiencia", "Add experience")}
          </button>
        }
      />
      {!data.experience.length && <EditorEmpty locale={locale} />}{" "}
      {data.experience.map((item, index) => (
        <EditorRecord
          key={item.id}
          title={item.company || w("Nueva organización", "New organization")}
          subtitle={t(item.position, language)}
          initialOpen={item.id === newId}
        >
          <OrderControls
            locale={locale}
            index={index}
            length={data.experience.length}
            onMove={(delta) =>
              mutate((content) => {
                const [moved] = content.experience.splice(index, 1);
                content.experience.splice(index + delta, 0, moved);
              })
            }
          />
          <Field
            label={w("Empresa u organización", "Company or organization")}
            value={item.company}
            onChange={(value) =>
              update(item.id, (record) => {
                record.company = value;
              })
            }
          />
          {fields.map((field) => (
            <LocalField
              key={field.key}
              language={language}
              label={w(field.es, field.en)}
              value={item[field.key]}
              multiline={field.key === "description"}
              onChange={(value) =>
                update(item.id, (record) => {
                  record[field.key] = value;
                })
              }
            />
          ))}
          <div className="editor-divider" />
          <h3 className="editor-subtitle">
            {w("Logros y contribuciones", "Achievements and contributions")}
          </h3>
          {item.highlights.map((highlight, number) => (
            <div className="editor-highlight" key={number}>
              <LocalField
                label={`${w("Contribución", "Contribution")} ${number + 1}`}
                language={language}
                value={highlight}
                multiline
                onChange={(value) =>
                  update(item.id, (record) => {
                    record.highlights[number] = value;
                  })
                }
              />
              <RemoveButton
                onClick={() =>
                  requestDelete(
                    w("esta contribución", "this contribution"),
                    () =>
                      update(item.id, (record) => {
                        record.highlights.splice(number, 1);
                      }),
                  )
                }
              >
                {w("Eliminar punto", "Remove item")}
              </RemoveButton>
            </div>
          ))}
          <button
            className="button button-small button-secondary"
            onClick={() =>
              update(item.id, (record) => record.highlights.push(text()))
            }
          >
            <Plus size={17} />
            {w("Añadir contribución", "Add contribution")}
          </button>
          <div className="editor-divider" />
          <RemoveButton
            onClick={() =>
              requestDelete(
                item.company || w("esta experiencia", "this experience"),
                () =>
                  mutate((content) => {
                    content.experience = content.experience.filter(
                      (record) => record.id !== item.id,
                    );
                  }),
              )
            }
          >
            {w("Eliminar experiencia", "Remove experience")}
          </RemoveButton>
        </EditorRecord>
      ))}
    </>
  );
}

export function EducationEditor({
  data,
  locale,
  language,
  mutate,
  requestDelete,
}: Props) {
  const w = (es: string, en: string) => words(locale, es, en),
    [newId, setNewId] = useState("");
  const update = (id: string, operation: (item: Education) => void) =>
    mutate((content) => {
      const item = content.education.find((record) => record.id === id);
      if (item) operation(item);
    });
  return (
    <>
      <EditorSection
        title={w("Formación y aprendizaje", "Education and learning")}
        description={w(
          "Incluye los estudios y certificaciones relevantes para tu perfil.",
          "Include education and certifications relevant to your profile.",
        )}
        action={
          <button
            className="button button-primary"
            onClick={() => {
              const item = newEducation();
              mutate((content) => content.education.push(item));
              setNewId(item.id);
            }}
          >
            <Plus size={18} />
            {w("Añadir formación", "Add education")}
          </button>
        }
      />
      {!data.education.length && <EditorEmpty locale={locale} />}{" "}
      {data.education.map((item) => (
        <EditorRecord
          key={item.id}
          title={item.institution || w("Nueva institución", "New institution")}
          subtitle={t(item.degree, language)}
          initialOpen={item.id === newId}
        >
          <Field
            label={w("Institución", "Institution")}
            value={item.institution}
            onChange={(value) =>
              update(item.id, (record) => {
                record.institution = value;
              })
            }
          />
          <LocalField
            label={w("Título o certificación", "Degree or certification")}
            language={language}
            value={item.degree}
            onChange={(value) =>
              update(item.id, (record) => {
                record.degree = value;
              })
            }
          />
          <LocalField
            label={w("Período", "Period")}
            language={language}
            value={item.date}
            onChange={(value) =>
              update(item.id, (record) => {
                record.date = value;
              })
            }
          />
          <RemoveButton
            onClick={() =>
              requestDelete(
                item.institution || w("esta formación", "this education"),
                () =>
                  mutate((content) => {
                    content.education = content.education.filter(
                      (record) => record.id !== item.id,
                    );
                  }),
              )
            }
          >
            {w("Eliminar formación", "Remove education")}
          </RemoveButton>
        </EditorRecord>
      ))}
    </>
  );
}

export function ResourcesEditor({
  data,
  locale,
  language,
  mutate,
  requestDelete,
  onFile,
  upload,
}: Props & {
  onFile: (file: File, id: string, purpose?: "poster") => void;
  upload: { id: string; progress: number } | null;
}) {
  const w = (es: string, en: string) => words(locale, es, en),
    [newId, setNewId] = useState("");
  const update = (id: string, operation: (item: MediaAsset) => void) =>
    mutate((content) => {
      const item = content.media.find((asset) => asset.id === id);
      if (item) operation(item);
    });
  const names = {
    image: w("Imagen", "Image"),
    video: w("Video", "Video"),
    document: w("Documento", "Document"),
    link: w("Enlace externo", "External link"),
  };
  return (
    <>
      <EditorSection
        title={w("La evidencia de tu trabajo", "Evidence of your work")}
        description={w(
          "Sube imágenes, vídeos MP4 o PDF y agrega videos de YouTube o enlaces de Drive. Después vincúlalos a un proyecto.",
          "Upload images, MP4 videos or PDFs, and add YouTube videos or Drive links. Then link them to a project.",
        )}
        action={
          <button
            className="button button-primary"
            onClick={() => {
              const item = newAsset();
              mutate((content) => content.media.unshift(item));
              setNewId(item.id);
            }}
          >
            <Plus size={18} />
            {w("Añadir recurso", "Add resource")}
          </button>
        }
      />
      {!data.media.length && <EditorEmpty locale={locale} />}{" "}
      {data.media.map((item) => {
        const linked = data.projects.filter((project) =>
          project.mediaIds.includes(item.id),
        );
        return (
          <EditorRecord
            key={item.id}
            title={
              t(item.title, language) ||
              w("Recurso sin nombre", "Untitled resource")
            }
            subtitle={names[item.kind]}
            initialOpen={item.id === newId}
            badge={
              <span className="editor-badge">
                {linked.length} {w("proyectos", "projects")}
              </span>
            }
          >
            <label className="editor-field">
              <span>{w("Tipo de recurso", "Resource type")}</span>
              <select
                value={item.kind}
                onChange={(event) =>
                  update(item.id, (asset) => {
                    asset.kind = event.target.value as AssetType;
                  })
                }
              >
                {(Object.keys(names) as AssetType[]).map((kind) => (
                  <option key={kind} value={kind}>
                    {names[kind]}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label={w("URL del recurso", "Resource URL")}
              value={item.url}
              onChange={(value) =>
                update(item.id, (asset) => {
                  asset.url = value;
                })
              }
              hint={
                  item.kind === "video"
                  ? w(
                      "YouTube se incrusta. Para un MP4, súbelo debajo y añade una imagen de portada opcional.",
                      "YouTube embeds here. For an MP4, upload it below and add an optional poster image.",
                    )
                  : w(
                      "Usa una URL https:// o un archivo local como /assets/imagen.png.",
                      "Use an https:// URL or a local file such as /assets/image.png.",
                    )
              }
            />
            {item.kind === "video" && (
              <>
                <label className="upload-zone">
                  <CloudUpload size={26} />
                  <strong>{w("Subir vídeo MP4", "Upload MP4 video")}</strong>
                  <span>{w("MP4 · Menos de 100 MB", "MP4 · Under 100 MB")}</span>
                  <input
                    type="file"
                    accept="video/mp4"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onFile(file, item.id);
                      event.target.value = "";
                    }}
                  />
                  {upload?.id === item.id && (
                    <>
                      <progress max="100" value={upload.progress} aria-label={w("Progreso de subida", "Upload progress")} />
                      <span>{upload.progress}%</span>
                    </>
                  )}
                </label>
                <label className="editor-field">
                  <span>{w("Imagen de portada (opcional)", "Poster image (optional)")}</span>
                  <input
                    type="url"
                    value={item.posterUrl || ""}
                    placeholder="https://.../poster.jpg"
                    onChange={(event) => update(item.id, (asset) => { asset.posterUrl = event.target.value; })}
                  />
                  <small className="field-hint">{w("Se muestra antes de reproducir el vídeo.", "Shown before the video starts playing.")}</small>
                </label>
                <label className="upload-zone upload-zone-compact">
                  <ImageIcon size={22} />
                  <strong>{w("Subir portada", "Upload poster")}</strong>
                  <span>{w("JPG, PNG o WebP · Menos de 10 MB", "JPG, PNG or WebP · Under 10 MB")}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onFile(file, item.id, "poster");
                      event.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
            {(item.kind === "image" || item.kind === "document") && (
              <label className="upload-zone">
                <CloudUpload size={26} />
                <strong>
                  {w("Seleccionar imagen o PDF", "Choose image or PDF")}
                </strong>
                <span>
                  {w(
                    "PNG, JPG, WebP, GIF, AVIF o PDF · Menos de 10 MB",
                    "PNG, JPG, WebP, GIF, AVIF or PDF · Under 10 MB",
                  )}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif,application/pdf"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) onFile(file, item.id);
                    event.target.value = "";
                  }}
                />
                {upload?.id === item.id && (
                  <>
                    <progress
                      max="100"
                      value={upload.progress}
                      aria-label={w("Progreso de subida", "Upload progress")}
                    />
                    <span>{upload.progress}%</span>
                  </>
                )}
              </label>
            )}
            {item.kind === "image" && item.url && (
              <Picture
                className="editor-resource-preview"
                src={item.url}
                alt={
                  t(item.alt, language) ||
                  w("Vista previa del recurso", "Resource preview")
                }
              />
            )}
            <LocalField
              label={w("Nombre visible", "Display name")}
              language={language}
              value={item.title}
              onChange={(value) =>
                update(item.id, (asset) => {
                  asset.title = value;
                })
              }
            />
            <LocalField
              label={w("Descripción accesible", "Accessible description")}
              language={language}
              value={item.alt}
              multiline
              onChange={(value) =>
                update(item.id, (asset) => {
                  asset.alt = value;
                })
              }
              hint={w(
                "Describe lo que muestra el recurso. No repitas la URL.",
                "Describe what the resource shows. Don’t repeat the URL.",
              )}
            />
            <div className="linked-projects">
              <LinkIcon size={18} />
              <div>
                <strong>{w("Vinculado a", "Linked to")}</strong>
                <p>
                  {linked.length
                    ? linked
                        .map(
                          (project) =>
                            t(project.title, language) || project.slug,
                        )
                        .join(" · ")
                    : w(
                        "Ningún proyecto. Ve a Proyectos y selecciónalo en Recursos.",
                        "No projects yet. Go to Projects and select it under Resources.",
                      )}
                </p>
              </div>
            </div>
            <RemoveButton
              onClick={() =>
                requestDelete(
                  t(item.title, language) || w("este recurso", "this resource"),
                  () =>
                    mutate((content) => {
                      content.media = content.media.filter(
                        (asset) => asset.id !== item.id,
                      );
                      content.projects.forEach((project) => {
                        project.mediaIds = project.mediaIds.filter(
                          (id) => id !== item.id,
                        );
                      });
                    }),
                )
              }
            >
              {w("Quitar de la biblioteca", "Remove from library")}
            </RemoveButton>
            <p className="field-hint">
              {w(
                "Quitar el recurso de aquí no elimina el archivo ni revoca enlaces compartidos.",
                "Removing this resource does not delete the file or revoke shared links.",
              )}
            </p>
          </EditorRecord>
        );
      })}
    </>
  );
}

export function SeoEditor({ data, locale, language, mutate }: Props) {
  const w = (es: string, en: string) => words(locale, es, en);
  const fields = [
    { key: "title", es: "Título en buscadores", en: "Search title" },
    {
      key: "description",
      es: "Descripción en buscadores",
      en: "Search description",
    },
    { key: "keywords", es: "Palabras clave", en: "Keywords" },
  ] as const;
  return (
    <>
      <EditorSection
        title={w("Cómo te encuentran", "How people find you")}
        description={w(
          "Define el título y la descripción al compartir tu portafolio.",
          "Choose the title and description for your portfolio.",
        )}
      />
      {fields.map((field) => (
        <LocalField
          key={field.key}
          label={w(field.es, field.en)}
          language={language}
          value={data.seo[field.key]}
          multiline={field.key !== "title"}
          onChange={(value) =>
            mutate((content) => {
              content.seo[field.key] = value;
            })
          }
        />
      ))}
      <Field
        label={w(
          "URL de la imagen para redes sociales",
          "Social sharing image URL",
        )}
        value={data.seo.socialImage}
        onChange={(value) =>
          mutate((content) => {
            content.seo.socialImage = value;
          })
        }
        hint={w(
          "Recomendado: imagen horizontal de 1200 × 630 px.",
          "Recommended: a landscape image of 1200 × 630 px.",
        )}
      />
      <div className="editor-info">
        <strong>
          {w(
            "Para actualizar la vista previa en redes",
            "To update social previews",
          )}
        </strong>
        <p>
          {w(
            "Los cambios publicados se ven en la web. Para actualizar también las vistas previas de redes y el HTML para buscadores, sincroniza el contenido de compilación y vuelve a desplegar Hosting.",
            "Published changes appear on the site. To also update social previews and search HTML, sync the build content and redeploy Hosting.",
          )}
        </p>
      </div>
    </>
  );
}
function EditorEmpty({ locale }: { locale: Locale }) {
  return (
    <div className="editor-empty">
      <FileImage />
      <p>
        {words(
          locale,
          "Todavía no hay elementos. Usa el botón de arriba para empezar.",
          "No items yet. Use the button above to get started.",
        )}
      </p>
    </div>
  );
}
