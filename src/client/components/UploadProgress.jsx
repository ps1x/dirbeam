import { Upload } from "lucide-preact";

export function UploadProgress({ upload }) {
  if (!upload) return null;
  const percent =
    upload.progress === null ? null : Math.round(upload.progress * 100);
  return (
    <aside
      class="fixed bottom-20 left-3 right-3 z-[100] rounded-xl border border-slate-200 bg-white p-4 shadow-2xl sm:bottom-5 sm:left-auto sm:right-5 sm:w-80 dark:border-slate-700 dark:bg-slate-900"
      aria-live="polite"
    >
      <div class="flex items-center gap-2 text-sm">
        <Upload class="size-[18px] text-violet-500" />
        <span class="font-medium">{upload.label}</span>
        <strong class="ml-auto tabular-nums">
          {percent === null ? "…" : `${percent}%`}
        </strong>
      </div>
      <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          class={`h-full rounded-full bg-violet-600 transition-[width] ${percent === null ? "w-1/3 animate-pulse" : ""}`}
          style={percent === null ? undefined : { width: `${percent}%` }}
        />
      </div>
      {upload.files?.length > 1 && (
        <div class="mt-3 space-y-1.5">
          {upload.files.slice(0, 3).map((file) => (
            <div class="flex gap-3 text-xs text-slate-500" key={file.name}>
              <span class="min-w-0 flex-1 truncate">{file.name}</span>
              <span class="tabular-nums">
                {Math.round(file.progress * 100)}%
              </span>
            </div>
          ))}
          {upload.files.length > 3 && (
            <div class="text-xs text-slate-400">
              +{upload.files.length - 3} more
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
