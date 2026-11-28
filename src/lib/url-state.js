// Compact encodings so a link reproduces the exact input you were looking at.
// Points:  "x.y_x.y_..." (integers)
// Graph:   "d|x.y.label_...|u.v.w_..."  with d = 1 directed, 0 undirected

export function encodePoints(points) {
  return points.map((p) => `${Math.round(p.x)}.${Math.round(p.y)}`).join('_');
}

export function decodePoints(text) {
  if (!text) return null;
  const pts = text.split('_').map((pair) => {
    const [x, y] = pair.split('.').map(Number);
    return { x, y };
  });
  return pts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)) ? pts : null;
}

const safeLabel = (l) => String(l ?? '').replace(/[^A-Za-z0-9]/g, '');

export function encodeGraph(g) {
  // A fourth field carries per-node flags: t = terminal (Steiner tree).
  const nodes = g.nodes.map((n) => `${Math.round(n.x)}.${Math.round(n.y)}.${safeLabel(n.label)}${n.terminal ? '.t' : ''}`).join('_');
  const edges = g.edges.map((e) => `${e.u}.${e.v}.${e.w}`).join('_');
  return [g.directed ? 1 : 0, g.scale ?? 0, nodes, edges].join('|');
}

export function decodeGraph(text) {
  if (!text) return null;
  const [d, scale, nodesText, edgesText = ''] = text.split('|');
  if (nodesText === undefined) return null;
  const nodes = nodesText
    ? nodesText.split('_').map((n) => {
        const [x, y, label, flags] = n.split('.');
        return { x: Number(x), y: Number(y), ...(label ? { label } : {}), ...(flags?.includes('t') ? { terminal: true } : {}) };
      })
    : [];
  const edges = edgesText
    ? edgesText.split('_').map((e) => {
        const [u, v, w] = e.split('.').map(Number);
        return { u, v, w };
      })
    : [];
  const ok = nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)) && edges.every((e) => [e.u, e.v, e.w].every(Number.isFinite) && e.u < nodes.length && e.v < nodes.length);
  return ok ? { nodes, edges, directed: d === '1', scale: Number(scale) || 0 } : null;
}
