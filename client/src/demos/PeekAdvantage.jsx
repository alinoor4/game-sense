import { useEffect, useRef, useState } from 'react';
import { peekAdvantage } from '../lib/peek.js';
import { PEEK_CAMERAS, peekScene } from '../lib/3d/scenes.js';
import { peekSightWidths } from '../lib/3d/world.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import Sandbox from '../components/Sandbox.jsx';
import Slider from '../components/Slider.jsx';
import Tabs from '../components/Tabs.jsx';

const SEEN_FROM = {
  overview: 'seen from above the corner',
  defender: "seen through the defender's eyes",
  peeker: "seen through the peeker's eyes",
};
const START = { p: 2, d: 8, latency: 40, camera: 'overview' };

export default function PeekAdvantage() {
  const [p, setP] = useState(START.p);
  const [d, setD] = useState(START.d);
  const [latency, setLatency] = useState(START.latency);
  const [camera, setCamera] = useState(START.camera);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const r = peekAdvantage({ peekerDist: p, defenderDist: d, latencyMs: latency });
  const winner = r.winner;
  const seen = peekSightWidths({ peekerDist: p, defenderDist: d });

  useEffect(() => {
    const view = peekScene(themeColors());
    const stage = createStage(canvasRef.current, view);
    stageRef.current = { view, stage };
    return () => stage.dispose();
  }, []);

  useEffect(() => {
    const { view, stage } = stageRef.current;
    view.update({ peekerDist: p, defenderDist: d, winner, camera });
    stage.render();
  }, [p, d, winner, camera]);

  const result = {
    defender: `The defender sees the peeker first, by about ${r.netMs} ms.`,
    peeker: `The peeker sees the defender first, by about ${Math.abs(r.netMs)} ms.`,
    even: 'Neither side has a meaningful advantage.',
  }[winner];

  function reset() {
    setP(START.p);
    setD(START.d);
    setLatency(START.latency);
    setCamera(START.camera);
  }

  const config = `Game Sense peek advantage: peeker ${p} m and defender ${d} m from the corner, ${latency} ms network delay\n${result}`;
  const slider = (label, value, set, min, max, step, unit) => (
    <Slider label={label} readout={<output>{`${value} ${unit}`}</output>} value={value} min={min} max={max} step={step} onChange={(v) => set(Number(v))} />
  );

  return (
    <Sandbox title="Peek" onReset={reset} config={config}>
      <div className="sandbox-section">
        <p>Move the sliders to change where each player stands and how much network delay there is. Switch the view to see through each player's eyes.</p>
        {slider("Peeker's distance from the corner", p, setP, 1, 15, 0.5, 'm')}
        {slider("Defender's distance from the corner", d, setD, 1, 15, 0.5, 'm')}
        {slider('Network delay', latency, setLatency, 0, 150, 5, 'ms')}
      </div>
      <div className="sandbox-toolbar sandbox-output">
        <Tabs label="View" options={Object.entries(PEEK_CAMERAS)} value={camera} onChange={setCamera} />
      </div>
      <div className="sandbox-section">
        {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so the picture stays empty. The results below still work.</p>}
        <div className="scene-wrap">
          <canvas ref={canvasRef} className="scene" role="img" aria-label={`A peeker and a defender on either side of a wall corner, ${SEEN_FROM[camera]}`} />
          <span key={camera} className="scene-dip" aria-hidden="true" />
        </div>
      </div>
      <div className="sandbox-section sandbox-output" role="status">
        <p>{result}</p>
        <dl className="readouts">
          <div>
            <dt>Geometry, to the {r.geoMs >= 0 ? 'defender' : 'peeker'}</dt>
            <dd>{Math.abs(r.geoMs)} ms</dd>
          </div>
          <div>
            <dt>Network delay, to the peeker</dt>
            <dd>{latency} ms</dd>
          </div>
          <div>
            <dt>Defender sees of peeker</dt>
            <dd>{seen.byDefender.toFixed(2)} m</dd>
          </div>
          <div>
            <dt>Peeker sees of defender</dt>
            <dd>{seen.byPeeker.toFixed(2)} m</dd>
          </div>
        </dl>
        <p className="muted">
          The picture shows the moment both can see each other. Simplified model: each player is a 0.8 m wide column (see-through in the picture) and
          the peeker strafes at 5 m/s.
        </p>
      </div>
    </Sandbox>
  );
}
