// Column widths a reader can drag. The table keeps its overall width: dragging
// the edge between two columns moves width from one to the other. Widths are
// percentages, so the table still fits when the window changes size, and they
// are remembered in this browser under `key`.
import { h } from './dom.js';

const MIN_PX = 56;
const KEY_STEP_PX = 16;

const store = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {
      /* storage blocked: widths last until the page closes */
    }
  },
};

/**
 * @param {HTMLTableElement} table  with a thead row of th cells
 * @param {number[]} defaults       starting width of each column, in percent (sums to 100)
 * @param {string} key              localStorage key for the reader's widths
 */
export function resizableColumns(table, defaults, key) {
  const saved = store.get(key);
  let widths = Array.isArray(saved) && saved.length === defaults.length && saved.every((w) => w > 0) ? saved : [...defaults];
  const cols = defaults.map(() => h('col'));
  const apply = () => cols.forEach((c, i) => (c.style.width = `${widths[i]}%`));
  apply();
  table.classList.add('resizable');
  table.prepend(h('colgroup', cols));

  const ths = [...table.querySelectorAll('thead th')];
  ths.slice(0, -1).forEach((th, i) => {
    const name = th.textContent;
    const grip = h('span.col-grip', {
      role: 'separator',
      tabindex: '0',
      'aria-orientation': 'vertical',
      'aria-label': `Resize the ${name} column`,
      title: 'Drag to resize. Double-click to reset. Arrow keys work too.',
    });
    th.append(grip);

    // Move `dx` pixels of width from column i+1 to column i (negative moves it back).
    const shift = (start, dx) => {
      const total = table.getBoundingClientRect().width;
      const pair = start[i] + start[i + 1];
      const left = Math.min(Math.max(start[i] + dx, MIN_PX), pair - MIN_PX);
      const px = start.map((w) => w);
      px[i] = left;
      px[i + 1] = pair - left;
      widths = px.map((w) => (w / total) * 100);
      apply();
    };
    const measure = () => {
      const total = table.getBoundingClientRect().width;
      return widths.map((w) => (w / 100) * total);
    };

    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      grip.setPointerCapture(e.pointerId);
      const x0 = e.clientX;
      const start = measure();
      table.classList.add('resizing');
      const move = (ev) => shift(start, ev.clientX - x0);
      const up = () => {
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
        grip.removeEventListener('pointercancel', up);
        table.classList.remove('resizing');
        store.set(key, widths);
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
      grip.addEventListener('pointercancel', up);
    });
    grip.addEventListener('keydown', (e) => {
      const dx = { ArrowLeft: -KEY_STEP_PX, ArrowRight: KEY_STEP_PX }[e.key];
      if (!dx) return;
      e.preventDefault();
      shift(measure(), dx);
      store.set(key, widths);
    });
    grip.addEventListener('dblclick', () => {
      widths = [...defaults];
      apply();
      store.set(key, null);
    });
  });
}
