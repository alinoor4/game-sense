import { useEffect, useRef, useState } from 'react';
import { peekAdvantage } from '../lib/peek.js';
import { PEEK_CAMERAS, peekScene } from '../lib/3d/scenes.js';
import { peekSightWidths } from '../lib/3d/world.js';
import { createStage, themeColors, webglAvailable } from '../lib/3d/stage.js';
import Field from '../components/Field.jsx';

const SEEN_FROM = {
  overview: 'seen from above the corner',
  defender: "seen through the defender's eyes",
  peeker: "seen through the peeker's eyes",
};

export default function PeekAdvantage() {
  const [p, setP] = useState(2);
  const [d, setD] = useState(8);
  const [latency, setLatency] = useState(40);
  const [camera, setCamera] = useState('overview');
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

  return (
    <div className="stack">
      <p>Move the sliders to change where each player stands and how much network delay there is. Switch the view to see through each player's eyes.</p>
      <div>
        <Field label={`Peeker's distance from the corner: ${p} m`}>
          <input type="range" min="1" max="15" step="0.5" value={p} onChange={(e) => setP(Number(e.target.value))} />
        </Field>
        <Field label={`Defender's distance from the corner: ${d} m`}>
          <input type="range" min="1" max="15" step="0.5" value={d} onChange={(e) => setD(Number(e.target.value))} />
        </Field>
        <Field label={`Network delay: ${latency} ms`}>
          <input type="range" min="0" max="150" step="5" value={latency} onChange={(e) => setLatency(Number(e.target.value))} />
        </Field>
        <Field label="View">
          <select value={camera} onChange={(e) => setCamera(e.target.value)}>
            {Object.entries(PEEK_CAMERAS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {!webglAvailable() && <p className="alert">This browser has 3D graphics (WebGL) switched off, so the picture stays empty. The results below still work.</p>}
      <canvas ref={canvasRef} className="scene" role="img" aria-label={`A peeker and a defender on either side of a wall corner, ${SEEN_FROM[camera]}`} />
      <div role="status">
        <p>{result}</p>
        <p className="muted">
          Geometry alone gives {Math.abs(r.geoMs)} ms to the {r.geoMs >= 0 ? 'defender' : 'peeker'}. Network delay gives {latency} ms to the peeker.
        </p>
        <p className="muted">
          The picture shows the moment both can see each other: the defender sees {seen.byDefender.toFixed(2)} m of the peeker, the peeker sees {seen.byPeeker.toFixed(2)} m
          of the defender.
        </p>
        <p className="muted">Simplified model: each player is a 0.8 m wide column (see-through in the picture) and the peeker strafes at 5 m/s.</p>
      </div>
    </div>
  );
}
