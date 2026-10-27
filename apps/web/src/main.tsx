import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  useParams,
} from "react-router-dom";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { PortfolioProvider, usePortfolio } from "./hooks/usePortfolio";
import { NavigationEffects } from "./hooks/useNavigation";
import { Shell } from "./components/Shell";
import { Notice, PageLoader, words } from "./components/UI";
import Home from "./pages/Home";
import ProjectPage from "./pages/ProjectPage";
import { NotFound } from "./pages/NotFound";
import "./styles/main.css";
const Admin = lazy(() => import("./pages/Admin"));

function LocaleRoot() {
  const { locale } = useParams();
  if (locale !== "es" && locale !== "en") return <NotFound locale="es" />;
  return (
    <PortfolioProvider locale={locale}>
      <Outlet />
    </PortfolioProvider>
  );
}
function PublicLayout() {
  const { locale, loading, refreshing, hasContent, error, refresh } =
    usePortfolio();
  const unavailable = error.includes("content/not-published");
  return (
    <Shell>
      <NavigationEffects ready={!loading && hasContent} />
      {!hasContent ? (
        loading || refreshing ? (
          <PageLoader
            label={words(locale, "Cargando portafolio", "Loading portfolio")}
          />
        ) : (
          <section className="container status-page">
            <span className="eyebrow">
              {words(locale, "PORTAFOLIO", "PORTFOLIO")}
            </span>
            <h1>
              {unavailable
                ? words(
                    locale,
                    "Próximamente, nuevas historias.",
                    "New stories, coming soon.",
                  )
                : words(
                    locale,
                    "No pudimos cargar el contenido.",
                    "We couldn’t load this page.",
                  )}
            </h1>
            <p>
              {unavailable
                ? words(
                    locale,
                    "El contenido aún no está publicado. Vuelve a visitarnos pronto.",
                    "The content is not published yet. Check back soon.",
                  )
                : words(
                    locale,
                    "Comprueba tu conexión e inténtalo de nuevo.",
                    "Check your connection and try again.",
                  )}
            </p>
            <button className="button button-primary" onClick={refresh}>
              <RotateCcw size={18} />
              {words(locale, "Reintentar", "Try again")}
            </button>
            <a className="text-link" href={`/${locale}/admin`}>
              {words(locale, "Acceso de administración", "Admin access")}
              <ArrowLeft size={16} />
            </a>
          </section>
        )
      ) : (
        <>
          {error && (
            <div className="container content-notice">
              <Notice
                tone="error"
                action={refresh}
                actionLabel={words(locale, "Reintentar", "Retry")}
              >
                {words(
                  locale,
                  "No se pudo actualizar el contenido. Estás viendo la última versión cargada.",
                  "Content could not be refreshed. You are viewing the last loaded version.",
                )}
              </Notice>
            </div>
          )}
          <Outlet />
        </>
      )}
    </Shell>
  );
}
function ExperienceRedirect() {
  const { locale } = useParams();
  return <Navigate to={`/${locale}/#experience`} replace />;
}
function RouteNotFound() {
  const { locale } = usePortfolio();
  return <NotFound locale={locale} />;
}
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/" element={<Navigate to="/es" replace />} />
      <Route path="/:locale" element={<LocaleRoot />}>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="projects/:slug" element={<ProjectPage />} />
          <Route path="experience" element={<ExperienceRedirect />} />
          <Route path="*" element={<RouteNotFound />} />
        </Route>
        <Route
          path="admin"
          element={
            <Suspense
              fallback={<PageLoader label="Cargando editor / Loading editor" />}
            >
              <Admin />
            </Suspense>
          }
        />
      </Route>
    </>,
  ),
);
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <a className="skip-link" href="#main-content">
      Saltar al contenido / Skip to content
    </a>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
