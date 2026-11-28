// Normal page addresses (History API) under the site's base path, so the
// site works as a GitHub Pages project site, e.g. https://user.github.io/repo/.
// BASE comes from Vite's `base` option and always ends with "/".

export const BASE = import.meta.env?.BASE_URL || '/';

/** "/problem/tsp/" -> "/repo/problem/tsp/". Leaves other links alone. */
export function url(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path;
  return BASE + path.slice(1);
}

/** The current page as path parts, query params and hash. */
export function currentRoute(loc = location) {
  let path = loc.pathname;
  path = path.startsWith(BASE) ? path.slice(BASE.length) : path.replace(/^\//, '');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts.at(-1) === 'index.html') parts.pop();
  return { parts, params: new URLSearchParams(loc.search), hash: decodeURIComponent(loc.hash.slice(1)) };
}

let handler = null;
export function onNavigate(fn) {
  handler = fn;
}

/** Go to a site path (without the base), adding a history entry. */
export function navigate(path, { replace = false } = {}) {
  const target = url(path);
  if (replace) history.replaceState(null, '', target);
  else history.pushState(null, '', target);
  handler?.();
}

/** Rewrite only the query string, without a new history entry or a re-render. */
export function setQueryParams(params) {
  const q = params.toString();
  const next = location.pathname + (q ? `?${q}` : '') + location.hash;
  if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, '', next);
}

/** Old "#/problem/tsp?..." links from before normal addresses: convert them. */
export function upgradeHashLink() {
  if (!location.hash.startsWith('#/')) return;
  const [path, query] = location.hash.slice(2).split('?');
  const clean = path.replace(/\/?$/, '/').replace(/^\/$/, '');
  history.replaceState(null, '', url('/' + clean) + (query ? `?${query}` : ''));
}
