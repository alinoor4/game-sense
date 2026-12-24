import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { GENRE_ART, progressOfGame } from '../lib/catalog.js';
import { TOOLS } from '../lib/tools.js';
import DocRow from '../components/DocRow.jsx';
import Progress from '../components/Progress.jsx';
import TelemetryPreview from '../components/TelemetryPreview.jsx';
import Tile from '../components/Tile.jsx';

// The hero comes in once per visit to the site; replaying it on every return home would only be in the way.
let heroSeen = false;

export default function HomePage() {
  usePageTitle('Learn to play better');
  const { catalog, loading, error } = useCatalog();
  const { user } = useAuth();
  const [entrance] = useState(() => !heroSeen);
  useEffect(() => {
    heroSeen = true;
  }, []);

  if (loading) return <p className="container muted">Loading…</p>;
  if (error) {
    return (
      <div className="container">
        <p className="alert alert-error" role="alert">
          {error.message}
        </p>
      </div>
    );
  }

  const completed = user?.completedLessons || [];
  const first = catalog.games[0];

  return (
    <div className="container stack">
      {/* --i is each block's turn in the entrance */}
      <section className={entrance ? 'hero hero-enter' : 'hero'}>
        <div>
          <p className="eyebrow rise" style={{ '--i': 0 }}>
            {catalog.games.length} tracks · {catalog.lessons.length} lessons · {TOOLS.length} tools
          </p>
          <h1 className="rise" style={{ '--i': 1 }}>
            The&nbsp;W3Schools of <span>competitive gaming.</span>
          </h1>
          <p className="lead rise" style={{ '--i': 2 }}>
            Short lessons, in order, with something to try on every page. Pick a track and start at lesson one.
          </p>
          <div className="row rise" style={{ '--i': 3 }}>
            {first && (
              <Link className="btn btn-primary btn-large" to={`/games/${first.slug}`}>
                Start with {first.name}
              </Link>
            )}
            <Link className="btn btn-large" to={user ? '/onboarding' : '/register'}>
              Find my weak spot
            </Link>
          </div>
        </div>
        <div className="rise" style={{ '--i': 4 }}>
          <TelemetryPreview />
        </div>
      </section>

      <h2>Tracks</h2>
      {catalog.games.length === 0 && <p className="muted">No tracks yet.</p>}
      <div className="tiles">
        {catalog.games.map((game) => {
          const { done, total, percent } = progressOfGame(catalog, game, completed);
          const count = `${total} ${total === 1 ? 'lesson' : 'lessons'}`;
          const tracked = user && total > 0;
          return (
            <Tile
              key={game.id}
              to={`/games/${game.slug}`}
              art={GENRE_ART[game.genre]}
              tags={
                <>
                  <span className="badge">{game.genre === 'fps' ? 'Shooter' : 'Fighting'}</span>
                  {game.isFundamentals && <span className="badge badge-accent">Fundamentals</span>}
                </>
              }
              title={game.name}
              text={game.description}
              foot={tracked ? `${done}/${count}` : count}
            >
              {tracked && <Progress percent={percent} />}
            </Tile>
          );
        })}
      </div>

      <h2>Tools</h2>
      <div className="rows">
        {TOOLS.map((tool) => (
          <DocRow key={tool.path} to={tool.path} title={tool.title}>
            {tool.description}
          </DocRow>
        ))}
      </div>
    </div>
  );
}
