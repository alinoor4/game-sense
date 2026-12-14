import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { setMotion } from '../lib/motion.js';

// The menu on narrow screens: a button and the panel it slides in from the left. A native <dialog>, so focus is
// trapped inside and Escape closes it.
export default function Drawer({ children }) {
  const ref = useRef(null);
  const { pathname } = useLocation();

  function open(event) {
    setMotion(ref.current, event);
    ref.current.showModal();
  }

  function close(event) {
    setMotion(ref.current, event);
    ref.current.close();
  }

  // any navigation, the Back button included, leaves the menu behind
  useEffect(() => {
    ref.current.close();
  }, [pathname]);

  return (
    <>
      <button type="button" className="btn menu-button" aria-label="Open menu" onClick={open}>
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" />
        </svg>
      </button>
      {/* a click on the backdrop lands on the dialog itself; a link that leads to the current page closes it too */}
      <dialog
        ref={ref}
        className="drawer"
        aria-label="Menu"
        onClick={(e) => (e.target === ref.current || e.target.closest('a')) && close(e)}
        onCancel={() => ref.current.setAttribute('data-instant', '')} // Escape
      >
        <div className="drawer-body">
          <button type="button" className="btn btn-small" onClick={close}>
            Close
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
