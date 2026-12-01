# Authoring and review

## Review workflow

Content and code can be drafted with AI. Each piece belongs to a **review unit**, found automatically from the folders by `scripts/project.mjs`: a problem page (its problem.json, sources and presets), a problem's shared code, each algorithm (its write-up and code), plus the shared bibliography, catalogue and helpers. Until a person reviews a unit, its pages show a small "Not yet reviewed" label.

```sh
npm run review                     # all units and their status
npm run review -- todo             # only what still needs review
npm run review -- show algorithm/tsp/two-opt
npm run review -- mark algorithm/tsp/two-opt --by "Gareth" --note "checked J&M Table 3"
npm run review -- unmark algorithm/tsp/two-opt
npm run review -- check            # exits 1 if anything is unreviewed (for CI)
```

Marking stores a hash of the unit's files in `src/content/reviews.json`. If any of those files change later, the unit shows **Changed since review** on the site and in the CLI until it is marked again.

What to check for each unit:

1. Every `[@source]` citation: open the source and confirm it says what the sentence says, at the cited section.
2. Each "Show me" preset: load it and confirm it shows the claim. (`npm test` checks these automatically too.)
3. Pseudocode matches the code, and the code matches the explanation.
4. Nothing reads as copied from a paid book.

The `/review/` page (linked from the About page) shows the same status in the browser.

## Adding or editing an algorithm: the easy way

Run `npm run dev` and open a problem page. Each algorithm has **Edit** and **Draft a new algorithm from this** links, and the Algorithms section has **+ Add an algorithm**. (These links only appear on the local dev server.)

The draft page walks through seven sections: basics, code, explanation, claims, sources, check and preview, save. (An Everyday JavaScript entry has notes in place of explanation and claims; see below.) As you type it:

- keeps the code's `meta.id` and `meta.name` in step with the form,
- lists everything that still needs fixing in the right-hand panel (click an item to jump to it),
- lets you insert citations and example-input links at the cursor with one click,
- saves the draft in your browser, so you can close the tab and come back.

**Run checks** runs the code on every example input: valid answers, correct lengths or distances, trace lines that match the pseudocode, the gap to the optimum on small TSP inputs, and agreement with Bellman–Ford on shortest-path inputs. **Preview in playground** shows it running next to any existing algorithm.

**Add to project** writes the code and content files, adds any new sources, registers the algorithm and creates its review entry, then opens its page. Without the dev server, use **Draft file** to download it and install it with:

```sh
npm run add-algorithm -- ~/Downloads/algorithm-draft-tsp-greedy-edge.json
npm run add-algorithm -- <file> --check     # only report problems
```

Then `npm test`, read the page, and get it reviewed.

## Everyday JavaScript entries

When a page's **Start here** advice says to use something built into JavaScript (`Map`, `BigInt`, `Array.prototype.sort` and so on), the page can let readers try it. Each one is an **Everyday JavaScript entry**: a recommendation, not an algorithm. It runs in the playground on the same input as the algorithms (its chip has a dashed border), and it gets its own **Everyday JavaScript** section after the algorithms. It has no Compare row, analysis or claims, just a short write-up: summary, the built-in it uses, a few notes with citations, the code and its usage example.

On disk it is an ordinary `<id>.js` + `<id>.json` pair, registered in `index.js` like an algorithm, with two differences:

- the code's `meta` has `everyday: true`,
- the `.json` has `"everyday": true`, `"builtin"` (for example `"Map"`) and `"notes"` (a list), instead of the algorithm fields. The full set is `id`, `problem`, `name`, `everyday`, `builtin`, `primarySource`, `summary`, `notes`, optional `example`, and `draftedBy`.

The **Start here** item that recommends it gets `"try": "<id>"` in `problem.json`, which adds a **Try ...** link after its advice. Use `try`, not `use`, for these entries; the tests check both.

On the dev server, **+ Add an Everyday JavaScript entry** (in the Algorithms section) and **Edit** on an entry open the draft page with **Kind** set to Everyday JavaScript. The form then shows only what an entry needs, including **Linked from "Start here"**, and saving sets the `try` link in `problem.json` for you. The blank template's `solve()` calls the built-in the way a reader would; a step or two of trace is enough.

## Download all and usage.js

Every algorithm's **JavaScript source** panel has **Download all (.zip)**: a folder with the code, its helpers (imports flattened to `./`), `usage.js`, `index.html`, `README.md`, `package.json` (`"type": "module"`) and `LICENSE`. `usage.js` runs the algorithm on one preset and prints the answer; `index.html` imports it and steps through the trace.

Nothing is stored per algorithm. `src/lib/example.js` builds the folder when someone downloads it, using the first preset the algorithm accepts (exponential methods refuse big inputs). To choose a different one, add `"example": "<preset-id>"` to the algorithm's `.json`, or pick it under **Example input for usage.js** on the draft page. `test/download.test.js` builds every algorithm's folder, runs each `usage.js` under Node and checks it prints the same answer as the site (`DOWNLOAD_DIR=/some/dir` keeps the folders for a look).

## Adding one algorithm by hand

Copy a sibling pair in the problem's folder (`src/problems/<problem>/<algo>.js` and `<algo>.json`), rewrite both, and add the import to the list in that folder's `index.js`. Nothing else needs editing: review units, search and the catalogue all find it by themselves. Then `npm test`.

## Adding a problem

Every problem lives in one folder, `src/problems/<id>/`, and nothing outside that folder needs editing: the site, search, catalogue, review status and tests discover it. Good examples to copy: `sorting` (array kind), `string-matching` (text kind), `tsp` (points), `shortest-path` (graph).

### 1. Scaffold

```sh
npm run new-problem -- convex-hull points Convex_Hull geometry
```

Arguments: id (lowercase-hyphenated), input kind, the Skiena catalogue id (`src/content/catalogue.json`) and the family. This creates the folder and `test/problems/<id>.test.js`.

### 2. Folder contents

| File | What it is |
| --- | --- |
| `problem.json` | The page: summary, statement, recognition cues, guided questions, recommendations, related problems, libraries, worked example, further reading. Copy the shape from `sorting/problem.json`. |
| `sources.json` | Sources only this problem cites. Never redefine an id that is in `src/content/sources.json`. |
| `presets.js` | `export const presets = [{ id, name, input: () => value }]`. One preset per claim you want to demonstrate. |
| `index.js` | `algorithms` (display order), `presets`, `kind`, `defaults` (two algorithm ids shown first), `options` (kind settings), and optionally `edgeCases()`, `validate()`, `check()`, `compare()`, `resultsNote()`, `resultsTable()`, `run()`, `view`. |
| `<algo>.js` + `<algo>.json` | One pair per algorithm: MIT-headed code with `meta`, `pseudocode`, `solve()`, and its write-up. |
| other `*.js` | Shared helpers for this problem only. You may import another problem's helper read-only (e.g. `../shortest-path/graph.js`). |

### 3. Input kinds

Pick the kind whose input fits. Each kind file documents its input shape, options and the trace-step fields it can draw:

| Kind | Input | Good for | Read |
| --- | --- | --- | --- |
| `points` | `[{x, y}]` in a 600 × 400 area | geometry, TSP-like | `src/playground/kinds/points.js`, `src/viz/points-view.js` |
| `graph` | `{ nodes, edges, directed, s?, t? }` | any graph problem | `src/playground/kinds/graph.js`, `src/viz/graph-view.js` |
| `array` | `{ values: number[], ...params }` | sorting, searching, selection | `src/playground/kinds/array.js` |
| `text` | `{ text, pattern, ... }` string fields | strings, sequences | `src/playground/kinds/text.js` |
| `grid` | `{ matrix: number[][], ... }` | linear algebra, DP tables | `src/playground/kinds/grid.js` |
| `records` | `{ rows: [{...}], ...params }` | knapsack items, jobs, sets, bins | `src/playground/kinds/records.js` |
| `number` | `{ n, ... }` | generation, number theory, dates | `src/playground/kinds/number.js` |

Every step can also carry `table`, `list`/`listTitle` and `output` (`src/viz/extras.js`), plus `line` (1-based pseudocode line), `note` (one sentence) and `vars`.

If a problem needs a drawing no kind offers, export `view` from `index.js`: a function returning `{ el, render(input, step, { inputOnly }) }` (see the kinds' own `create...View` functions). Keep it in the problem's folder. Don't edit shared kind files for one problem.

### 4. Algorithms

- `solve(input)` (graph kind: `solve(graph, s, t)`) returns the answer fields your `validate()` checks, a `summary` object (its keys become results-table columns, e.g. `{ Comparisons: 57 }`), and `trace` from `createTrace()` ended with `trace.finish(...)`. Return `{ error: '...' }` to refuse an input (e.g. too large for an exponential method).
- Start every file with the two-line MIT header.
- Pseudocode is our own wording. Never copy it from a book.
- Count something meaningful (comparisons, steps, nodes explored) so claims can quote numbers.
- Survive empty and tiny inputs. List them in `edgeCases()`; the general test runs them.
- Keep traces to about 1,500 steps (`createTrace(limit)` drops the rest but keeps the final state).

### 5. Write-ups and citations (the rules that matter most)

1. **Fetch the source first.** Find the sentence before you write the claim. Free sources: Erickson's *Algorithms* (`jeffe.cs.illinois.edu/teaching/algorithms/`, plus lecture notes), Sedgewick & Wayne's algs4 site, Wikipedia (raw text: `index.php?title=X&action=raw`), cp-algorithms, the Stony Brook repository page for the problem (`algorist.com/problems/<CatalogueId>.html`), and papers that are freely hosted. Check every URL loads.
2. **Cite with a locator** where possible: `[@erickson-recursion|Quicksort]`, `[@algs4-quicksort]`. The main source (`primarySource`) of the problem and of each algorithm must be free.
3. **Probe, then write, then test.** Run the algorithms on each preset, read the numbers, then write "works well / falls short" claims that match, then lock every quoted number in `test/problems/<id>.test.js`. If the literature and a small preset disagree, say both.
4. **"Show me" comparisons are explicit.** Add `"compare": ["other-id"]` to a claim only when the claim is a comparison.
5. Books like Skiena's and CLRS go in `learnMore` only, with a chapter or section; never copy from them.
6. Plain, direct English. No em-dashes in page text.

### 6. Check it

```sh
PROBLEMS=<id> npx vitest run test/all-problems.test.js test/problems/<id>.test.js
npm run dev     # then open /problem/<id>/
```

The general test runs every algorithm on every preset and edge case, validates answers and traces, and checks that all citations, presets and comparisons resolve. Then look at the page: every preset, every "Show me" button, the guided questions, and the browser console.
