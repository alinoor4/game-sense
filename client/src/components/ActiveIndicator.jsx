import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// The fill behind a nav's active link, which slides to the new one on navigation (Framer Motion's layoutId, without the
// library). Put it inside the element that holds the links and give that element the class has-indicator.
// activeKey: pass it when the active link can change without a navigation (scroll spy).
export default function ActiveIndicator({ activeKey }) {
  const ref = useRef(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const indicator = ref.current;
    const nav = indicator.parentElement;

    function place(jump) {
      const link = nav.querySelector('.active'); // a nav's link, or a tab's label
      // nothing active, or it is folded away in a closed <details>
      if (!link || link.closest('details:not([open])')) {
        delete indicator.dataset.placed;
        return;
      }
      // Without data-placed it jumps: on first appearance, when the list reflows, and after the keyboard (never animated).
      if (jump || document.querySelector(':focus-visible')) delete indicator.dataset.placed;
      const { offsetTop: top, offsetLeft: left } = link;
      const right = indicator.offsetWidth - left - link.offsetWidth;
      const bottom = indicator.offsetHeight - top - link.offsetHeight;
      indicator.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round 6px)`;
      indicator.getBoundingClientRect(); // apply the new shape before the transition can be switched on
      indicator.dataset.placed = 'true';
    }

    place(false);
    // A list that changes size (a track folded open, links that appear once the login is known) moves its links.
    const size = () => `${nav.offsetWidth}x${nav.offsetHeight}`;
    let measured = size();
    const observer = new ResizeObserver(() => {
      if (size() === measured) return; // the observer also reports once on start, which must not cut a slide short
      measured = size();
      place(true);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname, activeKey]);

  return <span ref={ref} className="nav-indicator" aria-hidden="true" />;
}
