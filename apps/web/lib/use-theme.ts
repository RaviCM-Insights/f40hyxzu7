"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";
const storageKey = "assistant-theme";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    let initial: Theme = "dark";
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "light" || saved === "dark") initial = saved;
    } catch {
      // Storage can be disabled in private browsing.
    }
    document.documentElement.dataset.theme = initial;
    setTheme(initial);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The selected theme still applies to this page.
    }
  }

  return { theme, toggleTheme };
}
