// Shared parts for the form-based input kinds (array, text, grid, records,
// number). Their input is a plain object; each field of it is edited by one
// control, and the whole object travels in the URL as JSON (?in=...).
//
// A field is { key, label, type, default?, min?, max?, help?, width? } where
// type is one of:
//   number    one number
//   text      one line of text
//   textarea  several lines of text
//   numbers   a list of numbers, typed "5, 3, 8"
//   matrix    rows of numbers, one row per line
//   csv       rows of comma-separated values, one row per line (see records)
//   select    one of field.options: [{ value, label }]
import { h } from '../../lib/dom.js';

export function parseNumbers(text) {
  const parts = String(text).split(/[\s,;]+/).filter(Boolean);
  const nums = parts.map(Number);
  if (nums.some((x) => !Number.isFinite(x))) throw new Error('Use numbers separated by commas or spaces.');
  return nums;
}

export function parseMatrix(text) {
  const rows = String(text)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map(parseNumbers);
  return rows;
}

const formatValue = (field, v) => {
  if (field.type === 'numbers') return (v ?? []).join(', ');
  if (field.type === 'matrix') return (v ?? []).map((r) => r.join(' ')).join('\n');
  return v ?? '';
};

const parseValue = (field, text) => {
  if (field.type === 'number') {
    const n = Number(text);
    if (text.trim() === '' || !Number.isFinite(n)) throw new Error(`${field.label}: enter a number.`);
    if (field.min !== undefined && n < field.min) throw new Error(`${field.label}: at least ${field.min}.`);
    if (field.max !== undefined && n > field.max) throw new Error(`${field.label}: at most ${field.max}.`);
    return n;
  }
  if (field.type === 'numbers') {
    const v = parseNumbers(text);
    if (field.max !== undefined && v.length > field.max) throw new Error(`${field.label}: at most ${field.max} numbers.`);
    return v;
  }
  if (field.type === 'matrix') return parseMatrix(text);
  if (field.type === 'text' || field.type === 'textarea') {
    if (field.max !== undefined && text.length > field.max) throw new Error(`${field.label}: at most ${field.max} characters.`);
    return text;
  }
  return text;
};

/**
 * Builds the editing controls for a list of fields.
 * @param {object} p
 * @param {object[]} p.fields
 * @param {() => object} p.getInput
 * @param {() => void} p.onChange   called after a valid edit
 * @param {(input: object) => string|null} [p.validate]  extra whole-input check
 * @param {Array<[string, () => object]>} [p.generators]  buttons that replace the input
 */
export function fieldsForm({ fields, getInput, onChange, validate, generators = [] }) {
  const error = h('span.form-error.small', { role: 'alert' });
  const controls = new Map();
  let timer;

  const commit = () => {
    const next = { ...getInput() };
    try {
      for (const f of fields) {
        const el = controls.get(f.key);
        next[f.key] = f.type === 'select' ? el.value : parseValue(f, el.value);
        if (f.type === 'select' && typeof f.default === 'number') next[f.key] = Number(el.value);
      }
      const problem = validate?.(next);
      if (problem) throw new Error(problem);
    } catch (e) {
      error.textContent = e.message;
      return;
    }
    error.textContent = '';
    Object.assign(getInput(), next);
    onChange();
  };

  const el = h(
    'div.fields-form',
    fields.map((f) => {
      let control;
      if (f.type === 'textarea' || f.type === 'matrix' || f.type === 'csv') control = h('textarea', { rows: f.rows ?? 4, spellcheck: false, 'aria-label': f.label });
      else if (f.type === 'select') control = h('select', { 'aria-label': f.label }, (f.options ?? []).map((o) => h('option', { value: o.value }, o.label)));
      else control = h('input', { type: f.type === 'number' ? 'number' : 'text', step: f.step ?? 'any', 'aria-label': f.label, spellcheck: false, style: f.width ? { width: f.width } : null });
      control.addEventListener(f.type === 'select' ? 'change' : 'input', () => {
        clearTimeout(timer);
        timer = setTimeout(commit, f.type === 'select' ? 0 : 400);
      });
      controls.set(f.key, control);
      return h(`label.field-control${f.type === 'textarea' || f.type === 'matrix' || f.type === 'csv' || f.type === 'numbers' || f.type === 'text' ? '.field-wide' : ''}`, h('span.small.muted', f.label), control, f.help ? h('span.small.muted', f.help) : null);
    }),
    generators.length
      ? h(
          'span.generators',
          generators.map(([label, make]) =>
            h(
              'button.btn.btn-small',
              {
                type: 'button',
                onclick: () => {
                  Object.assign(getInput(), make());
                  sync();
                  error.textContent = '';
                  onChange();
                },
              },
              label,
            ),
          ),
        )
      : null,
    error,
  );

  function sync() {
    const input = getInput();
    for (const f of fields) {
      const c = controls.get(f.key);
      if (document.activeElement !== c) c.value = f.type === 'csv' ? f.format(input[f.key]) : formatValue(f, input[f.key]);
    }
  }

  return { el, sync };
}

export function encodeJson(input, params) {
  params.set('in', JSON.stringify(input));
}

export function decodeJson(params, check) {
  const raw = params.get('in');
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && (!check || check(v)) ? v : null;
  } catch {
    return null;
  }
}

/** Shared adapter parts for form-based kinds. */
export function baseAdapter(pm, { hint, check }) {
  return {
    presets: pm.presets,
    defaultAlgorithms: pm.defaults ?? pm.algorithms.slice(0, 2).map((a) => a.meta.id),
    hint: pm.options?.hint ?? hint,
    fromPreset: (preset) => structuredClone(preset.input()),
    decode: (params) => decodeJson(params, check),
    encode: encodeJson,
    run: (algo, input) => (pm.run ? pm.run(algo, input) : algo.solve(structuredClone(input))),
    decorateStep: pm.decorateStep ?? ((step) => step),
  };
}
