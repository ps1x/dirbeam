import {
  FilePlus,
  FolderPlus,
  Grid3X3,
  List,
  Search,
  ArrowDownAZ,
  ArrowDownZA,
  Upload,
  X,
} from "lucide-preact";
import { Button } from "./Button.jsx";

export function Toolbar({
  query,
  onQuery,
  view,
  onView,
  readonly,
  onFiles,
  onFolder,
  onCreate,
  sort,
  onSort,
}) {
  const SortDirectionIcon =
    sort.direction === "asc" ? ArrowDownAZ : ArrowDownZA;
  return (
    <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label class="flex h-11 w-full max-w-md items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm transition focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10 dark:border-slate-800 dark:bg-slate-900">
        <Search
          class="size-[18px] shrink-0 text-slate-400"
          aria-hidden="true"
        />
        <input
          class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
          type="search"
          value={query}
          onInput={(event) => onQuery(event.currentTarget.value)}
          placeholder="Search this folder"
          aria-label="Search this folder"
        />
        {query && (
          <button
            class="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            onClick={() => onQuery("")}
            aria-label="Clear search"
          >
            <X class="size-4" />
          </button>
        )}
      </label>

      <div class="flex items-center justify-end gap-1.5 overflow-x-auto">
        {!readonly && (
          <div class="hidden items-center gap-1.5 md:flex">
            <Button icon={Upload} onClick={onFiles}>
              <span>Upload</span>
            </Button>
            <Button icon={FolderPlus} onClick={onFolder}>
              Upload folder
            </Button>
            <Button
              class="hidden xl:inline-flex"
              icon={FolderPlus}
              onClick={() => onCreate("directory")}
            >
              New folder
            </Button>
            <Button
              class="hidden xl:inline-flex"
              icon={FilePlus}
              onClick={() => onCreate("file")}
            >
              New file
            </Button>
          </div>
        )}
        <label
          class="ml-1 flex h-10 items-center rounded-xl bg-slate-100 pl-2 text-slate-500 dark:bg-slate-800"
          title="Sort files"
        >
          <select
            class="h-full appearance-none bg-transparent px-1 text-sm font-medium text-slate-700 outline-none dark:text-slate-200"
            value={sort.key}
            onChange={(event) =>
              onSort({ ...sort, key: event.currentTarget.value })
            }
            aria-label="Sort by"
          >
            <option value="name">Name</option>
            <option value="size">Size</option>
            <option value="modified">Modified</option>
            <option value="type">Type</option>
          </select>
          <button
            class="grid size-9 place-items-center rounded-lg hover:bg-white dark:hover:bg-slate-700"
            onClick={() =>
              onSort({
                ...sort,
                direction: sort.direction === "asc" ? "desc" : "asc",
              })
            }
            aria-label={`Sort ${sort.direction === "asc" ? "descending" : "ascending"}`}
          >
            <SortDirectionIcon class="size-[18px]" />
          </button>
        </label>
        <div
          class="ml-1 flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
          aria-label="View mode"
        >
          <Button
            variant="ghost"
            class={`min-h-8 px-2 ${view === "list" ? "bg-white shadow-sm dark:bg-slate-700" : ""}`}
            onClick={() => onView("list")}
            aria-label="List view"
            icon={List}
          />
          <Button
            variant="ghost"
            class={`min-h-8 px-2 ${view === "grid" ? "bg-white shadow-sm dark:bg-slate-700" : ""}`}
            onClick={() => onView("grid")}
            aria-label="Grid view"
            icon={Grid3X3}
          />
        </div>
      </div>
    </div>
  );
}
