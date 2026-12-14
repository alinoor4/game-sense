import { NavLink } from 'react-router-dom';
import ActiveIndicator from './ActiveIndicator.jsx';

export default function AdminNav() {
  return (
    <nav className="site-nav has-indicator" aria-label="Admin">
      <ActiveIndicator />
      <NavLink to="/admin" end>Lessons</NavLink>
      <NavLink to="/admin/games">Games</NavLink>
      <NavLink to="/admin/maps">Maps</NavLink>
      <NavLink to="/admin/users">Users</NavLink>
    </nav>
  );
}
