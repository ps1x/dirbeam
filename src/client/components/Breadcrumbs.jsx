import { ChevronRight, HardDrive, ArrowUp, RefreshCw } from "lucide-preact";
import { parentPath } from "../api.js";
import { Button } from "./Button.jsx";

export function Breadcrumbs({ path, onNavigate, onRefresh }) {
  const parts = path ? path.split("/") : [];

  return (
    <nav
      class="mb-5 flex min-w-0 items-center justify-between gap-4"
      aria-label="Current folder"
    >
      <ol class="flex min-w-0 items-center overflow-x-auto [scrollbar-width:none]">
        <li>
          <Button
            variant="ghost"
            class="px-2"
            onClick={() => onNavigate("")}
            title="Shared folder"
          >
            <HardDrive class="size-[18px]" />
          </Button>
        </li>
        {parts.map((part, index) => (
          <li class="flex shrink-0 items-center" key={`${part}-${index}`}>
            <ChevronRight class="size-4 text-slate-400" aria-hidden="true" />
            <Button
              variant="ghost"
              class="px-1.5 font-semibold"
              onClick={() => onNavigate(parts.slice(0, index + 1).join("/"))}
            >
              {part}
            </Button>
          </li>
        ))}
      </ol>
      <div class="flex shrink-0 items-center gap-1">
        <Button
          variant="ghost"
          class="px-2"
          disabled={!path}
          onClick={() => onNavigate(parentPath(path))}
          title="Parent folder"
          aria-label="Parent folder"
          icon={ArrowUp}
        />
        <Button
          variant="ghost"
          class="px-2"
          onClick={onRefresh}
          title="Refresh"
          aria-label="Refresh"
          icon={RefreshCw}
        />
      </div>
    </nav>
  );
}
