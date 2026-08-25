import { useEffect, useState } from "preact/hooks";

const THEMES = ["auto", "light", "dark"];

export function useTheme() {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("dirbeam.theme");
    return THEMES.includes(stored) ? stored : "auto";
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const resolved =
        theme === "auto" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
    };

    localStorage.setItem("dirbeam.theme", theme);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const cycleTheme = () => {
    const index = THEMES.indexOf(theme);
    setTheme(THEMES[(index + 1) % THEMES.length]);
  };

  return { theme, cycleTheme };
}
