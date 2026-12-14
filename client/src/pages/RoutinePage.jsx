import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { api } from '../lib/api.js';
import { downloadText } from '../lib/browser.js';
import { SKILL_LABELS, WEAKNESSES } from '../lib/constants.js';
import { generateRoutine, routineToText } from '../lib/routine.js';
import Sandbox from '../components/Sandbox.jsx';
import Slider from '../components/Slider.jsx';
import Tabs from '../components/Tabs.jsx';

const FOCUS_TABS = [['', 'No focus'], ...WEAKNESSES.map((w) => [w, w[0].toUpperCase() + w.slice(1), SKILL_LABELS[w]])];

// Mounted once we know who is logged in, so the fields start from the saved plan.
function Planner() {
  const { user, setUser } = useAuth();
  // where the fields start, and what Reset goes back to
  const startMinutes = String(user?.profile.dailyMinutes ?? 145);
  const startWeakness = user?.profile.weakness ?? '';
  const [minutes, setMinutes] = useState(startMinutes);
  const [weakness, setWeakness] = useState(startWeakness);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const blocks = generateRoutine({ minutes: Number(minutes), weakness });
  const total = blocks.reduce((sum, block) => sum + block.minutes, 0);
  const adjusted = Number(minutes) < 30 || Number(minutes) > 480;

  async function save() {
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const data = await api('PATCH', '/me/profile', { dailyMinutes: total, weakness });
      setUser(data.user);
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  function changeMinutes(value) {
    setMinutes(value);
    setSaved(false);
  }

  function reset() {
    setMinutes(startMinutes);
    setWeakness(startWeakness);
    setSaved(false);
    setError(null);
  }

  return (
    <Sandbox title="Routine" onReset={reset} config={routineToText(blocks)}>
      <div className="sandbox-split sandbox-split-aside">
        <div className="sandbox-section">
          <Slider
            label="Minutes available today"
            value={minutes}
            min={30}
            max={480}
            step={5}
            onChange={changeMinutes}
            readout={
              <input type="number" min={30} max={480} step={5} aria-label="Minutes available today" value={minutes} onChange={(e) => changeMinutes(e.target.value)} />
            }
          />
          <div className="control">
            <span className="control-label">Focus</span>
            <Tabs
              label="Focus"
              options={FOCUS_TABS}
              value={weakness}
              onChange={(next) => {
                setWeakness(next);
                setSaved(false);
              }}
            />
          </div>

          <div className="row">
            <button type="button" className="btn" onClick={() => downloadText('daily-routine.txt', routineToText(blocks))}>
              Download (.txt)
            </button>
            {user && (
              // aria-disabled instead of disabled: a disabled button drops keyboard focus while it saves.
              <button type="button" className="btn btn-primary" aria-disabled={saving} onClick={save}>
                {saving ? 'Saving…' : 'Save as my daily plan'}
              </button>
            )}
          </div>
          {!user && (
            <p className="muted">
              <Link to="/login">Log in</Link> to save this plan to your dashboard.
            </p>
          )}
          {saved && (
            <p className="alert alert-ok" role="status">
              Saved.
            </p>
          )}
          {error && (
            <p className="alert alert-error" role="alert">
              {error.message}
            </p>
          )}
        </div>

        <div className="sandbox-section">
          <div className="table-wrap">
            <table className="plan">
              <thead>
                <tr>
                  <th>Minutes</th>
                  <th>Block</th>
                  <th>Focus</th>
                </tr>
              </thead>
              {/* keyed by focus, so the new drills fade in */}
              <tbody key={weakness} className="mode-content">
                {blocks.map((block) => (
                  <tr key={block.key}>
                    <td>{block.minutes}</td>
                    <td>{block.link ? <Link to={block.link}>{block.label}</Link> : block.label}</td>
                    <td>{block.focus}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>{total}</td>
                  <th scope="row">Total</th>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          {adjusted && <p className="muted">Plans are made for 30 to 480 minutes; this one was adjusted.</p>}
        </div>
      </div>
    </Sandbox>
  );
}

export default function RoutinePage() {
  usePageTitle('Daily Routine');
  const { loading } = useAuth();

  return (
    <div className="container stack">
      <p>
        <Link to="/tools">← All tools</Link>
      </p>
      <h1>Daily Routine</h1>
      {loading ? <div className="sandbox sandbox-section muted">Loading…</div> : <Planner />}
    </div>
  );
}
