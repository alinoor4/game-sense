// How much of a track is done, 0-100. When the number changes the bar moves to it; on a fresh page it is simply there.
// The page says the same in words next to it, so screen readers skip the bar.
export default function Progress({ percent }) {
  return (
    <div className="progress" aria-hidden="true">
      <div style={{ transform: `scaleX(${percent / 100})` }} />
    </div>
  );
}
