import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { DEFAULT_CROSSHAIR, CROSSHAIR_LIMITS, CROSSHAIR_PRESETS, presetOf, crosshairRects, cs2Commands, valorantSettings } from '../lib/crosshair.js';
import Sandbox from '../components/Sandbox.jsx';
import Slider from '../components/Slider.jsx';
import Tabs from '../components/Tabs.jsx';

const PRESET_TABS = CROSSHAIR_PRESETS.map((p) => [p.id, p.label]);
const GAME_TABS = [
  ['cs2', 'CS2', 'Counter-Strike 2'],
  ['valorant', 'Valorant'],
];

// The preview at 4×, on a light and on a dark background. It is SVG so CSS can morph one crosshair into the next.
function Preview({ c }) {
  // The four arms and the dot are always there and fade out when off, so a preset can shrink one away instead of dropping it.
  const rects = crosshairRects({ ...c, length: c.length || 0.01, dot: true }).map((r, i) => ({ ...r, show: i < 4 ? c.length > 0 : c.dot }));
  return (
    <svg className="crosshair-preview" viewBox="0 0 160 70" role="img" aria-label="Crosshair preview">
      <rect width="80" height="70" style={{ fill: 'var(--muted)' }} />
      <rect x="80" width="80" height="70" style={{ fill: 'var(--surface-2)' }} />
      {[40, 120].map((cx) => (
        <g key={cx} transform={`translate(${cx} 35)`}>
          {/* all outlines before any colour: where arms meet (gap 0) a later outline would paint over an earlier arm */}
          {rects.map((r, i) => (
            <rect key={`outline${i}`} x={r.x - 1} y={r.y - 1} width={r.w + 2} height={r.h + 2} fill="#000" opacity={r.show && c.outline ? 1 : 0} />
          ))}
          {rects.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={c.color} opacity={r.show ? 1 : 0} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default function CrosshairPage() {
  usePageTitle('Crosshair Generator');
  const [c, setC] = useState(DEFAULT_CROSSHAIR);
  const set = (key, value) => setC((old) => ({ ...old, [key]: value }));
  const [game, setGame] = useState('cs2');

  const commands = cs2Commands(c);
  const settings = valorantSettings(c);
  const config = game === 'cs2' ? commands : settings.map(([setting, value]) => `${setting}: ${value}`).join('\n');

  const slider = (key, label) => (
    <Slider
      label={label}
      readout={<output>{c[key]} px</output>}
      value={c[key]}
      min={CROSSHAIR_LIMITS[key][0]}
      max={CROSSHAIR_LIMITS[key][1]}
      step={1}
      onChange={(value) => set(key, Number(value))}
    />
  );

  return (
    <div className="container stack">
      <p>
        <Link to="/tools">← All tools</Link>
      </p>
      <h1>Crosshair Generator</h1>

      <Sandbox title="Crosshair" onReset={() => setC(DEFAULT_CROSSHAIR)} config={config}>
        <div className="sandbox-split">
          <div className="sandbox-section">
            <div className="control">
              <span className="control-label">Preset</span>
              <Tabs
                label="Preset"
                options={PRESET_TABS}
                value={presetOf(c)}
                onChange={(id) => setC((old) => ({ ...old, ...CROSSHAIR_PRESETS.find((p) => p.id === id).shape }))}
              />
            </div>
            {slider('length', 'Length')}
            {slider('thickness', 'Thickness')}
            {slider('gap', 'Gap')}
            <div className="row">
              <label className="row">
                <input type="color" className="swatch" value={c.color} onChange={(e) => set('color', e.target.value)} />
                Colour
              </label>
              <label className="row">
                <input type="checkbox" checked={c.dot} onChange={(e) => set('dot', e.target.checked)} />
                Centre dot
              </label>
              <label className="row">
                <input type="checkbox" checked={c.outline} onChange={(e) => set('outline', e.target.checked)} />
                Black outline
              </label>
            </div>
          </div>
          <div className="sandbox-section">
            <Preview c={c} />
            <p className="muted">Preview at 4× size on a light and a dark background.</p>
          </div>
        </div>

        <div className="sandbox-section sandbox-output">
          <Tabs label="Settings for" options={GAME_TABS} value={game} onChange={setGame} />
          <div key={game} className="mode-content">
            {game === 'cs2' ? (
              <>
                <p className="muted">Paste into the console. The conversion from pixels is approximate, so fine-tune the size and gap in game.</p>
                <pre>
                  <code>{commands}</code>
                </pre>
              </>
            ) : (
              <>
                <p className="muted">Enter these by hand in Settings → Crosshair.</p>
                <table>
                  <thead>
                    <tr>
                      <th>Setting</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settings.map(([setting, value]) => (
                      <tr key={setting}>
                        <td>{setting}</td>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>
      </Sandbox>
    </div>
  );
}
