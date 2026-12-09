import { defaultProgress, normaliseProgress } from './progress.js';

export const PROGRESS_KEY = 'samvidhanquest:progress';
export const THEME_KEY = 'samvidhanquest:theme';

// localStorage can throw (private mode, storage full, disabled cookies), so every
// access is wrapped and falls back to safe defaults.
function getStorage(storage) {
  try {
    return storage ?? globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadProgress(storage) {
  try {
    const raw = getStorage(storage)?.getItem(PROGRESS_KEY);
    return raw ? normaliseProgress(JSON.parse(raw)) : defaultProgress();
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress, storage) {
  try {
    getStorage(storage)?.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export function clearProgress(storage) {
  try {
    getStorage(storage)?.removeItem(PROGRESS_KEY);
  } catch {
    /* ignore */
  }
}

export function loadTheme(storage) {
  try {
    const value = getStorage(storage)?.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme, storage) {
  try {
    getStorage(storage)?.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}
