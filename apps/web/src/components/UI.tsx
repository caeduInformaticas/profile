import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  ImageOff,
  LoaderCircle,
  X,
} from "lucide-react";
import type { Locale } from "@portfolio/content";
import { safeUrl } from "../lib/youtube";

export const words = (locale: Locale, es: string, en: string) =>
  locale === "es" ? es : en;
export const isSample = (url: string) => /(?:-demo\.|placeholder)/i.test(url);
export const portraitSource = (url: string) =>
  !url.trim() || url.trim() === "/assets/profile-placeholder.svg"
    ? "/assets/caedu-ia-profile.png"
    : url;

export function Picture({
  src,
  alt,
  className = "",
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const url = safeUrl(src);
  return (
    <div className={`picture ${className}`}>
      {url && !failed ? (
        <img
          src={url}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="picture-fallback" role="img" aria-label={alt}>
          <ImageOff aria-hidden="true" />
          <span>{alt}</span>
        </div>
      )}
    </div>
  );
}

export function Notice({
  children,
  tone = "info",
  action,
  actionLabel,
}: {
  children: ReactNode;
  tone?: "info" | "error" | "success";
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div
      className={`notice notice-${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <AlertCircle size={20} aria-hidden="true" />
      <div>{children}</div>
      {action && (
        <button className="button button-small button-ghost" onClick={action}>
          {actionLabel}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

export function PageLoader({ label }: { label: string }) {
  return (
    <div className="page-loading" role="status">
      <LoaderCircle className="spin" size={28} />
      <span>{label}</span>
      <div className="loading-lines" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function Dialog({
  title,
  children,
  onClose,
  footer,
  wide = false,
  locked = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  wide?: boolean;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? "dialog-wide" : ""}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!locked) closeRef.current();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !locked) onClose();
      }}
    >
      <div className="dialog-surface">
        <header className="dialog-heading">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            disabled={locked}
            onClick={onClose}
            aria-label="Cerrar / Close"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-actions">{footer}</footer>}
      </div>
    </dialog>
  );
}
