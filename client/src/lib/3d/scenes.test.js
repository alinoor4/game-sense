import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { EYE_HEIGHT } from './models.js';
import { aimScene, mapScene, peekScene, strafeScene } from './scenes.js';
import { aimToWorld, MAP_OVERVIEW, mapToWorld, throwArc, throwView } from './world.js';

const COLORS = { bg: '#0b0e14', surface: '#131822', surface2: '#1b2230', border: '#2a3344', text: '#e8edf5', muted: '#9aa7bb', accent: '#ff4655', ok: '#3ddc97', warn: '#ffc857', danger: '#ff6b6b' };
const colorOf = (model) => `#${model.userData.body.color.getHexString()}`;

// Where a world point appears on screen: x and y from -1 to 1 when it is in the picture.
function onScreen(camera, point) {
  camera.updateMatrixWorld();
  return new Vector3(point.x, point.y, point.z).project(camera);
}
const inFrame = (camera, point) => {
  const p = onScreen(camera, point);
  return Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1;
};

test('peek: the player who sees first is green, the other yellow, both grey when it is even', () => {
  const view = peekScene(COLORS);
  const { defender, peeker } = view.parts;
  view.update({ peekerDist: 2, defenderDist: 8, winner: 'defender', camera: 'overview' });
  assert.equal(colorOf(defender), COLORS.ok);
  assert.equal(colorOf(peeker), COLORS.warn);
  view.update({ peekerDist: 8, defenderDist: 8, winner: 'peeker', camera: 'overview' });
  assert.equal(colorOf(peeker), COLORS.ok);
  view.update({ peekerDist: 8, defenderDist: 8, winner: 'even', camera: 'overview' });
  assert.equal(colorOf(defender), COLORS.muted);
  assert.equal(colorOf(peeker), COLORS.muted);
});

test('peek: the overview keeps both players in the picture for every slider setting', () => {
  const view = peekScene(COLORS);
  const { defender, peeker } = view.parts;
  const slider = Array.from({ length: 29 }, (_, i) => 1 + i / 2); // 1 to 15 m in 0.5 m steps, as on the page
  for (const peekerDist of slider) {
    for (const defenderDist of slider) {
      view.update({ peekerDist, defenderDist, winner: 'even', camera: 'overview' });
      for (const player of [defender, peeker]) {
        for (const y of [0, 1.8]) {
          const point = { x: player.position.x, y, z: player.position.z };
          assert.ok(inFrame(view.camera, point), `p ${peekerDist}, d ${defenderDist}, y ${y}`);
        }
      }
    }
  }
});

test("peek: a player's eyes view hides that player and looks straight at the other one", () => {
  const view = peekScene(COLORS);
  const { defender, peeker, sight } = view.parts;
  view.update({ peekerDist: 2, defenderDist: 8, winner: 'defender', camera: 'defender' });
  assert.equal(defender.visible, false);
  assert.equal(peeker.visible, true);
  assert.equal(sight.visible, false);
  assert.deepEqual(view.camera.position.toArray(), [-1, EYE_HEIGHT, -8]);
  const centre = onScreen(view.camera, { x: peeker.position.x, y: EYE_HEIGHT, z: peeker.position.z });
  assert.ok(Math.abs(centre.x) < 1e-6 && Math.abs(centre.y) < 1e-6);
  view.update({ peekerDist: 2, defenderDist: 8, winner: 'defender', camera: 'peeker' });
  assert.equal(defender.visible, true);
  assert.equal(peeker.visible, false);
});

test('counter-strafe: the player follows lib/strafe.js x, changes colour with accuracy and shows a tracer only after a shot', () => {
  const view = strafeScene(COLORS);
  const { player, enemy, tracer } = view.parts;
  view.update({ x: 600, v: 1, accurate: false, shot: false });
  assert.equal(player.position.x, 5.6);
  assert.equal(colorOf(player), COLORS.warn);
  assert.equal(tracer.visible, false);
  view.update({ x: 40, v: 0, accurate: true, shot: true });
  assert.equal(player.position.x, -5.6);
  assert.equal(colorOf(player), COLORS.ok);
  assert.equal(tracer.visible, true);
  for (const x of [-6, 6]) {
    for (const y of [0, 1.8]) assert.ok(inFrame(view.camera, { x, y, z: 0 }), `player at ${x}, height ${y}`);
  }
  assert.ok(inFrame(view.camera, { x: 0, y: 1.8, z: enemy.position.z }), 'enemy');
});

test('aim trainer: every canvas point is drawn exactly where a click on that point lands', () => {
  const view = aimScene(COLORS);
  for (const [x, y] of [[320, 180], [0, 0], [640, 360], [30, 330], [610, 30]]) {
    const world = aimToWorld({ x, y });
    const screen = onScreen(view.camera, { x: world.x, y: world.y, z: 0 });
    assert.ok(Math.abs(screen.x - (x / 320 - 1)) < 1e-6, `x of ${x}, ${y}`);
    assert.ok(Math.abs(screen.y - (1 - y / 180)) < 1e-6, `y of ${x}, ${y}`);
  }
  const { sphere } = view.parts;
  view.update({ target: null, radius: 18 });
  assert.equal(sphere.visible, false);
  for (const [onTarget, color] of [[null, COLORS.accent], [true, COLORS.ok], [false, COLORS.warn]]) {
    view.update({ target: { x: 100, y: 50 }, radius: 18, onTarget });
    assert.equal(colorOf(sphere), color, `on target: ${onTarget}`);
  }
  assert.equal(sphere.visible, true);
  assert.ok(Math.abs(sphere.scale.x - 0.45) < 1e-9, '18 canvas units = 0.45 m');
});

const MAP = {
  slug: 'training-yard',
  imageUrl: '/maps/training-yard.svg',
  callouts: [{ name: 'Mid', x: 0.5, y: 0.58 }, { name: 'B Site', x: 0.8, y: 0.35 }],
  lineups: [
    { id: 's', title: 'Window smoke', kind: 'smoke', from: { x: 0.5, y: 0.88 }, to: { x: 0.5, y: 0.26 }, steps: '' },
    { id: 'f', title: 'A flash', kind: 'flash', from: { x: 0.17, y: 0.7 }, to: { x: 0.22, y: 0.3 }, steps: '' },
    { id: 'm', title: 'B molotov', kind: 'molotov', from: { x: 0.83, y: 0.7 }, to: { x: 0.855, y: 0.275 }, steps: '' },
  ],
};

test('lineup map: a pin per lineup, the filter hides other kinds, the selected one shows its thrower, flight and effect', () => {
  const view = mapScene(MAP, COLORS);
  const { markers, thrower, flight } = view.parts;
  view.update({ selectedId: null, kind: '', showCallouts: true });
  assert.deepEqual(markers.map((m) => m.marker.visible), [true, true, true]);
  assert.equal(thrower.visible, false);
  assert.equal(flight.children.length, 0);
  view.update({ selectedId: null, kind: 'smoke', showCallouts: true });
  assert.deepEqual(markers.map((m) => m.marker.visible), [true, false, false]);
  view.update({ selectedId: 'm', kind: '', showCallouts: false });
  assert.deepEqual(markers.map((m) => m.effect.visible), [false, false, true]);
  assert.equal(markers[2].marker.visible, false, 'the effect replaces the pin');
  assert.equal(thrower.visible, true);
  assert.equal(flight.children.length, 1);
  assert.equal(view.labelGroup.visible, false);
  assert.equal(markers[2].effect.position.y, 2, 'the molotov lands on top of the B crate');
  assert.equal(markers[1].effect.position.y, 3, 'the flash bursts in the air');
  assert.equal(view.labels.length, 2);
  assert.ok(view.labels.every((label) => label.text && label.position.isVector3));
});

test('lineup map: selecting moves the camera behind the thrower; other changes keep the camera where the user left it', () => {
  const view = mapScene(MAP, COLORS);
  view.update({ selectedId: null, kind: '', showCallouts: true });
  assert.deepEqual(view.camera.position.toArray(), Object.values(MAP_OVERVIEW.position));
  view.update({ selectedId: 's', kind: '', showCallouts: true });
  const expected = throwView(mapToWorld(MAP.lineups[0].from), mapToWorld(MAP.lineups[0].to));
  assert.deepEqual(view.camera.position.toArray(), Object.values(expected.position));
  assert.deepEqual(view.target.toArray(), Object.values(expected.target));
  view.camera.position.set(1, 2, 3); // the user turned the view
  view.update({ selectedId: 's', kind: '', showCallouts: false });
  assert.deepEqual(view.camera.position.toArray(), [1, 2, 3]);
  view.update({ selectedId: 's', kind: 'flash', showCallouts: false }); // the filter hides the selection
  assert.deepEqual(view.camera.position.toArray(), Object.values(MAP_OVERVIEW.position));
});

test('lineup map: selecting a lineup shows the whole throw, from the thrower to the landing spot', () => {
  const near = { id: 'near', kind: 'smoke', from: { x: 0.5, y: 0.5 }, to: { x: 0.5, y: 0.48 } };
  const far = { id: 'far', kind: 'flash', from: { x: 0, y: 0 }, to: { x: 1, y: 1 } };
  const view = mapScene({ ...MAP, lineups: [...MAP.lineups, near, far] }, COLORS);
  for (const { lineup, from, to, end } of view.parts.markers) {
    view.update({ selectedId: lineup.id, kind: '', showCallouts: true });
    const thrower = [{ ...from, y: 0 }, { ...from, y: 1.8 }];
    for (const point of thrower) assert.ok(inFrame(view.camera, point), `${lineup.id}: thrower at height ${point.y}`);
    assert.ok(throwArc(from, to, { endHeight: end }).every((point) => inFrame(view.camera, point)), `${lineup.id}: flight`);
  }
});

test('lineup map: the overview shows the whole map, walls included', () => {
  const view = mapScene(MAP, COLORS);
  view.update({ selectedId: null, kind: '', showCallouts: true });
  for (const x of [-40, 40]) {
    for (const z of [-40, 40]) {
      for (const y of [0, 3]) assert.ok(inFrame(view.camera, { x, y, z }), `corner ${x}, ${y}, ${z}`);
    }
  }
});

test('lineup map: a map without a block-out still works, with its image on the ground', () => {
  const view = mapScene({ ...MAP, slug: 'admin-made', imageUrl: 'https://example.com/map.png' }, COLORS);
  view.update({ selectedId: 'm', kind: '', showCallouts: true });
  assert.equal(view.parts.markers[2].effect.position.y, 0);
  assert.equal(view.image.url, 'https://example.com/map.png');
});
