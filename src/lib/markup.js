// Content strings use a small markup:
//   **bold**  _italic_  `code`   (not *italic*: it would break "A*")
//   [@source-id]            citation
//   [@source-id|locator]    citation with section, page or table
//   [#preset-id|label]      button that loads a preset into the playground
//   [#preset-id|label|a,b]  ...and shows algorithms a and b
// Everything is HTML-escaped first, then the markup is applied.
import { escapeHtml } from './dom.js';
import { sources } from '../content/index.js';

/**
 * Collects citations in order of first use, so a page can number them and
 * print a reference list at the bottom.
 */
export class Citations {
  constructor() {
    this.order = [];
    this.locators = new Map();
  }

  cite(id, locator) {
    if (!sources[id]) {
      console.warn(`Unknown source "${id}"`);
      return null;
    }
    if (!this.order.includes(id)) this.order.push(id);
    if (locator) {
      const set = this.locators.get(id) ?? new Set();
      set.add(locator);
      this.locators.set(id, set);
    }
    return this.order.indexOf(id) + 1;
  }
}

export function renderInline(text, cites) {
  let html = escapeHtml(text);
  html = html.replace(/\[@([a-z0-9-]+)(?:\|([^\]]+))?\]/g, (_, id, loc) => {
    const n = cites?.cite(id, loc);
    if (!n) return '';
    const src = sources[id];
    const title = escapeHtml(`${src.authors}, ${src.title}${loc ? `, ${loc}` : ''}`);
    return `<a class="cite" href="#ref-${id}" data-ref="${id}" title="${title}">[${n}]</a>`;
  });
  html = html.replace(/\[#([a-z0-9-]+)\|([^\]|]+)(?:\|([a-z0-9,-]+))?\]/g, (_, id, label, algos) =>
    `<button type="button" class="preset-link" data-preset="${id}"${algos ? ` data-compare="${algos}"` : ''}>${label}</button>`,
  );
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^\w])_([^_]+)_(?=[^\w]|$)/g, '$1<em>$2</em>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html;
}

/** A paragraph element from a content string. */
export function para(text, cites, tag = 'p') {
  const el = document.createElement(tag);
  el.innerHTML = renderInline(text, cites);
  return el;
}

/** A citation line for the reference list. */
export function sourceLine(id, locators) {
  const s = sources[id];
  const parts = [`${escapeHtml(s.authors)}${s.year ? ` (${s.year})` : ''}. `];
  const title = escapeHtml(s.title);
  parts.push(s.url ? `<a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${title}</a>` : `<cite>${title}</cite>`);
  if (s.in) parts.push(`. ${escapeHtml(s.in)}`);
  parts.push('.');
  if (locators?.size) parts.push(` <span class="muted">Cited: ${[...locators].map(escapeHtml).join('; ')}.</span>`);
  parts.push(s.free ? ' <span class="tag tag-free">free</span>' : ' <span class="tag tag-paid">not free</span>');
  return parts.join('');
}
