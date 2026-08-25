import {
  CheckCheck,
  Copy,
  Download,
  ExternalLink,
  FolderInput,
  Link,
  Pencil,
  Trash2,
  X,
} from "lucide-preact";
import { Button } from "./Button.jsx";

export function SelectionBar({
  count,
  readonly,
  allSelected,
  onOpen,
  onRename,
  onDownload,
  onCopy,
  onCopyLinks,
  onMove,
  onDelete,
  onSelectAll,
  onClear,
}) {
  if (!count) return null;

  const actionClass =
    "shrink-0 !text-white hover:!bg-white/15 dark:!text-slate-900 dark:hover:!bg-black/10";

  return (
    <div class="fixed inset-x-3 bottom-3 z-50 flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-900 px-3 py-2 text-white shadow-2xl md:sticky md:inset-x-auto md:top-16 md:bottom-auto md:z-20 md:mb-3 dark:bg-slate-100 dark:text-slate-900">
      <strong class="mr-auto shrink-0 pl-1 text-sm">{count} selected</strong>

      {count === 1 && (
        <>
          <Button
            class={actionClass}
            icon={ExternalLink}
            onClick={onOpen}
            title="Open selected"
          >
            <span class="hidden lg:inline">Open</span>
          </Button>
          {!readonly && (
            <Button
              class={actionClass}
              icon={Pencil}
              onClick={onRename}
              title="Rename selected"
            >
              <span class="hidden lg:inline">Rename</span>
            </Button>
          )}
        </>
      )}

      <Button
        class={actionClass}
        icon={Download}
        onClick={onDownload}
        title="Download selected as ZIP"
      >
        <span class="hidden sm:inline">Download ZIP</span>
      </Button>
      <Button
        class={actionClass}
        icon={Copy}
        onClick={onCopy}
        title="Copy selected to folder"
      >
        <span class="hidden sm:inline">Copy to</span>
      </Button>
      <Button
        class={actionClass}
        icon={Link}
        onClick={onCopyLinks}
        title="Copy links"
      >
        <span class="hidden lg:inline">Links</span>
      </Button>
      {!readonly && (
        <Button
          class={actionClass}
          icon={FolderInput}
          onClick={onMove}
          title="Move selected"
        >
          <span class="hidden sm:inline">Move</span>
        </Button>
      )}
      {!readonly && (
        <Button
          class="shrink-0 !text-rose-300 hover:!bg-rose-500/20 dark:!text-rose-600"
          icon={Trash2}
          onClick={onDelete}
          title="Delete selected"
        >
          <span class="hidden sm:inline">Delete</span>
        </Button>
      )}
      {!allSelected && (
        <Button
          class={actionClass}
          icon={CheckCheck}
          onClick={onSelectAll}
          title="Select all"
        >
          <span class="hidden xl:inline">All</span>
        </Button>
      )}
      <Button
        class="shrink-0 px-2 !text-white hover:!bg-white/15 dark:!text-slate-900 dark:hover:!bg-black/10"
        icon={X}
        onClick={onClear}
        aria-label="Clear selection"
      />
    </div>
  );
}
