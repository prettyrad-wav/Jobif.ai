import { NavLink } from "react-router";

/**
 * Links between the dashboard's pages. NavLink is a link that changes the URL without
 * reloading the page, and marks itself with the "active" class while its page is showing.
 */
export function NavBar() {
  return (
    <nav className="nav-bar">
      {/* `end` makes "/" active only on the dashboard itself, not on every page under it. */}
      <NavLink to="/" end>
        Dashboard
      </NavLink>
      <NavLink to="/settings">⚙ Settings</NavLink>
    </nav>
  );
}
