import { useEffect, useRef, useState } from "preact/hooks";
import { api } from "../api.js";
import { EditorState } from "@codemirror/state";
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import {
  syntaxHighlighting,
  defaultHighlightStyle,
  StreamLanguage,
} from "@codemirror/language";
import { marked } from "marked";
import DOMPurify from "dompurify";
import { Save, X, Eye, Code2 } from "lucide-preact";

async function language(path) {
  const name = path.split("/").pop()?.toLowerCase();
  const ext = path.split(".").pop()?.toLowerCase();
  if (["js", "jsx", "ts", "tsx"].includes(ext)) {
    const { javascript } = await import("@codemirror/lang-javascript");
    return javascript({
      typescript: ext.startsWith("t"),
      jsx: ext.includes("x"),
    });
  }
  if (ext === "json") return (await import("@codemirror/lang-json")).json();
  if (ext === "css") return (await import("@codemirror/lang-css")).css();
  if (["html", "htm"].includes(ext))
    return (await import("@codemirror/lang-html")).html();
  if (["md", "markdown"].includes(ext))
    return (await import("@codemirror/lang-markdown")).markdown();
  if (ext === "py") return (await import("@codemirror/lang-python")).python();
  if (["yaml", "yml"].includes(ext))
    return (await import("@codemirror/lang-yaml")).yaml();
  if (ext === "rs") return (await import("@codemirror/lang-rust")).rust();
  if (ext === "go") return (await import("@codemirror/lang-go")).go();
  if (["sh", "bash", "zsh"].includes(ext)) {
    const { shell } = await import("@codemirror/legacy-modes/mode/shell");
    return StreamLanguage.define(shell);
  }
  if (name === "dockerfile" || name?.startsWith("dockerfile.")) {
    const { dockerFile } =
      await import("@codemirror/legacy-modes/mode/dockerfile");
    return StreamLanguage.define(dockerFile);
  }
  return [];
}
const renderMarkdown = (source) =>
  DOMPurify.sanitize(marked.parse(source, { gfm: true, breaks: true }));

export function Editor({ file, readonly, onClose, notify }) {
  const mount = useRef();
  const view = useRef();
  const [content, setContent] = useState("");
  const [preview, setPreview] = useState(false);
  const isMd = /\.md$/i.test(file.path);
  useEffect(() => {
    let alive = true;
    Promise.all([
      api(`/api/v1/fs/content?path=${encodeURIComponent(file.path)}`),
      language(file.path),
    ])
      .then(([{ content }, languageSupport]) => {
        if (!alive) return;
        setContent(content);
        view.current = new EditorView({
          state: EditorState.create({
            doc: content,
            extensions: [
              lineNumbers(),
              history(),
              highlightActiveLine(),
              syntaxHighlighting(defaultHighlightStyle),
              languageSupport,
              keymap.of([
                ...defaultKeymap,
                ...historyKeymap,
                {
                  key: "Mod-s",
                  run: () => {
                    save();
                    return true;
                  },
                },
              ]),
              EditorView.updateListener.of((u) => {
                if (u.docChanged) setContent(u.state.doc.toString());
              }),
            ],
          }),
          parent: mount.current,
        });
      })
      .catch((e) => {
        notify(e.message);
        onClose();
      });
    return () => {
      alive = false;
      view.current?.destroy();
    };
  }, [file.path]);
  const save = async () => {
    if (readonly) return;
    try {
      await api("/api/v1/fs/content", {
        method: "PUT",
        body: JSON.stringify({
          path: file.path,
          content: view.current?.state.doc.toString() ?? content,
        }),
      });
      notify("Saved");
    } catch (e) {
      notify(e.message);
    }
  };
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <div class="fixed inset-0 z-[90] overflow-hidden bg-white shadow-2xl sm:inset-[3vh_3vw] sm:rounded-2xl sm:border sm:border-slate-200 dark:border-slate-700 dark:bg-slate-900">
      <header class="flex h-16 items-center justify-between gap-3 border-b border-slate-200 px-4 dark:border-slate-800">
        <div class="min-w-0">
          <strong class="block truncate text-sm">{file.name}</strong>
          <small class="block truncate text-xs text-slate-500">
            {file.path}
          </small>
        </div>
        <div class="flex shrink-0 items-center gap-1">
          {isMd && (
            <button
              class="inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setPreview(!preview)}
            >
              {preview ? (
                <Code2 class="size-[18px]" />
              ) : (
                <Eye class="size-[18px]" />
              )}
              <span class="hidden sm:inline">
                {preview ? "Edit" : "Preview"}
              </span>
            </button>
          )}
          {!readonly && (
            <button
              class="inline-flex min-h-9 items-center gap-2 rounded-lg bg-violet-600 px-3 text-sm font-medium text-white hover:bg-violet-700"
              onClick={save}
            >
              <Save class="size-[18px]" />
              <span class="hidden sm:inline">Save</span>
            </button>
          )}
          <button
            class="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            onClick={onClose}
            aria-label="Close"
          >
            <X class="size-5" />
          </button>
        </div>
      </header>
      {preview ? (
        <article
          class="markdown-preview h-[calc(100%-4rem)] overflow-auto px-6 py-8 sm:px-[max(2rem,calc((100%-850px)/2))]"
          dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
        />
      ) : (
        <div
          class="code-editor h-[calc(100%-4rem)] overflow-auto"
          ref={mount}
        />
      )}
    </div>
  );
}
