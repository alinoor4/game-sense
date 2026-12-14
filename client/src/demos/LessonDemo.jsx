import { lazy, Suspense } from 'react';
import { DEMO_LABELS } from '../lib/constants.js';
import CrosshairCompare from './CrosshairCompare.jsx';

// The 3D demos bring three.js with them, so the browser downloads them only for a lesson that shows one.
const AimTrainer = lazy(() => import('./AimTrainer.jsx'));
const PeekAdvantage = lazy(() => import('./PeekAdvantage.jsx'));
const CounterStrafe = lazy(() => import('./CounterStrafe.jsx'));

const DEMO_COMPONENTS = {
  'aim-trainer': AimTrainer,
  'peek-advantage': PeekAdvantage,
  'counter-strafe': CounterStrafe,
  'crosshair-compare': CrosshairCompare,
};

// Renders the interactive demo a lesson asks for. Unknown or empty names render nothing.
export default function LessonDemo({ name }) {
  const Demo = DEMO_COMPONENTS[name];
  if (!Demo) return null;
  return (
    <section className="demo" aria-label={DEMO_LABELS[name]}>
      <h2>Try it: {DEMO_LABELS[name]}</h2>
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Demo />
      </Suspense>
    </section>
  );
}
