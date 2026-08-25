import { useEffect } from "preact/hooks";
import {
  Download,
  ExternalLink,
  FolderOpen,
  FolderInput,
  Pencil,
  Trash2,
} from "lucide-preact";
import { rawUrl } from "../api.js";

const itemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800";

export function ContextMenu({
  menu,
  readonly,
  onClose,
  onOpen,
  onRename,
  onMove,
  onDelete,
  onOpenInApp,
}) {
  useEffect(() => {
    const close = () => onClose();
    const handleKey = (event) => event.key === "Escape" && onClose();
    const frame = requestAnimationFrame(() =>
      window.addEventListener("pointerdown", close, { once: true }),
    );
    window.addEventListener("keydown", handleKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  if (!menu) return null;
  const left = Math.min(menu.x, window.innerWidth - 196);
  const top = Math.min(menu.y, window.innerHeight - 225);

  return (
    <div
      class="fixed z-[80] w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      style={{ left, top }}
      onPointerDown={(event) => event.stopPropagation()}
      role="menu"
    >
      <button class={itemClass} onClick={onOpen}>
        <FolderOpen class="size-[17px]" />
        Open
      </button>
      {menu.item.type === "file" && (
        <a class={itemClass} href={rawUrl(menu.item.path)} download>
          <Download class="size-[17px]" />
          Download
        </a>
      )}
      {menu.item.type === "file" &&
        /^(video|audio)\//.test(menu.item.mime || "") && (
          <button
            class={itemClass}
            onClick={onOpenInApp}
            title="Open in another app"
          >
            <ExternalLink class="size-[17px]" />
            Open in app
          </button>
        )}
      {!readonly && (
        <>
          <button class={itemClass} onClick={onRename}>
            <Pencil class="size-[17px]" />
            Rename
          </button>
          <button class={itemClass} onClick={onMove}>
            <FolderInput class="size-[17px]" />
            Move
          </button>
          <button
            class={`${itemClass} text-rose-600 dark:text-rose-400`}
            onClick={onDelete}
          >
            <Trash2 class="size-[17px]" />
            Delete
          </button>
        </>
      )}
    </div>
  );
}
