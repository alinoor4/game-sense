import { Link } from 'react-router-dom';

// A large link to a track or a tool. Put the tiles inside <div className="tiles">.
// art: the path of a line drawing in a 48 x 48 box. children: between the text and the last line.
export default function Tile({ to, art, tags, title, text, foot, children }) {
  return (
    <Link className="tile" to={to}>
      <svg className="tile-art" viewBox="0 0 48 48" aria-hidden="true">
        <path d={art} />
      </svg>
      {tags && <span className="tile-tags">{tags}</span>}
      <strong className="tile-name">{title}</strong>
      <span className="tile-text">{text}</span>
      {children}
      <span className="tile-foot">
        {foot}
        <span className="tile-arrow" aria-hidden="true">
          →
        </span>
      </span>
    </Link>
  );
}
