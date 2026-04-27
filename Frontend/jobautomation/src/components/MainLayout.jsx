import { useAuth } from "../context/AuthContext";
import { Link, useLocation } from "react-router-dom";

export default function MainLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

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
            <h1 style={{ fontSize: '20px', fontWeight: '600', color: '#161616', margin: 0 }}>Job Automation</h1>
            <p style={{ fontSize: '10px', color: '#525252', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Enterprise Control</p>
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
          <div className="nav-item" onClick={logout} style={{ color: '#da1e28', cursor: 'pointer' }}>
            <span>🚪</span> Logout
          </div>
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
            <span style={{ fontSize: '20px', color: '#525252', cursor: 'pointer' }}>🔔</span>
            <span style={{ fontSize: '20px', color: '#525252', cursor: 'pointer' }}>❓</span>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderLeft: '1px solid #e0e0e0', paddingLeft: '24px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '13px', fontWeight: '600', color: '#161616' }}>{user?.username || 'Alex Rivera'}</div>
                <div style={{ fontSize: '11px', color: '#8d8d8d' }}>{user?.role === 'TEAM_LEAD' ? 'Senior Operations' : 'Junior Automator'}</div>
              </div>
              <div style={{ width: '36px', height: '36px', background: '#ccc', borderRadius: '4px', overflow: 'hidden' }}>
                <img src={`https://ui-avatars.com/api/?name=${user?.username || 'AR'}&background=161616&color=fff`} alt="Profile" style={{ width: '100%', height: '100%' }} />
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
