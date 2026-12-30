"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export const THEME_KEY = "dl-theme";

/** Lavender by day, Dusk by night. The choice lives on <html data-theme>, set
    before first paint by the script in layout.tsx, so both icons are rendered
    and CSS shows the right one without waiting for React. */
export default function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.dataset.theme === "dark");
    read();
    const watcher = new MutationObserver(read);
    watcher.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watcher.disconnect();
  }, []);

  function toggle() {
    const next = !dark;
    const root = document.documentElement;
    if (next) root.dataset.theme = "dark";
    else delete root.dataset.theme;
    try { localStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch {}
  }

  const label = dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button type="button" onClick={toggle} className={withLabel ? "theme-toggle theme-toggle-row" : "theme-toggle"}
      aria-label={withLabel ? undefined : label} title={withLabel ? undefined : label}>
      {withLabel && <span className="theme-toggle-text"><span className="when-light">Dark theme</span><span className="when-dark">Light theme</span></span>}
      <Moon size={19} strokeWidth={1.75} aria-hidden="true" className="when-light" />
      <Sun size={19} strokeWidth={1.75} aria-hidden="true" className="when-dark" />
    </button>
  );
}
