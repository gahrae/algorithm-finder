# Authoring and review

## Review workflow

Content and code can be drafted with AI. Each piece belongs to a **review unit** in `src/content/manifest.json` (a problem page, an algorithm's content plus its code, shared code, presets, the bibliography, the catalogue). Until a person reviews a unit, its page shows "Drafted with AI assistance and not yet reviewed".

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

The draft page walks through seven sections: basics, code, explanation, claims, sources, check and preview, save. As you type it:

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

## Adding one algorithm by hand

Example: greedy edge matching for TSP, id `greedy`.

1. **Code.** Copy a sibling such as `src/algorithms/tsp/nearest-neighbour.js` to `greedy.js`. Keep the same shape: export `meta` (`id`, `name`, `exact`, `maxN`), `pseudocode` (one string per line) and `solve(points)`. `solve` returns the same fields as its siblings (TSP: `tour`, `length`, `trace`, `stats`). Inside, call `trace.push({ line, ... })` at each step you want the playground to show; `line` is the 1-based pseudocode line being executed.
2. **Register it** in `src/algorithms/tsp/index.js` (each problem has its own `index.js`). It now appears in the playground picker and the comparison table.
3. **Content.** Copy `src/content/algorithms/tsp/nearest-neighbour.json` to `greedy.json` and rewrite it. Cite claims with `[@source-id]`, adding new sources to `sources.json`; `primarySource` must be free. Each works well / falls short item can name a `preset` and, if the claim compares against another algorithm, `"compare": ["other-id"]`.
4. **Review unit.** Add to `src/content/manifest.json`:
   `{ "id": "algorithm/tsp/greedy", "title": "Algorithm: greedy", "author": "human", "problem": "tsp", "algorithm": "greedy", "files": ["src/content/algorithms/tsp/greedy.json", "src/algorithms/tsp/greedy.js"] }`
5. **Tests.** `npm test`. TSP algorithms are checked automatically from `index.js` (valid tour, correct length, trace lines in range). Shortest-path algorithms need adding to the Floyd–Warshall comparison in `test/shortest-path.test.js`. Add a test in `test/presets.test.js` for any claim tied to a preset.
6. **Look at it** with `npm run dev`, then mark it reviewed. Human-written units also start as "not yet reviewed", so someone other than the author can check them.

## Adding a problem family

1. **Algorithms.** `src/algorithms/<problem>/<algo>.js`, each exporting `meta`, `pseudocode` (array of lines) and `solve()`, which returns its answer plus a trace from `createTrace()`. Each trace step's `line` is a 1-based pseudocode line.
2. **Register** them: list them in a new `src/algorithms/<problem>/index.js` and add one loader line for the problem in `src/algorithms/registry.js`.
3. **Input type.** Points and graphs exist (`src/playground/tsp-adapter.js`, `graph-adapter.js`). A new input type (arrays, strings, intervals) needs an adapter and a view in `src/viz/`.
4. **Presets** in `src/playground/presets.js`, one for every claim you want to demonstrate.
5. **Content.** `src/content/problems/<problem>.json` and `src/content/algorithms/<problem>/<algo>.json`. Copy the TSP files for the shape. Add any new sources to `sources.json`, with a free one as `primarySource`.
6. **Catalogue.** Set `"built": "<problem>"` on the matching entry in `catalogue.json`.
7. **Review units.** Add entries to `manifest.json`.
8. **Tests.** Correctness against an oracle (brute force or an independent algorithm), and one test per preset-backed claim.
