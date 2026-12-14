import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { progressOfGame } from '../lib/catalog.js';
import { TOOLS } from '../lib/tools.js';
import DocRow from '../components/DocRow.jsx';
import TelemetryPreview from '../components/TelemetryPreview.jsx';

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
      {/* --i is each block's turn in the entrance, 40ms apart */}
      <section className={entrance ? 'hero hero-enter' : 'hero'}>
        <div>
          <p className="eyebrow rise" style={{ '--i': 0 }}>
            {catalog.games.length} tracks · {catalog.lessons.length} lessons · {TOOLS.length} tools
          </p>
          <h1 className="rise" style={{ '--i': 1 }}>The W3Schools of competitive gaming.</h1>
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
      <div className="rows">
        {catalog.games.map((game) => {
          const { done, total } = progressOfGame(catalog, game, completed);
          const count = `${total} ${total === 1 ? 'lesson' : 'lessons'}`;
          return (
            <DocRow
              key={game.id}
              to={`/games/${game.slug}`}
              title={game.name}
              tags={
                <>
                  <span className="badge">{game.genre === 'fps' ? 'Shooter' : 'Fighting'}</span>
                  {game.isFundamentals && <span className="badge badge-accent">Fundamentals</span>}
                </>
              }
              meta={user && total > 0 ? `${done}/${count}` : count}
            >
              {game.description}
            </DocRow>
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
