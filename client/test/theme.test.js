import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { EASE_OUT, DURATION, SPRING, PRESS_SCALE } from '../src/lib/motion.js';

const css = readFileSync(path.join(import.meta.dirname, '../src/styles.css'), 'utf8');
// The first declaration of a token is the one in the main :root block.
const token = (name) => new RegExp(`${name}:\\s*([^;]+);`).exec(css)[1].trim();

test('motion: the CSS tokens match lib/motion.js, and nothing uses transition: all', () => {
  assert.equal(token('--ease-out'), `cubic-bezier(${EASE_OUT.join(', ')})`);
  assert.equal(token('--dur-hover'), `${DURATION.hover * 1000}ms`);
  assert.equal(token('--dur-enter'), `${DURATION.enter * 1000}ms`);
  assert.equal(token('--dur-exit'), `${DURATION.exit * 1000}ms`);
  assert.equal(token('--press-scale'), String(PRESS_SCALE));
  assert.doesNotMatch(css, /transition(-property)?:\s*all\b/);
});

test('motion: --spring is the SPRING config sampled over --dur-spring', () => {
  const points = token('--spring').match(/linear\(([^)]*)\)/)[1].split(',').map(Number);
  const seconds = parseFloat(token('--dur-spring')) / 1000;
  // position of a spring of mass 1, released at 0 towards 1
  const w = Math.sqrt(SPRING.stiffness);
  const z = SPRING.damping / (2 * w);
  const wd = w * Math.sqrt(1 - z * z);
  points.forEach((value, i) => {
    const t = (i / (points.length - 1)) * seconds;
    const exact = 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
    assert.ok(Math.abs(value - exact) < 0.005, `point ${i}: ${value} against ${exact}`);
  });
});

test('colour: one palette: the stylesheet names every colour once, and the images use the same ones', () => {
  const COLOUR = /#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)/gi;
  const [, palette, rest] = /:root \{([\s\S]*?)\n\}([\s\S]*)/.exec(css.replaceAll('\r', ''));
  // a mask's black means "visible", it is never seen
  assert.deepEqual(rest.replace(/mask-image:[^;]+;/g, '').match(COLOUR) ?? [], [], 'use a token instead');
  // an image file cannot read the stylesheet's variables, so its colours are copies
  for (const file of ['favicon.svg', 'maps/training-yard.svg']) {
    const svg = readFileSync(path.join(import.meta.dirname, '../public', file), 'utf8');
    assert.deepEqual(svg.match(COLOUR).filter((colour) => !palette.includes(colour)), [], file);
  }
});

test('colour: every text colour reaches 4.5:1 on every surface (WCAG AA)', () => {
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [high, low] = [luminance(token(a)), luminance(token(b))].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };
  for (const surface of ['--bg', '--surface', '--surface-2']) {
    for (const text of ['--heading', '--text', '--muted', '--accent', '--ok', '--danger', '--warn']) {
      assert.ok(contrast(text, surface) >= 4.5, `${text} on ${surface}`);
    }
  }
  assert.ok(contrast('--accent-ink', '--accent') >= 4.5, 'text on the accent');
});
