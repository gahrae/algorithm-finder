# Algorithm Finder

A problem-first catalogue of algorithms. You arrive with a problem, the site names it, runs the algorithms that solve it side by side on the same input, and says which one to use and why.

Built so far: **Traveling salesman** (6 algorithms) and **Shortest path** (5 algorithms). The other 73 problems in Skiena's catalogue are listed and link to the Stony Brook repository until they are built.

## Running it

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # algorithm, preset and claim tests
npm run build      # static site in dist/
npm run review     # review status of every content unit
npm run add-algorithm -- <draft.json>   # install a draft from the /author/ page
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
7. Worked example, related problems by link type, libraries, learn more, numbered references

## Project layout

```
src/algorithms/<problem>/<algo>.js   solve() + pseudocode + trace recording
src/content/problems/<problem>.json  problem page content
src/content/algorithms/<problem>/<algo>.json
src/content/sources.json             bibliography (free sources marked)
src/content/catalogue.json           Skiena's 7 families / 75 problems
src/content/manifest.json            review units (which files make up each)
src/content/reviews.json             review ledger (written by the CLI)
src/playground/                      playground, adapters, presets
src/viz/                             SVG views for points and graphs
src/views/                           pages
test/                                Vitest tests
scripts/review.mjs                   review CLI
```

## Content rules

- **Cite every claim.** In content strings, `[@source-id]` or `[@source-id|section]` makes a numbered citation. Sources live in `sources.json`.
- **Free source first.** Each problem and algorithm has a `primarySource` that is free to read. Paid books (Skiena, CLRS) are cited as further reading only. Nothing is copied from them.
- **Claims are demonstrable.** "Works well / falls short" items name a preset; `test/presets.test.js` checks that the preset really shows what the claim says.
- Markup: `**bold**`, `_italic_`, `` `code` ``, `[#preset-id|button label]`.

To add or edit an algorithm, use the draft page (`/author/`, linked from each algorithm on the dev server). See [AUTHORING.md](AUTHORING.md) for that, adding a problem, and the review workflow.

## Licence

- **This project** (code, written content, pseudocode and design): MIT. See [LICENSE](LICENSE).
- **Other people's work** (cited books, papers, sites and software, and the problem names and grouping from Skiena's Stony Brook Algorithm Repository) belongs to its owners. See [NOTICE](NOTICE).

Algorithm files start with `SPDX-License-Identifier: MIT` so the licence travels with copied code; new algorithm files should too.
