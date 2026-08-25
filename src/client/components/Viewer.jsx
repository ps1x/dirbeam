import { useEffect, useRef } from "preact/hooks";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  X,
} from "lucide-preact";
import { rawUrl } from "../api.js";
import { openInApp } from "../utils/openInApp.js";

export function mediaKind(item) {
  const mime = item.mime || "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf") return "pdf";
  return null;
}

export function Viewer({ item, media, onChange, onClose, notify }) {
  const kind = mediaKind(item);
  const touchStart = useRef(null);
  const index = media.findIndex((candidate) => candidate.path === item.path);
  const previous = () =>
    onChange(media[(index - 1 + media.length) % media.length]);
  const next = () => onChange(media[(index + 1) % media.length]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") previous();
      if (event.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [index]);

  return (
    <div
      class="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/95"
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onTouchStart={(event) => {
        touchStart.current = event.changedTouches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null || media.length < 2) return;
        const distance = event.changedTouches[0].clientX - touchStart.current;
        touchStart.current = null;
        if (Math.abs(distance) < 50) return;
        if (distance > 0) previous();
        else next();
      }}
    >
      <div class="absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 text-white">
        <strong class="min-w-0 truncate">{item.name}</strong>
        <div class="flex shrink-0">
          {(kind === "video" || kind === "audio") && (
            <button
              class="rounded-lg p-2 hover:bg-white/10"
              onClick={() => openInApp(item, notify)}
              title="Open in another app"
              aria-label="Open in another app"
            >
              <ExternalLink class="size-5" />
            </button>
          )}
          <a
            class="rounded-lg p-2 hover:bg-white/10"
            href={rawUrl(item.path)}
            download
            aria-label="Download"
          >
            <Download class="size-5" />
          </a>
          <button
            class="rounded-lg p-2 hover:bg-white/10"
            onClick={onClose}
            aria-label="Close"
          >
            <X class="size-5" />
          </button>
        </div>
      </div>

      {kind === "image" && (
        <img
          class="max-h-[90vh] max-w-[94vw] object-contain"
          src={rawUrl(item.path)}
          alt={item.name}
        />
      )}
      {kind === "video" && (
        <video
          class="max-h-[90vh] max-w-[94vw]"
          src={rawUrl(item.path)}
          controls
          autoPlay
        />
      )}
      {kind === "audio" && (
        <div class="w-[min(32rem,90vw)] text-center text-white">
          <div
            class="mx-auto grid size-40 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-800 text-5xl shadow-2xl shadow-violet-500/20"
            aria-hidden="true"
          >
            ♪
          </div>
          <h2 class="mb-5 mt-6 truncate text-xl font-semibold">{item.name}</h2>
          <audio class="w-full" src={rawUrl(item.path)} controls autoPlay />
        </div>
      )}
      {kind === "pdf" && (
        <iframe
          class="mt-16 h-[calc(100vh-4rem)] w-full border-0 bg-white sm:h-[86vh] sm:w-[90vw]"
          src={rawUrl(item.path)}
          title={item.name}
        />
      )}

      {media.length > 1 && (
        <>
          <button
            class="absolute bottom-5 left-4 rounded-full bg-black/50 p-3 text-white hover:bg-black/70 sm:bottom-auto sm:top-1/2"
            onClick={previous}
            aria-label="Previous"
          >
            <ChevronLeft class="size-6" />
          </button>
          <button
            class="absolute bottom-5 right-4 rounded-full bg-black/50 p-3 text-white hover:bg-black/70 sm:bottom-auto sm:top-1/2"
            onClick={next}
            aria-label="Next"
          >
            <ChevronRight class="size-6" />
          </button>
        </>
      )}
    </div>
  );
}
