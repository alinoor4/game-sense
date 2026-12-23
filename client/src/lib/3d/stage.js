// Puts a view from scenes.js on a <canvas>. Browser only (WebGL), so it has no unit tests; scenes.js holds the logic.
import { CanvasTexture, SRGBColorSpace, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { cssVar } from '../browser.js';
import { disposeTree } from './models.js';

// The theme colours the scene builders take, read from styles.css. `text` draws bright things (lines, flashes), so it
// takes the heading colour.
export function themeColors() {
  const names = { bg: '--bg', surface: '--surface', surface2: '--surface-2', border: '--line', text: '--heading', muted: '--muted', accent: '--accent', ok: '--ok', warn: '--warn', danger: '--danger' };
  return Object.fromEntries(Object.entries(names).map(([key, name]) => [key, cssVar(name)]));
}

let webgl;
// Whether this browser can draw 3D at all (WebGL 2 can be missing or switched off). Checked once.
export function webglAvailable() {
  if (webgl === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    webgl = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext(); // give the test context back at once
  }
  return webgl;
}

const NO_STAGE = { render() {}, dispose() {} };

// Draws `view` on `canvas` and keeps the drawing sized to the canvas's CSS box (give the canvas a CSS aspect-ratio).
// Options: orbit = drag to turn, wheel or pinch to zoom, around view.target.
// Also handled when the view has them: view.labels (names shown over the canvas, as .map-callout),
// view.image (a picture loaded onto view.image.material).
// Returns { render, dispose }: call render() after view.update(), and dispose() in the effect's cleanup.
// If WebGL fails it returns a stage that does nothing, so the page keeps working with its text results.
export function createStage(canvas, view, { orbit = false } = {}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true });
  } catch {
    return NO_STAGE;
  }
  const { scene, camera } = view;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;

  let labels = null;
  if (view.labels) {
    labels = new CSS2DRenderer();
    labels.domElement.className = 'scene-labels';
    labels.domElement.setAttribute('aria-hidden', 'true'); // the page lists the same names as text
    canvas.after(labels.domElement);
    for (const { text, position } of view.labels) {
      const element = document.createElement('span');
      element.className = 'map-callout';
      element.textContent = text;
      const label = new CSS2DObject(element);
      label.position.copy(position);
      view.labelGroup.add(label);
    }
  }

  const draw = () => {
    renderer.render(scene, camera);
    labels?.render(scene, camera);
  };

  let controls = null;
  if (orbit) {
    controls = new OrbitControls(camera, canvas);
    controls.target = view.target; // the same Vector3, so update() moving the target moves the pivot
    controls.maxPolarAngle = Math.PI * 0.47; // never below the ground
    controls.minDistance = 4;
    controls.maxDistance = 160;
    controls.addEventListener('change', draw);
    canvas.style.touchAction = 'pan-y'; // on a phone a vertical swipe still scrolls the page; a sideways drag turns the view
  }

  let disposed = false;
  if (view.image) {
    const picture = new Image();
    picture.crossOrigin = 'anonymous'; // an image from another site loads only if it allows it; otherwise the ground stays plain
    picture.onload = () => {
      if (disposed) return;
      // Through a 2048 px canvas, so SVG, PNG, JPG and WebP all become a sharp, square texture.
      const square = document.createElement('canvas');
      square.width = square.height = 2048;
      square.getContext('2d').drawImage(picture, 0, 0, 2048, 2048);
      const texture = new CanvasTexture(square);
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const { material } = view.image;
      material.map = texture;
      material.color.set('#ffffff');
      material.needsUpdate = true;
      draw();
    };
    picture.src = view.image.url;
  }

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    labels?.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    render() {
      controls?.update(); // picks up a camera that update() moved
      draw();
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      controls?.dispose();
      labels?.domElement.remove();
      disposeTree(scene);
      // Not forceContextLoss(): in development React runs every effect twice on the same canvas,
      // and a lost context cannot be used again. The context goes away with the canvas.
      renderer.dispose();
    },
  };
}
