// Search by description, not just by name. Each problem carries synonyms,
// everyday phrasings and recognition cues; each algorithm its name and
// summary; unbuilt catalogue problems their name only.
import { catalogue } from '../content/index.js';

const STOP = new Set('a an the of to and or in on for with without by is are be i my we our me it that this what which how do does need want find get from into every all each any some as so few many'.split(' '));

// Everyday words mapped to the words the content uses.
const SYNONYMS = {
  route: ['path', 'tour'],
  routes: ['path', 'tour'],
  fastest: ['shortest'],
  quickest: ['shortest'],
  cheapest: ['shortest'],
  shortest: ['shortest'],
  trip: ['tour', 'route'],
  stops: ['visit', 'stop'],
  deliveries: ['delivery'],
  map: ['path', 'route'],
  directions: ['path', 'route'],
  hops: ['hop', 'unweighted'],
  navigation: ['path', 'pathfinding'],
  salesman: ['tsp'],
  salesperson: ['tsp'],
  maze: ['path', 'bfs'],
  graph: ['graph'],
  // keys are stemmed forms (meetings -> meeting), since queries are stemmed first
  meeting: ['interval', 'scheduling', 'booking'],
  schedule: ['scheduling'],
  overlap: ['interval', 'scheduling'],
  shuffle: ['permutation', 'random'],
  spell: ['approximate', 'edit', 'distance'],
  typo: ['approximate', 'edit', 'distance'],
  diff: ['subsequence', 'common', 'edit'],
  flow: ['flow', 'network'],
  dependency: ['topological'],
};

function stem(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  return w;
}

export function tokens(text) {
  return String(text)
    .toLowerCase()
    .replace(/[*`[\]()|@#]/g, ' ')
    .split(/[^a-z0-9*]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

function buildIndex(data) {
  const docs = [];
  for (const p of data.problems) {
    docs.push({
      kind: 'problem',
      id: p.id,
      title: p.name,
      blurb: p.summary,
      href: `/problem/${p.id}/`,
      fields: [
        [p.name + ' ' + (p.short ?? ''), 6],
        [p.aka.join(' '), 4],
        [p.phrasings.join(' '), 3],
        [p.cues.join(' '), 2],
        [p.summary + ' ' + p.statement.input + ' ' + p.statement.output, 1.5],
      ],
      phrases: [p.name, ...p.aka, ...p.phrasings].map((x) => x.toLowerCase()),
    });
    for (const a of data.algorithms.filter((x) => x.problem === p.id)) {
      docs.push({
        kind: 'algorithm',
        id: a.id,
        title: a.name,
        blurb: `${p.name}: ${a.summary}`,
        href: `/problem/${p.id}/${a.id}/`,
        fields: [
          [a.name, 6],
          [a.summary, 1],
          [a.chooseWhen ?? '', 1],
        ],
        phrases: [a.name.toLowerCase()],
      });
    }
  }
  for (const f of catalogue.families) {
    for (const q of f.problems) {
      if (q.built) continue;
      docs.push({
        kind: 'catalogue',
        id: q.id,
        title: q.name,
        blurb: `${f.name}. Not built yet; see Skiena's repository entry.`,
        href: q.url,
        external: true,
        fields: [[q.name, 5]],
        phrases: [q.name.toLowerCase()],
      });
    }
  }
  for (const d of docs) d.tokenFields = d.fields.map(([text, w]) => [new Set(tokens(text)), w]);
  return docs;
}

let index;

/** @param data the search index from loadSearchIndex() */
export function search(data, query, limit = 12) {
  index ??= buildIndex(data);
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const base = tokens(q);
  if (!base.length) return [];
  const expanded = base.map((t) => [t, ...(SYNONYMS[t] ?? []).map(stem)]);

  const results = [];
  for (const d of index) {
    let score = 0;
    let matched = 0;
    for (const alts of expanded) {
      let best = 0;
      for (const [set, w] of d.tokenFields) {
        for (const [i, t] of alts.entries()) {
          const factor = i === 0 ? 1 : 0.6; // synonyms count a bit less
          if (set.has(t)) best = Math.max(best, w * factor);
          else if (t.length >= 3) {
            for (const word of set) if (word.startsWith(t)) best = Math.max(best, w * 0.5 * factor);
          }
        }
      }
      if (best > 0) matched++;
      score += best;
    }
    if (!matched) continue;
    score *= matched / expanded.length; // prefer documents that match more of the query
    if (d.phrases.some((p) => p.includes(q) || (q.length > 3 && q.includes(p)))) score += 8;
    if (d.kind === 'catalogue') score *= 0.7;
    if (d.kind === 'algorithm') score *= 0.85; // the problem page is usually the better landing
    results.push({ ...d, score });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
