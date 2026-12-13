// The solid parts of each seed map, for the 3D lineup view, keyed by map slug. Rectangles are in the map image's
// own units (training-yard.svg is 1000 x 1000, the same numbers as its <rect>s); heights are in metres.
// A map without an entry (for example one an admin adds) shows its image on the ground with no buildings.
export const BLOCKOUTS = {
  'training-yard': [
    // the outer wall (the image's 12-unit border)
    { x: 14, y: 14, w: 972, h: 12, height: 3 },
    { x: 14, y: 974, w: 972, h: 12, height: 3 },
    { x: 14, y: 26, w: 12, h: 948, height: 3 },
    { x: 974, y: 26, w: 12, h: 948, height: 3 },
    // the Window building: two blocks with a low sill in the gap between them
    { x: 380, y: 170, w: 90, h: 70, height: 5 },
    { x: 530, y: 170, w: 90, h: 70, height: 5 },
    { x: 470, y: 170, w: 60, h: 70, height: 1.1 },
    // the buildings between the lanes and beside the attacker spawn
    { x: 280, y: 380, w: 120, h: 400, height: 5 },
    { x: 600, y: 380, w: 120, h: 400, height: 5 },
    { x: 60, y: 840, w: 220, h: 100, height: 4 },
    { x: 720, y: 840, w: 220, h: 100, height: 4 },
    // the crates on A and B
    { x: 120, y: 150, w: 50, h: 50, height: 2 },
    { x: 830, y: 250, w: 50, h: 50, height: 2 },
  ],
};
