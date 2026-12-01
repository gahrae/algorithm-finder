// The playground: one shared input, up to three algorithms side by side,
// step-through with the pseudocode line highlighted, and a results table.
// Input-specific parts (drawing, editing, result columns) come from an
// adapter: see tsp-adapter.js and graph-adapter.js.
import { h } from '../lib/dom.js';
import { currentRoute, setQueryParams } from '../lib/router.js';
import { registerPlayground } from '../lib/shortcuts.js';
import { renderExtras } from '../viz/extras.js';

const MAX_COMPARE = 3;
const SPEEDS = [
  { label: 'Slow', ms: 900 },
  { label: 'Normal', ms: 400 },
  { label: 'Fast', ms: 120 },
  { label: 'Very fast', ms: 30 },
];

export function createPlayground({ problem, algorithms, adapter, initialAlgo, useUrl = true }) {
  const state = {
    input: null,
    presetId: null,
    selected: [],
    results: new Map(),
    k: 0,
    timer: null,
    speed: 1,
  };

  // ---- Restore from URL, or fall back to defaults ----
  // useUrl: false (authoring preview) ignores and never rewrites the address bar.
  const params = useUrl ? currentRoute().params : new URLSearchParams();
  const fromUrl = adapter.decode(params);
  if (fromUrl) {
    state.input = fromUrl;
    state.presetId = params.get('p');
  } else {
    const preset = adapter.presets.find((p) => p.id === params.get('p')) ?? adapter.presets[0];
    state.presetId = preset.id;
    state.input = adapter.fromPreset(preset);
  }
  const wanted = (params.get('a') ?? initialAlgo ?? adapter.defaultAlgorithms.join(',')).split(',');
  state.selected = wanted.filter((id) => algorithms.some((a) => a.meta.id === id)).slice(0, MAX_COMPARE);
  if (!state.selected.length) state.selected = [algorithms[0].meta.id];

  // ---- Elements ----
  const root = h('section.playground#playground', { 'aria-label': 'Playground' });
  const presetSelect = h(
    'select',
    { 'aria-label': 'Preset input', onchange: () => loadPreset(presetSelect.value) },
    h('option', { value: '' }, 'Your input'),
    adapter.presets.map((p) => h('option', { value: p.id }, p.name)),
  );
  const algoBoxes = h('div.algo-picker', { role: 'group', 'aria-label': 'Algorithms to compare' });
  const editTools = adapter.createTools({ onChange: inputChanged, getInput: () => state.input, setMode: (m) => panels.forEach((p) => p.view.setMode?.(m)) });
  const shareBtn = h('button.btn', { type: 'button', title: 'Copy a link to exactly this (c)', onclick: share }, 'Copy link');
  const panelsEl = h('div.panels');
  const stepNote = h('span.step-count');
  const slider = h('input', { type: 'range', min: 0, max: 0, value: 0, 'aria-label': 'Step', oninput: () => goTo(Number(slider.value)) });
  const playBtn = h('button.btn.btn-primary', { type: 'button', title: 'Play / pause (Space or k)', onclick: togglePlay }, 'Play');
  const speedSelect = h(
    'select',
    { 'aria-label': 'Speed', onchange: () => (state.speed = Number(speedSelect.value)) },
    SPEEDS.map((sp, i) => h('option', { value: i, selected: i === state.speed }, sp.label)),
  );
  const resultsEl = h('div.results');
  const toast = h('span.toast', { role: 'status' });

  root.append(
    h('div.pg-toolbar', h('label.inline', 'Input ', presetSelect), editTools.el, h('span.spacer'), shareBtn, toast),
    h('div.pg-algos', h('span.muted', 'Compare up to three: '), algoBoxes),
    h('p.pg-hint.muted', adapter.hint, ' Press ', h('kbd', '?'), ' for keyboard shortcuts.'),
    panelsEl,
    h(
      'div.stepper',
      h('button.btn', { type: 'button', title: 'First step (Home)', 'aria-label': 'First step', onclick: () => goTo(0) }, '⏮'),
      h('button.btn', { type: 'button', title: 'Back one step (← or j)', 'aria-label': 'Back one step', onclick: () => goTo(state.k - 1) }, '◀'),
      playBtn,
      h('button.btn', { type: 'button', title: 'Forward one step (→ or l)', 'aria-label': 'Forward one step', onclick: () => goTo(state.k + 1) }, '▶'),
      h('button.btn', { type: 'button', title: 'Last step (End)', 'aria-label': 'Last step', onclick: () => goTo(maxSteps() - 1) }, '⏭'),
      slider,
      stepNote,
      speedSelect,
    ),
    resultsEl,
  );

  let panels = [];

  function renderPicker() {
    algoBoxes.replaceChildren(
      ...algorithms.map((a) => {
        const on = state.selected.includes(a.meta.id);
        const full = !on && state.selected.length >= MAX_COMPARE;
        return h(
          'label.chip',
          { class: [on ? 'chip-on' : '', a.meta.everyday ? 'chip-everyday' : ''].filter(Boolean).join(' '), title: full ? 'Untick one first (three at most)' : a.meta.everyday ? 'Everyday JavaScript: a built-in, not an algorithm' : '' },
          h('input', { type: 'checkbox', checked: on, disabled: full, onchange: () => toggleAlgo(a.meta.id) }),
          a.meta.name,
        );
      }),
    );
  }

  function toggleAlgo(id) {
    if (state.selected.includes(id)) {
      if (state.selected.length === 1) return renderPicker();
      state.selected = state.selected.filter((x) => x !== id);
    } else if (state.selected.length < MAX_COMPARE) {
      state.selected.push(id);
    }
    buildPanels();
    runAll();
  }

  function buildPanels() {
    panels = state.selected.map((id) => {
      const algo = algorithms.find((a) => a.meta.id === id);
      const view = adapter.createView({ onChange: inputChanged, onLiveEdit: liveEdit, getInput: () => state.input, tools: editTools });
      const note = h('p.step-note', { 'aria-live': 'polite' });
      const vars = h('dl.vars');
      const extras = h('div.panel-extras');
      const code = h(
        'ol.pseudo',
        algo.pseudocode.map((line) => h('li', h('code', line))),
      );
      const el = h(
        'article.panel',
        h('header', h('h4', h('a', { href: `/problem/${problem.id}/${id}/` }, algo.meta.name))),
        h('div.viz-wrap', view.el),
        extras,
        note,
        vars,
        h('details.pseudo-wrap', { open: state.selected.length === 1 || window.innerWidth > 900 }, h('summary', 'Pseudocode'), code),
      );
      return { id, algo, view, note, vars, code, el, extras };
    });
    panelsEl.dataset.count = panels.length;
    panelsEl.replaceChildren(...panels.map((p) => p.el));
    editTools.sync?.();
    renderPicker();
  }

  function runAll() {
    stop();
    state.results.clear();
    for (const p of panels) {
      const t0 = performance.now();
      let res;
      try {
        res = adapter.run(p.algo, state.input);
      } catch (e) {
        console.error(e);
        res = { error: `This algorithm failed on this input: ${e.message}` };
      }
      const ms = performance.now() - t0;
      state.results.set(p.id, { res, ms });
    }
    state.k = maxSteps() - 1; // show the finished result after any change
    slider.max = Math.max(0, maxSteps() - 1);
    renderStep();
    resultsEl.replaceChildren(adapter.resultsTable(state.input, panels.map((p) => ({ algo: p.algo, ...state.results.get(p.id) }))));
    syncUrl();
  }

  function maxSteps() {
    let m = 1;
    for (const { res } of state.results.values()) if (res?.trace) m = Math.max(m, res.trace.steps.length);
    return m;
  }

  function renderStep() {
    slider.value = state.k;
    stepNote.textContent = `Step ${state.k + 1} of ${maxSteps()}`;
    for (const p of panels) {
      const { res } = state.results.get(p.id) ?? {};
      if (!res || res.error) {
        p.view.render(state.input, {}, { inputOnly: true });
        p.extras.replaceChildren();
        p.note.replaceChildren(h('span.warn', res?.error ?? 'Not run.'));
        p.vars.replaceChildren();
        highlight(p, 0);
        continue;
      }
      const steps = res.trace.steps;
      const step = steps[Math.min(state.k, steps.length - 1)];
      const shown = adapter.decorateStep(step, state.input);
      p.view.render(state.input, shown, {});
      const extra = renderExtras(shown);
      p.extras.replaceChildren(...(extra ? [extra] : []));
      const done = state.k >= steps.length - 1;
      p.note.replaceChildren(step.note ?? '', done && res.trace.dropped ? h('span.muted', ` (${res.trace.dropped.toLocaleString()} intermediate steps not recorded)`) : '');
      p.vars.replaceChildren(...Object.entries(step.vars ?? {}).flatMap(([k, v]) => [h('dt', k), h('dd', String(v))]));
      highlight(p, step.line);
    }
  }

  function highlight(p, line) {
    [...p.code.children].forEach((li, i) => li.classList.toggle('active', i + 1 === line));
  }

  function goTo(k) {
    state.k = Math.max(0, Math.min(maxSteps() - 1, k));
    renderStep();
    syncUrl();
  }

  function togglePlay() {
    if (state.timer) return stop();
    if (state.k >= maxSteps() - 1) state.k = 0;
    playBtn.textContent = 'Pause';
    panels.forEach((p) => p.note.setAttribute('aria-live', 'off'));
    const tick = () => {
      if (state.k >= maxSteps() - 1) return stop();
      goTo(state.k + 1);
      state.timer = setTimeout(tick, SPEEDS[state.speed].ms);
    };
    renderStep();
    state.timer = setTimeout(tick, SPEEDS[state.speed].ms);
  }

  function stop() {
    clearTimeout(state.timer);
    state.timer = null;
    playBtn.textContent = 'Play';
    panels.forEach((p) => p.note.setAttribute('aria-live', 'polite'));
  }

  /** Called while dragging: redraw the input only, run on release. */
  function liveEdit() {
    stop();
    for (const p of panels) p.view.render(state.input, {}, { inputOnly: true });
  }

  function inputChanged() {
    state.presetId = null;
    presetSelect.value = '';
    runAll();
  }

  function loadPreset(id) {
    const preset = adapter.presets.find((p) => p.id === id);
    if (!preset) return;
    state.presetId = id;
    presetSelect.value = id;
    state.input = adapter.fromPreset(preset);
    editTools.sync?.();
    runAll();
  }

  function syncUrl() {
    if (!useUrl) return;
    const params = new URLSearchParams();
    params.set('a', state.selected.join(','));
    if (state.presetId) params.set('p', state.presetId);
    else adapter.encode(state.input, params);
    if (state.k !== maxSteps() - 1) params.set('k', state.k);
    setQueryParams(params);
  }

  async function share() {
    syncUrl();
    try {
      await navigator.clipboard.writeText(location.href);
      toast.textContent = 'Link copied';
    } catch {
      toast.textContent = 'Copy the address bar to share';
    }
    setTimeout(() => (toast.textContent = ''), 2500);
  }

  presetSelect.value = state.presetId ?? '';
  buildPanels();
  runAll();
  const k = Number(params.get('k'));
  if (params.has('k') && Number.isFinite(k)) goTo(k);

  const changeSpeed = (d) => {
    state.speed = Math.max(0, Math.min(SPEEDS.length - 1, state.speed + d));
    speedSelect.value = state.speed;
    toast.textContent = `Speed: ${SPEEDS[state.speed].label}`;
    setTimeout(() => (toast.textContent = ''), 1200);
  };
  const unregister = registerPlayground({
    el: root,
    togglePlay,
    back: () => (stop(), goTo(state.k - 1)),
    forward: () => (stop(), goTo(state.k + 1)),
    first: () => (stop(), goTo(0)),
    last: () => (stop(), goTo(maxSteps() - 1)),
    slower: () => changeSpeed(-1),
    faster: () => changeSpeed(1),
    share,
  });

  return {
    el: root,
    loadPreset(id, algoIds) {
      if (algoIds) {
        state.selected = algoIds.slice(0, MAX_COMPARE);
        buildPanels();
      }
      loadPreset(id);
    },
    select(algoIds) {
      state.selected = algoIds.filter((id) => algorithms.some((a) => a.meta.id === id)).slice(0, MAX_COMPARE);
      buildPanels();
      runAll();
    },
    destroy() {
      stop();
      unregister();
    },
  };
}
