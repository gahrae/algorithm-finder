// Home, catalogue, search, review dashboard and about pages.
import { h } from '../lib/dom.js';
import { problems, catalogue, loadSearchIndex } from '../content/index.js';
import { navigate } from '../lib/router.js';
import { MIT_TEXT } from '../lib/licence.js';
import { search } from '../lib/search.js';
import { allStatuses, loadStatuses } from '../lib/review.js';
import { statusLabel } from '../lib/review-core.js';
import { sourceLine } from '../lib/markup.js';

export function searchBox({ value = '', autofocus = false, big = false } = {}) {
  const input = h('input', {
    type: 'search',
    name: 'q',
    value,
    placeholder: 'Describe your problem, e.g. "shortest route visiting every customer"',
    'aria-label': 'Search problems and algorithms',
    autocomplete: 'off',
    autofocus,
  });
  return h(
    'form.search' + (big ? '.search-big' : ''),
    {
      role: 'search',
      onsubmit: (e) => {
        e.preventDefault();
        navigate(`/search/?q=${encodeURIComponent(input.value)}`);
      },
    },
    input,
    h('button.btn.btn-primary', { type: 'submit' }, 'Find'),
  );
}

export function homeView() {
  const examples = ['shortest route visiting every customer', 'schedule meetings without overlap', 'is this number prime', 'outline around a set of points', 'Dijkstra'];
  const total = catalogue.families.reduce((n, f) => n + f.problems.length, 0);
  const builtOf = (f) => f.problems.filter((q) => q.built);
  return {
    title: 'Algorithm Finder',
    el: h(
      'div.home',
      h(
        'section.hero',
        h('h1', 'Start from your problem, not the algorithm.'),
        h('p.lead', 'Describe what you need to do. Algorithm Finder names the problem, runs the algorithms that solve it side by side on the same input, and says which one to use.'),
        searchBox({ big: true, autofocus: true }),
        h('p.small.muted', 'Try: ', examples.map((q, i) => [i ? ' · ' : '', h('a', { href: `/search/?q=${encodeURIComponent(q)}` }, q)])),
      ),
      h(
        'section.block',
        h('h2', 'Or browse by family'),
        h('p.muted', `${total} problems in ${catalogue.families.length} families, following Steven Skiena's Stony Brook Algorithm Repository.`),
        h(
          'div.cards',
          catalogue.families.map((f) => {
            const list = builtOf(f);
            return h(
              'div.card.family-card',
              h('h3', h('a', { href: `/browse/#${f.id}` }, f.name)),
              h('p.small.muted', `${list.length} problems`),
              h(
                'p.family-examples',
                list.slice(0, 5).map((q, i) => [i ? ', ' : '', h('a', { href: `/problem/${q.built}/` }, problems[q.built]?.name ?? q.name)]),
                list.length > 5 ? [', ', h('a', { href: `/browse/#${f.id}` }, `all ${list.length}`)] : null,
              ),
            );
          }),
        ),
      ),
      h(
        'section.block.how',
        h('h2', 'How each page works'),
        h(
          'ol',
          h('li', h('strong', 'Recognise it. '), 'Tell-tale signs and the everyday words people use for the problem.'),
          h('li', h('strong', 'Choose. '), 'A few questions narrow down the algorithm, with the reason.'),
          h('li', h('strong', 'Run it. '), 'Every algorithm runs on the same input. Step through, edit the input, compare results.'),
          h('li', h('strong', 'Check it. '), 'Each claim cites a source, free ones first, and "works well / falls short" claims load an input that shows them.'),
        ),
      ),
    ),
  };
}

export function browseView(route) {
  const focus = route?.hash;
  return {
    title: 'Catalogue',
    afterMount: () => (focus ? document.getElementById(focus)?.scrollIntoView({ block: 'start' }) : window.scrollTo(0, 0)),
    el: h(
      'div.browse',
      h('h1', 'Catalogue'),
      h(
        'p.lead',
        'The problem families follow Steven Skiena\'s ',
        h('a', { href: 'https://algorist.com/algorist.html', target: '_blank', rel: 'noopener' }, 'Stony Brook Algorithm Repository'),
        '. Each problem has its own page, with the algorithms that solve it running side by side.',
      ),
      catalogue.families.map((f) =>
        h(
          'section.block.family#' + f.id,
          h('h2', f.name, ' ', h('span.muted.small', `${f.problems.length} problems`)),
          h(
            'ul.family-list',
            f.problems.map((p) =>
              p.built
                ? h('li', h('a', { href: `/problem/${p.built}/` }, problems[p.built].name))
                : h('li', h('a', { href: p.url, target: '_blank', rel: 'noopener' }, p.name), h('span.tag', 'external')),
            ),
          ),
        ),
      ),
    ),
  };
}

export async function searchView(params) {
  const q = params.get('q') ?? '';
  const results = q ? search(await loadSearchIndex(), q) : [];
  return {
    title: q ? `Search: ${q}` : 'Search',
    el: h(
      'div.search-page',
      h('h1', 'Find a problem'),
      searchBox({ value: q, autofocus: !q }),
      q && !results.length ? h('p', 'Nothing matched. Try describing the task in plain words, or ', h('a', { href: '/browse/' }, 'browse the catalogue'), '.') : null,
      h(
        'ol.results-list',
        results.map((r) =>
          h(
            'li',
            h('a', { href: r.href, target: r.external ? '_blank' : null, rel: r.external ? 'noopener' : null }, r.title),
            h('span.tag', { problem: 'problem', algorithm: 'algorithm', catalogue: 'coming' }[r.kind]),
            h('p.muted', r.blurb),
          ),
        ),
      ),
    ),
  };
}

export async function reviewView() {
  await loadStatuses();
  const rows = allStatuses();
  const counts = {};
  for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1;
  const order = { changed: 0, unreviewed: 1, missing: 2, reviewed: 3 };
  rows.sort((a, b) => order[a.status] - order[b.status] || a.unit.id.localeCompare(b.unit.id));
  return {
    title: 'Review status',
    el: h(
      'div.review-page',
      h('h1', 'Review status'),
      h(
        'p.lead',
        'Pages and code drafted with AI assistance are marked until a person reviews them. Reviewing pins the exact text: if a file changes later, its unit shows "Changed since review" until it is checked again.',
      ),
      h('p', h('strong', `${counts.reviewed ?? 0} of ${rows.length}`), ' units reviewed.', Object.entries(counts).filter(([k]) => k !== 'reviewed').map(([k, n]) => ` ${n} ${statusLabel[k].toLowerCase()}.`)),
      h(
        'details.howto',
        { open: true },
        h('summary', 'How to review'),
        h(
          'ol',
          h('li', 'Read the unit\'s files (listed below) and open its page. Check each claim against the cited source and run the linked presets.'),
          h('li', 'Run the tests: ', h('code', 'npm test')),
          h('li', 'Mark it reviewed: ', h('code', 'npm run review -- mark <unit id> --by "Your name"'), '. Add ', h('code', '--note "..."'), ' to record anything worth knowing.'),
          h('li', 'See what is left: ', h('code', 'npm run review -- todo')),
        ),
      ),
      h(
        'div.table-wrap',
        h(
          'table.data',
          h('thead', h('tr', ['Unit', 'Status', 'Author', 'Reviewed', 'Files'].map((t) => h('th', t)))),
          h(
            'tbody',
            rows.map((r) =>
              h(
                'tr',
                h('td', h('code', r.unit.id), h('div.small.muted', r.unit.title)),
                h('td', h(`span.review-badge.review-${r.status}`, statusLabel[r.status])),
                h('td', r.unit.author === 'ai' ? 'AI-drafted' : 'Person'),
                h('td', r.entry ? `${r.entry.reviewedBy}, ${r.entry.reviewedAt}${r.entry.note ? ` (${r.entry.note})` : ''}` : '–'),
                h('td.small', r.unit.files.map((f) => h('div', h('code', f)))),
              ),
            ),
          ),
        ),
      ),
    ),
  };
}

function ext(href, text) {
  return h('a', { href, target: '_blank', rel: 'noopener' }, text);
}

function resourceGroup(title, items) {
  return h('div.resource-group', h('h3', title), h('ul.resources', items.map(([href, name, desc]) => h('li', ext(href, name), h('span.muted', ` ${desc}`)))));
}

export function aboutView() {
  return {
    title: 'About',
    el: h(
      'div.about',
      h('h1', 'About Algorithm Finder'),
      h('p.lead', 'A problem-first catalogue of algorithms you can run, compare and read on one page.'),
      h('h2#why', 'Why this exists'),
      h('p', 'Most algorithm resources start from the algorithm. To find the page about Dijkstra\'s algorithm, you already need to know it\'s called Dijkstra\'s algorithm. Real work usually starts at the other end. You have a problem, described in your own words, and you need to know what it\'s called, which methods solve it, and which of those fits your situation.'),
      h(
        'p',
        'The good resources that exist tend to do one of three things. Catalogues such as Steven Skiena\'s ',
        ext('https://algorist.com/algorist.html', 'Stony Brook Algorithm Repository'),
        ' organise algorithms by problem. Visualisers such as ',
        ext('https://visualgo.net/en', 'VisuAlgo'),
        ' animate an algorithm on an input you choose. A few single-topic guides, like Red Blob Games\' ',
        ext('https://www.redblobgames.com/pathfinding/a-star/introduction.html', 'introduction to A*'),
        ', give real advice about one problem. Algorithm Finder puts those together, one page per problem: recognise the problem, run the algorithms side by side on the same input, and get a recommendation with the reason for it.',
      ),
      h('p', 'It is written for working engineers and for students. Engineers tend to arrive with a deadline and a problem to solve; students arrive with a chapter to understand. Both get the same pages, with the plain explanation first and the details underneath.'),
      h('p', 'Two rules keep it trustworthy. Every claim cites a source, a free one wherever possible. And every claim about how an algorithm behaves comes with an example input you can load and check yourself.'),
      h('h2#elsewhere', 'Other useful resources'),
      h('p', 'Sites worth knowing about, by what they are best at. None of them is affiliated with this one.'),
      resourceGroup('Catalogues of problems and algorithms', [
        ['https://algorist.com/algorist.html', 'Stony Brook Algorithm Repository', 'Steven Skiena\'s catalogue of 75 problems, each with links to implementations he has rated. This site\'s problem families follow it.'],
        ['https://algorithm-wiki.org/', 'Algorithm Wiki', 'A large catalogue of problems and their algorithms, with notes on how each problem\'s solutions developed.'],
        ['https://en.wikipedia.org/wiki/List_of_algorithms', 'Wikipedia: List of algorithms', 'A broad index, grouped by field, with a page for most entries.'],
      ]),
      resourceGroup('Interactive visualisations', [
        ['https://visualgo.net/en', 'VisuAlgo', 'Animations of data structures and algorithms, started in 2011 by Steven Halim at the National University of Singapore.'],
        ['https://algorithm-visualizer.org/', 'Algorithm Visualizer', 'An open-source platform that animates algorithms from their code.'],
        ['https://www.cs.usfca.edu/~galles/visualization/Algorithms.html', 'Data Structure Visualizations', 'David Galles\' step-by-step animations of classic data structures, sorting and graph algorithms, from the University of San Francisco.'],
        ['https://www.redblobgames.com/', 'Red Blob Games', 'Amit Patel\'s interactive guides, best known for pathfinding and grids in games.'],
      ]),
      resourceGroup('Free textbooks and courses', [
        ['https://jeffe.cs.illinois.edu/teaching/algorithms/', 'Algorithms, by Jeff Erickson', 'A complete, free textbook from the University of Illinois, and the main reference on this site.'],
        ['https://opendatastructures.org/', 'Open Data Structures', 'Pat Morin\'s free textbook on data structures, with code.'],
        ['https://algs4.cs.princeton.edu/home/', 'Algorithms, 4th edition (book site)', 'Robert Sedgewick and Kevin Wayne\'s companion site, with summaries and Java code for every chapter.'],
        ['https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/', 'MIT 6.006 Introduction to Algorithms', 'Lecture videos, notes and problem sets from MIT OpenCourseWare.'],
      ]),
      resourceGroup('Implementations and practice', [
        ['https://cp-algorithms.com/', 'Algorithms for Competitive Programming', 'Detailed write-ups of algorithms popular in programming contests, translated from the Russian site e-maxx.'],
        ['https://www.algorithm-archive.org/', 'The Arcane Algorithm Archive', 'Explanations of algorithms with the same code written in many languages.'],
        ['https://usaco.guide/', 'USACO Guide', 'A structured path through contest topics, from beginner to advanced.'],
        ['https://www.math.uwaterloo.ca/tsp/', 'The Traveling Salesman Problem', 'Bill Cook\'s site on the history, applications and record solutions of the TSP.'],
      ]),
      h('h2', 'Sources and citations'),
      h('p', 'Every factual claim cites a source. Where a free source exists, it is the main reference, so anyone can check it.'),
      h(
        'p',
        'Some well-known books are not free, such as Skiena\'s ',
        h('cite', 'The Algorithm Design Manual'),
        ' and Cormen et al.\'s ',
        h('cite', 'Introduction to Algorithms'),
        ' (CLRS). They appear only as suggestions for further reading. This site does not reproduce their text, pseudocode or figures. Every explanation and every line of pseudocode here was written for this site.',
      ),
      h('p', 'The main free textbook is ', h('span', { html: sourceLine('erickson-book') })),
      h('h2#checking', 'How content is checked'),
      h('p', 'Every algorithm has automated tests, including comparisons with brute force or an independent algorithm. Every example input that backs a "works well" or "falls short" claim is tested too, to make sure it shows what the claim says.'),
      h('p', 'Each page is also read by a person, who checks its claims against the cited sources. Pages still waiting for that show a small "Not yet reviewed" label. Some first drafts are written with AI assistance; they go through exactly the same checks. ', h('a', { href: '/review/' }, 'See the review status of every page'), '.'),
      h('h2', 'Code'),
      h('p', 'Algorithms are written in JavaScript so they run in the page. The source shown on each page is the code the playground runs.'),
      h('h2#licence', 'Copyright and licence'),
      h('p', 'Algorithm Finder is © 2026 Gareth Stretton and free to use under the MIT licence: the code, the explanations and the design. ', h('a', { href: '/licence/' }, 'How to reuse it, and the full licence'), '.'),
      h('p', 'Cited works belong to their authors.'),
    ),
  };
}

export function licenceView() {
  return {
    title: 'Licence',
    el: h(
      'div.about',
      h('h1', 'Licence'),
      h('p.lead', 'Algorithm Finder is free to use under the MIT licence. That covers the code, the written explanations, the pseudocode and the design.'),
      h('p', 'In plain terms: you can copy, change and use any of it, in open source or commercial work, without asking. The one condition is that the copyright and licence notice goes with what you copy. A link back is appreciated but not required.'),
      h('h2', 'Using an algorithm in your own code'),
      h(
        'ol',
        h('li', 'Open the algorithm on its problem page, then open ', h('strong', 'JavaScript source'), '.'),
        h('li', 'Click ', h('strong', 'Copy with licence'), '. This copies the code with the licence notice at the top.'),
        h('li', 'If the panel says the code ', h('strong', 'also needs'), ' other files (such as ', h('code', 'geometry.js'), '), copy each with its own button. Copied files import each other from the same folder, so put them all side by side.'),
        h('li', 'Paste the files into your project and keep the notice at the top of each one.'),
      ),
      h('p', 'Or click ', h('strong', 'Download all (.zip)'), ' in the same panel. You get one folder with the code, its helpers, a ', h('code', 'LICENSE'), ' file and a small example: ', h('code', 'usage.js'), ' runs the algorithm on one of the example inputs and prints the answer (', h('code', 'node usage.js'), '), and ', h('code', 'index.html'), ' shows the same run step by step in a browser. The README in the folder explains both.'),
      h('p', 'The code also records each step for the playground (the lines that mention ', h('code', 'trace'), '). You can leave them in, or delete them if you only need the answer.'),
      h('h2', 'Reusing the writing'),
      h('p', 'The explanations, worked examples and pseudocode are under the same licence. If you reuse them, include the copyright line and the licence below, or link to it.'),
      h('h2', 'What the licence does not cover'),
      h(
        'p',
        'Other people\'s work. The books, papers, websites and software cited on this site belong to their authors, and so do any titles or descriptions quoted from them. The catalogue\'s problem names and grouping come from Steven Skiena\'s ',
        h('a', { href: 'https://algorist.com/algorist.html', target: '_blank', rel: 'noopener' }, 'Stony Brook Algorithm Repository'),
        '.',
      ),
      h('h2', 'The licence text'),
      h('pre.licence-text', MIT_TEXT),
    ),
  };
}
