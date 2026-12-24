import { useEffect, useRef, useState } from 'react';
import { canvasPoint } from '../lib/browser.js';
import { ROUND_SECONDS, FLICK_RADIUS, TRACK_RADIUS, spawnTarget, trackingTarget, isInside, accuracy, averageHitMs, onTargetPercent } from '../lib/aim.js';
import { aimScene } from '../lib/3d/scenes.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import { AIM_FOV } from '../lib/3d/world.js';
import HitMarker from '../components/HitMarker.jsx';
import Sandbox from '../components/Sandbox.jsx';
import Tabs from '../components/Tabs.jsx';

const W = 640;
const H = 360;
const INSTRUCTIONS = {
  flick: 'Click Start, then hit as many targets as you can in 30 seconds.',
  tracking: 'Click Start, then keep your cursor inside the moving circle.',
};
const NO_SCORE = { hits: 0, misses: 0, totalHitMs: 0, onTarget: 0 };
const MODES = [
  ['flick', 'Flick', 'Click the targets'],
  ['tracking', 'Tracking', 'Keep the cursor on the target'],
];

export default function AimTrainer() {
  const [mode, setMode] = useState('flick');
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  // Only what the results line shows; the round itself changes every frame and lives in `round`.
  const [score, setScore] = useState(NO_SCORE);
  const [lastHit, setLastHit] = useState(null); // where the hit marker goes: { x, y } on the canvas
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const canvasRef = useRef(null);
  const stageRef = useRef(null); // { view, stage } while the component is on the page
  const round = useRef(null);

  useEffect(() => {
    const view = aimScene(themeColors());
    const stage = createStage(canvasRef.current, view);
    stageRef.current = { view, stage };
    return () => stage.dispose();
  }, []);

  useEffect(() => {
    const { view, stage } = stageRef.current;
    const radius = mode === 'flick' ? FLICK_RADIUS : TRACK_RADIUS;
    if (!running) {
      view.update({ target: null, radius });
      stage.render();
      return undefined;
    }

    const r = round.current;
    let frame;
    let last = null;
    let shownOnTarget = 0;
    let shownSeconds = ROUND_SECONDS;
    const tick = (now) => {
      const gap = last === null ? 0 : now - last;
      last = now;
      const dt = Math.min(0.05, gap / 1000);
      // Time the cap drops (a background tab) is not part of the round, so it is not part of the time to a hit either.
      r.spawnedAt += Math.max(0, gap - 50);
      r.elapsed = Math.min(ROUND_SECONDS, r.elapsed + dt);
      if (mode === 'tracking') {
        r.target = trackingTarget(r.elapsed);
        r.inside = r.pointer !== null && isInside(r.pointer, r.target, TRACK_RADIUS);
        if (r.inside) r.onTarget += dt;
        const percent = onTargetPercent(r.onTarget, r.elapsed);
        if (percent !== shownOnTarget) {
          shownOnTarget = percent;
          setScore({ ...NO_SCORE, onTarget: percent });
        }
      }
      if (r.elapsed >= ROUND_SECONDS) {
        setRunning(false);
        setFinished(true);
        return;
      }
      const seconds = Math.ceil(ROUND_SECONDS - r.elapsed);
      if (seconds !== shownSeconds) {
        shownSeconds = seconds;
        setSecondsLeft(seconds);
      }
      view.update({ target: r.target, radius, onTarget: mode === 'flick' ? null : r.inside });
      stage.render();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, mode]);

  function start() {
    round.current = { elapsed: 0, target: spawnTarget(), spawnedAt: performance.now(), pointer: null, inside: false, onTarget: 0, hits: 0, misses: 0, totalHitMs: 0 };
    setScore(NO_SCORE);
    setLastHit(null);
    setSecondsLeft(ROUND_SECONDS);
    setFinished(false);
    setRunning(true);
  }

  function stop() {
    setRunning(false);
    setFinished(true);
  }

  // back to before the first round, in the same drill
  function reset() {
    setRunning(false);
    setFinished(false);
    setScore(NO_SCORE);
    setSecondsLeft(ROUND_SECONDS);
  }

  function pointerDown(event) {
    if (!running || event.button !== 0) return;
    const r = round.current;
    const point = canvasPoint(canvasRef.current, event, W, H);
    if (mode === 'tracking') {
      r.pointer = point;
      return;
    }
    const now = performance.now();
    if (isInside(point, r.target, FLICK_RADIUS)) {
      r.hits += 1;
      r.totalHitMs += now - r.spawnedAt;
      r.target = spawnTarget();
      r.spawnedAt = now;
      setLastHit(point);
    } else {
      r.misses += 1;
    }
    setScore({ ...NO_SCORE, hits: r.hits, misses: r.misses, totalHitMs: r.totalHitMs });
  }

  function pointerMove(event) {
    if (running && mode === 'tracking') round.current.pointer = canvasPoint(canvasRef.current, event, W, H);
  }

  // A cursor that left the canvas is not on the target, wherever it last was.
  function pointerLeave() {
    if (round.current) round.current.pointer = null;
  }

  // [label, value] for the drill being shown
  const results =
    mode === 'flick'
      ? [
          ['Hits', score.hits],
          ['Accuracy', `${accuracy(score.hits, score.misses)}%`],
          ['Avg. time per hit', `${averageHitMs(score.totalHitMs, score.hits)} ms`],
        ]
      : [['On target', `${score.onTarget}%`]];
  const config = [
    `Game Sense aim trainer: ${mode} drill, ${ROUND_SECONDS} s, ${AIM_FOV}° vertical FOV`,
    ...(finished ? results.map(([label, value]) => `${label}: ${value}`) : []),
  ].join('\n');

  return (
    <Sandbox title="Aim trainer" onReset={reset} config={config}>
      <div className="aim">
        <div className="sandbox-toolbar">
          <Tabs
            label="Drill mode"
            options={MODES}
            value={mode}
            disabled={running}
            onChange={(next) => {
              setMode(next);
              setFinished(false);
              setScore(NO_SCORE);
            }}
          />
          <button type="button" className="btn btn-primary" onClick={running ? stop : start}>
            {running ? 'Stop' : 'Start'}
          </button>
        </div>
        <div className="sandbox-section aim-view">
          {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so the targets cannot be shown.</p>}
          <div className="scene-wrap">
            <canvas ref={canvasRef} className="scene aim-canvas" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerLeave={pointerLeave} />
            {running && (
              <span className="scene-hud" aria-hidden="true">
                {secondsLeft}
              </span>
            )}
            {running && lastHit && <HitMarker key={score.hits} style={{ left: `${(lastHit.x / W) * 100}%`, top: `${(lastHit.y / H) * 100}%` }} />}
            {/* keyed by mode, so the new drill's words and numbers fade in */}
            {!running && !finished && (
              <p key={mode} className="scene-message mode-content">
                {INSTRUCTIONS[mode]}
              </p>
            )}
            {/* the round's result, large; screen readers get it from the status line below */}
            {finished && (
              <p className="scene-message aim-score" aria-hidden="true">
                <strong>{results[0][1]}</strong>
                <span>{results[0][0]}</span>
                <span>{results.slice(1).map(([label, value]) => `${label}: ${value}`).join(' · ')}</span>
              </p>
            )}
          </div>
        </div>
        <div className="sandbox-section aim-results" role="status">
          {finished && <strong>Round finished.</strong>}
          <dl key={mode} className="readouts readouts-row mode-content">
            {[...results, ['FOV (vertical)', `${AIM_FOV}°`]].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Sandbox>
  );
}
