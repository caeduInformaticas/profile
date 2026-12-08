import { Component, useEffect, type ErrorInfo, type ReactNode } from "react";
import { useRouteError } from "react-router-dom";
import { reportError } from "../lib/telemetry";
import { PrivacyButton } from "./PrivacyControls";
function Recovery() {
  const locale = location.pathname.startsWith("/en") ? "en" : "es";
  return <main id="main-content" className="container status-page"><h1>{locale === "es" ? "No pudimos mostrar esta página." : "We couldn’t display this page."}</h1><button className="button button-primary" onClick={() => location.reload()}>{locale === "es" ? "Reintentar" : "Try again"}</button><PrivacyButton locale={locale} /></main>;
}
export function RouteError() {
  const error = useRouteError();
  useEffect(() => { reportError(error, "render", true); }, [error]);
  return <Recovery />;
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, _info: ErrorInfo) { reportError(error, "render", true); }
  render() { return this.state.failed ? <Recovery /> : this.props.children; }
}
