// Review status, worked out at build time by vite.config.js from the
// manifest, the ledger and the files themselves. scripts/review.mjs uses the
// same rules (src/lib/review-core.js).
let statuses = [];
const byId = new Map();

/** Load review status (built at compile time). Call before statusOf(). */
export async function loadStatuses() {
  if (!statuses.length) {
    statuses = (await import('virtual:review-status')).default;
    for (const s of statuses) byId.set(s.unit.id, s);
  }
  return statuses;
}

/** Status of one unit, or null if statuses aren't loaded or the unit doesn't exist. */
export function statusOf(unitId) {
  return byId.get(unitId) ?? null;
}

export function allStatuses() {
  return [...statuses];
}
