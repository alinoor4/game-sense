import { useEffect, useRef, useState } from 'react';
import { canvasPoint } from '../lib/browser.js';
import { ROUND_SECONDS, FLICK_RADIUS, TRACK_RADIUS, spawnTarget, trackingTarget, isInside, accuracy, averageHitMs, onTargetPercent } from '../lib/aim.js';
import { aimScene } from '../lib/3d/scenes.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import Field from '../components/Field.jsx';

const W = 640;
const H = 360;
const INSTRUCTIONS = {
  flick: 'Click Start, then hit as many targets as you can in 30 seconds.',
  tracking: 'Click Start, then keep your cursor inside the moving circle.',
};
const NO_SCORE = { hits: 0, misses: 0, totalHitMs: 0, onTarget: 0 };

export default function AimTrainer() {
  const [mode, setMode] = useState('flick');
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  // Only what the results line shows; the round itself changes every frame and lives in `round`.
  const [score, setScore] = useState(NO_SCORE);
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
      view.update({ target: null, radius, hot: true });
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
      view.update({ target: r.target, radius, hot: mode === 'flick' || r.inside });
      stage.render();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, mode]);

  function start() {
    round.current = { elapsed: 0, target: spawnTarget(), spawnedAt: performance.now(), pointer: null, inside: false, onTarget: 0, hits: 0, misses: 0, totalHitMs: 0 };
    setScore(NO_SCORE);
    setSecondsLeft(ROUND_SECONDS);
    setFinished(false);
    setRunning(true);
  }

  function stop() {
    setRunning(false);
    setFinished(true);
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

  return (
    <div className="stack">
      <div className="row demo-controls">
        <Field label="Mode">
          <select
            value={mode}
            disabled={running}
            onChange={(e) => {
              setMode(e.target.value);
              setFinished(false);
              setScore(NO_SCORE);
            }}
          >
            <option value="flick">Flick (click the targets)</option>
            <option value="tracking">Tracking (keep the cursor on the target)</option>
          </select>
        </Field>
        <button type="button" className="btn btn-primary" onClick={running ? stop : start}>
          {running ? 'Stop' : 'Start'}
        </button>
      </div>
      <p>{INSTRUCTIONS[mode]}</p>
      {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so the targets cannot be shown.</p>}
      <div className="scene-wrap">
        <canvas ref={canvasRef} className="scene aim-canvas" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerLeave={pointerLeave} />
        {running && (
          <span className="scene-hud" aria-hidden="true">
            {secondsLeft}
          </span>
        )}
        {!running && !finished && <span className="scene-message">Press Start</span>}
      </div>
      <div className="demo-stats" role="status">
        {finished && <strong>Round finished.</strong>}
        {mode === 'flick' ? (
          <>
            <span>Hits: {score.hits}</span>
            <span>Accuracy: {accuracy(score.hits, score.misses)}%</span>
            <span>Average time per hit: {averageHitMs(score.totalHitMs, score.hits)} ms</span>
          </>
        ) : (
          <span>On target: {score.onTarget}%</span>
        )}
      </div>
    </div>
  );
}
