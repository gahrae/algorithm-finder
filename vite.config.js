import { defineConfig } from 'vite';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { installDraft } from './scripts/algorithm-installer.mjs';
import { unitStatus } from './src/lib/review-core.js';

// GitHub Pages serves a project site from /<repo>/. The deploy workflow sets
// BASE_PATH to that; locally the site lives at /.
const base = process.env.BASE_PATH || '/';
// Optional absolute address of the published site, for sitemap.xml.
const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '');

const read = (root, p) => readFileSync(join(root, p), 'utf8');
const readJson = (root, p) => JSON.parse(read(root, p));

/** Review status of every unit, worked out at build time from the files. */
function reviewStatus(root) {
  const manifest = readJson(root, 'src/content/manifest.json');
  const ledger = readJson(root, 'src/content/reviews.json');
  const readFile = (p) => (existsSync(join(root, p)) ? read(root, p) : undefined);
  return manifest.units.map((unit) => {
    const { status, entry } = unitStatus(unit, readFile, ledger);
    return { unit, status, entry: entry ?? null };
  });
}

/** Every algorithm's searchable fields, without loading its code or full text. */
function algorithmIndex(root) {
  const dir = join(root, 'src/content/algorithms');
  const out = [];
  for (const problem of readdirSync(dir)) {
    for (const f of readdirSync(join(dir, problem))) {
      if (!f.endsWith('.json')) continue;
      const a = JSON.parse(readFileSync(join(dir, problem, f), 'utf8'));
      out.push({ problem, id: a.id, name: a.name, summary: a.summary, chooseWhen: a.chooseWhen ?? '' });
    }
  }
  return out;
}

const VIRTUAL = { 'virtual:review-status': reviewStatus, 'virtual:algorithm-index': algorithmIndex };

function dataPlugin() {
  let root;
  return {
    name: 'algorithm-finder-data',
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return id in VIRTUAL ? '\0' + id : null;
    },
    load(id) {
      if (!id.startsWith('\0virtual:')) return null;
      const name = id.slice(1);
      return `export default ${JSON.stringify(VIRTUAL[name](root))};`;
    },
    configureServer(server) {
      // Content or code changed (by hand or by "Add to project"): recompute and reload.
      server.watcher.on('all', (_, file) => {
        if (!/src[\\/](content|algorithms)[\\/]/.test(file)) return;
        for (const name of Object.keys(VIRTUAL)) {
          const mod = server.moduleGraph.getModuleById('\0' + name);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/**
 * Dev-only endpoint behind the "Add to project" button on /author/.
 * Same-origin POSTs only; the installer decides which files may be written.
 */
function authorPlugin() {
  return {
    name: 'algorithm-finder-author',
    apply: 'serve',
    configureServer(server) {
      const root = server.config.root;
      server.middlewares.use('/__author/install', (req, res) => {
        const send = (status, body) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        if (req.method !== 'POST') return send(405, { errors: ['POST only'] });
        if (!req.headers.origin || new URL(req.headers.origin).host !== req.headers.host) return send(403, { errors: ['Same-origin requests only'] });
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
          if (body.length > 1_000_000) req.destroy();
        });
        req.on('end', () => {
          try {
            send(200, installDraft(root, JSON.parse(body)));
          } catch (e) {
            send(400, { errors: e.errors ?? [e.message] });
          }
        });
      });
    },
  };
}

/**
 * GitHub Pages has no server-side routing, so give every page its own
 * index.html (same app, page-specific title and description). Refreshing or
 * sharing any address then works, and search engines see real pages.
 * 404.html catches anything else.
 */
function staticPagesPlugin() {
  let root;
  let outDir;
  return {
    name: 'algorithm-finder-static-pages',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(root, config.build.outDir);
    },
    writeBundle() {
      const template = readFileSync(join(outDir, 'index.html'), 'utf8');
      const strip = (s) => String(s).replace(/\[@[^\]]*\]/g, '').replace(/\[#[^|\]]*\|([^\]|]*)[^\]]*\]/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
      const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
      const pages = [
        ['', 'Algorithm Finder', 'Describe your problem and find the algorithms that solve it. Run them side by side, step through them, and see which one to use.'],
        ['browse/', 'Catalogue', 'Every problem family, following Steven Skiena\'s Stony Brook Algorithm Repository.'],
        ['about/', 'About', 'Why Algorithm Finder exists, how its content is checked, and other useful algorithm resources.'],
        ['search/', 'Search', 'Find a problem by describing it in plain words.'],
        ['licence/', 'Licence', 'Algorithm Finder is free to use under the MIT licence. How to reuse its code and content, and the licence text.'],
        ['review/', 'Review status', 'Which pages have been checked by a person.', true],
        ['author/', 'Draft an algorithm', 'Authoring tool.', true],
      ];
      for (const f of readdirSync(join(root, 'src/content/problems'))) {
        const p = readJson(root, `src/content/problems/${f}`);
        pages.push([`problem/${p.id}/`, p.name, strip(p.summary)]);
        const dir = join(root, 'src/content/algorithms', p.id);
        if (!existsSync(dir)) continue;
        for (const af of readdirSync(dir)) {
          const a = JSON.parse(readFileSync(join(dir, af), 'utf8'));
          pages.push([`problem/${p.id}/${a.id}/`, `${a.name} · ${p.name}`, strip(a.summary)]);
        }
      }
      const render = ([path, title, desc, noindex]) => {
        const full = title === 'Algorithm Finder' ? title : `${title} · Algorithm Finder`;
        let html = template.replace(/<title>[^<]*<\/title>/, `<title>${esc(full)}</title>`);
        html = html.replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(desc)}" />`);
        const extra = [`<meta property="og:title" content="${esc(full)}" />`, `<meta property="og:description" content="${esc(desc)}" />`];
        if (siteUrl) extra.push(`<link rel="canonical" href="${siteUrl}/${path}" />`);
        if (noindex) extra.push('<meta name="robots" content="noindex" />');
        return html.replace('</head>', `    ${extra.join('\n    ')}\n  </head>`);
      };
      for (const page of pages) {
        const file = join(outDir, page[0], 'index.html');
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, render(page));
      }
      writeFileSync(join(outDir, '404.html'), render(['', 'Not found', 'This page does not exist.', true]));
      writeFileSync(join(outDir, '.nojekyll'), '');
      if (siteUrl) {
        const urls = pages.filter((p) => !p[3]).map((p) => `  <url><loc>${siteUrl}/${p[0]}</loc></url>`);
        writeFileSync(join(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
        writeFileSync(join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
      }
    },
  };
}

export default defineConfig({
  base,
  plugins: [dataPlugin(), authorPlugin(), staticPagesPlugin()],
});
