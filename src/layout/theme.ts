/**
 * The color theme: dark (the default) or light, set as `data-theme` on <html> (see index.css).
 * The user's choice is kept in localStorage: only "dark" or "light", nothing sensitive.
 */
export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'mybudget.theme'
const listeners = new Set<() => void>()

/** Applies the saved theme; main.tsx calls it before the first render (no flash of the wrong one). */
export function applySavedTheme(): void {
  document.documentElement.dataset.theme = readSavedTheme()
}

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Switches the theme, saves the choice and tells the subscribers (useTheme). */
export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Storage blocked (private mode, settings): the theme still applies until the next reload.
  }
  for (const listener of listeners) {
    listener()
  }
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readSavedTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}
