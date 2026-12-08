import { reportError, startOperation } from "../lib/telemetry";
import { PrivacyButton } from "../components/PrivacyControls";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useBlocker, useNavigate } from "react-router-dom";
import {
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  FileImage,
  Globe,
  GraduationCap,
  Layers3,
  LoaderCircle,
  LogIn,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Upload,
  UserRound,
  BriefcaseBusiness,
  Search,
  Send,
} from "lucide-react";
import {
  demoContent,
  t,
  toPublishedContent,
  isEditorialReview,
  mergeEditorialReview,
  type Locale,
  type PortfolioContent,
} from "@portfolio/content";
import { auth, configured, storage } from "../lib/adminFirebase";
import {
  loadDraft,
  publish,
  restoreDemo,
  saveDraft,
  validateContent,
} from "../lib/repository";
import { safeUrl } from "../lib/youtube";
import { errorMessage } from "../lib/errors";
import { usePortfolio } from "../hooks/usePortfolio";
import { Dialog, Notice, PageLoader, words } from "../components/UI";
import {
  EducationEditor,
  ExperienceEditor,
  ProfileEditor,
  ProjectsEditor,
  ResourcesEditor,
  SeoEditor,
  type DeleteRequest,
  type EditorSectionId,
  type MutateContent,
} from "../components/admin/Editors";
import { PrivatePreview } from "../components/admin/Preview";

const fingerprint = (data: PortfolioContent) =>
  JSON.stringify({ ...data, updatedAt: undefined });
type LoadState = "loading" | "signedout" | "ready" | "denied" | "error";
type Busy = "save" | "publish" | "upload" | "signin" | "import" | null;
type Confirmation = {
  title: string;
  description: string;
  label: string;
  action: () => void;
  danger?: boolean;
};
export default function Admin() {
  const { locale, content, hasContent, refresh } = usePortfolio(),
    navigate = useNavigate();
  const w = useCallback(
    (es: string, en: string) => words(locale, es, en),
    [locale],
  );
  const [user, setUser] = useState<User | null>(null),
    [authReady, setAuthReady] = useState(!configured);
  const [data, setData] = useState<PortfolioContent | null>(null),
    [loadState, setLoadState] = useState<LoadState>("loading"),
    [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState<EditorSectionId>("profile"),
    [language, setLanguage] = useState<Locale>(locale);
  const [savedHash, setSavedHash] = useState(""),
    [publishedHash, setPublishedHash] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null),
    [upload, setUpload] = useState<{ id: string; progress: number } | null>(
      null,
    );
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [preview, setPreview] = useState(false),
    [publishReview, setPublishReview] = useState(false),
    [confirm, setConfirm] = useState<Confirmation | null>(null);
  const inputRef = useRef<HTMLInputElement>(null),
    errorRef = useRef<HTMLDivElement>(null);
  const projected = useMemo(
    () => (data ? toPublishedContent(data) : null),
    [data],
  );
  const dirty = Boolean(data && fingerprint(data) !== savedHash),
    publicChanges = Boolean(
      projected && fingerprint(projected) !== publishedHash,
    );
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      loadState === "ready" &&
      (dirty || Boolean(busy)) &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search ||
        currentLocation.hash !== nextLocation.hash),
  );
  useEffect(() => {
    document.title = w(
      "Editor de contenido · Portafolio",
      "Content editor · Portfolio",
    );
    document.documentElement.lang = locale;
  }, [locale, w]);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(
      auth,
      (next) => {
        setUser(next);
        setAuthReady(true);
      },
      () => {
        setAuthReady(true);
        setLoadState("error");
      },
    );
  }, []);
  useEffect(() => {
    if (!authReady) return;
    setData(null);
    setPreview(false);
    setPublishReview(false);
    setConfirm(null);
    setError("");
    setMessage("");
    setSavedHash("");
    if (configured && !user) {
      setLoadState("signedout");
      return;
    }
    let current = true;
    setLoadState("loading");
    loadDraft()
      .then((draft) => {
        if (current) {
          setData(draft);
          setSavedHash(fingerprint(draft));
          setLoadState("ready");
        }
      })
      .catch((reason) => {
        if (current) {
          reportError(reason, "draft_load");
          setLoadState(
            /permission-denied/.test(String(reason?.code)) ? "denied" : "error",
          );
          setError(errorMessage(reason, locale));
        }
      });
    return () => {
      current = false;
    };
  }, [authReady, user?.uid, attempt, locale]);
  useEffect(() => {
    if (hasContent) setPublishedHash(fingerprint(toPublishedContent(content)));
  }, [content, hasContent]);
  useEffect(() => {
    const handle = (event: BeforeUnloadEvent) => {
      if (dirty || busy) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handle);
    return () => window.removeEventListener("beforeunload", handle);
  }, [dirty, busy]);
  useEffect(() => {
    if (error)
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);
  const mutate: MutateContent = (operation) => {
    setData((previous) => {
      if (!previous) return previous;
      const next = structuredClone(previous);
      operation(next);
      return next;
    });
    setMessage("");
    setError("");
  };
  const requestDelete: DeleteRequest = (name, operation) =>
    setConfirm({
      title: w("¿Quitar este contenido?", "Remove this content?"),
      description: w(
        `Se quitará “${name}” del borrador. Revisa los cambios antes de publicar.`,
        `“${name}” will be removed from the draft. Review changes before publishing.`,
      ),
      label: w("Quitar del borrador", "Remove from draft"),
      action: operation,
      danger: true,
    });
  async function login() {
    if (!auth) return;
    setBusy("signin");
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
    } catch (reason) {
      reportError(reason, "login");
      setError(errorMessage(reason, locale));
    } finally {
      setBusy(null);
    }
  }
  function logout() {
    const action = () => {
      if (auth)
        void signOut(auth).catch((reason) => {
          reportError(reason, "logout");
          setError(errorMessage(reason, locale));
        });
    };
    if (dirty)
      setConfirm({
        title: w("Hay cambios sin guardar", "You have unsaved changes"),
        description: w(
          "Si sales ahora, perderás las ediciones que no guardaste.",
          "If you sign out now, unsaved edits will be lost.",
        ),
        label: w("Descartar y salir", "Discard and sign out"),
        action,
        danger: true,
      });
    else action();
  }
  async function save(kind: "save" | "publish") {
    if (!data || busy) return;
    setBusy(kind);
    setError("");
    setMessage("");
    const finishOperation = startOperation(kind === "save" ? "save" : "publish");
    try {
      const saved =
        kind === "save" ? await saveDraft(data) : await publish(data);
      setData(saved);
      setSavedHash(fingerprint(saved));
      if (kind === "publish") {
        setPublishedHash(fingerprint(toPublishedContent(saved)));
        setPublishReview(false);
        refresh();
      }
      setMessage(
        kind === "save"
          ? w(
              "Borrador guardado. Puedes seguir editando antes de publicar.",
              "Draft saved. You can keep editing before publishing.",
            )
          : configured
            ? w(
                "Tu contenido ya está publicado.",
                "Your content is now published.",
              )
            : w(
                "Contenido publicado en este navegador.",
                "Content published in this browser.",
              ),
      );
    } catch (reason) {
      reportError(reason, kind === "save" ? "save" : "publish");
      setError(errorMessage(reason, locale));
    } finally {
      finishOperation();
      setBusy(null);
    }
  }
  async function handleFile(file: File, id: string, purpose?: "poster") {
    if (busy) return;
    if (!storage) {
      setError(
        w(
          "Para subir archivos, conecta Firebase. En modo local puedes usar una URL o un archivo en /assets/.",
          "Connect Firebase to upload files. In local mode, use a URL or a file in /assets/.",
        ),
      );
      return;
    }
    const isVideo = file.type === "video/mp4" && purpose !== "poster";
    if (file.size >= (isVideo ? 100 : 10) * 1024 * 1024) {
      setError(
        w(
          isVideo ? "El vídeo debe pesar menos de 100 MB." : "El archivo debe pesar menos de 10 MB.",
          isVideo ? "The video must be smaller than 100 MB." : "The file must be smaller than 10 MB.",
        ),
      );
      return;
    }
    if (
      ![
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/avif",
        "application/pdf",
        "video/mp4",
      ].includes(file.type)
    ) {
      setError(
        w(
          "Usa una imagen, PDF o vídeo MP4 válido.",
          "Use a valid image, PDF or MP4 video.",
        ),
      );
      return;
    }
    setBusy("upload");
    setUpload({ id, progress: 0 });
    const finishOperation = startOperation("upload");
    setError("");
    setMessage("");
    try {
      const path = `portfolio/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const task = uploadBytesResumable(ref(storage, path), file, {
        contentType: file.type,
      });
      await new Promise<void>((resolve, reject) =>
        task.on(
          "state_changed",
          (snapshot) =>
            setUpload({
              id,
              progress: Math.round(
                (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
              ),
            }),
          reject,
          () => resolve(),
        ),
      );
      const url = await getDownloadURL(task.snapshot.ref);
      mutate((draft) => {
        const asset = draft.media.find((item) => item.id === id);
        if (asset) {
          if (purpose === "poster") asset.posterUrl = url;
          else {
            asset.url = url;
            asset.kind = file.type === "application/pdf" ? "document" : isVideo ? "video" : "image";
          }
        }
      });
      setMessage(
        w(
          "Archivo subido. Guarda el borrador y vincúlalo a un proyecto para publicarlo. Los enlaces usados en portada, perfil o SEO también serán públicos.",
          "File uploaded. Save the draft and link it to a project to publish it. Links used in a cover, profile or SEO also become public.",
        ),
      );
    } catch (reason) {
      reportError(reason, "upload");
      setError(errorMessage(reason, locale));
    } finally {
      finishOperation();
      setBusy(null);
      setUpload(null);
    }
  }
  async function importFile(file?: File) {
    if (!file || busy) return;
    setBusy("import");
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("content/invalid");
      const candidate: unknown = JSON.parse(await file.text());
      if (isEditorialReview(candidate)) {
        if (!data) throw new Error('content/invalid');
        const merged = mergeEditorialReview(data, candidate);
        if (merged.conflicts.length) {
          setError(w(
            'La propuesta tiene conflictos con cambios posteriores. Se conservaron esos campos y se pueden aplicar los demás. Revisa: ',
            'The proposal conflicts with newer edits. Those fields were preserved and the other changes can be applied. Review: ',
          ) + merged.conflicts.join(', '));
        }
        setConfirm({
          title: w('¿Aplicar la revisión editorial?', 'Apply the editorial review?'),
          description: w(
            `Se actualizarán ${merged.changes} campos sin conflicto. Los campos señalados conservarán tus cambios actuales. Revisa la vista previa antes de guardar o publicar.`,
            `${merged.changes} conflict-free text and tag fields will be updated. Flagged fields will keep your current edits. Review the preview before saving or publishing.`,
          ),
          label: w('Aplicar textos revisados', 'Apply reviewed text'),
          action: () => {
            setData(merged.data);
            setError('');
            setMessage(w('Revisión aplicada al editor. Revisa ambos idiomas antes de guardar.', 'Review applied to the editor. Check both languages before saving.'));
          },
        });
        return;
      }
      if (!validateContent(candidate)) throw new Error("content/invalid");
      setConfirm({
        title: w(
          "¿Reemplazar el contenido del editor?",
          "Replace the editor content?",
        ),
        description: w(
          "El archivo reemplazará las ediciones actuales. Luego podrás revisarlo, guardar el borrador y decidir cuándo publicar.",
          "The file will replace your current edits. You can review it, save a draft and decide when to publish.",
        ),
        label: w("Importar contenido", "Import content"),
        action: () => {
          setData(candidate);
          setMessage(
            w(
              "Contenido importado. Revisa ambos idiomas antes de guardar.",
              "Content imported. Review both languages before saving.",
            ),
          );
          setError("");
        },
      });
    } catch (reason) {
      reportError(reason, "import");
      setError(
        w(
          "No se pudo importar el archivo. Usa un JSON de portafolio válido con los campos ES y EN.",
          "The file could not be imported. Use a valid portfolio JSON with ES and EN fields.",
        ),
      );
    } finally {
      setBusy(null);
    }
  }
  function exportFile() {
    if (!data) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `portfolio-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function reviewPublication() {
    if (!data || !projected) return;
    if (
      !data.profile.heroTitle.es.trim() ||
      !data.profile.heroTitle.en.trim() ||
      !data.seo.title.es.trim() ||
      !data.seo.title.en.trim()
    ) {
      setError(
        w(
          "Completa el titular de portada y el título SEO en Español e Inglés antes de publicar.",
          "Complete the homepage headline and SEO title in Spanish and English before publishing.",
        ),
      );
      return;
    }
    const slugs = projected.projects.map((project) => project.slug);
    if (
      new Set(slugs).size !== slugs.length ||
      projected.projects.some(
        (project) =>
          !project.slug.trim() ||
          !project.title.es.trim() ||
          !project.title.en.trim(),
      )
    ) {
      setError(
        w(
          "Los proyectos incluidos necesitan un nombre en ambos idiomas y una dirección única.",
          "Included projects need a title in both languages and a unique address.",
        ),
      );
      return;
    }
    const urls = [
      ...projected.media.map((item) => item.url),
      ...projected.projects.map((item) => item.cover),
      data.profile.portraitUrl,
      data.profile.resumeUrl,
      data.profile.linkedin,
      data.profile.github,
      data.seo.socialImage,
    ];
    if (urls.some((url) => url.trim() && !safeUrl(url))) {
      setError(
        w(
          "Hay una URL no válida en los recursos incluidos, portadas, perfil o SEO. Usa https:// o /assets/archivo.",
          "There is an invalid URL in the included resources, covers, profile or SEO. Use https:// or /assets/file.",
        ),
      );
      return;
    }
    setError("");
    setPublishReview(true);
  }
  const sections = [
    { id: "profile", label: w("Perfil", "Profile"), icon: UserRound },
    { id: "projects", label: w("Proyectos", "Projects"), icon: Layers3 },
    {
      id: "experience",
      label: w("Experiencia", "Experience"),
      icon: BriefcaseBusiness,
    },
    {
      id: "education",
      label: w("Formación", "Education"),
      icon: GraduationCap,
    },
    { id: "media", label: w("Recursos", "Resources"), icon: FileImage },
    { id: "seo", label: w("SEO y enlaces", "SEO and links"), icon: Search },
  ] as const;
  const current = sections.find((item) => item.id === active)!;
  const working = Boolean(busy);
  const status = dirty
    ? w("Cambios sin guardar", "Unsaved changes")
    : data?.updatedAt
      ? publicChanges
        ? w("Borrador guardado", "Draft saved")
        : w("Publicado", "Published")
      : w("Borrador inicial", "Initial draft");
  const editorProps = data
    ? { data, locale, language, mutate, requestDelete }
    : null;
  const stateScreen = loadState !== "ready" || !data;
  return (
    <div className="admin-app">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <button
            type="button"
            className="admin-brand"
            onClick={() => navigate(`/${locale}`)}
            aria-label={w("Volver al portafolio", "Back to portfolio")}
          >
            <span className="admin-brand-icon">
              <Layers3 size={21} />
            </span>
            <span>
              Content Studio
              <small>
                {w("Tu portafolio, bajo control", "Your portfolio, in focus")}
              </small>
            </span>
          </button>
          <div className="admin-topbar-actions">
            <PrivacyButton locale={locale} />
            <button
              className="button button-small button-ghost"
              onClick={() => navigate(`/${locale}`)}
              disabled={working}
            >
              <ArrowLeft size={17} />
              <span>{w("Ver web", "View site")}</span>
            </button>
            {user && (
              <button
                className="button button-small button-secondary"
                onClick={logout}
                disabled={working}
              >
                <LogOut size={16} />
                <span>{w("Salir", "Sign out")}</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main
        id="main-content"
        className={stateScreen ? "admin-state-main" : "admin-workspace"}
      >
        {!authReady || loadState === "loading" ? (
          <PageLoader
            label={w("Preparando tu editor", "Preparing your editor")}
          />
        ) : stateScreen ? (
          <div className="admin-access-card">
            <div className="access-symbol">
              <ShieldCheck size={32} />
            </div>
            <span className="eyebrow">CONTENT STUDIO</span>
            <h1>
              {loadState === "signedout"
                ? w(
                    "Un espacio para tu próxima historia.",
                    "A space for your next story.",
                  )
                : loadState === "denied"
                  ? w(
                      "Esta cuenta no tiene acceso.",
                      "This account doesn’t have access.",
                    )
                  : w(
                      "No pudimos abrir el borrador.",
                      "We couldn’t open your draft.",
                    )}
            </h1>
            <p>
              {loadState === "signedout"
                ? w(
                    "Entra con la cuenta de Google autorizada para editar y publicar tu portafolio.",
                    "Sign in with the authorized Google account to edit and publish your portfolio.",
                  )
                : loadState === "denied"
                  ? w(
                      "Usa la cuenta administradora. Iniciar sesión con Google no concede permisos de edición por sí solo.",
                      "Use the administrator account. Signing in with Google does not automatically grant editing access.",
                    )
                  : w(
                      "Tu contenido no ha sido reemplazado. Revisa tu conexión y vuelve a intentarlo.",
                      "Your content has not been replaced. Check your connection and try again.",
                    )}
            </p>
            {user && (
              <div className="signed-in-user">
                <UserRound size={18} />
                <span>{user.email}</span>
              </div>
            )}
            {error && <Notice tone="error">{error}</Notice>}
            <div className="access-actions">
              {loadState !== "signedout" && (
                <button
                  className="button button-secondary"
                  onClick={() => setAttempt((value) => value + 1)}
                  disabled={working}
                >
                  <RotateCcw size={17} />
                  {w("Reintentar", "Try again")}
                </button>
              )}
              <button
                className="button button-primary"
                onClick={() => void login()}
                disabled={working}
              >
                {busy === "signin" ? (
                  <LoaderCircle className="spin" size={19} />
                ) : (
                  <LogIn size={19} />
                )}{" "}
                {user
                  ? w("Usar otra cuenta", "Use another account")
                  : w("Continuar con Google", "Continue with Google")}
              </button>
            </div>
            {user && loadState === "denied" && (
              <details className="access-details">
                <summary>
                  {w(
                    "Datos para configurar el acceso",
                    "Access configuration details",
                  )}
                </summary>
                <p>
                  {w(
                    "El administrador del proyecto debe autorizar este UID en las reglas de Firestore y Storage.",
                    "The project administrator must authorize this UID in the Firestore and Storage rules.",
                  )}
                </p>
                <code>{user.uid}</code>
              </details>
            )}
            <Link className="text-link" to={`/${locale}`}>
              {w("Volver al portafolio", "Back to portfolio")}
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <>
            <aside className="admin-sidebar">
              <span className="eyebrow">{w("CONTENIDO", "CONTENT")}</span>
              <nav aria-label={w("Secciones del editor", "Editor sections")}>
                {sections.map((section) => (
                  <button
                    type="button"
                    key={section.id}
                    className={active === section.id ? "active" : ""}
                    aria-current={active === section.id ? "page" : undefined}
                    onClick={() => {
                      setActive(section.id);
                      window.scrollTo({ top: 0, behavior: "instant" });
                    }}
                    disabled={working}
                  >
                    <section.icon size={20} />
                    <span>{section.label}</span>
                    {section.id === "projects" && (
                      <small>{data.projects.length}</small>
                    )}
                    {section.id === "media" && (
                      <small>{data.media.length}</small>
                    )}
                  </button>
                ))}
              </nav>
              <div className="sidebar-note">
                <ShieldCheck size={21} />
                <strong>
                  {configured
                    ? w("Borrador privado", "Private draft")
                    : w("Edición local", "Local editing")}
                </strong>
                <p>
                  {configured
                    ? w(
                        "Tú decides qué se publica y cuándo.",
                        "You decide what goes live and when.",
                      )
                    : w(
                        "Los cambios se guardan sólo en este navegador.",
                        "Changes are saved only in this browser.",
                      )}
                </p>
              </div>
              {user && (
                <div className="sidebar-user">
                  <UserRound size={18} />
                  <span>{user.email}</span>
                </div>
              )}
            </aside>
            <div className="admin-main">
              <div className="editor-page-heading">
                <div>
                  <span className="eyebrow">
                    {w("TU PORTAFOLIO", "YOUR PORTFOLIO")}
                  </span>
                  <h1>{current.label}</h1>
                  <p>
                    {w(
                      "Edita con calma. Publica con intención.",
                      "Edit thoughtfully. Publish with purpose.",
                    )}
                  </p>
                </div>
                <div className="editor-tools">
                  <button
                    className="button button-small button-secondary"
                    onClick={exportFile}
                    disabled={working}
                  >
                    <ArrowDownToLine size={16} />
                    {w("Exportar", "Export")}
                  </button>
                  <button
                    className="button button-small button-secondary"
                    onClick={() => inputRef.current?.click()}
                    disabled={working}
                  >
                    <Upload size={16} />
                    {w("Importar", "Import")}
                  </button>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="application/json"
                    className="visually-hidden"
                    tabIndex={-1}
                    onChange={(event) => {
                      void importFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </div>
              </div>
              <div className="editor-mobile-section">
                <label htmlFor="editor-section">
                  {w("Sección del editor", "Editor section")}
                </label>
                <select
                  id="editor-section"
                  value={active}
                  disabled={working}
                  onChange={(event) =>
                    setActive(event.target.value as EditorSectionId)
                  }
                >
                  {sections.map((section) => (
                    <option key={section.id} value={section.id}>
                      {section.label}
                    </option>
                  ))}
                </select>
              </div>
              {!configured && (
                <Notice>
                  {w(
                    "Modo local: guarda o publica para revisar en este navegador. Exporta el JSON para conservar una copia.",
                    "Local mode: save or publish to review in this browser. Export JSON to keep a copy.",
                  )}
                </Notice>
              )}
              {error && (
                <div ref={errorRef}>
                  <Notice tone="error">{error}</Notice>
                </div>
              )}
              {message && <Notice tone="success">{message}</Notice>}
              <div className="editor-language-bar">
                <div>
                  <Globe size={18} />
                  <span>{w("Idioma del contenido", "Content language")}</span>
                </div>
                <div
                  className="language-tabs"
                  role="group"
                  aria-label={w("Idioma del contenido", "Content language")}
                >
                  {(["es", "en"] as const).map((lang) => (
                    <button
                      type="button"
                      key={lang}
                      aria-pressed={language === lang}
                      onClick={() => setLanguage(lang)}
                      disabled={working}
                    >
                      {lang === "es" ? "Español" : "English"}
                    </button>
                  ))}
                </div>
              </div>
              <section className="editor-surface" aria-label={current.label}>
                <fieldset className="editor-fieldset" disabled={working}>
                  {editorProps && (
                    <>
                      {active === "profile" && (
                        <ProfileEditor {...editorProps} />
                      )}{" "}
                      {active === "projects" && (
                        <ProjectsEditor {...editorProps} />
                      )}{" "}
                      {active === "experience" && (
                        <ExperienceEditor {...editorProps} />
                      )}{" "}
                      {active === "education" && (
                        <EducationEditor {...editorProps} />
                      )}{" "}
                      {active === "media" && (
                        <ResourcesEditor
                          {...editorProps}
                          upload={upload}
                          onFile={(file, id, purpose) => void handleFile(file, id, purpose)}
                        />
                      )}{" "}
                      {active === "seo" && <SeoEditor {...editorProps} />}
                    </>
                  )}
                </fieldset>
              </section>
              {!configured && (
                <button
                  className="button button-ghost local-reset"
                  onClick={() =>
                    setConfirm({
                      title: w(
                        "¿Restaurar los datos de ejemplo?",
                        "Restore sample content?",
                      ),
                      description: w(
                        "Se reemplazarán el borrador y la publicación guardados en este navegador.",
                        "This replaces the draft and published content saved in this browser.",
                      ),
                      label: w("Restaurar ejemplo", "Restore sample"),
                      danger: true,
                      action: () => {
                        restoreDemo();
                        const initial = structuredClone(demoContent);
                        setData(initial);
                        setSavedHash(fingerprint(initial));
                        refresh();
                      },
                    })
                  }
                  disabled={working}
                >
                  <RotateCcw size={16} />
                  {w(
                    "Restaurar contenido de ejemplo",
                    "Restore sample content",
                  )}
                </button>
              )}
              <footer className="editor-savebar">
                <div
                  className={`save-status ${dirty ? "is-dirty" : ""}`}
                  role="status"
                >
                  {working ? (
                    <LoaderCircle className="spin" size={18} />
                  ) : (
                    <Check size={18} />
                  )}
                  <span>
                    <strong>
                      {busy === "upload"
                        ? `${w("Subiendo archivo", "Uploading file")} ${upload?.progress || 0}%`
                        : status}
                    </strong>
                    <small>
                      {data.updatedAt
                        ? `${w("Último guardado", "Last saved")}: ${new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }).format(new Date(data.updatedAt))}`
                        : w(
                            "Revisa las dos versiones de idioma antes de publicar.",
                            "Review both language versions before publishing.",
                          )}
                    </small>
                  </span>
                </div>
                <div className="save-actions">
                  <button
                    className="button button-secondary preview-button"
                    disabled={working}
                    onClick={() => setPreview(true)}
                  >
                    <Eye size={18} />
                    {w("Vista previa", "Preview")}
                  </button>
                  <button
                    className="button button-secondary"
                    disabled={working || !dirty}
                    onClick={() => void save("save")}
                  >
                    {busy === "save" ? (
                      <LoaderCircle className="spin" size={18} />
                    ) : (
                      <Save size={18} />
                    )}{" "}
                    {busy === "save"
                      ? w("Guardando…", "Saving…")
                      : w("Guardar borrador", "Save draft")}
                  </button>
                  <button
                    className="button button-primary"
                    disabled={working || !publicChanges}
                    onClick={reviewPublication}
                  >
                    <Send size={17} />
                    {w("Publicar", "Publish")}
                  </button>
                </div>
              </footer>
            </div>
          </>
        )}
      </main>
      {preview && projected && loadState === "ready" && (
        <PrivatePreview
          content={projected}
          locale={language}
          onClose={() => setPreview(false)}
        />
      )}
      {publishReview && projected && data && (
        <Dialog
          title={w("Revisar publicación", "Review publication")}
          onClose={() => setPublishReview(false)}
          locked={busy === "publish"}
          footer={
            <>
              <button
                className="button button-secondary"
                disabled={working}
                onClick={() => setPublishReview(false)}
              >
                {w("Seguir editando", "Keep editing")}
              </button>
              <button
                className="button button-primary"
                disabled={working}
                onClick={() => void save("publish")}
              >
                {busy === "publish" ? (
                  <LoaderCircle className="spin" size={18} />
                ) : (
                  <Send size={18} />
                )}{" "}
                {busy === "publish"
                  ? w("Publicando…", "Publishing…")
                  : w("Confirmar publicación", "Confirm publication")}
              </button>
            </>
          }
        >
          <p>
            {configured
              ? w(
                  "Estos cambios serán visibles para todas las personas que visiten tu portafolio.",
                  "These changes will be visible to everyone who visits your portfolio.",
                )
              : w(
                  "La publicación se guardará sólo en este navegador.",
                  "The published version will be saved only in this browser.",
                )}
          </p>
          <div className="publication-summary">
            <div>
              <strong>{projected.projects.length}</strong>
              <span>{w("proyectos incluidos", "included projects")}</span>
            </div>
            <div>
              <strong>{projected.media.length}</strong>
              <span>{w("recursos vinculados", "linked resources")}</span>
            </div>
          </div>
          <ul className="publication-list">
            {projected.projects.map((project) => (
              <li key={project.id}>
                <Check size={17} />
                {t(project.title, language)}
              </li>
            ))}
          </ul>
          {data.projects.length > projected.projects.length && (
            <p className="field-hint">
              {data.projects.length - projected.projects.length}{" "}
              {w(
                "proyectos permanecerán en el borrador privado.",
                "projects will remain in the private draft.",
              )}
            </p>
          )}
          <div className="editor-info">
            <strong>{w("También se publican", "Also included")}</strong>
            <p>
              {w(
                "Perfil, experiencia, formación, habilidades y SEO. Los enlaces de archivos compartidos previamente pueden seguir funcionando hasta que los revoques.",
                "Profile, experience, education, skills and SEO. Previously shared file links may remain accessible until you revoke them.",
              )}
            </p>
          </div>
          {error && <Notice tone="error">{error}</Notice>}
        </Dialog>
      )}
      {confirm && (
        <Dialog
          title={confirm.title}
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button
                className="button button-secondary"
                onClick={() => setConfirm(null)}
              >
                {w("Cancelar", "Cancel")}
              </button>
              <button
                className={`button ${confirm.danger ? "button-danger" : "button-primary"}`}
                onClick={() => {
                  const action = confirm.action;
                  setConfirm(null);
                  action();
                }}
              >
                {confirm.label}
              </button>
            </>
          }
        >
          <p>{confirm.description}</p>
        </Dialog>
      )}
      {blocker.state === "blocked" && (
        <Dialog
          title={
            working
              ? w("Hay una operación en curso", "An operation is in progress")
              : w("¿Salir sin guardar?", "Leave without saving?")
          }
          locked={working}
          onClose={() => blocker.reset()}
          footer={
            <>
              <button
                className="button button-secondary"
                disabled={working}
                onClick={() => blocker.reset()}
              >
                {w("Seguir editando", "Keep editing")}
              </button>
              <button
                className="button button-danger"
                disabled={working}
                onClick={() => blocker.proceed()}
              >
                {w("Descartar y salir", "Discard and leave")}
              </button>
            </>
          }
        >
          <p>
            {working
              ? w(
                  "Espera a que termine la operación antes de salir.",
                  "Wait for the operation to finish before leaving.",
                )
              : w(
                  "Hay ediciones sin guardar. Puedes volver al editor y guardar un borrador.",
                  "You have unsaved edits. You can return to the editor and save a draft.",
                )}
          </p>
        </Dialog>
      )}
    </div>
  );
}
