import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_CROSSHAIR, crosshairRects } from '../lib/crosshair.js';
import { cmPer360 } from '../lib/sensitivity.js';

// Example settings to compare, not any player's real ones.
const PRESETS = [
  { label: 'Low', game: 'valorant', dpi: 800, sens: 0.25 },
  { label: 'Medium', game: 'valorant', dpi: 800, sens: 0.4 },
  { label: 'High', game: 'valorant', dpi: 800, sens: 0.8 },
];
const PAD_DEGREES = 90; // the width of the pad stands for a 90° turn
const SWEEP = [{ transform: 'translateX(-90px)' }, { transform: 'translateX(90px)' }];

export default function TelemetryPreview() {
  const [picked, setPicked] = useState(1);
  const [peeked, setPeeked] = useState(null); // the preset under the mouse, shown before it is picked
  const [turn, setTurn] = useState(null); // degrees from the centre to the pointer; null when it is elsewhere
  const aimRef = useRef(null);
  const sweepRef = useRef(null);
  const sweep = useRef(null);

  const preset = PRESETS[peeked ?? picked];
  const cm360 = cmPer360(preset);

  // Left alone, the crosshair sweeps by itself. Not for readers who asked for less motion.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    sweep.current = sweepRef.current.animate(SWEEP, { duration: 1800, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    return () => sweep.current.cancel();
  }, []);

  // The same hand speed turns further at a higher sensitivity, so the sweep speeds up with it (about 1× at Medium).
  useEffect(() => {
    sweep.current?.updatePlaybackRate(40 / cm360);
  }, [cm360]);

  function onPointerMove(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    aimRef.current.style.transition = 'none'; // under the pointer it follows 1:1
    aimRef.current.style.transform = `translate(${x}px, ${y}px)`;
    setTurn((Math.abs(x) / box.width) * PAD_DEGREES);
  }

  function onPointerLeave() {
    aimRef.current.style.transition = ''; // and glides back
    aimRef.current.style.transform = '';
    setTurn(null);
    sweep.current?.play();
  }

  return (
    <div className="telemetry">
      <div className="row row-between">
        <span className="stat-label">Telemetry preview</span>
        <div className="row" role="group" aria-label="Sensitivity preset">
          {PRESETS.map((p, i) => (
            <button
              key={p.label}
              type="button"
              className="btn btn-small"
              aria-pressed={i === picked}
              onClick={() => setPicked(i)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPeeked(i)}
              onPointerLeave={() => setPeeked(null)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="telemetry-pad" onPointerEnter={() => sweep.current?.cancel()} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
        <div ref={aimRef} className="telemetry-aim">
          <div ref={sweepRef}>
            <svg viewBox="-10 -10 20 20" width="40" height="40" aria-hidden="true">
              {crosshairRects(DEFAULT_CROSSHAIR).map((r, i) => (
                <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} />
              ))}
            </svg>
          </div>
        </div>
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
        Example Valorant settings. The box is 90° wide. <Link to="/tools/sensitivity">Use yours →</Link>
      </p>
    </div>
  );
}
