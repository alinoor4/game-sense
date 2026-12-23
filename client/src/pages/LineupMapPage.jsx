import { lazy, Suspense, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { LINEUP_KINDS } from '../lib/constants.js';
import ActiveIndicator from '../components/ActiveIndicator.jsx';
import MapStage from '../components/MapStage.jsx';
import Markdown from '../components/Markdown.jsx';
import Sandbox from '../components/Sandbox.jsx';
import Tabs from '../components/Tabs.jsx';
import NotFoundPage from './NotFoundPage.jsx';

const MapScene = lazy(() => import('../components/MapScene.jsx'));

const capitalise = (text) => text[0].toUpperCase() + text.slice(1);
const KIND_TABS = [['', 'All'], ...LINEUP_KINDS.map((k) => [k, capitalise(k)])];
// A stored position is a fraction of the map image; shown as percent from its left and top edges.
const at = ({ x, y }) => `${(x * 100).toFixed(1)}, ${(y * 100).toFixed(1)}`;
const describe = (l) => [`${l.title} (${l.kind})`, `Stand at ${at(l.from)}, lands at ${at(l.to)} (x, y in % of the map)`, l.steps].join('\n');

export default function LineupMapPage() {
  const { mapSlug } = useParams();
  const { data, error, loading } = useApi(`/maps/${mapSlug}`);
  const { catalog } = useCatalog();
  const [selectedId, setSelectedId] = useState(null);
  const [showCallouts, setShowCallouts] = useState(true);
  const [kind, setKind] = useState('');
  const [resets, setResets] = useState(0);
  const notFound = error?.status === 404;
  // NotFoundPage sets this title too, but a parent's effect runs after its child's and would overwrite it.
  usePageTitle(notFound ? 'Page not found' : data?.map.name);

  // While another map loads, the one on screen stays, so the frame and its tabs do not blink.
  if (loading && !data) return <p className="container muted">Loading…</p>;
  if (notFound) return <NotFoundPage />;
  if (error) {
    return (
      <div className="container">
        <p className="alert alert-error" role="alert">
          {error.message}
        </p>
      </div>
    );
  }

  const { map } = data;
  const lineups = map.lineups.filter((lineup) => !kind || lineup.kind === kind);
  const selected = lineups.find((lineup) => lineup.id === selectedId);
  // what Copy config hands over: the picked lineup, or all that are listed
  const config = [`Game Sense lineups: ${map.name}`, ...(selected ? [selected] : lineups).map(describe)].join('\n\n');

  function reset() {
    setKind('');
    setSelectedId(null);
    setShowCallouts(true);
    setResets((n) => n + 1);
  }

  return (
    <div className="container stack">
      <p>
        <Link to="/tools/lineups">← All maps</Link>
      </p>
      <h1>{map.name}</h1>

      <Sandbox title="Lineups" onReset={reset} config={config}>
        <div className="sandbox-toolbar">
          {catalog && (
            <nav className="tabs has-indicator" aria-label="Maps">
              <ActiveIndicator />
              {catalog.maps.map((m) => (
                <NavLink key={m.id} className="tab" to={`/tools/lineups/${m.slug}`}>
                  {m.name}
                </NavLink>
              ))}
            </nav>
          )}
          <Tabs
            label="Show"
            options={KIND_TABS}
            value={kind}
            onChange={(next) => {
              setKind(next);
              setSelectedId(null);
            }}
          />
          <label className="row">
            <input type="checkbox" checked={showCallouts} onChange={(e) => setShowCallouts(e.target.checked)} />
            Show callouts
          </label>
        </div>

        <div className="sandbox-split sandbox-split-map">
          <div className="sandbox-section">
            <div className="lineup-views">
              <MapStage map={map} selectedId={selectedId} onSelect={setSelectedId} showCallouts={showCallouts} kind={kind} />
              <Suspense fallback={<p className="muted">Loading the 3D view…</p>}>
                <MapScene map={map} selectedId={selectedId} kind={kind} showCallouts={showCallouts} resets={resets} />
              </Suspense>
            </div>
            <dl className="readouts">
              <div>
                <dt>Stand at (x, y %)</dt>
                <dd>{selected ? at(selected.from) : '—'}</dd>
              </div>
              <div>
                <dt>Lands at (x, y %)</dt>
                <dd>{selected ? at(selected.to) : '—'}</dd>
              </div>
            </dl>
            <p className="muted">
              Round marker: where it lands. Square marker: where you stand. In the 3D view, drag to turn, scroll or pinch to zoom, and right-drag
              to move sideways.
            </p>
          </div>

          <div className="sandbox-section">
            <h2 className="control-label">All lineups</h2>
            <div className="picklist has-indicator">
              <ActiveIndicator activeKey={selected?.id} />
              {lineups.map((lineup) => (
                <button
                  key={lineup.id}
                  type="button"
                  className={lineup.id === selectedId ? 'pick active' : 'pick'}
                  aria-pressed={lineup.id === selectedId}
                  onClick={() => setSelectedId(lineup.id)}
                >
                  {lineup.title}
                </button>
              ))}
            </div>
            <div role="status">
              {/* keyed, so another lineup's steps fade in */}
              <div key={selected?.id ?? 'none'} className="mode-content">
                {selected ? (
                  <>
                    <h2 className="lineup-title">{selected.title}</h2>
                    <span className="badge">{selected.kind}</span>
                    <Markdown>{selected.steps}</Markdown>
                  </>
                ) : (
                  <p className="muted">Select a marker on the map, or pick a lineup from the list.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </Sandbox>

      <p className="muted">Positions are approximate. Always test a lineup in a private match first.</p>
    </div>
  );
}
