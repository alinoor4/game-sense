import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { activeIndex, uniqueId } from '../lib/toc.js';
import ActiveIndicator from './ActiveIndicator.jsx';

// "On this page": the h2 and h3 headings of whatever <main> shows, with the one being read marked.
// It reads the DOM, so lessons, lazy demos and tool pages need nothing extra.
export default function Toc({ root }) {
  const { pathname } = useLocation();
  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const main = root.current;
    let headings = [];
    let frame = 0;
    let jumpTo = window.location.hash.slice(1);

    function spy() {
      const tops = headings.map((h) => h.getBoundingClientRect().top);
      const atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      // 100px: just under the sticky header and the headings' scroll margin
      setActiveId(headings[activeIndex(tops, 100, atBottom)]?.id ?? '');
    }

    function collect() {
      frame = 0;
      headings = [...main.querySelectorAll('h2, h3')];
      const taken = new Set();
      const next = headings.map((h) => {
        h.id = uniqueId(h.textContent, taken);
        return { id: h.id, text: h.textContent, sub: h.tagName === 'H3' };
      });
      setItems((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      // A link to #section arrives before the lesson has loaded, so the browser could not jump by itself.
      const target = jumpTo && document.getElementById(jumpTo);
      if (target) {
        target.scrollIntoView();
        jumpTo = '';
      }
      spy();
    }

    // one pass per frame, however often a running demo changes its readouts
    const schedule = () => {
      frame ||= requestAnimationFrame(collect);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(main, { childList: true, characterData: true, subtree: true });
    window.addEventListener('scroll', spy, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', spy);
    };
  }, [pathname, root]);

  return (
    <nav className="toc" aria-label="On this page">
      {items.length > 0 && (
        <>
          <p className="tree-label">On this page</p>
          <div className="has-indicator">
            <ActiveIndicator activeKey={activeId} />
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className={[item.id === activeId && 'active', item.sub && 'sub'].filter(Boolean).join(' ') || undefined}
                    aria-current={item.id === activeId ? 'location' : undefined}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </nav>
  );
}
