import { useEffect, useRef, useState } from 'react';
import { ACCURATE_SPEED, STANDING, strafeStep, judgeShot } from '../lib/strafe.js';
import { strafeScene } from '../lib/3d/scenes.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import HitMarker from '../components/HitMarker.jsx';
import Sandbox from '../components/Sandbox.jsx';

const SHOT_MS = 150;
const ENEMY = { left: '50%', top: '44%' }; // where the camera, which never moves, shows the player being shot at

export default function CounterStrafe() {
  const [aDown, setADown] = useState(false);
  const [dDown, setDDown] = useState(false);
  const [message, setMessage] = useState('');
  const [streak, setStreak] = useState(0);
  const canvasRef = useRef(null);
  const fillRef = useRef(null);
  // The animation loop reads these every frame; the two states above only light up the keycaps.
  const keys = useRef({ a: false, d: false });
  const player = useRef(STANDING);
  const shotAt = useRef(-Infinity);

  useEffect(() => {
    const view = strafeScene(themeColors());
    const stage = createStage(canvasRef.current, view);
    // Read once: on unmount React empties refs before this effect's cleanup stops the loop, so a last frame can still run.
    const fill = fillRef.current;
    let frame;
    let last = null;
    let drawn = '';
    const tick = (now) => {
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      player.current = strafeStep(player.current, (keys.current.d ? 1 : 0) - (keys.current.a ? 1 : 0), dt, now);
      const { x, v } = player.current;
      const speed = Math.abs(v);
      const accurate = speed <= ACCURATE_SPEED;
      const shot = now - shotAt.current < SHOT_MS;
      fill.style.width = `${speed * 100}%`;
      fill.classList.toggle('too-fast', !accurate);
      // Drawing 3D costs more than 2D: only when something on screen changed.
      const state = `${x} ${accurate} ${shot}`;
      if (state !== drawn) {
        drawn = state;
        view.update({ x, v, accurate, shot });
        stage.render();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      stage.dispose();
    };
  }, []);

  function press(key, down) {
    keys.current[key] = down;
    (key === 'a' ? setADown : setDDown)(down);
  }

  function shoot() {
    const now = performance.now();
    const pct = Math.round(Math.abs(player.current.v) * 100);
    const result = judgeShot(player.current, now);
    shotAt.current = now;
    if (result === 'clean') {
      setMessage(`Clean counter-strafe: shot at ${pct}% speed.`);
      setStreak((n) => n + 1);
    } else if (result === 'still') {
      setMessage('Accurate, but you were already standing still. Strafe first, then stop.');
    } else {
      setMessage(`Too early: you were still moving at ${pct}% speed.`);
      setStreak(0);
    }
  }

  function keyDown(event) {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) shoot();
    } else if (event.code === 'KeyA') {
      press('a', true);
    } else if (event.code === 'KeyD') {
      press('d', true);
    }
  }

  function keyUp(event) {
    if (event.code === 'KeyA') press('a', false);
    else if (event.code === 'KeyD') press('d', false);
  }

  // Focus moving to a button inside the box keeps the keys held; leaving the box releases them.
  function blur(event) {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    press('a', false);
    press('d', false);
  }

  function reset() {
    player.current = STANDING;
    shotAt.current = -Infinity;
    press('a', false);
    press('d', false);
    setMessage('');
    setStreak(0);
  }

  // Mouse and touch: the button is held like the key.
  const hold = (key) => ({
    onPointerDown: (event) => event.button === 0 && press(key, true),
    onPointerUp: () => press(key, false),
    onPointerLeave: () => press(key, false),
  });

  const config = [`Game Sense counter-strafe drill: ${streak} clean in a row`, message].filter(Boolean).join('\n');

  return (
    <Sandbox title="Strafing" onReset={reset} config={config}>
      <div className="sandbox-section">
        <p>Click the box, then hold A or D to strafe. To stop fast, tap the opposite key, then press Space to shoot. Shoot inside the green zone.</p>
        {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so the player cannot be shown. The speed bar and results still work.</p>}
      </div>
      <div className="strafe-area" tabIndex={0} role="group" aria-label="Counter-strafe practice area" onKeyDown={keyDown} onKeyUp={keyUp} onBlur={blur}>
        <div className="sandbox-section sandbox-output">
          <div className="scene-wrap">
            <canvas ref={canvasRef} className="scene" onPointerDown={(event) => event.button === 0 && shoot()} />
            {streak > 0 && <HitMarker key={streak} style={ENEMY} />}
          </div>
          <div className="row" aria-hidden="true">
            <span className="muted">speed</span>
            <span className="speed-meter">
              <span className="speed-zone" style={{ width: `${ACCURATE_SPEED * 100}%` }} />
              <span className="speed-fill" ref={fillRef} />
            </span>
          </div>
        </div>
        <div className="sandbox-section sandbox-output">
          <div className="row">
            <kbd className={aDown ? 'pressed' : undefined} aria-hidden="true">
              A
            </kbd>
            <kbd className={dDown ? 'pressed' : undefined} aria-hidden="true">
              D
            </kbd>
            <button type="button" className="btn" {...hold('a')}>
              ◀ Strafe left
            </button>
            <button type="button" className="btn" {...hold('d')}>
              Strafe right ▶
            </button>
            <button type="button" className="btn" onClick={shoot}>
              Shoot
            </button>
          </div>
        </div>
      </div>
      <div className="sandbox-section sandbox-output" role="status">
        <dl className="readouts readouts-row">
          <div>
            <dt>Clean counter-strafes in a row</dt>
            <dd>{streak}</dd>
          </div>
        </dl>
        {message && <p>{message}</p>}
      </div>
    </Sandbox>
  );
}
