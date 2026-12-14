import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { SENS_GAMES, convertSensitivity, edpi, cmPer360 } from '../lib/sensitivity.js';
import Sandbox from '../components/Sandbox.jsx';
import Slider from '../components/Slider.jsx';
import Tabs from '../components/Tabs.jsx';

const gameName = (id) => SENS_GAMES.find((g) => g.id === id).name;
// What fits on a tab; the full name is its tooltip.
const SHORT = { cs2: 'CS2', valorant: 'Valorant', apex: 'Apex', overwatch2: 'OW2', cod: 'CoD', fortnite: 'Fortnite', r6: 'R6' };
const GAME_TABS = SENS_GAMES.map((g) => [g.id, SHORT[g.id] ?? g.name, g.name]);
const START = { fromGame: 'cs2', toGame: 'valorant', sens: '2', dpi: '800' };

export default function SensitivityPage() {
  usePageTitle('Sensitivity Converter');
  const [fromGame, setFromGame] = useState(START.fromGame);
  const [toGame, setToGame] = useState(START.toGame);
  const [sens, setSens] = useState(START.sens);
  const [fromDpi, setFromDpi] = useState(START.dpi);
  const [differentDpi, setDifferentDpi] = useState(false);
  const [toDpi, setToDpi] = useState(START.dpi);
  const [copied, setCopied] = useState(false);

  const dpiTo = differentDpi ? Number(toDpi) : Number(fromDpi);
  const converted = convertSensitivity({ fromGame, toGame, sens: Number(sens), fromDpi: Number(fromDpi), toDpi: dpiTo });
  const cm = cmPer360({ game: fromGame, sens: Number(sens), dpi: Number(fromDpi) });

  async function copy() {
    await navigator.clipboard.writeText(converted.toFixed(3));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function reset() {
    setFromGame(START.fromGame);
    setToGame(START.toGame);
    setSens(START.sens);
    setFromDpi(START.dpi);
    setDifferentDpi(false);
    setToDpi(START.dpi);
  }

  const config =
    converted === null
      ? ''
      : [
          `${gameName(fromGame)}: sensitivity ${sens} at ${fromDpi} DPI`,
          `${gameName(toGame)}: sensitivity ${converted.toFixed(3)} at ${dpiTo} DPI`,
          `${cm.toFixed(1)} cm per 360°`,
        ].join('\n');

  // A number field to type into, with a slider below it to scrub. Both write the same value.
  const dpiSlider = (label, value, set) => (
    <Slider
      label={label}
      value={value}
      min={200}
      max={3200}
      step={50}
      onChange={set}
      readout={<input type="number" min="1" step="50" aria-label={label} value={value} onChange={(e) => set(e.target.value)} />}
    />
  );

  return (
    <div className="container stack">
      <p>
        <Link to="/tools">← All tools</Link>
      </p>
      <h1>Sensitivity Converter</h1>

      <Sandbox title="Converter" onReset={reset} config={config}>
        <div className="sandbox-split">
          <div className="sandbox-section">
            <div className="control">
              <span className="control-label">From game</span>
              <Tabs label="From game" options={GAME_TABS} value={fromGame} onChange={setFromGame} />
            </div>
            <div className="control">
              <span className="control-label">To game</span>
              <Tabs label="To game" options={GAME_TABS} value={toGame} onChange={setToGame} />
            </div>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                setFromGame(toGame);
                setToGame(fromGame);
              }}
            >
              Swap games
            </button>
            <Slider
              label="Sensitivity"
              value={sens}
              min={0.05}
              max={10}
              step={0.05}
              onChange={setSens}
              readout={
                <input type="number" min="0" step="0.001" aria-label="Your sensitivity in the first game" value={sens} onChange={(e) => setSens(e.target.value)} />
              }
            />
            {dpiSlider('Mouse DPI', fromDpi, setFromDpi)}
            {differentDpi && dpiSlider('DPI in the second game', toDpi, setToDpi)}
            <label className="row">
              <input type="checkbox" checked={differentDpi} onChange={(e) => setDifferentDpi(e.target.checked)} />I use a different DPI in the second game
            </label>
          </div>

          <div className="sandbox-section" role="status">
            {converted === null ? (
              <p className="muted">Enter positive numbers to see the result.</p>
            ) : (
              <>
                <div>
                  <div className="stat-label">Sensitivity in {gameName(toGame)}</div>
                  <div className="readout-main">{converted.toFixed(3)}</div>
                </div>
                <dl className="readouts">
                  <div>
                    <dt>cm/360</dt>
                    <dd>{cm.toFixed(1)} cm</dd>
                  </div>
                  <div>
                    <dt>Inches/360</dt>
                    <dd>{(cm / 2.54).toFixed(1)} in</dd>
                  </div>
                  <div>
                    <dt>eDPI {SHORT[fromGame]}</dt>
                    <dd>{Math.round(edpi(Number(fromDpi), Number(sens)))}</dd>
                  </div>
                  <div>
                    <dt>eDPI {SHORT[toGame]}</dt>
                    <dd>{Math.round(edpi(dpiTo, converted))}</dd>
                  </div>
                </dl>
                <button type="button" className="btn btn-primary" onClick={copy}>
                  {copied ? 'Copied' : 'Copy sensitivity'}
                </button>
              </>
            )}
          </div>
        </div>
      </Sandbox>

      <p className="muted">
        eDPI only compares settings inside one game. Distance per 360° is what stays the same when you switch games.
      </p>
    </div>
  );
}
