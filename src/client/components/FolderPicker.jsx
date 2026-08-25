import { useEffect, useState } from "preact/hooks";
import {
  ArrowUp,
  ChevronRight,
  Folder,
  HardDrive,
  LoaderCircle,
  X,
} from "lucide-preact";
import { api, parentPath } from "../api.js";
import { Button } from "./Button.jsx";

export function FolderPicker({ open, title, actionLabel, onConfirm, onClose }) {
  const [path, setPath] = useState("");
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async (nextPath) => {
    setLoading(true);
    setError("");
    try {
      const result = await api(
        `/api/v1/fs/list?path=${encodeURIComponent(nextPath)}`,
      );
      setPath(result.path);
      setFolders(result.items.filter((item) => item.type === "directory"));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load("");
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;
  const crumbs = path ? path.split("/") : [];

  return (
    <div
      class="fixed inset-0 z-[100] grid place-items-end bg-slate-950/55 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      onClick={onClose}
    >
      <section
        class="flex h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:h-[620px] sm:rounded-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header class="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <div>
            <h2 class="font-semibold">{title}</h2>
            <p class="text-xs text-slate-500">Choose a destination folder</p>
          </div>
          <button
            class="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={onClose}
            aria-label="Close folder picker"
          >
            <X class="size-5" />
          </button>
        </header>

        <nav
          class="flex min-h-12 shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-200 px-3 dark:border-slate-800"
          aria-label="Destination path"
        >
          <button
            class="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={() => load("")}
            aria-label="Shared root"
          >
            <HardDrive class="size-[18px]" />
          </button>
          {crumbs.map((crumb, index) => (
            <span class="flex shrink-0 items-center" key={`${crumb}-${index}`}>
              <ChevronRight class="size-4 text-slate-400" />
              <button
                class="rounded-lg px-2 py-1.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                onClick={() => load(crumbs.slice(0, index + 1).join("/"))}
              >
                {crumb}
              </button>
            </span>
          ))}
        </nav>

        <div class="flex-1 overflow-y-auto p-3">
          {path && (
            <button
              class="mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => load(parentPath(path))}
            >
              <ArrowUp class="size-5 text-slate-500" />
              Parent folder
            </button>
          )}
          {loading ? (
            <div class="grid h-40 place-items-center">
              <LoaderCircle class="size-7 animate-spin text-violet-500" />
            </div>
          ) : folders.length ? (
            folders.map((folder) => (
              <button
                class="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-violet-50 dark:hover:bg-violet-950/30"
                key={folder.path}
                onClick={() => load(folder.path)}
              >
                <Folder
                  class="size-6 shrink-0 text-violet-500"
                  fill="currentColor"
                  fill-opacity=".16"
                />
                <span class="min-w-0 truncate text-sm font-semibold">
                  {folder.name}
                </span>
                <ChevronRight class="ml-auto size-4 text-slate-400" />
              </button>
            ))
          ) : (
            <div class="grid h-40 place-items-center text-sm text-slate-500">
              No subfolders here
            </div>
          )}
          {error && (
            <p class="px-3 py-2 text-sm text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>

        <footer class="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 p-3 dark:border-slate-800">
          <span class="min-w-0 truncate pl-2 text-sm text-slate-500">
            /{path}
          </span>
          <div class="flex shrink-0 gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={() => onConfirm(path)}>
              {actionLabel}
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}
