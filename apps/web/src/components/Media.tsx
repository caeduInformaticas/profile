import {
  ExternalLink,
  FileText,
  FolderOpen,
  ImageIcon,
  Play,
  AlertCircle,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { reportError, track, measurementAllowed } from "../lib/telemetry";
import { t, type Locale, type MediaAsset } from "@portfolio/content";
import { safeUrl, safeYoutubeEmbed } from "../lib/youtube";
import { Picture, words } from "./UI";
export function MediaCard({
  media,
  locale,
}: {
  media: MediaAsset;
  locale: Locale;
}) {
  const url = safeUrl(media.url || ""),
    embed = media.kind === "video" ? safeYoutubeEmbed(media.url || "") : null;
  const [videoError, setVideoError] = useState(false),
    [nativeVideoError, setNativeVideoError] = useState(false);
  const milestones = useRef(new Set<number>());
  useEffect(() => { milestones.current.clear(); }, [media.id, url]);
  const isDrive = url && new URL(url).hostname === "drive.google.com",
    isNativeVideo = media.kind === "video" && Boolean(url) && !embed;
  const Icon =
    media.kind === "video"
      ? Play
      : media.kind === "image"
        ? ImageIcon
        : isDrive
          ? FolderOpen
          : FileText;
  const type =
    media.kind === "image"
      ? words(locale, "IMAGEN", "IMAGE")
      : media.kind === "video"
        ? words(locale, "VIDEO", "VIDEO")
        : media.kind === "document"
          ? words(locale, "DOCUMENTO", "DOCUMENT")
          : words(locale, "ENLACE", "LINK");
  return (
    <figure className={`media-card media-${media.kind}`}>
      {media.kind === "image" && (
        <Picture
          src={media.url || ""}
          alt={t(media.alt, locale) || t(media.title, locale)}
        />
      )}
      {embed && !videoError && (
        <div className="video-frame">
          <iframe
            src={embed}
            title={t(media.title, locale)}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onError={() => { setVideoError(true); reportError(null, "resource_load"); }}
          />
        </div>
      )}
      {isNativeVideo && !nativeVideoError && (
        <div className="video-frame native-video-frame">
          <video
            controls
            preload="metadata"
            poster={safeUrl(media.posterUrl || "") || undefined}
            onError={() => { setNativeVideoError(true); reportError(null, "resource_load"); }}
            onPlay={() => { if (measurementAllowed() && !milestones.current.has(0)) { milestones.current.add(0); track("video_start", { resource_id: media.id }); } }}
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (!measurementAllowed() || !Number.isFinite(video.duration) || video.duration <= 0) return;
              for (const percent of [25, 50, 75]) if (video.currentTime / video.duration * 100 >= percent && !milestones.current.has(percent)) {
                milestones.current.add(percent); track("video_progress", { resource_id: media.id, percent });
              }
            }}
            onEnded={() => { if (measurementAllowed() && !milestones.current.has(100)) { milestones.current.add(100); track("video_complete", { resource_id: media.id }); } }}
            aria-label={t(media.title, locale)}
          >
            <source src={url || ""} type="video/mp4" />
            {words(locale, "Tu navegador no puede reproducir este vídeo.", "Your browser cannot play this video.")}
          </video>
        </div>
      )}
      <figcaption>
        <span className="media-type">
          <Icon size={15} aria-hidden="true" />
          {type}
        </span>
        <h3>{t(media.title, locale)}</h3>
        {t(media.alt, locale) &&
          media.kind !== "image" &&
          !/^https?:\/\//.test(t(media.alt, locale)) && (
            <p>{t(media.alt, locale)}</p>
          )}
        {url ? (
          <a
            className="text-link"
            href={url}
            onClick={() => track("resource_open", { resource_id: media.id, kind: media.kind })}
            target="_blank"
            rel="noopener noreferrer"
          >
            {media.kind === "video"
              ? words(
                  locale,
                  embed || isNativeVideo ? "Abrir video" : "Abrir recurso externo",
                  embed || isNativeVideo ? "Open video" : "Open external resource",
                )
              : isDrive
                ? words(locale, "Abrir en Google Drive", "Open in Google Drive")
                : words(locale, "Abrir recurso", "Open resource")}
            <ExternalLink size={16} />
          </a>
        ) : (
          <p className="resource-unavailable">
            <AlertCircle size={16} />
            {words(
              locale,
              media.url
                ? "El enlace no es válido."
                : "Recurso pendiente de configurar.",
              media.url
                ? "This link is invalid."
                : "Resource not configured yet.",
            )}
          </p>
        )}
      </figcaption>
    </figure>
  );
}
