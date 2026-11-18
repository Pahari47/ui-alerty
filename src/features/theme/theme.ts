export const THEME_STORAGE_KEY = "alertify-theme";

export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t);}catch(e){}})();`;

export type ThemeName = "light" | "dark";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();
let media: MediaQueryList | null = null;
let observer: MutationObserver | null = null;

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener);

  if (listeners.size === 1) {
    media = window.matchMedia(DARK_QUERY);
    media.addEventListener("change", emit);
    observer = new MutationObserver(emit);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    media?.removeEventListener("change", emit);
    media = null;
    observer?.disconnect();
    observer = null;
  };
}

export function resolvedTheme(): ThemeName {
  const explicit = document.documentElement.dataset.theme;
  if (explicit === "light" || explicit === "dark") return explicit;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function serverTheme(): ThemeName {
  return "light";
}

export function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The attribute still applies for this visit when storage is blocked.
  }
  emit();
}
