import { FilePlus, FolderPlus, Upload, X } from "lucide-preact";

const actionClass =
  "flex min-h-12 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800";

export function MobileActions({
  open,
  onOpen,
  onClose,
  onFiles,
  onFolder,
  onCreate,
}) {
  if (!open) {
    return (
      <button
        class="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-2xl bg-violet-600 text-white shadow-xl shadow-violet-600/30 md:hidden"
        onClick={onOpen}
        aria-label="File actions"
      >
        <Upload class="size-6" />
      </button>
    );
  }

  const run = (callback) => () => {
    onClose();
    callback();
  };

  return (
    <div
      class="fixed inset-0 z-[70] bg-slate-950/50 md:hidden"
      onClick={onClose}
    >
      <div
        class="absolute inset-x-3 bottom-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(event) => event.stopPropagation()}
      >
        <div class="mb-1 flex items-center justify-between px-2 py-1">
          <strong>File actions</strong>
          <button
            class="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={onClose}
            aria-label="Close"
          >
            <X class="size-5" />
          </button>
        </div>
        <div class="grid grid-cols-2 gap-1">
          <button class={actionClass} onClick={run(onFiles)}>
            <Upload class="size-5 text-violet-500" />
            Upload files
          </button>
          <button class={actionClass} onClick={run(onFolder)}>
            <FolderPlus class="size-5 text-violet-500" />
            Upload folder
          </button>
          <button
            class={actionClass}
            onClick={run(() => onCreate("directory"))}
          >
            <FolderPlus class="size-5 text-violet-500" />
            New folder
          </button>
          <button class={actionClass} onClick={run(() => onCreate("file"))}>
            <FilePlus class="size-5 text-violet-500" />
            New file
          </button>
        </div>
      </div>
    </div>
  );
}
