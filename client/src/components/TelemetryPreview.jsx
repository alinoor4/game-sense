import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_CROSSHAIR, crosshairRects } from '../lib/crosshair.js';
import { cmPer360 } from '../lib/sensitivity.js';
import HitMarker from './HitMarker.jsx';

// Example settings to compare, not any player's real ones.
const PRESETS = [
  { label: 'Low', game: 'valorant', dpi: 800, sens: 0.25 },
  { label: 'Medium', game: 'valorant', dpi: 800, sens: 0.4 },
  { label: 'High', game: 'valorant', dpi: 800, sens: 0.8 },
];
const PAD_DEGREES = 90; // the width of the pad stands for a 90° turn
// Positions are shares of the pad's width and height, from its centre.
const SPOTS = [[0.3, -0.2], [-0.28, 0.16], [0.14, 0.2], [-0.36, -0.2], [0.38, 0.12], [-0.06, -0.26]];
const HIT_RADIUS = 20; // px; the target is drawn 28 px wide, so a near miss still counts
const DEMO_SHOTS = 3; // then it stops and leaves the next target to the visitor
const DEMO_PAUSE = 900; // ms before each flick, so the eye finds the target first
const FIRST_PAUSE = 2000; // the first one also waits until the page's entrance is over

const demoShots = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DEMO_SHOTS);
const place = ([x, y]) => ({ left: `${50 + x * 100}%`, top: `${50 + y * 100}%` });

export default function TelemetryPreview() {
  const [picked, setPicked] = useState(1);
  const [peeked, setPeeked] = useState(null); // the preset under the mouse, shown before it is picked
  const [demo, setDemo] = useState(demoShots); // shots the crosshair still takes by itself
  const [aim, setAim] = useState([0, 0]);
  const [pointer, setPointer] = useState(null); // where the visitor aims; null when the mouse is elsewhere
  const [shots, setShots] = useState(0); // targets hit by anyone: the next one is at SPOTS[shots]
  const [score, setScore] = useState(0); // targets hit by the visitor

  const preset = PRESETS[peeked ?? picked];
  const cm360 = cmPer360(preset);
  const flickMs = cmPer360(PRESETS[picked]) * 30; // slow enough to follow; the same hand speed turns faster at a higher sensitivity
  const target = SPOTS[shots % SPOTS.length];
  const held = pointer !== null;

  useEffect(() => {
    if (demo === 0 || held) return undefined;
    const pause = shots === 0 ? FIRST_PAUSE : DEMO_PAUSE;
    const flick = setTimeout(() => setAim(target), pause);
    const shot = setTimeout(() => {
      setShots((n) => n + 1);
      setDemo((n) => n - 1);
    }, pause + flickMs);
    return () => {
      clearTimeout(flick);
      clearTimeout(shot);
    };
  }, [demo, held, shots, target, flickMs]);

  const pointOf = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { box, at: [(event.clientX - box.left) / box.width - 0.5, (event.clientY - box.top) / box.height - 0.5] };
  };

  function onPointerDown(event) {
    const { box, at } = pointOf(event);
    setDemo(0);
    setAim(at); // on a touch screen nothing follows the finger, so the crosshair jumps to the tap
    if (Math.hypot((at[0] - target[0]) * box.width, (at[1] - target[1]) * box.height) > HIT_RADIUS) return;
    setShots(shots + 1);
    setScore(score + 1);
  }

  const [x, y] = pointer ?? aim;
  const turn = held ? Math.abs(x) * PAD_DEGREES : null;

  return (
    <div className="telemetry">
      <div className="row row-between">
        <span className="stat-label">Try your aim</span>
        <div className="row" role="group" aria-label="Sensitivity preset">
          {PRESETS.map((p, i) => (
            <button
              key={p.label}
              type="button"
              className="btn btn-small"
              aria-pressed={i === picked}
              onClick={() => {
                setPicked(i);
                setDemo(demoShots()); // shows the new speed
              }}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPeeked(i)}
              onPointerLeave={() => setPeeked(null)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="telemetry-pad"
        onPointerMove={(event) => event.pointerType === 'mouse' && setPointer(pointOf(event).at)}
        onPointerLeave={() => {
          if (held) setAim(pointer);
          setPointer(null);
        }}
        onPointerDown={onPointerDown}
      >
        <span key={shots} className="telemetry-target" style={place(target)} />
        {shots > 0 && <HitMarker key={`hit-${shots}`} style={place(SPOTS[(shots - 1) % SPOTS.length])} />}
        {/* as large as the pad, so a percentage moves it by a share of the pad */}
        <div className="telemetry-aim" style={{ transform: `translate(${x * 100}%, ${y * 100}%)`, transitionDuration: demo > 0 && !held ? `${flickMs}ms` : '0s' }}>
          <svg viewBox="-10 -10 20 20" width="40" height="40" aria-hidden="true">
            {crosshairRects(DEFAULT_CROSSHAIR).map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </svg>
        </div>
        {demo === 0 && score === 0 && <span className="telemetry-hint">Your turn: click the target</span>}
      </div>

      <dl className="telemetry-readout">
        <div>
          <dt className="stat-label">cm/360</dt>
          <dd>{cm360.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="stat-label">DPI × sens</dt>
          <dd>
            {preset.dpi} × {preset.sens}
          </dd>
        </div>
        <div>
          <dt className="stat-label">{turn === null ? '90° flick' : `${turn.toFixed(0)}° turn`}</dt>
          <dd>{((cm360 * (turn ?? 90)) / 360).toFixed(1)} cm</dd>
        </div>
      </dl>
      <p className="muted telemetry-note">
        {score > 0 ? (
          <>
            {score} {score === 1 ? 'hit' : 'hits'}. Ready for 30 seconds? <Link to="/tools/aim-trainer">Aim trainer →</Link>
          </>
        ) : (
          <>
            Example Valorant settings. The box is 90° wide. <Link to="/tools/sensitivity">Use yours →</Link>
          </>
        )}
      </p>
    </div>
  );
}
