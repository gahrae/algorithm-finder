// Light / dark mode. With no saved choice the site follows the system
// setting; the header toggle saves an explicit choice in this browser.

const KEY = 'af-mode';
const query = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function saved() {
  try {
    const m = localStorage.getItem(KEY);
    return m === 'light' || m === 'dark' ? m : null;
  } catch {
    return null;
  }
}

export function currentMode() {
  return document.documentElement.dataset.mode ?? (query()?.matches ? 'dark' : 'light');
}

export function setMode(mode) {
  document.documentElement.dataset.mode = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage blocked: the choice lasts for this visit only */
  }
}

/** Apply any saved choice. Call once, as early as possible. */
export function initMode() {
  const m = saved();
  if (m) document.documentElement.dataset.mode = m;
}

/** Keep a toggle's label right when the system setting changes. */
export function onSystemChange(fn) {
  query()?.addEventListener?.('change', fn);
}
