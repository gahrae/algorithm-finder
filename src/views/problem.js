// The problem page: the template every problem follows, in the same order,
// so readers learn where things are once.
import { h } from '../lib/dom.js';
import { Citations, para, renderInline, sourceLine } from '../lib/markup.js';
import { problems, familyOf, resolveTarget, sources } from '../content/index.js';
import { loadProblemContent, loadAlgorithmContent } from '../content/problem-content.js';
import { loadProblemModule } from '../lib/problems.js';
import { adapterFor } from '../playground/kinds/index.js';
import { createPlayground } from '../playground/playground.js';
import { loadStatuses } from '../lib/review.js';
import { loadSources, loadSource } from '../lib/source-text.js';
import { withLicence, helperFiles } from '../lib/licence.js';
import { reviewBadge, referenceList, section } from './components.js';
import { exampleTools } from './download.js';
import { resizableColumns } from '../lib/resizable-columns.js';

// Authoring links show on the local dev server only. The /author/ page itself
// works anywhere, but saving into the project needs the dev server.
const AUTHORING = import.meta.env.DEV;

const LINK_TYPES = {
  'special-case': 'Special case',
  'special-case-of': 'Special case of',
  'generalises-to': 'Generalises to',
  'reduces-from': 'Reduces to this',
  uses: 'Uses',
  'used-inside': 'Used inside',
  'confused-with': 'Often confused with',
  related: 'Related',
};

/** Loads the problem's algorithms, write-ups and code, then builds the page. */
export async function problemView(problemId, focusAlgo) {
  if (!problems[problemId]) return null;
  const [pm, problem, content] = await Promise.all([loadProblemModule(problemId), loadProblemContent(problemId), loadAlgorithmContent(problemId), loadStatuses()]);
  if (!pm || !problem) return null;
  const modules = pm.algorithms;
  const adapter = await adapterFor(pm);
  const code = await loadSources(modules.map((m) => `src/problems/${problemId}/${m.meta.id}.js`));
  const cites = new Citations();
  const family = familyOf(problem);
  const nameOf = (id) => content[id]?.name ?? id;
  // Everyday JavaScript entries (built-ins the page recommends) run in the
  // playground like algorithms, but get their own section and stay out of the
  // Compare table.
  const isEveryday = (m) => !!(m.meta.everyday || content[m.meta.id]?.everyday);
  const algoModules = modules.filter((m) => !isEveryday(m));
  const everydayModules = modules.filter(isEveryday);

  const playground = createPlayground({
    problem,
    algorithms: modules,
    adapter,
    initialAlgo: focusAlgo ? [focusAlgo, ...adapter.defaultAlgorithms.filter((a) => a !== focusAlgo)].slice(0, 2).join(',') : undefined,
  });

  const toPlayground = () => document.getElementById('playground')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // ---- 1. Header ----
  const header = h(
    'header.problem-head',
    h('p.crumbs', h('a', { href: '/browse/' }, 'Catalogue'), ' / ', family ? h('a', { href: `/browse/#${family.id}` }, family.name) : null),
    h('h1', problem.name),
    h('p.lead', problem.summary),
    h(
      'div.io',
      h('div', h('h3', 'Input'), h('p', problem.statement.input)),
      h('div.io-arrow', { 'aria-hidden': 'true' }, '→'),
      h('div', h('h3', 'Output'), h('p', problem.statement.output)),
    ),
    h('p.review-line', reviewBadge(`problem/${problemId}`)),
    h('p.small.muted', 'Main free source: ', h('span', { html: sourceLine(problem.primarySource) })),
  );
  cites.cite(problem.primarySource);

  // ---- 2. Recognise it ----
  const recognise = section(
    'recognise',
    'Is this your problem?',
    problem.intro.map((t) => para(t, cites)),
    h(
      'div.two-col',
      h('div', h('h3', 'Tell-tale signs'), h('ul', problem.cues.map((c) => para(c, cites, 'li')))),
      h('div', h('h3', 'People describe it as'), h('ul.phrasings', problem.phrasings.map((p) => h('li', `"${p}"`)))),
    ),
    h('p.small.muted', 'Also known as: ', problem.aka.join(', '), '.'),
  );

  // ---- 3. Guided selection ----
  const guide = guidedSelection(problem, cites, nameOf, (algoId) => {
    playground.select([algoId]);
    toPlayground();
  });

  // ---- 4. Playground ----
  const playgroundSection = section('try', 'Try it', h('p', 'Every algorithm on this page runs here, on the same input. Step through, change the input, and compare.'), playground.el);

  // ---- 5. Comparison table ----
  const compare = section(
    'compare',
    'Compare the algorithms',
    compareTable(
      h(
        'tbody',
        algoModules.map((m) => {
          const a = content[m.meta.id];
          if (!a) return null;
          return h(
            'tr',
            h('td', h('a', { href: `/problem/${problemId}/${a.id}/` }, a.name)),
            h('td', a.complexity.time),
            h('td', a.complexity.space),
            h('td', a.exact ? 'Exact' : 'Approximate'),
            h('td', { html: renderInline(a.guarantee, cites) }),
            h('td', a.ease),
            h('td', a.chooseWhen),
          );
        }),
      ),
    ),
    h('p.small.muted.table-hint', 'Drag the edge of a column heading to widen it; double-click the edge to reset.'),
  );

  // ---- 6. Start here ----
  const startHere = section(
    'start-here',
    'Start here',
    h(
      'ul.recs',
      problem.recommendations.map((r) =>
        h(
          'li',
          h('strong', r.when, ': '),
          r.use ? [h('a', { href: `/problem/${problemId}/${r.use}/` }, nameOf(r.use)), '. '] : r.try ? null : 'a dedicated library. ',
          h('span', { html: renderInline(r.why, cites) }),
          r.try ? [' ', h('a.try-link', { href: `/problem/${problemId}/${r.try}/`, title: 'Opens it under Everyday JavaScript, where you can run it in the playground' }, `Try ${nameOf(r.try)}`)] : null,
        ),
      ),
    ),
  );

  // ---- 7. Algorithms ----
  const toggleAll = h('button.btn.btn-small', {
    type: 'button',
    onclick: () => {
      const all = [...algoSections.querySelectorAll('details.algo')];
      const open = !all.every((d) => d.open);
      all.forEach((d) => (d.open = open));
      toggleAll.textContent = open ? 'Collapse all' : 'Expand all';
    },
  }, 'Expand all');
  const algoSections = section(
    'algorithms',
    'The algorithms',
    h('p.algo-intro', 'Click an algorithm to read about it. ', toggleAll),
    AUTHORING ? h('p.author-links', h('a', { href: `/author/?problem=${problemId}` }, '+ Add an algorithm'), h('a', { href: `/author/?problem=${problemId}&everyday=1` }, '+ Add an Everyday JavaScript entry')) : null,
    algoModules.map((m) => algorithmSection(problemId, m, content[m.meta.id], cites, playground, toPlayground, content, m.meta.id === focusAlgo, code, { pm, problem })),
  );

  // ---- 7b. Everyday JavaScript ----
  const everyday = everydayModules.length
    ? section(
        'everyday',
        'Everyday JavaScript',
        h('p.everyday-intro', h('strong', 'These are not algorithms. '), 'They are what "Start here" recommends for everyday code: features built into JavaScript, so there is nothing to write yourself. Each one runs in the playground on the same input as the algorithms above, so you can try it and compare the answers.'),
        everydayModules.map((m) => everydaySection(problemId, m, content[m.meta.id], cites, playground, toPlayground, m.meta.id === focusAlgo, code, { pm, problem })),
      )
    : null;

  // ---- 8. Worked example ----
  const example = problem.workedExample
    ? section('example', `Worked example: ${problem.workedExample.title}`, h('ol.worked', problem.workedExample.steps.map((s) => para(s, cites, 'li'))))
    : null;

  // ---- 9. Related problems ----
  const related = section(
    'related',
    'Related problems',
    h(
      'ul.related',
      problem.related.map((r) => {
        const t = resolveTarget(r.target, { problem: problemId, content });
        const link = t.href ? h('a', { href: t.href, target: t.external ? '_blank' : null, rel: t.external ? 'noopener' : null }, t.name) : h('span', t.name);
        return h(
          'li',
          h('span.link-type', LINK_TYPES[r.type] ?? r.type),
          link,
          t.kind === 'catalogue' ? h('span.tag', 'not built yet') : null,
          t.kind === 'unknown' ? h('span.tag', 'not built yet') : null,
          h('span.muted', { html: ' ' + renderInline(r.note, cites) }),
        );
      }),
    ),
  );

  // ---- 10. Libraries ----
  const libs = section(
    'libraries',
    'Use a library',
    h('p', 'The code on this page is for learning. For production work, start with a maintained implementation.'),
    h(
      'ul.libs',
      problem.libraries.map((l) => {
        const src = sources[l.source];
        cites.cite(l.source);
        return h('li', h('a', { href: src.url, target: '_blank', rel: 'noopener' }, l.name), h('span.tag', l.lang), ' ', h('span', { html: renderInline(l.note, cites) }));
      }),
    ),
  );

  // ---- 11. Learn more + references ----
  const learn = section(
    'learn-more',
    'Learn more',
    h(
      'ul.learn',
      problem.learnMore.map((l) => {
        cites.cite(l.source);
        return h('li', { html: sourceLine(l.source) + (l.locator ? ` <span class="muted">(${l.locator})</span>` : '') });
      }),
    ),
  );

  // References must be rendered last, after every citation was collected.
  const refs = section('references', 'References', h('p.small.muted', 'Numbered in order of first use on this page. Free sources are listed as the main reference wherever one exists.'), referenceList(cites));

  const toc = h(
    'nav.toc',
    { 'aria-label': 'On this page' },
    [
      ['recognise', 'Is this your problem?'],
      ['choose', 'Choose an algorithm'],
      ['try', 'Try it'],
      ['compare', 'Compare'],
      ['algorithms', 'Algorithms'],
      everyday ? ['everyday', 'Everyday JavaScript'] : null,
      ['example', 'Worked example'],
      ['related', 'Related'],
      ['libraries', 'Libraries'],
      ['references', 'References'],
    ]
      .filter(Boolean)
      .map(([id, t]) => h('a', { href: `#${id}`, 'data-scroll': id }, t)),
  );

  const page = h('div.problem-page', header, toc, recognise, guide, playgroundSection, compare, startHere, algoSections, everyday, example, related, libs, learn, refs);

  // Preset buttons inside content load the playground.
  page.addEventListener('click', (evt) => {
    const btn = evt.target.closest('[data-preset]');
    if (!btn) return;
    // Show the algorithm the claim is about, plus any algorithm the claim
    // explicitly compares it with. Links outside an algorithm section name
    // their algorithms directly.
    const algoSection = btn.closest('[data-algo]');
    const compare = btn.dataset.compare ? btn.dataset.compare.split(',') : [];
    const ids = algoSection ? [algoSection.dataset.algo, ...compare] : compare.length ? compare : undefined;
    playground.loadPreset(btn.dataset.preset, ids);
    toPlayground();
  });

  return {
    el: page,
    title: focusAlgo && content[focusAlgo] ? `${content[focusAlgo].name} · ${problem.name}` : problem.name,
    afterMount() {
      const el = focusAlgo && document.getElementById(`algo-${focusAlgo}`);
      if (el) {
        el.open = true;
        el.scrollIntoView({ block: 'start' });
      } else window.scrollTo(0, 0);
    },
    destroy: playground.destroy,
  };
}

function guidedSelection(problem, cites, nameOf, onUse) {
  const answers = {};
  const out = h('div.guide-result', { 'aria-live': 'polite' });
  const form = h(
    'form.guide',
    { onsubmit: (e) => e.preventDefault() },
    problem.guide.questions.map((q) =>
      h(
        'fieldset',
        h('legend', q.text),
        q.help ? h('p.small.muted', q.help) : null,
        h(
          'div.options',
          q.options.map((o) =>
            h(
              'label.chip',
              h('input', {
                type: 'radio',
                name: `q-${q.id}`,
                value: o.value,
                // Clicking the chosen option again clears it. Radios can't do that
                // on their own, so the answer state lives here, not in the inputs.
                onclick: (e) => {
                  if (answers[q.id] === o.value) {
                    e.target.checked = false;
                    delete answers[q.id];
                  } else {
                    answers[q.id] = o.value;
                  }
                  update();
                },
              }),
              o.label,
            ),
          ),
        ),
      ),
    ),
  );

  const clearBtn = h(
    'button.btn.btn-link',
    {
      type: 'button',
      onclick: () => {
        for (const k of Object.keys(answers)) delete answers[k];
        form.querySelectorAll('input[type=radio]').forEach((r) => (r.checked = false));
        update();
      },
    },
    'Clear answers',
  );

  function update() {
    clearBtn.hidden = !Object.keys(answers).length;
    const rule = problem.guide.rules.find((r) => Object.entries(r.if).every(([k, v]) => answers[k] === v));
    if (!rule || !Object.keys(answers).length) {
      out.replaceChildren(h('p.muted', 'Answer any of the questions to get a recommendation.'));
      return;
    }
    out.replaceChildren(
      h(
        'div.rec-card',
        h('p.rec-title', rule.use ? ['Use ', h('strong', nameOf(rule.use))] : h('strong', rule.heading ?? 'Look beyond this page')),
        h('p', { html: renderInline(rule.reason, cites) }),
        rule.use ? h('button.btn.btn-primary', { type: 'button', onclick: () => onUse(rule.use) }, `Run ${nameOf(rule.use)} in the playground`) : null,
      ),
    );
  }
  // Pre-cite every source the rules can use, so numbering is stable.
  for (const r of problem.guide.rules) renderInline(r.reason, cites);
  update();
  return section(
    'choose',
    'Choose an algorithm',
    h('p', 'A few questions narrow it down. Skip any you are unsure of, and click a chosen answer again to clear it.'),
    h('div.guide-wrap', h('div', form, clearBtn), out),
  );
}

// Starting widths (percent) of the Compare table's columns: Algorithm, Time,
// Memory, Answer, Guarantee, Ease, Choose it when. Readers can drag them.
const COMPARE_WIDTHS = [15, 17, 9, 10, 21, 10, 18];

function compareTable(tbody) {
  const table = h('table.data.compare', h('thead', h('tr', ['Algorithm', 'Time', 'Memory', 'Answer', 'Guarantee', 'Ease', 'Choose it when'].map((t) => h('th', t)))), tbody);
  resizableColumns(table, COMPARE_WIDTHS, 'af-compare-widths');
  return h('div.table-wrap', table);
}

function showMeTitle(c, content) {
  const names = c.compare?.map((id) => content[id]?.name ?? id);
  return `Loads this example into the playground${names?.length ? `, next to ${names.join(' and ')}` : ''}`;
}

function algorithmSection(problemId, module, a, cites, playground, toPlayground, content, open, sourceFiles, { pm, problem }) {
  if (!a) return null;
  const id = a.id;
  const codePath = `src/problems/${problemId}/${id}.js`;
  const code = sourceFiles[codePath] ?? '';
  const claim = (c) => h('li', h('span', { html: renderInline(c.text, cites) }), c.preset ? h('button.preset-link', { type: 'button', 'data-preset': c.preset, 'data-compare': c.compare?.join(','), title: showMeTitle(c, content) }, 'Show me') : null);
  cites.cite(a.primarySource);

  // Collapsed by default: the summary line shows the name, cost and one-
  // sentence description; opening it shows the full write-up.
  return h(
    'details.algo#algo-' + id,
    { 'data-algo': id, open },
    h(
      'summary.algo-head',
      h('span.algo-title', h('h3', a.name), reviewBadge(`algorithm/${problemId}/${id}`), h('span.algo-facts', `${a.complexity.time} · ${a.exact ? 'exact' : 'approximate'}`)),
      h('span.algo-summary', { html: renderInline(a.summary, cites) }),
    ),
    h(
      'div.algo-body',
    AUTHORING
      ? h(
          'p.author-links',
          h('a', { href: `/author/?problem=${problemId}&edit=${id}` }, 'Edit'),
          h('a', { href: `/author/?problem=${problemId}&from=${id}` }, 'Draft a new algorithm from this'),
        )
      : null,
    h('p.small.muted', 'Main source: ', h('span', { html: sourceLine(a.primarySource) })),
    h('div.layer', a.intuition.map((t) => para(t, cites))),
    h(
      'div.facts',
      h('div', h('span.fact-label', 'Time'), h('span.fact', a.complexity.time)),
      h('div', h('span.fact-label', 'Memory'), h('span.fact', a.complexity.space)),
      h('div', h('span.fact-label', 'Answer'), h('span.fact', a.exact ? 'Exact' : 'Approximate')),
      a.weights ? h('div', h('span.fact-label', 'Weights'), h('span.fact', a.weights)) : null,
    ),
    para(`**Why that running time.** ${a.complexity.reasoning}`, cites),
    para(`**Guarantee.** ${a.guarantee}`, cites),
    h('div.two-col', h('div', h('h4', 'Works well'), h('ul.claims', a.worksWell.map(claim))), h('div', h('h4', 'Falls short'), h('ul.claims', a.fallsShort.map(claim)))),
    h(
      'div.btn-row',
      h(
        'button.btn',
        {
          type: 'button',
          onclick: () => {
            playground.select([id]);
            toPlayground();
          },
        },
        'Run it in the playground',
      ),
    ),
    h('details', h('summary', 'Pseudocode'), h('ol.pseudo.pseudo-static', module.pseudocode.map((l) => h('li', h('code', l))))),
    h('details', h('summary', 'Why it works (or fails)'), para(a.correctness, cites), a.variantNote ? para(a.variantNote, cites) : null),
    sourcePanel(code, codePath, exampleTools({ pm, problem: { ...problem, id: problemId }, algo: module, name: () => a.name, code: () => code, preferred: () => a.example })),
    h('details', h('summary', 'History and further reading'), para(a.history, cites), h('ul', a.learnMore.map((l) => h('li', { html: sourceLine(l.source) + (l.locator ? ` <span class="muted">(${l.locator})</span>` : '') })))),
    ),
  );
}

/** An Everyday JavaScript entry: a built-in, with a short write-up and its code. No claims or analysis. */
function everydaySection(problemId, module, a, cites, playground, toPlayground, open, sourceFiles, { pm, problem }) {
  if (!a) return null;
  const id = a.id;
  const codePath = `src/problems/${problemId}/${id}.js`;
  const code = sourceFiles[codePath] ?? '';
  cites.cite(a.primarySource);
  return h(
    'details.algo.everyday#algo-' + id,
    { 'data-algo': id, open },
    h(
      'summary.algo-head',
      h('span.algo-title', h('h3', a.name), reviewBadge(`algorithm/${problemId}/${id}`), h('span.algo-facts', 'Built-in: ', h('code', a.builtin))),
      h('span.algo-summary', { html: renderInline(a.summary, cites) }),
    ),
    h(
      'div.algo-body',
      AUTHORING ? h('p.author-links', h('a', { href: `/author/?problem=${problemId}&edit=${id}` }, 'Edit')) : null,
      h('p.small.muted', 'Main source: ', h('span', { html: sourceLine(a.primarySource) })),
      a.notes?.length ? h('ul.everyday-notes', a.notes.map((n) => para(n, cites, 'li'))) : null,
      h(
        'div.btn-row',
        h(
          'button.btn',
          {
            type: 'button',
            onclick: () => {
              playground.select([id]);
              toPlayground();
            },
          },
          'Run it in the playground',
        ),
      ),
      sourcePanel(code, codePath, exampleTools({ pm, problem: { ...problem, id: problemId }, algo: module, name: () => a.name, code: () => code, preferred: () => a.example })),
    ),
  );
}

/** The "JavaScript source" panel: download, copy buttons, the code and its usage example. */
function sourcePanel(code, codePath, example) {
  const usage = h('code');
  const panel = h(
    'details',
    h('summary', 'JavaScript source'),
    h(
      'p.small',
      h('strong', 'Free to use (MIT licence). '),
      'You can use this code in your own projects, including commercial ones. ',
      h('em', 'Copy with licence'),
      ' puts the licence text at the top of what you copy; keep it there. ',
      h('a', { href: '/licence/' }, 'How to use this code'),
      '.',
    ),
    h(
      'p.small',
      h('em', 'Download all'),
      ' gives you a folder that runs as it is: the code and its helpers, ',
      h('code', 'usage.js'),
      ' (shown below), ',
      h('code', 'index.html'),
      ' for watching it step by step in a browser, and a README. In that folder, run ',
      h('code', 'node usage.js'),
      '.',
    ),
    codeTools(code, codePath, example),
    h('pre.source', h('code', code)),
    h('h4', 'Example: usage.js'),
    h('p.small.muted', 'Runs it on one of the example inputs above and prints the answer. It is included in the download.'),
    h('pre.source', usage),
  );
  let filled = false;
  panel.addEventListener('toggle', () => {
    if (panel.open && !filled) {
      filled = true;
      usage.textContent = 'Loading...';
      example.showUsage(usage);
    }
  });
  return panel;
}

/** Copy buttons for a file and every helper file it needs, directly or not. */
function codeTools(code, codePath, example) {
  const copyBtn = (label, getText) => {
    const btn = h('button.btn', { type: 'button' }, label);
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(withLicence(await getText()));
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Copy failed: select the text instead';
      }
      setTimeout(() => (btn.textContent = label), 2000);
    });
    return btn;
  };
  const helpersEl = h('span.helpers.small.muted');
  (async () => {
    const seen = new Map();
    const queue = helperFiles(code, codePath);
    while (queue.length) {
      const f = queue.shift();
      if (seen.has(f.path)) continue;
      const text = await loadSource(f.path);
      if (text === undefined) continue;
      seen.set(f.path, { ...f, text });
      queue.push(...helperFiles(text, f.path));
    }
    if (seen.size) helpersEl.replaceChildren('It also needs: ', ...[...seen.values()].map((f) => copyBtn(`Copy ${f.name}`, () => f.text)));
  })();
  return h('div.code-tools', example.button, h('span.small.muted', 'or'), copyBtn('Copy with licence', () => code), helpersEl, example.status);
}
