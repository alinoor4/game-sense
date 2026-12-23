// One builder per 3D view. Each returns a "view": { scene, camera, update(state), ... }.
// A component calls update() with its current state, then stage.render() (see stage.js).
// Nothing here touches the page, so the layout can be unit tested in Node.
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
} from 'three';
import { PEEK_DEFAULTS } from '../peek.js';
import { BLOCKOUTS } from './blockouts.js';
import { ball, block, disposeTree, EYE_HEIGHT, floor, ground, landing, mannequin, paint, panel, path, pin, shell } from './models.js';
import {
  AIM_DISTANCE,
  AIM_FOV,
  AIM_SCALE,
  aimToWorld,
  blockToWorld,
  MAP_OVERVIEW,
  MAP_SIZE,
  mapToWorld,
  peekOverview,
  peekPositions,
  strafeToWorld,
  surfaceHeight,
  throwArc,
  throwView,
} from './world.js';

function baseScene(colors, { fog, light, shadowSize, sky = 1.6, sun = 2.4 }) {
  const scene = new Scene();
  scene.background = new Color(colors.bg);
  if (fog) scene.fog = new Fog(colors.bg, fog[0], fog[1]);
  scene.add(new HemisphereLight('#ffffff', colors.bg, sky));
  const sunLight = new DirectionalLight('#ffffff', sun);
  sunLight.position.set(...light);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.04;
  Object.assign(sunLight.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.5, far: 400 });
  const fill = new DirectionalLight('#ffffff', sun * 0.35); // from the other side, so no face is black
  fill.position.set(-light[0], light[1], -light[2]);
  scene.add(sunLight, fill);
  return scene;
}

// A line between two points that update() moves. Never culled, because its bounds change.
function movingLine(color) {
  const line = new Line(new BufferGeometry().setFromPoints([new Vector3(), new Vector3()]), new LineBasicMaterial({ color }));
  line.frustumCulled = false;
  line.setEnds = (a, b) => {
    const position = line.geometry.attributes.position;
    position.setXYZ(0, a.x, a.y, a.z);
    position.setXYZ(1, b.x, b.y, b.z);
    position.needsUpdate = true;
  };
  return line;
}

const aim = (camera, { position, target }, out) => {
  camera.position.set(position.x, position.y, position.z);
  out.set(target.x, target.y, target.z);
  camera.lookAt(out);
};

// ---------- peek advantage ----------
export const PEEK_CAMERAS = { overview: 'Overview', defender: "Defender's eyes", peeker: "Peeker's eyes" };

// update({ peekerDist, defenderDist, winner, camera }): winner is peekAdvantage().winner, camera a key of PEEK_CAMERAS.
export function peekScene(colors) {
  const scene = baseScene(colors, { fog: [45, 110], light: [12, 18, -5], shadowSize: 22, sky: 2.2, sun: 1.8 });
  const camera = new PerspectiveCamera(45, 16 / 9, 0.05, 300);
  const target = new Vector3();
  scene.add(ground(70, colors));
  scene.add(block({ x: -15, z: 0, width: 30, depth: 0.2, height: 3 }, colors)); // the wall; its corner is at the origin
  const defender = mannequin(colors.muted, colors);
  const peeker = mannequin(colors.muted, colors);
  shell(defender, PEEK_DEFAULTS.shoulder);
  shell(peeker, PEEK_DEFAULTS.shoulder);
  const sight = movingLine(colors.text);
  scene.add(defender, peeker, sight);

  function update({ peekerDist, defenderDist, winner, camera: view }) {
    const at = peekPositions({ peekerDist, defenderDist });
    defender.position.set(at.defender.x, 0, at.defender.z);
    peeker.position.set(at.peeker.x, 0, at.peeker.z);
    defender.lookAt(at.peeker.x, 0, at.peeker.z);
    peeker.lookAt(at.defender.x, 0, at.defender.z);
    const colorOf = (side) => (winner === 'even' ? colors.muted : winner === side ? colors.ok : colors.warn);
    paint(defender, colorOf('defender'));
    paint(peeker, colorOf('peeker'));

    const defenderEye = new Vector3(at.defender.x, EYE_HEIGHT, at.defender.z);
    const peekerEye = new Vector3(at.peeker.x, EYE_HEIGHT, at.peeker.z);
    sight.setEnds(defenderEye, peekerEye);
    // In a first-person view the camera is inside that player's head, so the player and the line are hidden.
    defender.visible = view !== 'defender';
    peeker.visible = view !== 'peeker';
    sight.visible = view === 'overview';
    if (view === 'overview') {
      camera.fov = 45;
      aim(camera, peekOverview(at), target);
    } else {
      camera.fov = 30; // a little zoomed in, so a sliver of the other player is easy to see
      const [eye, other] = view === 'defender' ? [defenderEye, peekerEye] : [peekerEye, defenderEye];
      aim(camera, { position: eye, target: other }, target);
    }
    camera.updateProjectionMatrix();
  }

  return { scene, camera, target, update, parts: { defender, peeker, sight } };
}

// ---------- counter-strafe ----------
// update({ x, v, accurate, shot }): x and v from lib/strafe.js, accurate = speed <= ACCURATE_SPEED, shot = show the tracer.
export function strafeScene(colors) {
  const scene = baseScene(colors, { fog: [25, 60], light: [5, 12, 8], shadowSize: 14 });
  const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 200);
  const target = new Vector3();
  aim(camera, { position: { x: 0, y: 2.8, z: 8.5 }, target: { x: 0, y: 1, z: -6 } }, target);
  scene.add(ground(60, colors));
  const end = strafeToWorld(600) + 0.8;
  for (const side of [-1, 1]) scene.add(block({ x: side * end, z: -1, width: 0.3, depth: 6, height: 0.5 }, colors)); // the ends of the lane
  const player = mannequin(colors.ok, colors);
  player.rotation.y = Math.PI; // faces away from the camera, down the range
  const enemy = mannequin(colors.muted, colors);
  enemy.position.z = -12;
  // The shot: a thin streak from the rifle to the target's chest, drawn on top because the player stands in front of it.
  const tracer = new Mesh(new CylinderGeometry(0.03, 0.03, 1, 6), new MeshBasicMaterial({ color: colors.text, depthTest: false }));
  tracer.renderOrder = 1;
  tracer.visible = false;
  scene.add(player, enemy, tracer);
  const chest = new Vector3(0, 1.35, -12);

  function update({ x, v, accurate, shot }) {
    player.position.x = strafeToWorld(x);
    player.rotation.z = -v * 0.12; // leans into the movement
    paint(player, accurate ? colors.ok : colors.warn);
    tracer.visible = shot;
    if (shot) {
      const muzzle = new Vector3(player.position.x - 0.07, 1.34, -0.75);
      tracer.position.addVectors(muzzle, chest).multiplyScalar(0.5);
      tracer.scale.y = muzzle.distanceTo(chest);
      tracer.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), chest.clone().sub(muzzle).normalize());
    }
  }

  return { scene, camera, target, update, parts: { player, enemy, tracer } };
}

// ---------- aim trainer ----------
// update({ target, radius, onTarget }): target in canvas units or null for none, radius in canvas units,
// onTarget = whether the cursor is on the tracking target; null for a flick target, which is just there to hit.
export function aimScene(colors) {
  const scene = baseScene(colors, { light: [5, 7, 14], shadowSize: 12, sky: 1.4, sun: 2 });
  const camera = new PerspectiveCamera(AIM_FOV, 16 / 9, 0.1, 100);
  const target = new Vector3();
  aim(camera, { position: { x: 0, y: 0, z: AIM_DISTANCE }, target: { x: 0, y: 0, z: 0 } }, target);
  // A room just larger than the 16 x 9 m wall the targets move on, so its floor and sides show the depth.
  const back = panel(17, 10, colors);
  back.position.z = -4;
  const bottom = panel(17, 8, colors);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.set(0, -5, 0);
  const left = panel(8, 10, colors);
  left.rotation.y = Math.PI / 2;
  left.position.set(-8.5, 0, 0);
  const right = panel(8, 10, colors);
  right.rotation.y = -Math.PI / 2;
  right.position.set(8.5, 0, 0);
  const ceiling = panel(17, 8, colors);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 5, 0);
  const sphere = ball(colors.accent);
  sphere.visible = false;
  scene.add(back, bottom, left, right, ceiling, sphere);

  function update({ target: point, radius, onTarget }) {
    sphere.visible = Boolean(point);
    if (!point) return;
    const at = aimToWorld(point);
    sphere.position.set(at.x, at.y, 0);
    sphere.scale.setScalar(radius * AIM_SCALE);
    paint(sphere, onTarget === null ? colors.accent : onTarget ? colors.ok : colors.warn);
  }

  return { scene, camera, target, update, parts: { sphere } };
}

// ---------- lineup map ----------
const LANDING_HEIGHT = { flash: 3 }; // a flash bursts in the air; everything else lands

// update({ selectedId, kind, showCallouts }), the same values MapStage gets.
// Also returns `labels` (callout names and where to show them) and `image` (the map picture for the ground);
// stage.js turns those into page elements, because they need the browser.
export function mapScene(map, colors) {
  const scene = baseScene(colors, { fog: [120, 260], light: [-30, 70, 45], shadowSize: 50, sky: 2.2, sun: 2.4 });
  const camera = new PerspectiveCamera(45, 1, 0.5, 500);
  const target = new Vector3();
  const land = floor(MAP_SIZE, colors);
  scene.add(land);
  const blocks = (BLOCKOUTS[map.slug] ?? []).map(blockToWorld);
  for (const b of blocks) scene.add(block(b, colors));

  const markers = map.lineups.map((lineup) => {
    const from = mapToWorld(lineup.from);
    const to = mapToWorld(lineup.to);
    const top = surfaceHeight(blocks, to);
    const marker = pin(colors);
    const effect = landing(lineup.kind, colors);
    marker.position.set(to.x, top, to.z);
    effect.position.set(to.x, top + (LANDING_HEIGHT[lineup.kind] ?? 0), to.z);
    scene.add(marker, effect);
    return { lineup, from, to, end: effect.position.y, marker, effect };
  });
  const thrower = mannequin(colors.warn, colors);
  const flight = new Group();
  scene.add(thrower, flight);
  const labelGroup = new Group();
  scene.add(labelGroup);
  const labels = map.callouts.map((callout) => {
    const at = mapToWorld(callout);
    return { text: callout.name, position: new Vector3(at.x, 1, at.z) };
  });

  let shown; // the lineup the camera was last moved to, so other changes keep the user's camera
  function update({ selectedId, kind, showCallouts }) {
    let selected = null;
    for (const m of markers) {
      const visible = !kind || m.lineup.kind === kind;
      const isSelected = visible && m.lineup.id === selectedId;
      if (isSelected) selected = m;
      m.marker.visible = visible && !isSelected;
      m.effect.visible = isSelected;
    }
    thrower.visible = Boolean(selected);
    disposeTree(flight);
    flight.clear();
    if (selected) {
      thrower.position.set(selected.from.x, 0, selected.from.z);
      thrower.lookAt(selected.to.x, 0, selected.to.z);
      flight.add(path(throwArc(selected.from, selected.to, { endHeight: selected.end }), colors.accent));
    }
    labelGroup.visible = showCallouts;
    const id = selected?.lineup.id ?? null;
    if (id !== shown) {
      shown = id;
      aim(camera, selected ? throwView(selected.from, selected.to) : MAP_OVERVIEW, target);
    }
  }

  return { scene, camera, target, update, labels, labelGroup, image: { url: map.imageUrl, material: land.material }, parts: { markers, thrower, flight } };
}
