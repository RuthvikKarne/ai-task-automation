import { useAuth } from "../context/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { getUserProfile } from "../api/api";

export default function MainLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    getUserProfile().then(setProfile).catch(() => setProfile(null));
  }, []);

  const getNavItems = () => {
    if (user?.role === 'TEAM_LEAD') {
      return [
        { label: 'Dashboard', path: '/', icon: '📊' },
        { label: 'Tasks', path: '/tasks', icon: '📝' },
        { label: 'Automations', path: '/automations', icon: '⚡' },
        { label: 'Team', path: '/team', icon: '👥' },
        { label: 'Analytics', path: '/analytics', icon: '📈' },
      ];
    }
    return [
      { label: 'My Tasks', path: '/', icon: '📋' },
      { label: 'My Profile', path: '/profile', icon: '👤' },
    ];
  };

  const navItems = getNavItems();
  const isActive = (path) => location.pathname === path;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <h1 style={{ fontSize: '20px', fontWeight: '600', color: '#161616', margin: 0 }}>WorkWise AI</h1>
            <p style={{ fontSize: '10px', color: '#525252', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Workforce planning</p>
          </Link>
        </div>

        <nav style={{ flex: 1 }}>
          {navItems.map((item) => (
            <Link 
              key={item.path} 
              to={item.path} 
              className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              style={{ textDecoration: 'none' }}
            >
              <span>{item.icon}</span> {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid #e0e0e0', padding: '16px 0' }}>
          <Link to="/settings" className={`nav-item ${isActive('/settings') ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
            <span>⚙️</span> Settings
          </Link>
          <button type="button" className="nav-item" onClick={logout} style={{ color: '#da1e28', cursor: 'pointer', width: '100%', border: 0, background: 'transparent', textAlign: 'left' }}>
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-nav">
          <div className="search-container">
            <h2 style={{ fontSize: '14px', fontWeight: 'bold', margin: '0 0 0 8px', color: '#161616' }}>
              {user?.role === 'TEAM_LEAD' ? "System Overview" : "Task Overview"}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderLeft: '1px solid #e0e0e0', paddingLeft: '24px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#161616' }}>{profile?.fullName || user?.username || 'Account'}</div>
                <div style={{ fontSize: '11px', color: '#8d8d8d' }}>{profile?.designation || (user?.role === 'TEAM_LEAD' ? 'Team lead' : 'Team member')}</div>
              </div>
              <div aria-hidden="true" style={{ width: '36px', height: '36px', display: 'grid', placeItems: 'center', background: '#161616', color: '#fff', borderRadius: '4px' }}>
                {(profile?.fullName || user?.username || 'U').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>
        <div style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
