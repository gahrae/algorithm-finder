// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// Builds the "Download all" folder for one algorithm: its code and helpers
// with flat imports, a usage.js that runs it on one of the problem's example
// inputs, an index.html that steps through that run in a browser, a README,
// a package.json (so Node treats the files as ES modules) and the licence.
// Nothing here is stored per algorithm: the example is made from the
// problem's presets when someone downloads it, so it never goes stale.
import { MIT_TEXT, flattenImports, helperFiles } from './licence.js';

/** What the input looks like, per input kind (used in comments and the README). */
const INPUT_SHAPES = {
  points: 'a list of points, each { x, y }',
  graph: '{ nodes: [{ x, y, label }], edges: [{ u, v, w }], directed, s, t }, where u and v are node indexes and s and t are the start and target nodes (when the problem has them)',
  array: '{ values: [numbers], ...other settings }',
  text: 'an object of strings and settings, such as { text, pattern }',
  grid: 'an object holding matrices (arrays of rows) and settings',
  records: '{ rows: [{ ...one item }], ...other settings }',
  number: 'an object of settings, such as { n }',
};

/** Calls solve() the way the playground does for this input kind. */
export function runOn(kind, algo, input) {
  const data = structuredClone(input);
  return kind === 'graph' ? algo.solve(data, data.s, data.t) : algo.solve(data);
}

/**
 * The example input for an algorithm: the preset named in its content
 * (`example`), if any, otherwise the first preset it accepts. Exponential
 * methods refuse large inputs, so the first preset is not always usable.
 * @returns {{ preset: object, input: any } | null}
 */
export function pickExample(pm, algo, preferred) {
  const presets = [...pm.presets].sort((a, b) => (b.id === preferred) - (a.id === preferred));
  for (const preset of presets) {
    try {
      const input = preset.input();
      const res = runOn(pm.kind, algo, input);
      if (res && !res.error) return { preset, input };
    } catch {
      /* try the next one */
    }
  }
  return null;
}

// The value printer, kept as source text because index.html needs its own
// copy: short arrays and objects stay on one line, long ones wrap at about
// 88 characters. Its output is valid JavaScript.
const FORMAT_JS = `function format(value, indent = '') {
  const WIDTH = 88;
  if (value instanceof Map) value = Object.fromEntries(value);
  if (value instanceof Set) value = [...value];
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'bigint') return value + 'n';
    return String(value);
  }
  const isArray = Array.isArray(value);
  const key = (k) => (/^[A-Za-z_$][\\w$]*$/.test(k) ? k : JSON.stringify(k));
  const inner = indent + '  ';
  const items = isArray
    ? value.map((x) => format(x, inner))
    : Object.entries(value).filter(([, x]) => x !== undefined).map(([k, x]) => key(k) + ': ' + format(x, inner));
  if (!items.length) return isArray ? '[]' : '{}';
  const oneLine = isArray ? '[' + items.join(', ') + ']' : '{ ' + items.join(', ') + ' }';
  if (!oneLine.includes('\\n') && indent.length + oneLine.length <= WIDTH) return oneLine;
  const lines = [];
  let line = '';
  for (const item of items) {
    const piece = item + ',';
    if (line && !item.includes('\\n') && !line.includes('\\n') && inner.length + line.length + 1 + piece.length <= WIDTH) line += ' ' + piece;
    else {
      if (line) lines.push(line);
      line = piece;
    }
  }
  lines.push(line);
  return (isArray ? '[' : '{') + '\\n' + lines.map((l) => inner + l).join('\\n') + '\\n' + indent + (isArray ? ']' : '}');
}`;

/** Formats a value as readable JavaScript source. */
export const toSource = new Function(`${FORMAT_JS}\nreturn format;`)();

/** A comment wrapped at about 80 characters. */
function comment(text) {
  const lines = [];
  let line = '//';
  for (const word of text.split(' ')) {
    if (line.length + 1 + word.length > 80 && line !== '//') {
      lines.push(line);
      line = '//';
    }
    line += ' ' + word;
  }
  return [...lines, line].join('\n');
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** usage.js: the example input, one call to solve(), and the answer printed. */
export function usageJs({ algoName, fileName, kind, presetName, input, pageUrl }) {
  const call = kind === 'graph' ? 'solve(data, data.s, data.t)' : 'solve(data)';
  return `${comment(`Example: ${algoName}, run on one of Algorithm Finder's example inputs.`)}
// ${pageUrl}
//
// Run it with Node.js 18 or later:   node usage.js
// To watch it step by step in a browser, see README.md.
// Change \`input\` below to try your own data.
import { solve } from './${fileName}';

${comment(`The "${presetName}" example. The input is ${INPUT_SHAPES[kind] ?? 'an object'}.`)}
export const input = ${toSource(input)};

// Pass a copy, since some algorithms rearrange their input in place.
const data = structuredClone(input);
export const result = ${call};

// result.trace records every step (index.html steps through them).
// Print the rest: the answer and its summary counts.
const { trace, ...answer } = result;
console.dir(answer, { depth: null });
if (trace) console.log(\`\${trace.steps.length} steps recorded in result.trace.\`);
`;
}

/** index.html: runs usage.js and shows the answer and every trace step. */
export function indexHtml({ algoName, problemName, fileName, presetName, pageUrl }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(algoName)}</title>
<style>
  :root { --bg: #fff; --fg: #1d2330; --muted: #5d6675; --line: #d9dde4; --panel: #f4f6f9; --hot: #fff1c2; --accent: #1f5fbf; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #15181e; --fg: #e3e7ee; --muted: #9aa3b2; --line: #2e3440; --panel: #1d2129; --hot: #4a3c12; --accent: #7fb0ff; }
  }
  body { margin: 0; background: var(--bg); color: var(--fg); font: 16px/1.5 system-ui, sans-serif; }
  main { max-width: 860px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { margin: 0 0 4px; font-size: 1.6rem; }
  h2 { margin: 28px 0 8px; font-size: 1.15rem; }
  a { color: var(--accent); }
  .muted { color: var(--muted); }
  pre, ol.pseudo { background: var(--panel); border: 1px solid var(--line); border-radius: 6px; padding: 12px; overflow: auto; font: 13px/1.5 ui-monospace, monospace; }
  pre { max-height: 420px; margin: 0; }
  ol.pseudo { padding-left: 40px; }
  ol.pseudo li { white-space: pre; }
  ol.pseudo li.now { background: var(--hot); }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .controls input[type=range] { flex: 1; min-width: 160px; }
  button { font: inherit; padding: 4px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--panel); color: var(--fg); cursor: pointer; }
  .note { min-height: 1.5em; font-weight: 600; }
  .notice { border: 1px solid #c58a00; background: var(--hot); border-radius: 6px; padding: 12px 16px; }
  code { font-family: ui-monospace, monospace; }
</style>
</head>
<body>
<main>
  <h1>${esc(algoName)}</h1>
  <p class="muted">${esc(problemName)}, on the "${esc(presetName)}" example. From <a href="${esc(pageUrl)}">Algorithm Finder</a>.</p>

  <div class="notice" id="notice">
    <p><strong>Nothing ran.</strong> Browsers won't load JavaScript modules from a page opened straight from disk.
    In this folder, run <code>npx serve</code> or <code>python3 -m http.server</code>, then open the address it prints.</p>
    <p>Or skip the browser: <code>node usage.js</code></p>
  </div>

  <div id="out" hidden>
    <h2>Answer</h2>
    <pre id="answer"></pre>

    <h2>Step by step</h2>
    <div class="controls">
      <button type="button" id="prev">Previous</button>
      <input type="range" id="slider" min="0" value="0" aria-label="Step">
      <button type="button" id="next">Next</button>
      <span id="count" class="muted"></span>
    </div>
    <p class="note" id="note"></p>
    <ol class="pseudo" id="pseudo"></ol>
    <pre id="vars"></pre>

    <h2>Input</h2>
    <p class="muted">Edit <code>input</code> in usage.js and reload to try your own.</p>
    <pre id="input"></pre>
  </div>
</main>
<script type="module">
  import { input, result } from './usage.js';
  import { pseudocode } from './${fileName}';

  ${FORMAT_JS.replace(/\n/g, '\n  ')}

  const $ = (id) => document.getElementById(id);
  $('notice').remove();
  $('out').hidden = false;
  const { trace, ...answer } = result;
  $('answer').textContent = format(answer);
  $('input').textContent = format(input);

  const steps = trace?.steps ?? [];
  const lines = pseudocode.map((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    $('pseudo').append(li);
    return li;
  });
  $('slider').max = Math.max(steps.length - 1, 0);

  function show(i) {
    const step = steps[i] ?? {};
    $('slider').value = i;
    $('count').textContent = steps.length ? \`Step \${i + 1} of \${steps.length}\` : 'No steps recorded';
    $('note').textContent = step.note ?? '';
    lines.forEach((li, n) => li.classList.toggle('now', n + 1 === step.line));
    $('vars').textContent = step.vars ? format(step.vars) : '';
    $('vars').hidden = !step.vars;
  }
  $('slider').addEventListener('input', () => show(Number($('slider').value)));
  $('prev').addEventListener('click', () => show(Math.max(Number($('slider').value) - 1, 0)));
  $('next').addEventListener('click', () => show(Math.min(Number($('slider').value) + 1, steps.length - 1)));
  show(0);
</script>
</body>
</html>
`;
}

function readme({ algoName, problemName, fileName, helperNames, kind, presetName, pageUrl, everyday }) {
  const it = everyday ? 'the code' : 'the algorithm';
  const helpers = helperNames.length ? `- ${helperNames.map((n) => `\`${n}\``).join(', ')}: helper${helperNames.length === 1 ? '' : 's'} ${it} imports.\n` : '';
  return `# ${algoName}

Problem: ${problemName}. From Algorithm Finder: ${pageUrl}

## What's in this folder

- \`${fileName}\`: ${everyday ? 'the code that uses the built-in. It is not an algorithm: it shows the built-in that the problem page recommends for everyday JavaScript' : 'the algorithm'}. Import \`solve\` from it.
${helpers}- \`usage.js\`: runs ${it} on the "${presetName}" example and prints the answer.
- \`index.html\`: the same run in a browser, with the answer and a step-by-step view of the pseudocode.
- \`package.json\`: tells Node.js that these files are ES modules.
- \`LICENSE\`: the MIT licence. Keep it with the code if you reuse it.

## Run it with Node.js

You need Node.js 18 or later. In this folder:

    node usage.js

## Watch it in a browser

Browsers refuse to load JavaScript modules from a page opened straight from disk, so serve the folder first. Run one of these in this folder:

    npx serve
    python3 -m http.server

Then open the address it prints (http://localhost:3000 for serve, http://localhost:8000 for Python) and you will see index.html.

## Try your own input

Edit \`input\` in usage.js, then run \`node usage.js\` again or reload the page. The input is ${INPUT_SHAPES[kind] ?? 'an object'}.

## Use it in your own code

Copy \`${fileName}\`${helperNames.length ? ' and its helpers' : ''} into one folder of your project, then:

    import { solve } from './${fileName}';
    const result = solve(${kind === 'graph' ? 'graph, graph.s, graph.t' : 'input'});

\`result.trace\` holds a snapshot of every step. You can ignore it if you only need the answer.
`;
}

/**
 * Every file of the download, as [{ name, text }] under one folder.
 * @param {object} o
 * @param {string} o.problemId
 * @param {string} o.problemName
 * @param {string} o.kind        the problem's input kind
 * @param {string} o.algoId
 * @param {string} o.algoName
 * @param {string} o.code        the algorithm file's text
 * @param {(path: string) => Promise<string|undefined>} o.load  reads a repository file
 * @param {{ preset: object, input: any }} o.example  from pickExample()
 * @param {string} o.pageUrl     the algorithm's page on the site
 * @param {boolean} [o.everyday] an Everyday JavaScript entry (a built-in), not an algorithm
 */
export async function exampleFiles({ problemId, problemName, kind, algoId, algoName, code, load, example, pageUrl, everyday = false }) {
  const folder = `${problemId}-${algoId}`;
  const fileName = `${algoId}.js`;
  const codePath = `src/problems/${problemId}/${fileName}`;

  // The algorithm's helpers, and theirs, flattened into one folder.
  const helpers = new Map();
  const queue = helperFiles(code, codePath);
  while (queue.length) {
    const f = queue.shift();
    if (helpers.has(f.path)) continue;
    const text = await load(f.path);
    if (text === undefined) throw new Error(`Can't read ${f.path}`);
    helpers.set(f.path, { name: f.name, text });
    queue.push(...helperFiles(text, f.path));
  }
  const names = new Map([[fileName, codePath]]);
  for (const [path, { name }] of helpers) {
    if (names.has(name) && names.get(name) !== path) throw new Error(`Two files are both called ${name}: ${names.get(name)} and ${path}`);
    names.set(name, path);
  }

  const info = { algoName, problemName, fileName, kind, presetName: example.preset.name, input: example.input, pageUrl, everyday, helperNames: [...helpers.values()].map((h) => h.name) };
  const files = [
    { name: 'README.md', text: readme(info) },
    { name: fileName, text: flattenImports(code) },
    ...[...helpers.values()].map((h) => ({ name: h.name, text: flattenImports(h.text) })),
    { name: 'usage.js', text: usageJs(info) },
    { name: 'index.html', text: indexHtml(info) },
    { name: 'package.json', text: JSON.stringify({ name: folder, private: true, type: 'module', license: 'MIT', scripts: { start: 'node usage.js' } }, null, 2) + '\n' },
    { name: 'LICENSE', text: MIT_TEXT + '\n' },
  ];
  return files.map((f) => ({ ...f, name: `${folder}/${f.name}` }));
}
