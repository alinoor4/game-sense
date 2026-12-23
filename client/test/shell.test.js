import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeIndex, uniqueId } from '../src/lib/toc.js';

test('contents: every heading gets its own id, even when two read the same', () => {
  const taken = new Set();
  assert.deepEqual(['Practice', 'Practice', 'Try it: Aim trainer', '???'].map((text) => uniqueId(text, taken)), [
    'practice',
    'practice-2',
    'try-it-aim-trainer',
    'section',
  ]);
});

test('contents: the section being read is the last heading above the line', () => {
  assert.equal(activeIndex([], 100, false), -1);
  assert.equal(activeIndex([300, 900], 100, false), 0); // still above the first heading
  assert.equal(activeIndex([-400, 40, 900], 100, false), 1);
  assert.equal(activeIndex([-400, 300, 500], 100, true), 2); // the page cannot scroll the last one up to the line
});
