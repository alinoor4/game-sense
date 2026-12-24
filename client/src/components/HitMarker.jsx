// The site's one signature animation: the X a shooter flashes when a shot lands. It marks the most important moment
// of a page. Give it a new key for every hit, so it plays again. `style` places it in a positioned parent.
export default function HitMarker({ style }) {
  return (
    <svg className="hit-marker" style={style} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 3l6 6M21 3l-6 6M3 21l6-6M21 21l-6-6" />
    </svg>
  );
}
