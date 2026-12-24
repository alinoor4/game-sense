import { Link } from 'react-router-dom';

// One full-width row of a directory: a track, a lesson, a tool or a map. Put the rows inside <div className="rows">.
// lead: before the title. tags: beside it. children: the line below.
export default function DocRow({ to, title, lead, tags, children }) {
  return (
    <Link className="doc-row" to={to}>
      {lead}
      <div className="doc-row-text">
        <div className="doc-row-title">
          <strong>{title}</strong>
          {tags}
        </div>
        {children && <div className="muted">{children}</div>}
      </div>
      <span className="doc-row-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
