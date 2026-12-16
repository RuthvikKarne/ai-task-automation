import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { getUserProfile } from "../api/api";

export default function MainLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [profile, setProfile] = useState(null);

  useEffect(() => { getUserProfile().then(setProfile).catch(() => setProfile(null)); }, []);

  const navItems = user?.role === "TEAM_LEAD"
    ? [
      { label: "Dashboard", path: "/", icon: "▦" },
      { label: "Automations", path: "/automations", icon: "✳" },
      { label: "Team", path: "/team", icon: "♧" },
      { label: "Analytics", path: "/analytics", icon: "⌁" },
    ]
    : [{ label: "My Tasks", path: "/", icon: "▤" }, { label: "My Profile", path: "/profile", icon: "◉" }];

  const displayName = profile?.fullName || user?.username || "Account";
  const initials = displayName.split(/\s+/).map(part => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Link to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">w</span>
            <span><strong>workwise</strong><small>TEAM OPERATIONS</small></span>
          </Link>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          {navItems.map(item => <Link key={item.path} to={item.path}
            className={`nav-item ${location.pathname === item.path ? "active" : ""}`}
            aria-current={location.pathname === item.path ? "page" : undefined}>
            <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.label}
          </Link>)}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/settings" className={`nav-item ${location.pathname === "/settings" || location.pathname === "/profile" ? "active" : ""}`}>
            <span className="nav-icon" aria-hidden="true">⚙</span>Settings
          </Link>
          <div className="profile-mini">
            <span className="avatar">{initials}</span>
            <span className="profile-mini-copy"><strong>{displayName}</strong><small>{profile?.designation || (user?.role === "TEAM_LEAD" ? "Team lead" : "Team member")}</small></span>
            <button type="button" className="logout-button" onClick={logout} aria-label="Log out" title="Log out">↗</button>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="top-nav">
          <div className="breadcrumb"><span>Workspace</span><i>/</i><strong>{navItems.find(item => item.path === location.pathname)?.label || (location.pathname === "/settings" || location.pathname === "/profile" ? "Settings" : "Overview")}</strong></div>
          <div className="top-nav-right"><span className="live-indicator"><i /> Live workspace</span><span className="avatar avatar-small" aria-hidden="true">{initials}</span></div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
