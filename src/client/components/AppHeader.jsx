import { MonitorCog, Moon, Sun } from "lucide-preact";
import { Button } from "./Button.jsx";

export function AppHeader({ theme, onTheme }) {
  const ThemeIcon =
    theme === "dark" ? Moon : theme === "light" ? Sun : MonitorCog;
  return (
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div class="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <span class="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-violet-500 to-indigo-700 text-white shadow-lg shadow-violet-500/25">
            D
          </span>
          <span>dirbeam</span>
        </div>
        <Button
          variant="ghost"
          class="px-2"
          icon={ThemeIcon}
          onClick={onTheme}
          title={`Theme: ${theme}`}
          aria-label={`Theme: ${theme}`}
        />
      </div>
    </header>
  );
}
