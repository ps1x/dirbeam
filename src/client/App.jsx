import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { lazy, Suspense } from "preact/compat";
import { useSignal } from "@preact/signals";
import { Upload } from "lucide-preact";
import { api, rawUrl } from "./api.js";
import { useFileSystem } from "./hooks/useFileSystem.js";
import { useTheme } from "./hooks/useTheme.js";
import { useUpload } from "./hooks/useUpload.js";
import { AppHeader } from "./components/AppHeader.jsx";
import { Breadcrumbs } from "./components/Breadcrumbs.jsx";
import { ContextMenu } from "./components/ContextMenu.jsx";
import { FileExplorer } from "./components/FileExplorer.jsx";
import { FolderPicker } from "./components/FolderPicker.jsx";
import { Pin } from "./components/Pin.jsx";
import { MobileActions } from "./components/MobileActions.jsx";
import { SelectionBar } from "./components/SelectionBar.jsx";
import { Toolbar } from "./components/Toolbar.jsx";
import { UploadProgress } from "./components/UploadProgress.jsx";
import { Viewer, mediaKind } from "./components/Viewer.jsx";
import { collectDroppedFiles } from "./utils/dropFiles.js";
import { openInApp } from "./utils/openInApp.js";

const EDITABLE_FILE =
  /\.(js|jsx|ts|tsx|json|ya?ml|html?|css|py|go|rs|sh|bash|md|dockerfile|env|ini|toml|conf|log)$/i;
const Editor = lazy(() =>
  import("./components/Editor.jsx").then((module) => ({
    default: module.Editor,
  })),
);

function pathFromLocation() {
  if (!window.location.hash.startsWith("#/")) return "";
  try {
    return window.location.hash
      .slice(2)
      .split("/")
      .filter(Boolean)
      .map(decodeURIComponent)
      .join("/");
  } catch {
    return "";
  }
}

function locationForPath(path) {
  return path ? `#/${path.split("/").map(encodeURIComponent).join("/")}` : "#/";
}

export function App() {
  const [auth, setAuth] = useState(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState(
    () => localStorage.getItem("dirbeam.view") || "list",
  );
  const [sort, setSort] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("dirbeam.sort")) || {
          key: "name",
          direction: "asc",
        }
      );
    } catch {
      return { key: "name", direction: "asc" };
    }
  });
  const [editor, setEditor] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [menu, setMenu] = useState(null);
  const [mobileActions, setMobileActions] = useState(false);
  const [transfer, setTransfer] = useState(null);
  const toast = useSignal("");
  const toastTimer = useRef();
  const fileInput = useRef();
  const folderInput = useRef();
  const { theme, cycleTheme } = useTheme();

  const notify = useCallback((message) => {
    clearTimeout(toastTimer.current);
    toast.value = message;
    toastTimer.current = setTimeout(() => {
      toast.value = "";
    }, 2800);
  }, []);
  const requirePin = useCallback(
    () => setAuth({ required: true, authorized: false }),
    [],
  );
  const fileSystem = useFileSystem({
    onError: notify,
    onUnauthorized: requirePin,
  });
  const {
    path,
    items,
    media,
    readonly,
    loading,
    selected,
    setSelected,
    load,
    mutate,
    toggle,
  } = fileSystem;

  const uploadComplete = useCallback(async () => {
    notify("Upload complete");
    await load();
  }, [load, notify]);
  const { upload, uploadFiles } = useUpload({
    path,
    disabled: readonly,
    onComplete: uploadComplete,
    onError: notify,
  });

  const navigate = useCallback(
    (nextPath) => {
      if (nextPath === path) return;
      window.history.pushState(
        { dirbeamPath: nextPath },
        "",
        locationForPath(nextPath),
      );
      load(nextPath);
    },
    [load, path],
  );

  useEffect(() => {
    const initialPath = pathFromLocation();
    if (initialPath && !window.history.state?.dirbeamPath) {
      window.history.replaceState({ dirbeamPath: "" }, "", "#/");
      window.history.pushState(
        { dirbeamPath: initialPath },
        "",
        locationForPath(initialPath),
      );
    } else {
      window.history.replaceState(
        { ...window.history.state, dirbeamPath: initialPath },
        "",
        locationForPath(initialPath),
      );
    }
    api("/api/v1/auth/status")
      .then((status) => {
        setAuth(status);
        if (status.authorized) load(initialPath);
      })
      .catch((error) => notify(error.message));
  }, []);

  useEffect(() => {
    const handlePopState = (event) => {
      load(event.state?.dirbeamPath ?? pathFromLocation());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [load]);

  useEffect(() => {
    if (path) return undefined;
    const confirmLeavingRoot = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmLeavingRoot);
    return () => window.removeEventListener("beforeunload", confirmLeavingRoot);
  }, [path]);

  useEffect(() => localStorage.setItem("dirbeam.view", view), [view]);
  useEffect(
    () => localStorage.setItem("dirbeam.sort", JSON.stringify(sort)),
    [sort],
  );

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    const filtered = normalized
      ? items.filter((item) =>
          item.name.toLocaleLowerCase().includes(normalized),
        )
      : items;
    const direction = sort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((left, right) => {
      if (left.type !== right.type) return left.type === "directory" ? -1 : 1;
      let comparison;
      if (sort.key === "size") comparison = left.size - right.size;
      else if (sort.key === "modified")
        comparison = new Date(left.modified) - new Date(right.modified);
      else if (sort.key === "type")
        comparison = (left.mime || left.type).localeCompare(
          right.mime || right.type,
        );
      else
        comparison = left.name.localeCompare(right.name, undefined, {
          numeric: true,
          sensitivity: "base",
        });
      if (comparison === 0)
        comparison = left.name.localeCompare(right.name, undefined, {
          numeric: true,
          sensitivity: "base",
        });
      return comparison * direction;
    });
  }, [items, query, sort]);

  const runAction = useCallback(
    async (payload, confirmation) => {
      if (confirmation && !window.confirm(confirmation)) return;
      try {
        await mutate(payload);
        notify("Done");
      } catch (error) {
        notify(error.message);
      }
    },
    [mutate, notify],
  );

  const openItem = useCallback(
    (item) => {
      if (item.type === "directory") return navigate(item.path);
      if (mediaKind(item)) return setViewer(item);
      if (item.mime?.startsWith("text/") || EDITABLE_FILE.test(item.name))
        return setEditor(item);
      window.location.assign(rawUrl(item.path));
    },
    [navigate],
  );

  const createItem = (type) => {
    const name = window.prompt(
      type === "directory" ? "Folder name" : "File name",
    );
    if (name) runAction({ action: "create", type, path, name });
  };
  const renameItem = (item) => {
    const name = window.prompt("New name", item.name);
    if (name && name !== item.name)
      runAction({ action: "rename", path: item.path, name });
  };
  const moveItem = (item) => {
    setTransfer({ action: "move", paths: [item.path] });
  };
  const moveSelection = () => {
    setTransfer({ action: "move", paths: [...selected] });
  };
  const copySelection = () => {
    setTransfer({ action: "copy", paths: [...selected] });
  };
  const deleteItems = (item) => {
    const paths = item ? [item.path] : [...selected];
    const label = item ? `“${item.name}”` : `${paths.length} selected items`;
    runAction(
      { action: "delete", paths },
      `Delete ${label}? This cannot be undone.`,
    );
  };

  const downloadSelection = async () => {
    try {
      const response = await api("/api/v1/fs/zip", {
        method: "POST",
        body: JSON.stringify({ paths: [...selected] }),
      });
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "dirbeam-download.zip";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      notify(error.message);
    }
  };

  const copySelectionLinks = async () => {
    const links = [...selected].map((selectedPath) => {
      const item = items.find((candidate) => candidate.path === selectedPath);
      return item?.type === "directory"
        ? `${window.location.origin}/${locationForPath(selectedPath)}`
        : new URL(rawUrl(selectedPath), window.location.origin).href;
    });
    try {
      await navigator.clipboard.writeText(links.join("\n"));
      notify(`${links.length} link${links.length === 1 ? "" : "s"} copied`);
    } catch {
      window.prompt("Copy links", links.join("\n"));
    }
  };

  const selectedItem =
    selected.size === 1
      ? items.find((item) => item.path === [...selected][0])
      : null;

  const showMenu = useCallback(
    (item, point) => setMenu({ item, ...point }),
    [],
  );
  const withMenu = (callback) => () => {
    callback(menu.item);
    setMenu(null);
  };
  const dropFiles = async (event) => {
    event.preventDefault();
    document.body.dataset.dragging = "false";
    try {
      uploadFiles(await collectDroppedFiles(event.dataTransfer));
    } catch (error) {
      notify(`Could not read dropped folder: ${error.message}`);
    }
  };

  if (auth?.required && !auth.authorized) {
    return (
      <Pin
        onSuccess={() => {
          setAuth({ ...auth, authorized: true });
          load(pathFromLocation());
        }}
      />
    );
  }
  if (!auth) {
    return (
      <div class="grid min-h-screen place-items-center">
        <span class="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-violet-600 dark:border-slate-700" />
      </div>
    );
  }

  return (
    <div
      class="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      onDragOver={(event) => {
        if (event.dataTransfer.types.includes("Files")) {
          event.preventDefault();
          document.body.dataset.dragging = "true";
        }
      }}
      onDragLeave={(event) => {
        if (!event.relatedTarget) document.body.dataset.dragging = "false";
      }}
      onDrop={dropFiles}
    >
      <AppHeader theme={theme} onTheme={cycleTheme} />
      <main class="mx-auto max-w-7xl px-3 pb-24 pt-5 sm:px-6 sm:pt-7">
        <Breadcrumbs
          path={path}
          onNavigate={navigate}
          onRefresh={() => load()}
        />
        <Toolbar
          query={query}
          onQuery={setQuery}
          view={view}
          onView={setView}
          readonly={readonly}
          onFiles={() => fileInput.current.click()}
          onFolder={() => folderInput.current.click()}
          onCreate={createItem}
          sort={sort}
          onSort={setSort}
        />
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(event) => uploadFiles(event.currentTarget.files)}
        />
        <input
          ref={folderInput}
          type="file"
          webkitdirectory=""
          multiple
          hidden
          onChange={(event) => uploadFiles(event.currentTarget.files)}
        />
        <SelectionBar
          count={selected.size}
          readonly={readonly}
          onDownload={downloadSelection}
          onDelete={() => deleteItems()}
          onClear={() => setSelected(new Set())}
          onSelectAll={() =>
            setSelected(new Set(visibleItems.map((item) => item.path)))
          }
          allSelected={
            visibleItems.length > 0 && selected.size === visibleItems.length
          }
          onOpen={() => selectedItem && openItem(selectedItem)}
          onRename={() => selectedItem && renameItem(selectedItem)}
          onMove={moveSelection}
          onCopy={copySelection}
          onCopyLinks={copySelectionLinks}
        />
        <FileExplorer
          items={visibleItems}
          loading={loading}
          query={query}
          view={view}
          selected={selected}
          onSelect={toggle}
          onOpen={openItem}
          onMenu={showMenu}
          onMove={(source, destination) =>
            runAction({ action: "move", path: source, destination })
          }
        />
      </main>

      {!readonly && (
        <MobileActions
          open={mobileActions}
          onOpen={() => setMobileActions(true)}
          onClose={() => setMobileActions(false)}
          onFiles={() => fileInput.current.click()}
          onFolder={() => folderInput.current.click()}
          onCreate={createItem}
        />
      )}
      <ContextMenu
        menu={menu}
        readonly={readonly}
        onClose={() => setMenu(null)}
        onOpen={withMenu(openItem)}
        onRename={withMenu(renameItem)}
        onMove={withMenu(moveItem)}
        onDelete={withMenu(deleteItems)}
        onOpenInApp={withMenu((item) => openInApp(item, notify))}
      />
      <FolderPicker
        open={Boolean(transfer)}
        title={`${transfer?.action === "copy" ? "Copy" : "Move"} ${transfer?.paths.length || 0} item${transfer?.paths.length === 1 ? "" : "s"}`}
        actionLabel={transfer?.action === "copy" ? "Copy here" : "Move here"}
        onClose={() => setTransfer(null)}
        onConfirm={(destination) => {
          const operation = transfer;
          setTransfer(null);
          runAction({
            action: operation.action,
            paths: operation.paths,
            destination,
          });
        }}
      />
      {editor && (
        <Suspense
          fallback={
            <div class="fixed inset-0 z-[90] grid place-items-center bg-white/90 dark:bg-slate-950/90">
              <span class="size-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-violet-600" />
            </div>
          }
        >
          <Editor
            file={editor}
            readonly={readonly}
            onClose={() => setEditor(null)}
            notify={notify}
          />
        </Suspense>
      )}
      {viewer && (
        <Viewer
          item={viewer}
          media={media}
          onChange={setViewer}
          onClose={() => setViewer(null)}
          notify={notify}
        />
      )}
      {toast.value && (
        <div
          class="fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-2xl sm:bottom-6 dark:bg-white dark:text-slate-900"
          role="status"
        >
          {toast.value}
        </div>
      )}
      <UploadProgress upload={upload} />
      <div class="pointer-events-none fixed inset-3 z-[150] hidden place-content-center gap-3 rounded-2xl border-2 border-dashed border-violet-500 bg-slate-950/80 text-center text-xl font-semibold text-white backdrop-blur-sm [[data-dragging=true]_&]:grid">
        <Upload class="mx-auto size-12" />
        Drop to upload
      </div>
    </div>
  );
}
