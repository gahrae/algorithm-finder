// "Draft an algorithm": a form for adding or editing an algorithm without
// hand-editing JSON or registry files. It checks the draft as you type, runs
// the code against the presets, previews it in the real playground, and then
// saves it into the project (dev server) or downloads it for
// `npm run add-algorithm`.
import { h } from '../lib/dom.js';
import { url } from '../lib/router.js';
import { problems, sources } from '../content/index.js';
import { loadAlgorithmContent, loadProblemContent } from '../content/problem-content.js';
import { loadProblemModule } from '../lib/problems.js';
import { adapterFor } from '../playground/kinds/index.js';
import { createPlayground } from '../playground/playground.js';
import { loadSources } from '../lib/source-text.js';
import { loadDraft, prepareSandbox } from '../authoring/sandbox.js';
import { runChecks } from '../authoring/checks.js';
import { validateDraft } from '../authoring/validate.js';
import { genericTemplate, genericNotes, everydayTemplate, blankContent, slugify, syncMeta, EVERYDAY_FIELDS } from '../authoring/templates.js';
import { exampleTools } from './download.js';

const FORMAT = 'algorithm-finder-draft/1';
const DEV = import.meta.env.DEV;

const clone = (x) => JSON.parse(JSON.stringify(x));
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
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked: the draft lasts until the tab closes */
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

/** The "Start here" item an Everyday JavaScript entry is linked from: the one already pointing at it, else the first JavaScript advice with no link. */
function startHereFor(recs, id) {
  const linked = recs.findIndex((r) => r.try === id);
  if (linked >= 0) return linked;
  const free = recs.findIndex((r) => !r.use && !r.try && /javascript/i.test(r.when));
  return free >= 0 ? free : '';
}

function initialDraft(problem, from, edit, existing, codeOf, templates, everyday, recs) {
  const hasWeights = Object.values(existing).some((a) => 'weights' in a);
  let draft;
  if (edit && existing[edit]) {
    draft = { problem, mode: 'replace', author: 'human', idTouched: true, code: codeOf(edit), content: clone(existing[edit]), newSources: [] };
  } else if (from && existing[from]) {
    const content = clone(existing[from]);
    content.id = `${from}-variant`;
    content.name = `${content.name} (variant)`;
    draft = { problem, mode: 'new', author: 'human', idTouched: false, code: syncMeta(codeOf(from), content), content, newSources: [] };
  } else {
    draft = { problem, mode: 'new', author: 'human', idTouched: false, code: everyday ? templates.everyday : templates.algorithm, content: blankContent(problem, { weights: hasWeights, everyday }), newSources: [] };
  }
  if (draft.content.everyday) draft.startHere = startHereFor(recs, draft.content.id);
  return draft;
}

/** Give a draft every field the form uses, whichever kind it is; bundle() drops the ones its kind doesn't keep. */
function fillShape(c, weights) {
  const blank = blankContent(c.problem, { weights });
  for (const [k, v] of Object.entries(blank)) if (!(k in c) && !['id', 'name'].includes(k)) c[k] = clone(v);
  for (const [k, v] of Object.entries(blank.complexity)) c.complexity[k] ??= v;
  if (!c.notes.length) c.notes.push('');
  if (!c.intuition.length) c.intuition.push('');
}

export async function authorView(params) {
  const problem = params.get('problem') ?? 'tsp';
  const pm = problems[problem] ? await loadProblemModule(problem) : null;
  if (!pm) return null;
  const algos = pm.algorithms;
  const [existingContent, adapter, problemContent] = await Promise.all([loadAlgorithmContent(problem), adapterFor(pm), loadProblemContent(problem), prepareSandbox(problem)]);
  const recs = problemContent?.recommendations ?? [];
  const codeFiles = await loadSources(algos.map((m) => `src/problems/${problem}/${m.meta.id}.js`));
  const codeOf = (id) => codeFiles[`src/problems/${problem}/${id}.js`];
  const template = pm.codeTemplate ?? genericTemplate(pm);
  const templates = { algorithm: template, everyday: everydayTemplate(pm) };
  const notes = pm.codeNotes ?? genericNotes(pm);
  const from = params.get('from');
  const edit = params.get('edit');
  const everydayParam = params.get('everyday') === '1';
  const key = `af-draft:${problem}:${edit ? `edit-${edit}` : from ? `from-${from}` : everydayParam ? 'new-everyday' : 'new'}`;
  const restored = store.get(key);
  const draft = restored ?? initialDraft(problem, from, edit, existingContent, codeOf, templates, everydayParam, recs);
  const c = draft.content;
  fillShape(c, Object.values(existingContent).some((a) => 'weights' in a));
  const isEveryday = () => !!c.everyday;
  const presets = pm.presets;
  const others = () => algos.filter((m) => m.meta.id !== c.id);

  let module = null;
  let loadError = null;
  let lastFocused = null;
  let preview = null;

  // ---- change plumbing ----
  let saveTimer;
  let validateTimer;
  let loadTimer;
  const changed = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set(key, draft), 300);
    clearTimeout(validateTimer);
    validateTimer = setTimeout(renderIssues, 200);
  };
  const codeChanged = () => {
    changed();
    clearTimeout(loadTimer);
    loadTimer = setTimeout(loadCode, 500);
  };
  function loadCode() {
    try {
      module = loadDraft(draft.code, problem);
      loadError = null;
      codeStatus.replaceChildren(h('span.ok', `Code loads. meta.id "${module.meta.id}", ${module.pseudocode.length} pseudocode lines.`));
    } catch (e) {
      module = null;
      loadError = e.message;
      codeStatus.replaceChildren(h('span.warn', e.message));
    }
    renderIssues();
  }

  // ---- small form helpers ----
  const track = (el) => {
    el.addEventListener('focus', () => (lastFocused = el));
    return el;
  };
  const textInput = (get, set, attrs = {}) => {
    const el = track(h('input', { type: 'text', value: get() ?? '', ...attrs }));
    el.addEventListener('input', () => {
      set(el.value);
      changed();
    });
    return el;
  };
  const textArea = (get, set, rows = 3, attrs = {}) => {
    const el = track(h('textarea', { rows, ...attrs }));
    el.value = get() ?? '';
    el.addEventListener('input', () => {
      set(el.value);
      changed();
    });
    return el;
  };
  const field = (fieldKey, label, help, control) => h('div.field', { 'data-field': fieldKey }, h('label', h('span.field-label', label), control), help ? h('p.field-help', help) : null);

  // ---- 1. Basics ----
  const idInput = textInput(
    () => c.id,
    (v) => {
      draft.idTouched = true;
      c.id = v.trim();
      draft.code = syncMeta(draft.code, { id: c.id });
      codeArea.value = draft.code;
      codeChanged();
    },
    { readonly: draft.mode === 'replace', spellcheck: false },
  );
  const nameInput = textInput(
    () => c.name,
    (v) => {
      c.name = v;
      if (!draft.idTouched && draft.mode === 'new') {
        c.id = slugify(v);
        idInput.value = c.id;
      }
      draft.code = syncMeta(draft.code, { id: c.id, name: v });
      codeArea.value = draft.code;
      codeChanged();
    },
  );
  const authorSelect = h(
    'select',
    {
      onchange: () => {
        draft.author = authorSelect.value;
        changed();
      },
    },
    h('option', { value: 'human', selected: draft.author !== 'ai' }, 'A person'),
    h('option', { value: 'ai', selected: draft.author === 'ai' }, 'AI-assisted'),
  );
  const easeInput = textInput(() => c.ease, (v) => (c.ease = v), { list: 'ease-options' });
  const kindSelect = h(
    'select',
    { onchange: () => setKind(kindSelect.value === 'everyday') },
    h('option', { value: 'algorithm', selected: !isEveryday() }, 'An algorithm'),
    h('option', { value: 'everyday', selected: isEveryday() }, 'Everyday JavaScript: a built-in, not an algorithm'),
  );
  const startHereSelect = h(
    'select',
    {
      onchange: () => {
        draft.startHere = startHereSelect.value === '' ? '' : Number(startHereSelect.value);
        changed();
      },
    },
    h('option', { value: '' }, 'Not linked'),
    recs.map((r, i) => h('option', { value: i, selected: draft.startHere === i, disabled: !!r.try && r.try !== c.id }, `${r.when}${r.try && r.try !== c.id ? ` (links to ${r.try})` : ''}`)),
  );
  const algoBasics = h(
    'div',
    field('chooseWhen', 'Choose it when', 'Short. Shown in the comparison table, e.g. "You need a tour now".', textInput(() => c.chooseWhen, (v) => (c.chooseWhen = v))),
    field('ease', 'Ease', 'How hard to implement.', easeInput),
  );
  const everydayBasics = h(
    'div',
    field('builtin', 'Built-in', 'What it uses, as readers will see it in code, e.g. "Map" or "Array.prototype.sort".', textInput(() => c.builtin, (v) => (c.builtin = v), { spellcheck: false })),
    field('startHere', 'Linked from "Start here"', 'The advice it lets readers try. Saving adds a "Try it" link to that item on the problem page.', startHereSelect),
  );

  const basics = h(
    'section.block.author-section#a-basics',
    h('h2', 'Basics'),
    field('kind', 'Kind', 'Everyday JavaScript entries show a built-in that "Start here" recommends. They run in the playground, but get their own section on the page with a short write-up and no claims.', kindSelect),
    field('name', 'Name', 'As readers will see it, e.g. "Greedy edge matching" or "Built-in Map".', nameInput),
    field('id', 'Id', draft.mode === 'replace' ? 'Fixed when editing.' : 'Used in links and file names. Filled in from the name; change it if you like.', idInput),
    field('summary', 'Summary', 'One or two plain sentences: what it does.', textArea(() => c.summary, (v) => (c.summary = v), 2)),
    algoBasics,
    everydayBasics,
    field('author', 'Written by', 'Either way it starts as "not yet reviewed".', authorSelect),
    h('datalist#ease-options', ['Very easy', 'Easy', 'Moderate', 'Hard'].map((v) => h('option', { value: v }))),
  );

  // ---- 2. Code ----
  const codeArea = track(h('textarea.code-editor', { rows: 24, spellcheck: false, wrap: 'off', 'aria-label': 'Algorithm code' }));
  codeArea.value = draft.code;
  codeArea.addEventListener('input', () => {
    draft.code = codeArea.value;
    codeChanged();
  });
  codeArea.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    codeArea.setRangeText('  ', codeArea.selectionStart, codeArea.selectionEnd, 'end');
    draft.code = codeArea.value;
    codeChanged();
  });
  const codeStatus = h('p.code-status.small');
  const copyFrom = h(
    'select',
    {
      'aria-label': 'Replace the code with',
      onchange: () => {
        const v = copyFrom.value;
        copyFrom.value = '';
        if (!v) return;
        const text = v === '__template' ? template : v === '__everyday' ? templates.everyday : codeOf(v);
        draft.code = syncMeta(text, { id: c.id, name: c.name, everyday: isEveryday() });
        codeArea.value = draft.code;
        codeChanged();
      },
    },
    h('option', { value: '' }, 'Replace code with...'),
    h('option', { value: '__template' }, 'The blank template'),
    h('option', { value: '__everyday' }, 'The blank Everyday JavaScript template'),
    algos.map((m) => h('option', { value: m.meta.id }, `A copy of ${m.meta.name}`)),
  );
  const codeSection = h(
    'section.block.author-section#a-code',
    h('h2', 'Code and pseudocode'),
    h('p', 'Write JavaScript that runs in the page. The pseudocode is the ', h('code', 'pseudocode'), ' list in the code; each trace step points at one of its lines, and the playground highlights it.'),
    h(
      'details.code-notes',
      h('summary', 'What the code must provide'),
      h('p', h('code', 'export const meta'), ' with ', h('code', 'id'), ' and ', h('code', 'name'), ' (kept in step with the form), ', h('code', 'export const pseudocode'), ', and ', h('code', `export function ${notes.signature}`), '.'),
      h('div.two-col', h('div', h('h4', 'solve() returns'), h('ul', notes.returns.map((x) => h('li', x)))), h('div', h('h4', 'A trace step can contain'), h('ul', notes.step.map((x) => h('li', x))))),
      h('h4', 'Helpers you can import'),
      h('ul', notes.helpers.map((x) => h('li', h('code', x)))),
      h('p.small.muted', 'Everything on this site is MIT licensed; keep the two-line header at the top of the code.'),
    ),
    h('p.small.everyday-only', 'For a built-in: call it the way readers would in their own code, return the same answer fields as the algorithms, and keep ', h('code', 'everyday: true'), ' in ', h('code', 'meta'), '. A step or two of trace is enough; the pseudocode can be the calls themselves.'),
    h('div.tools', copyFrom),
    h('div', { 'data-field': 'code' }, codeArea),
    codeStatus,
  );

  // ---- 3. Explanation ----
  const intuitionList = h('div.list');
  const renderIntuition = () =>
    intuitionList.replaceChildren(
      ...c.intuition.map((_, i) =>
        h(
          'div.list-row',
          textArea(() => c.intuition[i], (v) => (c.intuition[i] = v), 3, { 'aria-label': `Paragraph ${i + 1}` }),
          c.intuition.length > 1
            ? h(
                'button.btn.btn-small',
                {
                  type: 'button',
                  onclick: () => {
                    c.intuition.splice(i, 1);
                    renderIntuition();
                    changed();
                  },
                },
                'Remove',
              )
            : null,
        ),
      ),
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            c.intuition.push('');
            renderIntuition();
            changed();
          },
        },
        'Add paragraph',
      ),
    );
  renderIntuition();

  const explanation = h(
    'section.block.author-section#a-explain',
    h('h2', 'Explanation'),
    field('intuition', 'How it works', 'Plain words first. One idea per paragraph. Cite facts with [@source-id].', intuitionList),
    h('div.field-row', field('complexity.time', 'Time', 'e.g. O(n²)', textInput(() => c.complexity.time, (v) => (c.complexity.time = v))), field('complexity.space', 'Memory', 'e.g. O(n)', textInput(() => c.complexity.space, (v) => (c.complexity.space = v)))),
    field('complexity.reasoning', 'Why that running time', 'The reasoning, not just the bound.', textArea(() => c.complexity.reasoning, (v) => (c.complexity.reasoning = v), 3)),
    field('guarantee', 'Guarantee', 'Exact? Within a factor of the best? Observed quality? Cite it.', textArea(() => c.guarantee, (v) => (c.guarantee = v), 2)),
    'weights' in c ? field('weights', 'Weights', 'e.g. "non-negative only" or "any, including negative".', textInput(() => c.weights, (v) => (c.weights = v))) : null,
    field('correctness', 'Why it works (or fails)', 'A proof sketch or a counterexample.', textArea(() => c.correctness, (v) => (c.correctness = v), 4)),
    field('history', 'History', 'Who invented it and when, with a citation.', textArea(() => c.history, (v) => (c.history = v), 2)),
    field('variantNote', 'Note on variants (optional)', 'Anything about other versions readers may meet.', textArea(() => c.variantNote, (v) => (c.variantNote = v || undefined), 2)),
  );

  // ---- 3b. Notes (Everyday JavaScript) ----
  const notesList = h('div.list');
  const renderNotes = () =>
    notesList.replaceChildren(
      ...c.notes.map((_, i) =>
        h(
          'div.list-row',
          textArea(() => c.notes[i], (v) => (c.notes[i] = v), 2, { 'aria-label': `Note ${i + 1}` }),
          c.notes.length > 1
            ? h(
                'button.btn.btn-small',
                {
                  type: 'button',
                  onclick: () => {
                    c.notes.splice(i, 1);
                    renderNotes();
                    changed();
                  },
                },
                'Remove',
              )
            : null,
        ),
      ),
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            c.notes.push('');
            renderNotes();
            changed();
          },
        },
        'Add note',
      ),
    );
  renderNotes();
  const notesSection = h(
    'section.block.author-section#a-notes',
    h('h2', 'Notes'),
    h('p', 'No analysis or claims: this is a recommendation, not an algorithm. Say what readers should know when they use it, such as surprises and limits, with a citation for each fact.'),
    field('notes', 'Notes', 'One point per note, shown as a list. Cite facts with [@source-id].', notesList),
  );

  // ---- 4. Claims ----
  const claimsBox = h('div');
  const claimList = (listKey, title, help) => {
    const list = c[listKey];
    return h(
      'div.claims-edit',
      h('h3', title),
      h('p.field-help', help),
      list.map((cl, i) =>
        h(
          'div.claim-row',
          textArea(() => cl.text, (v) => (cl.text = v), 2, { 'aria-label': `${title} ${i + 1}` }),
          h(
            'div.claim-opts',
            h(
              'label.inline',
              'Example input ',
              h(
                'select',
                {
                  onchange: (e) => {
                    cl.preset = e.target.value || undefined;
                    changed();
                  },
                },
                h('option', { value: '' }, 'none'),
                presets.map((p) => h('option', { value: p.id, selected: cl.preset === p.id }, p.name)),
              ),
            ),
            h(
              'span.inline.small',
              'Show next to: ',
              others().map((m) =>
                h(
                  'label.chip',
                  h('input', {
                    type: 'checkbox',
                    checked: cl.compare?.includes(m.meta.id),
                    onchange: (e) => {
                      const set = new Set(cl.compare ?? []);
                      e.target.checked ? set.add(m.meta.id) : set.delete(m.meta.id);
                      cl.compare = set.size ? [...set] : undefined;
                      changed();
                    },
                  }),
                  m.meta.name,
                ),
              ),
            ),
            h(
              'button.btn.btn-small',
              {
                type: 'button',
                onclick: () => {
                  list.splice(i, 1);
                  renderClaims();
                  changed();
                },
              },
              'Remove',
            ),
          ),
        ),
      ),
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            list.push({ text: '' });
            renderClaims();
            changed();
          },
        },
        'Add claim',
      ),
    );
  };
  const renderClaims = () =>
    claimsBox.replaceChildren(
      claimList('worksWell', 'Works well', 'Where it shines. Pick an example input that shows it; "Show me" will load it.'),
      claimList('fallsShort', 'Falls short', 'Where it struggles or fails, with an input that shows it.'),
    );
  renderClaims();
  const claims = h(
    'section.block.author-section#a-claims',
    { 'data-field': 'claims' },
    h('h2', 'Works well and falls short'),
    h('p', 'Tick "Show next to" only when the claim is a comparison, like "2-opt fixes what nearest neighbour gets wrong". Otherwise "Show me" shows this algorithm alone.'),
    claimsBox,
  );

  // ---- 5. Sources ----
  const allSourceIds = () => [...Object.keys(sources), ...draft.newSources.map((s) => s.id).filter(Boolean)];
  const sourceInfo = (id) => sources[id] ?? draft.newSources.find((s) => s.id === id);
  const primarySelect = h('select', {
    onchange: () => {
      c.primarySource = primarySelect.value;
      changed();
    },
  });
  const renderPrimary = () =>
    primarySelect.replaceChildren(
      h('option', { value: '' }, 'Choose...'),
      ...allSourceIds().map((id) => {
        const s = sourceInfo(id);
        return h('option', { value: id, selected: c.primarySource === id, disabled: !s?.free }, `${s?.free ? '' : '(not free) '}${s?.authors ?? ''}: ${s?.title ?? id}`);
      }),
    );
  const learnBox = h('div.list');
  const renderLearn = () =>
    learnBox.replaceChildren(
      ...c.learnMore.map((l, i) =>
        h(
          'div.list-row',
          h(
            'select',
            {
              onchange: (e) => {
                l.source = e.target.value;
                changed();
              },
            },
            allSourceIds().map((id) => h('option', { value: id, selected: l.source === id }, `${sourceInfo(id)?.title ?? id}`)),
          ),
          textInput(() => l.locator, (v) => (l.locator = v || undefined), { placeholder: 'Section or chapter (optional)' }),
          h(
            'button.btn.btn-small',
            {
              type: 'button',
              onclick: () => {
                c.learnMore.splice(i, 1);
                renderLearn();
                changed();
              },
            },
            'Remove',
          ),
        ),
      ),
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            c.learnMore.push({ source: allSourceIds()[0] });
            renderLearn();
            changed();
          },
        },
        'Add reading',
      ),
    );
  const newSourcesBox = h('div.list');
  const renderNewSources = () =>
    newSourcesBox.replaceChildren(
      ...draft.newSources.map((s, i) => {
        const upd = (k) => (v) => {
          s[k] = v;
          if (k === 'id') refreshSourceLists();
        };
        return h(
          'div.source-row',
          h('div.field-row', field('', 'Id', 'e.g. "smith-2019"', textInput(() => s.id, upd('id'), { spellcheck: false })), field('', 'Year', '', textInput(() => s.year, upd('year')))),
          field('', 'Title', '', textInput(() => s.title, upd('title'))),
          field('', 'Authors', '', textInput(() => s.authors, upd('authors'))),
          field('', 'Link', 'Leave empty for a paid book with no free copy.', textInput(() => s.url, upd('url'), { type: 'url' })),
          field('', 'Published in (optional)', 'Journal, book or publisher.', textInput(() => s.in, upd('in'))),
          h(
            'label.inline',
            h('input', {
              type: 'checkbox',
              checked: !!s.free,
              onchange: (e) => {
                s.free = e.target.checked;
                refreshSourceLists();
                changed();
              },
            }),
            ' Free to read',
          ),
          h(
            'button.btn.btn-small',
            {
              type: 'button',
              onclick: () => {
                draft.newSources.splice(i, 1);
                renderNewSources();
                refreshSourceLists();
                changed();
              },
            },
            'Remove source',
          ),
        );
      }),
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            draft.newSources.push({ id: '', title: '', authors: '', url: '', free: true });
            renderNewSources();
            changed();
          },
        },
        'Add a new source',
      ),
    );
  const insertBox = h('div.insert-chips');
  const renderInsert = () =>
    insertBox.replaceChildren(
      h('span.small.muted', 'Click to insert at the cursor: '),
      ...allSourceIds().map((id) => h('button.chip.chip-btn', { type: 'button', title: sourceInfo(id)?.title, onclick: () => insert(`[@${id}]`) }, `@${id}`)),
      h('span.small.muted', ' Example inputs: '),
      ...presets.map((p) => h('button.chip.chip-btn', { type: 'button', onclick: () => insert(`[#${p.id}|${p.name}]`) }, `#${p.id}`)),
    );
  function insert(text) {
    const el = lastFocused;
    if (!el || !document.body.contains(el) || el === codeArea) {
      sourcesHint.textContent = 'Click into a text box first, then pick what to insert.';
      return;
    }
    el.focus();
    el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
    el.dispatchEvent(new Event('input'));
    sourcesHint.textContent = '';
  }
  const sourcesHint = h('p.small.warn');
  function refreshSourceLists() {
    renderPrimary();
    renderLearn();
    renderInsert();
    changed();
  }
  renderPrimary();
  renderLearn();
  renderNewSources();
  renderInsert();

  const sourcesSection = h(
    'section.block.author-section#a-sources',
    { 'data-field': 'sources' },
    h('h2', 'Sources'),
    h('p', 'Every factual claim needs a citation: write ', h('code', '[@source-id]'), ' after it, or ', h('code', '[@source-id|section 3.2]'), ' to point at a section. The main source must be free to read; paid books go under Further reading.'),
    field('primarySource', 'Main source (free)', 'Shown at the top of the algorithm section.', primarySelect),
    h('div.insert-wrap', insertBox, sourcesHint),
    h('div.algorithm-only', field('learnMore', 'Further reading', 'Books and papers worth reading next. Paid books are fine here.', learnBox)),
    h('div', { 'data-field': 'newSources' }, h('h3', 'New sources'), h('p.field-help', 'Add any source that is not in the list yet. Check that a free one really is free.'), newSourcesBox),
  );

  // ---- 6. Check and preview ----
  const checksOut = h('div.checks-out');
  const previewOut = h('div.preview-out');
  const compareSelect = h('select', { 'aria-label': 'Compare with' }, h('option', { value: '' }, 'nothing'), others().map((m) => h('option', { value: m.meta.id }, m.meta.name)));
  const example = exampleTools({ pm, problem: problems[problem], algo: () => module, name: () => c.name, code: () => draft.code, preferred: () => c.example });
  const usageOut = h('code');
  const exampleSelect = h(
    'select',
    {
      onchange: () => {
        if (exampleSelect.value) c.example = exampleSelect.value;
        else delete c.example;
        changed();
        refreshUsage();
      },
    },
    h('option', { value: '' }, 'Automatic: the first one it accepts'),
    presets.map((p) => h('option', { value: p.id, selected: c.example === p.id }, p.name)),
  );
  function refreshUsage() {
    loadCode();
    usageOut.textContent = 'Loading...';
    example.showUsage(usageOut);
  }
  const checkSection = h(
    'section.block.author-section#a-check',
    h('h2', 'Check and preview'),
    h('p', 'Runs your code on every example input and checks each answer with this problem\'s own checks (is the answer valid, and how does it compare with a trusted method). Then try it in the playground.'),
    h(
      'div.tools',
      h('button.btn.btn-primary', { type: 'button', onclick: doChecks }, 'Run checks'),
      h('label.inline', 'Preview next to ', compareSelect),
      h('button.btn', { type: 'button', onclick: doPreview }, 'Preview in playground'),
    ),
    checksOut,
    previewOut,
    h('h3', 'Download and run'),
    h(
      'p',
      h('em', 'Download all'),
      ' on the algorithm\'s page gives readers a folder that runs as it is: the code and its helpers, ',
      h('code', 'usage.js'),
      ' (runs it on one example input and prints the answer), ',
      h('code', 'index.html'),
      ' (steps through that run in a browser) and a README. Nothing extra is saved: the files are made from your code when someone downloads them.',
    ),
    field('example', 'Example input for usage.js', 'Pick a small input that shows the algorithm well. Automatic uses the first example input it accepts.', exampleSelect),
    h('div.tools', h('button.btn', { type: 'button', onclick: refreshUsage }, 'Update usage.js'), example.button, example.status),
    h('pre.source', usageOut),
  );

  function doChecks() {
    loadCode();
    if (!module) {
      checksOut.replaceChildren(h('p.warn', 'Fix the code first: ', loadError));
      return;
    }
    const rows = runChecks(pm, module, adapter.run, c.example);
    const counts = rows.reduce((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});
    checksOut.replaceChildren(
      h('p', h('strong', `${counts.pass ?? 0} passed`), counts.fail ? h('span.warn', `, ${counts.fail} failed`) : '', counts.warn ? `, ${counts.warn} to look at` : '', counts.info ? `, ${counts.info} for information` : '', '.'),
      h(
        'div.table-wrap',
        h(
          'table.data',
          h('thead', h('tr', h('th', 'Input'), h('th', 'Result'), h('th', 'Details'), h('th.num', 'ms'))),
          h(
            'tbody',
            rows.map((r) => h('tr', h('td', r.name), h(`td.check-${r.status}`, { pass: 'Pass', fail: 'Fail', warn: 'Check', info: 'Info' }[r.status]), h('td', r.detail), h('td.num', r.ms.toFixed(1)))),
          ),
        ),
      ),
    );
  }

  function doPreview() {
    loadCode();
    preview?.destroy?.();
    if (!module) {
      previewOut.replaceChildren(h('p.warn', 'Fix the code first: ', loadError));
      return;
    }
    const compareId = compareSelect.value;
    const list = [module, ...others()];
    preview = createPlayground({
      problem: problems[problem],
      algorithms: list,
      adapter,
      initialAlgo: [module.meta.id, compareId].filter(Boolean).join(','),
      useUrl: false,
    });
    previewOut.replaceChildren(preview.el);
  }

  // ---- 7. Save ----
  const issuesBox = h('div.issues');
  const reviewCmd = h('code');
  const saveOut = h('div.save-out', { role: 'status' });
  const saveBtn = h('button.btn.btn-primary', { type: 'button', onclick: saveToProject }, draft.mode === 'replace' ? 'Save changes to project' : 'Add to project');

  function bundle() {
    let out = clone(c);
    const trim = (o) => {
      for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'string') o[k] = v.trim();
        if (o[k] === '' || o[k] === undefined) delete o[k];
      }
    };
    if (out.everyday) {
      // Keep only what an Everyday JavaScript entry shows.
      out = Object.fromEntries(EVERYDAY_FIELDS.filter((k) => k in out).map((k) => [k, out[k]]));
      trim(out);
      out.everyday = true;
      out.notes = (out.notes ?? []).map((p) => p.trim()).filter(Boolean);
    } else {
      delete out.everyday;
      delete out.builtin;
      delete out.notes;
      trim(out);
      trim(out.complexity);
      out.intuition = out.intuition.map((p) => p.trim()).filter(Boolean);
      for (const cl of [...out.worksWell, ...out.fallsShort]) trim(cl);
      out.learnMore.forEach(trim);
      out.exact = module?.meta.exact ?? out.exact ?? false;
    }
    const newSources = Object.fromEntries(
      draft.newSources
        .filter((s) => s.id)
        .map(({ id, ...s }) => {
          const o = { ...s };
          trim(o);
          if (o.year && /^\d{4}$/.test(o.year)) o.year = Number(o.year);
          o.free = !!s.free;
          o.kind ??= o.url ? 'web' : 'book';
          return [id, o];
        }),
    );
    const startHere = out.everyday ? { startHere: draft.startHere === '' || draft.startHere === undefined ? null : draft.startHere } : {};
    return { format: FORMAT, problem, id: c.id, mode: draft.mode, author: draft.author, code: draft.code, content: out, newSources, ...startHere };
  }

  function download(name, text, type = 'application/json') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveToProject() {
    saveBtn.disabled = true;
    saveOut.replaceChildren(h('p', 'Saving...'));
    // The dev server reloads the page as soon as the registry file changes,
    // which can happen before this request returns. main.js picks this up
    // after the reload and opens the new algorithm.
    const after = { page: `/problem/${problem}/${c.id}/`, at: Date.now() };
    try {
      sessionStorage.setItem('af-after-save', JSON.stringify(after));
    } catch {
      /* fall back to the redirect below */
    }
    try {
      const res = await fetch('/__author/install', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bundle()) });
      const body = await res.json();
      if (!res.ok) throw Object.assign(new Error('rejected'), { errors: body.errors });
      store.remove(key);
      saveOut.replaceChildren(h('p.ok', 'Saved. Opening its page...'), h('ul.small', body.changed.map((f) => h('li', h('code', f)))));
      // Full load, so the newly written files are picked up.
      location.href = url(body.page);
    } catch (e) {
      try {
        sessionStorage.removeItem('af-after-save');
      } catch {
        /* ignore */
      }
      saveBtn.disabled = false;
      saveOut.replaceChildren(h('p.warn', 'Not saved:'), h('ul', (e.errors ?? [e.message]).map((x) => h('li', x))));
    }
  }

  function renderIssues() {
    reviewCmd.textContent = `npm run review -- mark algorithm/${problem}/${c.id || '<id>'} --by "Name"`;
    const issues = validateDraft(draft, { module, loadError, algoIds: algos.map((m) => m.meta.id), presetIds: presets.map((p) => p.id), recommendations: recs });
    const errors = issues.filter((i) => i.level === 'error');
    const warns = issues.filter((i) => i.level === 'warn');
    saveBtn.disabled = !!errors.length;
    saveBtn.title = errors.length ? 'Fix the problems listed first' : '';
    const item = (i) =>
      h(
        `li.issue-${i.level}`,
        h(
          'button.linkish',
          {
            type: 'button',
            onclick: () => {
              const el = document.querySelector(`[data-field="${i.field}"]`);
              el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              el?.querySelector('input, textarea, select')?.focus({ preventScroll: true });
            },
          },
          i.message,
        ),
      );
    issuesBox.replaceChildren(
      errors.length || warns.length
        ? h('p', errors.length ? h('strong.warn', `${errors.length} to fix`) : h('strong.ok', 'Ready to save'), warns.length ? `, ${warns.length} suggestion${warns.length === 1 ? '' : 's'}` : '')
        : h('p', h('strong.ok', 'Ready to save')),
      h('ul.issues-list', errors.map(item), warns.map(item)),
    );
  }

  const aside = h(
    'aside.author-aside',
    h('h2', 'Save'),
    issuesBox,
    DEV
      ? h('div', saveBtn, h('p.field-help', 'Writes the files into this project, registers it on the problem page and adds its review entry. The page then reloads on it.'))
      : h('p.field-help', '"Add to project" only works on the local dev server (npm run dev). Download the draft instead.'),
    saveOut,
    h('h3', 'Or download'),
    h(
      'div.tools',
      h('button.btn', { type: 'button', onclick: () => download(`algorithm-draft-${problem}-${c.id}.json`, JSON.stringify(bundle(), null, 2)) }, 'Draft file'),
      h('button.btn', { type: 'button', onclick: () => download(`${c.id}.js`, draft.code, 'text/javascript') }, 'Code only'),
      h('button.btn', { type: 'button', onclick: () => download(`${c.id}.json`, JSON.stringify(bundle().content, null, 2)) }, 'Content only'),
    ),
    h('p.field-help', 'To add a downloaded draft file: ', h('code', 'npm run add-algorithm -- path/to/file.json')),
    h('h3', 'After saving'),
    h('ol.small', h('li', h('code', 'npm test')), h('li', 'Read the new page and run its "Show me" examples.'), h('li', 'Ask someone else to review it, then ', reviewCmd)),
    h(
      'p',
      h(
        'button.btn.btn-small',
        {
          type: 'button',
          onclick: () => {
            store.remove(key);
            location.reload();
          },
        },
        'Discard this draft',
      ),
    ),
  );

  // ---- page ----
  const crumb = h('span');
  const heading = h('h1');
  const intro = h(
    'header',
    h('p.crumbs', h('a', { href: `/problem/${problem}/` }, problems[problem].name), ' / ', crumb),
    heading,
    h(
      'p.lead',
      'Fill in the sections, write or paste the code, run the checks, then save. Problems are listed on the right as you go. ',
      restored ? h('strong', 'Your earlier draft was restored. ') : null,
      'Drafts save automatically in this browser.',
    ),
  );

  const el = h('div.author-page', intro, h('div.author-grid', h('div.author-main', basics, codeSection, explanation, claims, notesSection, sourcesSection, checkSection), aside));

  // ---- kind: algorithm or Everyday JavaScript ----
  const sections = [basics, codeSection, explanation, claims, notesSection, sourcesSection, checkSection, aside];
  const titles = new Map(sections.map((s) => [s, s.querySelector('h2').textContent]));
  function showKind() {
    const ev = isEveryday();
    for (const x of [explanation, claims, algoBasics, ...el.querySelectorAll('.algorithm-only')]) x.hidden = ev;
    for (const x of [notesSection, everydayBasics, ...el.querySelectorAll('.everyday-only')]) x.hidden = !ev;
    let n = 0;
    for (const s of sections) if (!s.hidden) s.querySelector('h2').textContent = `${++n}. ${titles.get(s)}`;
    const what = ev ? 'Everyday JavaScript entry' : 'algorithm';
    crumb.textContent = draft.mode === 'replace' ? `Edit ${what}` : `Draft a new ${what}`;
    heading.textContent = draft.mode === 'replace' ? `Edit: ${c.name}` : from ? `New ${what}, starting from ${existingContent[from]?.name}` : `Draft a new ${what}`;
  }
  function setKind(everyday) {
    if (everyday === isEveryday()) return;
    if (everyday) c.everyday = true;
    else delete c.everyday;
    // Swap an untouched template for the other kind's; otherwise just flip the flag in meta.
    const untouched = [templates.algorithm, templates.everyday].some((tpl) => syncMeta(tpl, { id: c.id, name: c.name, everyday: !everyday }) === draft.code);
    draft.code = syncMeta(untouched ? (everyday ? templates.everyday : templates.algorithm) : draft.code, { id: c.id, name: c.name, everyday });
    codeArea.value = draft.code;
    if (everyday && draft.startHere === undefined) {
      draft.startHere = startHereFor(recs, c.id);
      startHereSelect.value = String(draft.startHere);
    }
    showKind();
    codeChanged();
  }
  showKind();

  loadCode();
  renderIssues();
  example.showUsage(usageOut);

  return {
    title: draft.mode === 'replace' ? `Edit ${c.name}` : isEveryday() ? 'Draft an Everyday JavaScript entry' : 'Draft an algorithm',
    el,
    destroy() {
      clearTimeout(saveTimer);
      store.set(key, draft);
      preview?.destroy?.();
    },
  };
}

