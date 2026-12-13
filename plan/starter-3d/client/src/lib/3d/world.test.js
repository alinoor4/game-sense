import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sightThresholds } from '../peek.js';
import { arcLift, blockToWorld, MAP_SIZE, mapToWorld, peekPositions, peekSightWidths, strafeToWorld, surfaceHeight, throwArc, throwView } from './world.js';

const near = (actual, expected, what) => assert.ok(Math.abs(actual - expected) < 1e-9, `${what}: ${actual}, expected ${expected}`);

test('map: the image centre is the origin and the top edge of the image is the far side', () => {
  assert.deepEqual(mapToWorld({ x: 0.5, y: 0.5 }), { x: 0, z: 0 });
  assert.deepEqual(mapToWorld({ x: 0, y: 0 }), { x: -MAP_SIZE / 2, z: -MAP_SIZE / 2 });
  assert.deepEqual(mapToWorld({ x: 1, y: 1 }), { x: MAP_SIZE / 2, z: MAP_SIZE / 2 });
});

test('map: a block-out rectangle lands on the same spot as in the image, and utility can land on top of it', () => {
  const crate = blockToWorld({ x: 120, y: 150, w: 50, h: 50, height: 2 }); // the A crate in training-yard.svg
  const centre = mapToWorld({ x: 0.145, y: 0.175 });
  near(crate.x, centre.x, 'x');
  near(crate.z, centre.z, 'z');
  near(crate.width, 4, 'width');
  assert.equal(surfaceHeight([crate], centre), 2);
  assert.equal(surfaceHeight([crate], mapToWorld({ x: 0.5, y: 0.5 })), 0);
  const lintel = blockToWorld({ x: 120, y: 150, w: 50, h: 50, height: 1, base: 3 });
  assert.equal(surfaceHeight([lintel], centre), 0, 'a block that floats is not ground');
});

test('throws: the arc starts in the hand, ends at the landing spot and flies higher on longer throws', () => {
  const points = throwArc({ x: 0, z: 30 }, { x: 0, z: -10 });
  assert.deepEqual(points[0], { x: 0, y: 1.5, z: 30 });
  assert.deepEqual(points.at(-1), { x: 0, y: 0, z: -10 });
  const peak = Math.max(...points.map((p) => p.y));
  assert.ok(peak > 10 && peak < 11, `40 m throw peaks at ${peak} m`);
  assert.equal(throwArc({ x: 0, z: 0 }, { x: 5, z: 0 }, { endHeight: 3 }).at(-1).y, 3);
  assert.equal(arcLift({ x: 0, z: 0 }, { x: 0, z: 1 }), 2);
  assert.equal(arcLift({ x: 0, z: 0 }, { x: 0, z: 200 }), 14);
});

test('throws: the camera stands behind the thrower, off to the side facing the middle of the map', () => {
  // throwing north (-z) from the left half: the middle of the map is to the thrower's right (+x)
  const left = throwView({ x: -20, z: 30 }, { x: -20, z: -10 });
  assert.deepEqual(left.position, { x: -12, y: 7, z: 37 });
  assert.deepEqual(left.target, { x: -20, y: 6, z: 10 });
  // the same throw from the right half: the camera moves to the thrower's left, still towards the middle
  assert.equal(throwView({ x: 20, z: 30 }, { x: 20, z: -10 }).position.x, 12);
});

test('peek: players stand where lib/peek.js puts them, at the moment both can see each other', () => {
  const at = peekPositions({ peekerDist: 2, defenderDist: 8 });
  const t = sightThresholds({ peekerDist: 2, defenderDist: 8, defenderOffset: 1 });
  assert.deepEqual(at.defender, { x: -1, z: -8 });
  assert.equal(at.peeker.z, 2);
  assert.equal(at.peeker.x, Math.max(t.defenderSeesAt, t.peekerSeesAt));
  near(at.peeker.x, 0.15, 'peeker x');
});

test('peek: the player who saw first already sees a slice of the other; the other sees nothing yet', () => {
  const defenderFirst = peekSightWidths({ peekerDist: 2, defenderDist: 8 });
  near(defenderFirst.byDefender, 0.3, 'defender sees');
  near(defenderFirst.byPeeker, 0, 'peeker sees');
  const peekerFirst = peekSightWidths({ peekerDist: 8, defenderDist: 2 });
  near(peekerFirst.byDefender, 0, 'defender sees');
  near(peekerFirst.byPeeker, 0.3, 'peeker sees');
  assert.deepEqual(peekSightWidths({ peekerDist: 8, defenderDist: 8 }), { byDefender: 0, byPeeker: 0 });
  const slider = Array.from({ length: 29 }, (_, i) => 1 + i / 2);
  for (const peekerDist of slider) {
    for (const defenderDist of slider) {
      const { byDefender, byPeeker } = peekSightWidths({ peekerDist, defenderDist });
      const where = `p ${peekerDist}, d ${defenderDist}`;
      assert.ok(byDefender === 0 || byPeeker === 0, `${where}: one of them sees nothing yet`);
      assert.ok(byDefender >= 0 && byDefender <= 0.4 && byPeeker >= 0 && byPeeker <= 0.4, `${where}: at most half a body`);
    }
  }
});

test('counter-strafe: the lane is 11.2 m wide and centred', () => {
  assert.equal(strafeToWorld(320), 0);
  assert.equal(strafeToWorld(40), -5.6);
  assert.equal(strafeToWorld(600), 5.6);
});
