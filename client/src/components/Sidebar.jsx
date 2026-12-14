import { Fragment } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCatalog } from '../context/CatalogContext.jsx';
import { progressOfGame, sectionsWithLessons } from '../lib/catalog.js';
import { TOOLS } from '../lib/tools.js';
import ActiveIndicator from './ActiveIndicator.jsx';

// The docs tree: every track with its lessons, then the tools. Layout puts it on the left of track, lesson and tool
// pages, and the phone menu shows the same tree.
export default function Sidebar() {
  const { catalog } = useCatalog();
  const { user } = useAuth();
  const [, area, slug] = useLocation().pathname.split('/');
  const completed = user?.completedLessons || [];

  return (
    <nav className="sidebar has-indicator" aria-label="Tracks and tools">
      <ActiveIndicator />
      <p className="tree-label">Tracks</p>
      {catalog?.games.map((game) => {
        const { done, total } = progressOfGame(catalog, game, completed);
        return (
          // the track being read opens by itself; folding the others is left to the reader
          <details key={game.id} open={(area === 'games' && game.slug === slug) || undefined}>
            <summary>
              <span>{game.name}</span>
              <span className="badge">
                {user ? `${done}/${total}` : total}
                <span className="sr-only"> lessons</span>
              </span>
            </summary>
            <div className="tree-children">
              <NavLink to={`/games/${game.slug}`} end>
                Overview
              </NavLink>
              {sectionsWithLessons(catalog, game)
                .filter(({ lessons }) => lessons.length > 0)
                .map(({ section, lessons }) => (
                  <Fragment key={section.id}>
                    <h2>{section.title}</h2>
                    <ul>
                      {lessons.map((lesson) => {
                        const isDone = completed.includes(lesson.id);
                        return (
                          <li key={lesson.id}>
                            <NavLink to={`/games/${game.slug}/${lesson.slug}`}>
                              <span className="dot" data-done={isDone || undefined} aria-hidden="true" />
                              <span>
                                {lesson.title}
                                {isDone && <span className="sr-only"> (completed)</span>}
                              </span>
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  </Fragment>
                ))}
            </div>
          </details>
        );
      })}
      <p className="tree-label">Tools</p>
      <ul>
        {TOOLS.map((tool) => (
          <li key={tool.path}>
            <NavLink to={tool.path}>{tool.title}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
