import './styles.css';
import { h } from './lib/dom.js';
import { BASE, currentRoute, navigate, onNavigate, upgradeHashLink } from './lib/router.js';
import { homeView, browseView, searchView, reviewView, aboutView, licenceView, searchBox } from './views/pages.js';
import { initMode, currentMode, setMode, onSystemChange } from './lib/mode.js';
import { installShortcuts, toggleHelp } from './lib/shortcuts.js';

initMode();
upgradeHashLink();

// After "Add to project" on the authoring page, open the new algorithm.
try {
  const after = JSON.parse(sessionStorage.getItem('af-after-save'));
  sessionStorage.removeItem('af-after-save');
  if (after && Date.now() - after.at < 20000) history.replaceState(null, '', BASE + after.page.replace(/^\//, ''));
} catch {
  /* nothing pending */
}

const app = document.getElementById('app');
let current = null;
let lastPath = null;
let routeToken = 0;

const modeLabels = new Set();
function toggleMode() {
  setMode(currentMode() === 'dark' ? 'light' : 'dark');
  modeLabels.forEach((fn) => fn());
}

function modeToggle() {
  const btn = h('button.mode-toggle', { type: 'button', onclick: toggleMode });
  const label = () => {
    const dark = currentMode() === 'dark';
    btn.textContent = dark ? '☀ Light' : '☾ Dark';
    btn.title = `${dark ? 'Switch to light mode' : 'Switch to dark mode'} (d)`;
    btn.setAttribute('aria-label', btn.title);
  };
  modeLabels.add(label);
  onSystemChange(label);
  label();
  return btn;
}

function shell() {
  const header = h(
    'header.site-header',
    h('a.brand', { href: '/' }, 'Algorithm Finder'),
    h('nav', h('a', { href: '/browse/' }, 'Catalogue'), h('a', { href: '/about/' }, 'About')),
    h('div.header-search', searchBox()),
    modeToggle(),
  );
  const main = h('main#main', { tabindex: '-1' });
  const footer = h(
    'footer.site-footer',
    h('span', '© 2026 Gareth Stretton. ', h('a', { href: '/licence/' }, 'MIT licence'), '.'),
    h('span', h('button.linkish.small', { type: 'button', onclick: toggleHelp }, 'Keyboard shortcuts (?)'), ' · Sources are cited on every page.'),
  );
  app.replaceChildren(h('a.skip-link', { href: '#main', 'data-scroll': 'main' }, 'Skip to content'), header, main, footer);
  return main;
}

const main = shell();

// Pages that need the playground or the authoring tools load on demand.
const lazy = {
  problem: () => import('./views/problem.js').then((m) => m.problemView),
  author: () => import('./views/author.js').then((m) => m.authorView),
};

async function route() {
  const r = currentRoute();
  const { parts, params } = r;
  const path = parts.join('/');
  // The playground rewrites the query string as you work; don't rebuild for that.
  if (path === lastPath && parts[0] === 'problem') return;
  lastPath = path;
  const token = ++routeToken;

  let view = null;
  try {
    if (parts[0] === 'problem') view = await (await lazy.problem())(parts[1], parts[2]);
    else if (parts[0] === 'author') view = await (await lazy.author())(params);
    else if (parts[0] === 'browse') view = browseView(r);
    else if (parts[0] === 'search') view = await searchView(params);
    else if (parts[0] === 'review') view = await reviewView();
    else if (parts[0] === 'about') view = aboutView();
    else if (parts[0] === 'licence') view = licenceView();
    else if (!parts.length) view = homeView();
  } catch (e) {
    console.error(e);
    view = { title: 'Something went wrong', el: h('div', h('h1', 'Something went wrong'), h('p', 'This page failed to load. Try reloading it.')) };
  }
  if (token !== routeToken) return view?.destroy?.(); // a newer navigation won
  view ??= { title: 'Not found', el: h('div', h('h1', 'Not found'), h('p', h('a', { href: '/' }, 'Go to the start page'))) };

  current?.destroy?.();
  current = view;
  main.replaceChildren(view.el);
  document.title = view.title === 'Algorithm Finder' ? view.title : `${view.title} · Algorithm Finder`;
  requestAnimationFrame(() => {
    if (view.afterMount) view.afterMount();
    else if (r.hash && document.getElementById(r.hash)) document.getElementById(r.hash).scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  });
}

document.addEventListener('click', (evt) => {
  // In-page anchors (table of contents, citations, skip link) scroll smoothly.
  const anchor = evt.target.closest('a[data-scroll], a.cite');
  if (anchor) {
    evt.preventDefault();
    const id = anchor.dataset.scroll ?? `ref-${anchor.dataset.ref}`;
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (id === 'main') el.focus({ preventScroll: true });
    if (anchor.classList.contains('cite')) {
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 1600);
    }
    return;
  }
  // Site links change the page without a full reload. Links to other sites,
  // new tabs, downloads and modified clicks behave normally.
  const a = evt.target.closest('a[href]');
  if (!a || evt.defaultPrevented || evt.button !== 0 || evt.metaKey || evt.ctrlKey || evt.shiftKey || evt.altKey) return;
  if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const target = new URL(a.href, location.href);
  if (target.origin !== location.origin || !target.pathname.startsWith(BASE)) return;
  evt.preventDefault();
  const samePage = target.pathname === location.pathname && target.search === location.search;
  history.pushState(null, '', target.href);
  if (samePage && target.hash) {
    document.getElementById(decodeURIComponent(target.hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  lastPath = null;
  route();
});

const rerender = () => {
  lastPath = null;
  route();
};
onNavigate(rerender);
window.addEventListener('popstate', rerender);

installShortcuts({ toggleMode });
route();
