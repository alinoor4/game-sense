// Sizes and coordinate conversions for the 3D views. Plain numbers, no three.js. Units are metres; y is up.
import { PEEK_DEFAULTS, sightThresholds } from '../peek.js';

// ---------- lineup map ----------
// The map image lies flat on the ground, MAP_SIZE metres square, centred on the origin.
// Image x runs along world +x and image y along world +z, so the top of the image is the far side (-z).
export const MAP_SIZE = 80;
export const mapToWorld = ({ x, y }) => ({ x: (x - 0.5) * MAP_SIZE, z: (y - 0.5) * MAP_SIZE });

// A block-out rectangle in the map image's own units (0-1000, like training-yard.svg) as a box in metres.
export function blockToWorld({ x, y, w, h, height, base = 0 }) {
  const k = MAP_SIZE / 1000;
  return { x: (x + w / 2) * k - MAP_SIZE / 2, z: (y + h / 2) * k - MAP_SIZE / 2, width: w * k, depth: h * k, height, base };
}

// Height of the highest block top under a world point, 0 on open ground. Utility that lands on a crate sits on it.
export function surfaceHeight(blocks, { x, z }) {
  let top = 0;
  for (const b of blocks) {
    const inside = Math.abs(x - b.x) <= b.width / 2 && Math.abs(z - b.z) <= b.depth / 2;
    if (inside && b.base === 0) top = Math.max(top, b.height);
  }
  return top;
}

// Longer throws fly higher: a quarter of the distance, kept between 2 and 14 m.
export const arcLift = (from, to) => Math.min(14, Math.max(2, 0.25 * Math.hypot(to.x - from.x, to.z - from.z)));

// Points along a throw from `from` to `to` (world { x, z }): a parabola that leaves the hand at `startHeight`,
// ends at `endHeight` and rises `lift` metres above the straight line between the two.
export function throwArc(from, to, { startHeight = 1.5, endHeight = 0, lift = arcLift(from, to), segments = 40 } = {}) {
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const s = i / segments;
    points.push({
      x: from.x + (to.x - from.x) * s,
      y: startHeight + (endHeight - startHeight) * s + 4 * lift * s * (1 - s),
      z: from.z + (to.z - from.z) * s,
    });
  }
  return points;
}

// The camera for one throw: behind the thrower and off to the side that faces the middle of the map
// (straight behind, the flight path would look like a pole). The numbers keep the whole throw in mapScene's 45° square
// view at any distance, with the thrower as large as that allows.
export function throwView(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const length = Math.hypot(dx, dz) || 1;
  const ux = dx / length;
  const uz = dz / length;
  const side = uz * from.x - ux * from.z >= 0 ? 1 : -1; // +1: the thrower's right, (-uz, ux), points to the middle
  return {
    position: { x: from.x - ux * 16 - uz * 12 * side, y: 11, z: from.z - uz * 16 + ux * 12 * side },
    target: { x: from.x + dx * 0.25, y: arcLift(from, to) * 0.2, z: from.z + dz * 0.25 },
  };
}

// The camera that shows the whole map, centred, in a square view.
export const MAP_OVERVIEW = { position: { x: 0, y: 107, z: 62 }, target: { x: 0, y: 0, z: 5 } };

// ---------- peek advantage ----------
// lib/peek.js works top-down: corner at x = 0, wall along x < 0, distances at right angles to the wall.
// In 3D the wall runs along the x axis at z = 0, the defender stands on the far side (z < 0) and the peeker on the near side.
// The peeker is drawn at the moment both players can see each other, as in the 2D diagram.
export function peekPositions({ peekerDist, defenderDist, defenderOffset = 1 }) {
  const t = sightThresholds({ peekerDist, defenderDist, defenderOffset });
  return {
    defender: { x: -defenderOffset, z: -defenderDist },
    peeker: { x: Math.max(t.defenderSeesAt, t.peekerSeesAt), z: peekerDist },
  };
}

// At that moment, how many metres of the other player's 0.8 m wide body each player can see.
// The one who saw first already sees a slice; the other sees 0, because they are only just starting to.
export function peekSightWidths({ peekerDist, defenderDist, defenderOffset = 1, shoulder = PEEK_DEFAULTS.shoulder }) {
  const t = sightThresholds({ peekerDist, defenderDist, defenderOffset, shoulder });
  const x = Math.max(t.defenderSeesAt, t.peekerSeesAt);
  return {
    byDefender: x - t.defenderSeesAt,
    // the peeker's sight line through the corner sweeps the defender's side d / p times as fast as the peeker moves
    byPeeker: ((x - t.peekerSeesAt) * defenderDist) / peekerDist,
  };
}

// A raised view of both players (from peekPositions) side by side: it looks at right angles to the line between them,
// from the open side of the corner (+x), and backs off with their distance so both stay in frame.
export function peekOverview({ defender, peeker }) {
  const dx = peeker.x - defender.x;
  const dz = peeker.z - defender.z;
  const span = Math.hypot(dx, dz);
  const target = { x: (defender.x + peeker.x) / 2, y: 0.9, z: (defender.z + peeker.z) / 2 };
  const distance = 3.5 + span * 0.75;
  const flat = Math.cos(0.6) * distance; // 0.6 rad: about 34° above the ground
  return {
    position: { x: target.x + (flat * dz) / span, y: target.y + Math.sin(0.6) * distance, z: target.z - (flat * dx) / span },
    target,
  };
}

// ---------- aim trainer ----------
// The 640 x 360 canvas units of lib/aim.js become a 16 m x 9 m wall at z = 0. The camera sits exactly far enough
// back for that wall to fill the view, so a click at canvas point (x, y) is on the target drawn at (x, y),
// and the hit test in lib/aim.js keeps working in canvas units.
export const AIM_SCALE = 16 / 640;
export const AIM_FOV = 50;
export const AIM_DISTANCE = 4.5 / Math.tan(((AIM_FOV / 2) * Math.PI) / 180);
export const aimToWorld = ({ x, y }) => ({ x: (x - 320) * AIM_SCALE, y: (180 - y) * AIM_SCALE });

// ---------- counter-strafe ----------
// lib/strafe.js moves between x = 40 and x = 600 canvas units; in 3D that is an 11.2 m lane centred on x = 0,
// and full speed (260 units a second) is 5.2 m/s.
export const strafeToWorld = (x) => (x - 320) / 50;
