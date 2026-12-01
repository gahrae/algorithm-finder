# Algorithm Finder

**Live site: [gahrae.github.io/algorithm-finder](https://gahrae.github.io/algorithm-finder/)**

A problem-first catalogue of algorithms. You arrive with a problem, the site names it, runs the algorithms that solve it side by side on the same input, and says which one to use and why.

All 75 problems in Skiena's catalogue are built, across 7 families, with 2 to 6 algorithms each (about 260 in total). Every algorithm runs in the page with step-through, and every quoted number is checked by a test.

## Running it

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # algorithm, preset and claim tests
npm run build      # static site in dist/
npm run review     # review status of every content unit
npm run add-algorithm -- <draft.json>   # install a draft from the /author/ page
npm run new-problem -- <id> <kind> <CatalogueId> <family>   # scaffold a new problem
```

No backend. Every page has a normal address (`/problem/tsp/two-opt/`), and the build writes an `index.html` for each one, so `dist/` works on any static host.

## Publishing on GitHub Pages

`.github/workflows/deploy.yml` tests, builds and publishes the site on every push to `main`. One-time setup: in the repository's **Settings > Pages**, set **Source** to **GitHub Actions**.

The workflow sets two build variables, which you can also set by hand:

- `BASE_PATH`: where the site lives, e.g. `/algorithm_finder/` for `https://<user>.github.io/algorithm_finder/`. Defaults to `/`.
- `SITE_URL`: the full published address. When set, the build also writes `sitemap.xml`, `robots.txt` and canonical links.

Each problem, its algorithms and the authoring tools load only when opened, so the first page stays small as problems are added.

## Keyboard shortcuts

Press `?` on any page for the list. In short: `/` search, `d` light/dark, and in the playground `Space` play/pause, `←`/`→` step, `Home`/`End` first/last, `[`/`]` speed, `c` copy link.

## What's on a problem page

Every problem page uses the same order:

1. Statement, input and output, review status, main free source
2. **Is this your problem?** Tell-tale signs and everyday phrasings
3. **Choose an algorithm.** A short questionnaire that ends in a recommendation with its reason
4. **Try it.** Shared input, up to three algorithms side by side, step-through with the pseudocode line highlighted, editable input, presets, results table, shareable URL
5. Comparison table, "start here" recommendations
6. One section per algorithm: intuition, cost and the reasoning behind it, guarantee, works well / falls short (each with a "Show me" preset), pseudocode, correctness, the exact JavaScript the playground runs, history
7. Everyday JavaScript, on pages whose "start here" advice recommends a built-in (such as `Map` or `Array.prototype.sort`): the built-in, runnable in the playground next to the algorithms, with a short write-up. These are recommendations, not algorithms
8. Worked example, related problems by link type, libraries, learn more, numbered references

## Project layout

```
src/problems/<problem>/          one folder per problem; nothing else needs editing to add one
  problem.json                   page content
  index.js                       algorithms, input kind, presets, checks
  presets.js, sources.json       example inputs, problem-only sources
  <algo>.js + <algo>.json        one pair per algorithm (code + write-up), or per Everyday JavaScript entry
src/playground/kinds/            input kinds: points, graph, array, text, grid, records, number
src/viz/                         drawings shared by the kinds
src/views/                       pages
src/content/                     shared sources, Skiena's catalogue, the review ledger
scripts/project.mjs              discovers problems, algorithms and review units from the folders
scripts/new-problem.mjs          npm run new-problem: scaffold a problem
scripts/review.mjs               npm run review: review status
test/all-problems.test.js        runs every algorithm on every preset; checks every citation
test/problems/<problem>.test.js  locks the numbers quoted in that page's claims
```

## Content rules

- **Cite every claim.** In content strings, `[@source-id]` or `[@source-id|section]` makes a numbered citation. Sources live in `sources.json`.
- **Free source first.** Each problem and algorithm has a `primarySource` that is free to read. Paid books (Skiena, CLRS) are cited as further reading only. Nothing is copied from them.
- **Claims are demonstrable.** "Works well / falls short" items name a preset; that problem's `test/problems/<problem>.test.js` checks that the preset really shows what the claim says.
- Markup: `**bold**`, `_italic_`, `` `code` ``, `[#preset-id|button label]`.

To add or edit an algorithm, use the draft page (`/author/`, linked from each algorithm on the dev server). See [AUTHORING.md](AUTHORING.md) for that, adding a problem, and the review workflow.

## Licence

- **This project** (code, written content, pseudocode and design): MIT. See [LICENSE](LICENSE).
- **Other people's work** (cited books, papers, sites and software, and the problem names and grouping from Skiena's Stony Brook Algorithm Repository) belongs to its owners. See [NOTICE](NOTICE).

Algorithm files start with `SPDX-License-Identifier: MIT` so the licence travels with copied code; new algorithm files should too.
