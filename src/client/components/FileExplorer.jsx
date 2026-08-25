import { useRef } from "preact/hooks";
import {
  Check,
  FileText,
  Film,
  Folder,
  Image,
  MoreHorizontal,
  Music,
} from "lucide-preact";
import { formatSize, rawUrl } from "../api.js";

function fileIcon(item) {
  if (item.type === "directory") return Folder;
  if (item.mime?.startsWith("image/")) return Image;
  if (item.mime?.startsWith("video/")) return Film;
  if (item.mime?.startsWith("audio/")) return Music;
  return FileText;
}

export function FileExplorer({
  items,
  loading,
  query,
  view,
  selected,
  onSelect,
  onOpen,
  onMenu,
  onMove,
}) {
  if (loading) {
    return (
      <ExplorerFrame view={view}>
        <EmptyState loading />
      </ExplorerFrame>
    );
  }
  if (!items.length) {
    return (
      <ExplorerFrame view={view}>
        <EmptyState query={query} />
      </ExplorerFrame>
    );
  }

  return (
    <ExplorerFrame view={view}>
      {view === "list" && <ListHeader />}
      {items.map((item) => (
        <FileItem
          key={item.path}
          item={item}
          view={view}
          selected={selected.has(item.path)}
          onSelect={onSelect}
          onOpen={onOpen}
          onMenu={onMenu}
          onMove={onMove}
        />
      ))}
    </ExplorerFrame>
  );
}

function ExplorerFrame({ view, children }) {
  const classes =
    view === "grid"
      ? "grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
      : "min-h-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";
  return <section class={classes}>{children}</section>;
}

function ListHeader() {
  return (
    <div class="hidden h-10 grid-cols-[40px_minmax(240px,1fr)_110px_190px_70px_44px] items-center border-b border-slate-200 bg-slate-50 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid dark:border-slate-800 dark:bg-slate-800/60">
      <span />
      <span>Name</span>
      <span>Size</span>
      <span>Modified</span>
      <span>Mode</span>
      <span />
    </div>
  );
}

function FileItem({ item, view, selected, onSelect, onOpen, onMenu, onMove }) {
  const Icon = fileIcon(item);
  const longPress = useRef();
  const isGrid = view === "grid";

  const showMenu = (event) => {
    event.preventDefault();
    onMenu(item, { x: event.clientX, y: event.clientY });
  };
  const beginLongPress = (event) => {
    if (event.pointerType === "touch") {
      longPress.current = setTimeout(
        () => onMenu(item, { x: event.clientX, y: event.clientY }),
        550,
      );
    }
  };
  const cancelLongPress = () => clearTimeout(longPress.current);

  return (
    <article
      class={
        isGrid
          ? `group relative h-44 overflow-hidden rounded-2xl border bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-slate-900 ${selected ? "border-violet-500 ring-2 ring-violet-500/20" : "border-slate-200 dark:border-slate-800"}`
          : `grid h-16 grid-cols-[36px_minmax(0,1fr)_40px] items-center border-b border-slate-100 px-2 last:border-0 hover:bg-violet-50/60 md:h-14 md:grid-cols-[40px_minmax(240px,1fr)_110px_190px_70px_44px] md:px-3 dark:border-slate-800 dark:hover:bg-violet-950/20 ${selected ? "bg-violet-50 dark:bg-violet-950/30" : ""}`
      }
      onContextMenu={showMenu}
      onPointerDown={beginLongPress}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
      draggable="true"
      onDragStart={(event) => {
        event.dataTransfer.setData("application/x-dirbeam-path", item.path);
        event.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(event) => {
        if (
          item.type === "directory" &&
          event.dataTransfer.types.includes("application/x-dirbeam-path")
        ) {
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = "move";
        }
      }}
      onDrop={(event) => {
        const source = event.dataTransfer.getData("application/x-dirbeam-path");
        if (item.type === "directory" && source) {
          event.preventDefault();
          event.stopPropagation();
          onMove(source, item.path);
        }
      }}
    >
      <label
        class={
          isGrid
            ? "absolute left-3 top-3 z-10"
            : "flex cursor-pointer items-center"
        }
        onClick={(event) => event.stopPropagation()}
      >
        <input
          class="peer sr-only"
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(item.path)}
        />
        <span class="grid size-[19px] place-items-center rounded-md border border-slate-300 bg-white text-white shadow-sm peer-checked:border-violet-600 peer-checked:bg-violet-600 dark:border-slate-600 dark:bg-slate-900">
          <Check class="size-3.5 opacity-0 peer-checked:opacity-100" />
        </span>
      </label>

      <button
        class={
          isGrid
            ? "block h-full min-w-0 w-full text-left"
            : "flex min-w-0 items-center gap-3 text-left"
        }
        onClick={() => onOpen(item)}
      >
        {isGrid && item.mime?.startsWith("image/") ? (
          <img
            class="h-[110px] w-full rounded-xl bg-slate-100 object-cover dark:bg-slate-800"
            src={rawUrl(item.path)}
            alt=""
            loading="lazy"
          />
        ) : (
          <Icon
            class={
              isGrid
                ? "h-[110px] w-full rounded-xl bg-slate-50 p-8 text-violet-500 dark:bg-slate-800/70"
                : "size-6 shrink-0 text-violet-500"
            }
            fill={item.type === "directory" ? "currentColor" : "none"}
            fill-opacity={item.type === "directory" ? ".16" : undefined}
          />
        )}
        <span class={isGrid ? "block min-w-0 px-1 pt-2" : "min-w-0"}>
          <strong
            class="block truncate text-sm font-semibold"
            title={item.name}
          >
            {item.name}
          </strong>
          {isGrid && (
            <small class="mt-0.5 block text-xs text-slate-500">
              {item.type === "directory" ? "Folder" : formatSize(item.size)}
            </small>
          )}
        </span>
      </button>

      <span class="hidden text-sm tabular-nums text-slate-500 md:block">
        {item.type === "directory" ? "—" : formatSize(item.size)}
      </span>
      <span class="hidden text-sm text-slate-500 md:block">
        {new Date(item.modified).toLocaleString([], {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </span>
      <span class="hidden font-mono text-xs text-slate-500 md:block">
        {item.mode}
      </span>
      <button
        class={
          isGrid
            ? "absolute bottom-2 right-2 rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            : "rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        }
        onClick={(event) => {
          event.stopPropagation();
          const rect = event.currentTarget.getBoundingClientRect();
          onMenu(item, { x: rect.right, y: rect.bottom });
        }}
        aria-label={`Actions for ${item.name}`}
      >
        <MoreHorizontal class="size-5" />
      </button>
    </article>
  );
}

function EmptyState({ loading, query }) {
  return (
    <div class="col-span-full flex min-h-72 flex-col items-center justify-center p-8 text-center text-slate-500">
      {loading ? (
        <span class="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-violet-600 dark:border-slate-700 dark:border-t-violet-400" />
      ) : (
        <Folder class="size-14 opacity-40" />
      )}
      {!loading && (
        <>
          <h2 class="mt-4 text-base font-semibold text-slate-900 dark:text-white">
            {query ? "No matches" : "This folder is empty"}
          </h2>
          <p class="mt-1 text-sm">
            {query
              ? "Try a different search."
              : "Drop files here to upload them."}
          </p>
        </>
      )}
    </div>
  );
}
