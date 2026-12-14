// The 3D models, built in code from simple shapes (no model files, nothing taken from a game).
// Every function returns a three.js object centred on the origin, standing on y = 0, ready to be positioned.
import {
  BoxGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  EdgesGeometry,
  GridHelper,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';

export const EYE_HEIGHT = 1.66;

// Flat-shaded, matte: the low-poly look that matches the site's plain style.
const solid = (color, extra = {}) => new MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, ...extra });

function part(geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// A capsule from point a to point b ([x, y, z]), for arms and legs.
function limb(a, b, radius, material) {
  const start = new Vector3(...a);
  const end = new Vector3(...b);
  const mesh = part(new CapsuleGeometry(radius, start.distanceTo(end), 3, 8), material);
  mesh.position.addVectors(start, end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), end.sub(start).normalize());
  return mesh;
}

// A training mannequin holding a rifle: 1.8 m tall, feet on y = 0, facing +z (so object.lookAt(point) turns it to face the point).
// The body is one material, so paint() recolours the whole figure; visor and rifle stay dark.
export function mannequin(color, colors) {
  const body = solid(color);
  const dark = solid(colors.surface2);
  const figure = new Group();
  for (const side of [-1, 1]) {
    figure.add(limb([0.1 * side, 0.12, 0], [0.1 * side, 0.92, 0], 0.085, body)); // leg
    figure.add(part(new BoxGeometry(0.12, 0.08, 0.27), body, 0.1 * side, 0.04, 0.05)); // foot
  }
  figure.add(part(new BoxGeometry(0.34, 0.18, 0.2), body, 0, 0.96, 0)); // hips
  const torso = part(new CylinderGeometry(0.21, 0.16, 0.5, 8), body, 0, 1.24, 0);
  torso.scale.z = 0.65;
  figure.add(torso);
  figure.add(part(new CylinderGeometry(0.05, 0.06, 0.1, 6), body, 0, 1.52, 0)); // neck
  figure.add(part(new IcosahedronGeometry(0.125, 1), body, 0, 1.66, 0)); // head
  figure.add(part(new BoxGeometry(0.17, 0.055, 0.06), dark, 0, 1.69, 0.095)); // visor: shows which way it faces
  figure.add(part(new BoxGeometry(0.06, 0.1, 0.8), dark, 0.07, 1.34, 0.3)); // rifle
  figure.add(limb([0.21, 1.44, 0], [0.25, 1.22, 0.08], 0.06, body)); // right upper arm
  figure.add(limb([0.25, 1.22, 0.08], [0.08, 1.3, 0.14], 0.05, body)); // right forearm, hand on the grip
  figure.add(limb([-0.21, 1.44, 0], [-0.16, 1.24, 0.26], 0.06, body)); // left upper arm
  figure.add(limb([-0.16, 1.24, 0.26], [0.05, 1.32, 0.46], 0.05, body)); // left forearm, hand under the barrel
  figure.userData.body = body;
  return figure;
}

// Changes a model's body colour (a mannequin, a ball), and its shell if it has one.
export function paint(model, color) {
  model.userData.body.color.set(color);
  model.userData.shell?.color.set(color);
}

// A see-through column around a mannequin with a ring on the ground: the space a player takes up in lib/peek.js,
// which is wider than the figure. It makes "how much of the other player can I see" visible.
export function shell(model, radius) {
  const material = new MeshBasicMaterial({ color: model.userData.body.color, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide });
  const column = new Mesh(new CylinderGeometry(radius, radius, 1.8, 32, 1, true), material);
  column.position.y = 0.9;
  const ring = new Mesh(new RingGeometry(radius - 0.05, radius, 40), model.userData.body);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  model.add(column, ring);
  model.userData.shell = material;
}

// A solid box (wall, building, crate) with outlined edges. { x, z } is the centre of its footprint; it starts at height `base`.
export function block({ x, z, width, depth, height, base = 0 }, colors) {
  const geometry = new BoxGeometry(width, height, depth);
  const box = part(geometry, solid(colors.surface2), x, base + height / 2, z);
  box.receiveShadow = true;
  box.add(new LineSegments(new EdgesGeometry(geometry), new LineBasicMaterial({ color: colors.border })));
  return box;
}

// A flat square floor that takes shadows. The lineup map puts its image on it as a texture.
export function floor(size, colors) {
  const mesh = new Mesh(new PlaneGeometry(size, size), solid(colors.surface, { flatShading: false, roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

// Open ground: the floor with a 1 m grid.
export function ground(size, colors) {
  const grid = new GridHelper(size, size, colors.border, colors.border);
  grid.position.y = 0.005;
  const group = new Group();
  group.add(floor(size, colors), grid);
  return group;
}

// A flat panel with a grid (a wall or floor of the aim trainer's room), facing +z until rotated.
export function panel(width, height, colors) {
  const group = new Group();
  const surface = new Mesh(new PlaneGeometry(width, height), solid(colors.surface, { flatShading: false, roughness: 1 }));
  surface.receiveShadow = true;
  const grid = new GridHelper(Math.max(width, height), Math.max(width, height), colors.border, colors.border);
  grid.rotation.x = Math.PI / 2;
  grid.position.z = 0.005;
  grid.scale.set(width / Math.max(width, height), 1, height / Math.max(width, height));
  group.add(surface, grid);
  return group;
}

// An aim target: a smooth ball of radius 1 (scale it), with one body material for paint().
export function ball(color) {
  const material = new MeshStandardMaterial({ color, roughness: 0.35 });
  const mesh = part(new SphereGeometry(1, 32, 20), material);
  mesh.userData.body = material;
  return mesh;
}

// The marker for a lineup that is not selected: a pin pointing down at the landing spot.
export function pin(colors) {
  const material = solid(colors.accent);
  const group = new Group();
  const cone = part(new ConeGeometry(0.7, 1.8, 8), material, 0, 2.6, 0);
  cone.rotation.x = Math.PI;
  const base = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: colors.accent, transparent: true, opacity: 0.35 }));
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.03;
  group.add(cone, base);
  return group;
}

// What a lineup does where it lands, one shape per kind from LINEUP_KINDS. Unknown kinds get the grenade.
export function landing(kind, colors) {
  const group = new Group();
  if (kind === 'smoke') {
    const cloud = solid(colors.muted, { transparent: true, opacity: 0.9 });
    const puffs = [[0, 1.9, 0, 2.3], [1.7, 1.5, 0.6, 1.8], [-1.6, 1.6, 0.4, 1.9], [0.5, 1.4, -1.7, 1.8], [-0.6, 1.3, 1.7, 1.7], [0.2, 3.4, 0.3, 1.7], [1.1, 1.2, 1.6, 1.3]];
    for (const [x, y, z, r] of puffs) group.add(part(new IcosahedronGeometry(r, 1), cloud, x, y, z));
  } else if (kind === 'flash') {
    const glow = new MeshBasicMaterial({ color: colors.text });
    group.add(part(new IcosahedronGeometry(0.45, 0), glow, 0, 0, 0));
    const ray = new MeshBasicMaterial({ color: colors.warn });
    for (let i = 0; i < 6; i += 1) {
      const spike = part(new BoxGeometry(0.08, 0.08, 3.2), ray);
      spike.rotation.set(i * 1.1, i * 0.7, 0);
      group.add(spike);
    }
  } else if (kind === 'molotov') {
    const fire = new Mesh(new CircleGeometry(3, 32), new MeshBasicMaterial({ color: colors.danger, transparent: true, opacity: 0.55 }));
    fire.rotation.x = -Math.PI / 2;
    fire.position.y = 0.03;
    group.add(fire);
    const flame = solid(colors.warn);
    const flames = [[0, 0, 1.4], [1.4, 0.6, 1], [-1.3, 0.8, 1.1], [0.7, -1.5, 0.9], [-0.8, -1.2, 1.2], [2.1, -0.7, 0.7], [-2.0, -0.2, 0.8]];
    for (const [x, z, h] of flames) group.add(part(new ConeGeometry(0.35, h, 6), flame, x, h / 2, z));
  } else if (kind === 'ability') {
    const glow = solid(colors.accent);
    const ring = part(new TorusGeometry(1.3, 0.14, 8, 32), glow, 0, 1.5, 0);
    group.add(ring, part(new IcosahedronGeometry(0.35, 0), glow, 0, 1.5, 0));
  } else {
    group.add(part(new SphereGeometry(0.3, 12, 8), solid(colors.text), 0, 0.3, 0));
    const blast = new Mesh(new RingGeometry(1.8, 2.2, 40), new MeshBasicMaterial({ color: colors.warn, transparent: true, opacity: 0.8 }));
    blast.rotation.x = -Math.PI / 2;
    blast.position.y = 0.03;
    group.add(blast);
  }
  return group;
}

// A tube along points [{ x, y, z }] (a throw's flight path).
export function path(points, color) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(p.x, p.y, p.z)));
  const tube = new Mesh(new TubeGeometry(curve, 80, 0.14, 6), new MeshBasicMaterial({ color }));
  tube.castShadow = true;
  return tube;
}

// Frees the GPU memory of everything under `root`. three.js does not do this by itself.
export function disposeTree(root) {
  root.traverse((object) => {
    object.geometry?.dispose();
    for (const material of [object.material].flat()) {
      material?.map?.dispose();
      material?.dispose();
    }
    if (object.isLight) object.dispose();
  });
}
