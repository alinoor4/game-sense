// Pure helpers for the "On this page" column.
import { slugify } from './slug.js';

// An id for a heading that no earlier heading took: "practice", "practice-2", …
export function uniqueId(text, taken) {
  const base = slugify(text) || 'section';
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

// Which section is being read: the last heading above `line` (px from the top of the window).
// The last sections of a page may never get that high, so the bottom of the page selects the last one.
export function activeIndex(tops, line, atBottom) {
  if (tops.length === 0) return -1;
  if (atBottom) return tops.length - 1;
  return Math.max(0, tops.findLastIndex((top) => top <= line));
}
