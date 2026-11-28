// Keyboard shortcuts. Ignored while typing in a text box, and when a
// modifier key (Ctrl, Alt, Cmd) is held, so browser shortcuts keep working.
import { h } from './dom.js';

export const SHORTCUTS = [
  ['Anywhere', [
    ['/', 'Search'],
    ['d', 'Switch light / dark mode'],
    ['?', 'Show these shortcuts'],
    ['Esc', 'Close this panel, or leave the search box'],
  ]],
  ['Playground', [
    ['Space or k', 'Play / pause'],
    ['← or j', 'Back one step'],
    ['→ or l', 'Forward one step'],
    ['Home / End', 'First / last step'],
    ['[ and ]', 'Slower / faster'],
    ['c', 'Copy a link to exactly what you see'],
  ]],
  ['Problem page', [
    ['p', 'Jump to the playground'],
    ['a', 'Expand or collapse all algorithms'],
  ]],
];

const playgrounds = new Set();

/** Playgrounds register their controls so the keys can drive them. */
export function registerPlayground(controls) {
  playgrounds.add(controls);
  return () => playgrounds.delete(controls);
}

/** The playground the reader is using: focused, else most visible, else the first. */
function activePlayground() {
  const list = [...playgrounds].filter((p) => document.body.contains(p.el));
  const focused = list.find((p) => p.el.contains(document.activeElement));
  if (focused) return focused;
  let best = null;
  let bestArea = 0;
  for (const p of list) {
    const r = p.el.getBoundingClientRect();
    const visible = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    if (visible > bestArea) {
      bestArea = visible;
      best = p;
    }
  }
  return best ?? list[0] ?? null;
}

let helpEl = null;

export function toggleHelp() {
  if (helpEl) return closeHelp();
  const close = h('button.btn', { type: 'button', onclick: closeHelp }, 'Close');
  helpEl = h(
    'div.shortcuts-overlay',
    { onclick: (e) => e.target === helpEl && closeHelp() },
    h(
      'div.shortcuts-panel',
      { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'shortcuts-title' },
      h('h2#shortcuts-title', 'Keyboard shortcuts'),
      SHORTCUTS.map(([group, keys]) => h('section', h('h3', group), h('dl', keys.flatMap(([k, what]) => [h('dt', k.split(' ').map((part) => (['or', 'and', '/'].includes(part) ? ` ${part} ` : h('kbd', part)))), h('dd', what)])))),
      h('p.small.muted', 'Shortcuts are ignored while you are typing in a box.'),
      close,
    ),
  );
  document.body.append(helpEl);
  close.focus();
}

function closeHelp() {
  helpEl?.remove();
  helpEl = null;
}

const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) && !['checkbox', 'radio', 'range', 'button'].includes(el.type);

export function installShortcuts({ toggleMode }) {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (helpEl) closeHelp();
      else if (typing(document.activeElement)) document.activeElement.blur();
      return;
    }
    if (typing(e.target)) return;

    const pg = activePlayground();
    const run = (fn) => {
      e.preventDefault();
      fn();
    };
    switch (e.key) {
      case '/':
        return run(() => document.querySelector('.site-header input[type=search]')?.focus());
      case '?':
        return run(toggleHelp);
      case 'd':
        return run(toggleMode);
      case 'p':
        return document.getElementById('playground') && run(() => document.getElementById('playground').scrollIntoView({ behavior: 'smooth', block: 'start' }));
      case 'a':
        return document.querySelector('details.algo') && run(() => document.querySelector('.algo-intro button')?.click());
    }
    if (!pg) return;
    // Space on a focused button should press it, not toggle play.
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest?.('button, a, summary')) return;
    switch (e.key) {
      case ' ':
      case 'k':
        return run(pg.togglePlay);
      case 'ArrowLeft':
      case 'j':
        return run(pg.back);
      case 'ArrowRight':
      case 'l':
        return run(pg.forward);
      case 'Home':
        return run(pg.first);
      case 'End':
        return run(pg.last);
      case '[':
        return run(pg.slower);
      case ']':
        return run(pg.faster);
      case 'c':
        return run(pg.share);
    }
  });
}
