import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Drawer from './Drawer.jsx';
import SearchPalette from './SearchPalette.jsx';
import Sidebar from './Sidebar.jsx';
import Toc from './Toc.jsx';

// Header, footer and the <main> that every page renders into (through <Outlet />).
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  // Track, lesson and tool pages get three columns: the tree, the page and "On this page".
  const docs = /^\/(games|tools)(\/|$)/.test(pathname);
  // Of the tool pages only the lineup index has sections (one per game), so the others give that column to the page.
  const wide = /^\/tools(?!\/lineups\/?$)/.test(pathname);

  // A page opened from a link starts at the top ('instant' so it never animates, whatever scroll-behavior is set).
  // On Back and Forward the browser restores the earlier position after this runs.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  async function onLogout() {
    await logout();
    navigate('/');
  }

  // Both are shown in the header on wide screens and in the menu on narrow ones.
  const links = (
    <>
      <NavLink to="/" end className={({ isActive }) => (isActive || pathname.startsWith('/games/') ? 'active' : undefined)}>
        Tracks
      </NavLink>
      <NavLink to="/tools">Tools</NavLink>
      <NavLink to="/onboarding">Diagnostic</NavLink>
      {user && <NavLink to="/dashboard">Dashboard</NavLink>}
      {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
    </>
  );
  const account = user ? (
    <>
      <span className="muted account-name" title={user.name}>
        {user.name}
      </span>
      <button type="button" className="btn btn-small" onClick={onLogout}>
        Log out
      </button>
    </>
  ) : (
    <>
      <Link className="btn btn-small" to="/login">
        Log in
      </Link>
      <Link className="btn btn-small btn-primary" to="/register">
        Sign up
      </Link>
    </>
  );

  return (
    <>
      <header className="site-header">
        <Drawer>
          <nav className="top-nav" aria-label="Main">
            {links}
          </nav>
          <div className="row">{account}</div>
          <Sidebar />
        </Drawer>
        <Link className="brand" to="/">
          Game<span>Sense</span>
        </Link>
        <nav className="top-nav wide-only" aria-label="Main">
          {links}
        </nav>
        <SearchPalette />
        <div className="header-account wide-only">{account}</div>
      </header>
      <div className={docs ? (wide ? 'docs docs-wide' : 'docs') : undefined}>
        {docs && (
          <div className="docs-side">
            <Sidebar />
          </div>
        )}
        <main ref={mainRef}>
          <Outlet />
        </main>
        {docs && !wide && <Toc root={mainRef} />}
      </div>
      <footer className="site-footer">
        Game Sense is a Web Technologies course project. It is not affiliated with any game publisher.
      </footer>
    </>
  );
}
