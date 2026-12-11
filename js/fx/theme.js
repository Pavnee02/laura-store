/**
 * Theme: light | dark, persisted. Follows the OS until the visitor makes an
 * explicit choice, then their choice wins for good.
 *
 * The inline boot script in each page sets `data-theme` before first paint —
 * this module only owns the toggle and the ongoing OS subscription.
 */

const KEY = "laura-theme";
const media = matchMedia("(prefers-color-scheme: dark)");

export const getStored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function resolved() {
  return getStored() || (media.matches ? "dark" : "light");
}

export function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(theme === "dark"));
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
  });
}

export function toggle() {
  const next = resolved() === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  apply(next);
  return next;
}

export function initTheme() {
  apply(resolved());
  // Track the OS only while the visitor hasn't overridden it.
  media.addEventListener("change", () => {
    if (!getStored()) apply(media.matches ? "dark" : "light");
  });
}
