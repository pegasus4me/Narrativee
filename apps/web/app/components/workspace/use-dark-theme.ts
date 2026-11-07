import { useLayoutEffect } from "react";

/**
 * Puts the whole document in the dark theme while `enabled`, so portaled dialogs
 * follow too. The root's `light` class is swapped out because it would otherwise
 * win over `dark`, and it is restored when the workspace unmounts.
 */
export function useDarkTheme(enabled: boolean): void {
  useLayoutEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    const wasLight = root.classList.contains("light");
    root.classList.remove("light");
    root.classList.add("dark");
    return () => {
      root.classList.remove("dark");
      if (wasLight) root.classList.add("light");
    };
  }, [enabled]);
}
