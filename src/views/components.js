// Small pieces shared by several views.
import { h } from '../lib/dom.js';
import { statusOf } from '../lib/review.js';
import { statusLabel } from '../lib/review-core.js';
import { sourceLine } from '../lib/markup.js';

/** Badge showing whether a content unit has had a human review. */
export function reviewBadge(unitId, { long = false } = {}) {
  const st = statusOf(unitId);
  if (!st) return null;
  const who = st.entry && st.status === 'reviewed' ? ` by ${st.entry.reviewedBy}, ${st.entry.reviewedAt}` : '';
  const text = long
    ? {
        reviewed: `Reviewed${who}.`,
        changed: 'Changed since its last review. Treat with care until it is reviewed again.',
        unreviewed: 'Not yet reviewed by a person. Every claim links to its source so you can check it.',
        missing: 'Some files for this section are missing.',
      }[st.status]
    : statusLabel[st.status] + who;
  return h(`a.review-badge.review-${st.status}`, { href: '/about/#checking', title: 'How content is checked' }, text);
}

/** Numbered reference list for a page's Citations collector. */
export function referenceList(cites) {
  return h(
    'ol.references',
    cites.order.map((id) => h('li', { id: `ref-${id}`, html: sourceLine(id, cites.locators.get(id)) })),
  );
}

export function section(id, title, ...children) {
  return h(`section.block#${id}`, h('h2', title), ...children);
}
