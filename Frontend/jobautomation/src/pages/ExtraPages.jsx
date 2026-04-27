
import MainLayout from "../components/MainLayout";

export function AutomationsPage() {
  const automations = [
    { name: "Legacy System Sync", status: "ACTIVE", type: "CRON" },
    { name: "Database Purge", status: "IDLE", type: "ON_DEMAND" },
    { name: "Error Log Aggregator", status: "ACTIVE", type: "REAL_TIME" }
  ];

  return (
    <MainLayout>
      <div className="dashboard-container">
        <h1 style={{ fontSize: '32px', marginBottom: '24px' }}>Automations</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px' }}>
          {automations.map((a, i) => (
            <div key={i} className="stat-card">
              <span style={{ fontSize: '24px' }}>🤖</span>
              <h3 style={{ margin: '16px 0 8px' }}>{a.name}</h3>
              <div className="flex justify-between items-center">
                <span className="badge" style={{ background: a.status === 'ACTIVE' ? '#e5f6ed' : '#f4f4f4', color: a.status === 'ACTIVE' ? '#198038' : '#525252' }}>{a.status}</span>
                <span style={{ fontSize: '11px', color: '#8d8d8d' }}>Type: {a.type}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}

export function TeamPage() {
  const members = [
    { name: "Alex Rivero", email: "alex.r@automator.io", role: "LEAD AUTOMATION", tasks: 12, load: 85, status: "Online", badgeColor: "#e5f6ed", textColor: "#198038" },
    { name: "Sarah Chen", email: "s.chen@automator.io", role: "SCRIPT DEV", tasks: 5, load: 42, status: "Online", badgeColor: "#f4f4f4", textColor: "#525252" },
    { name: "Marcus Thorne", email: "m.thorne@automator.io", role: "QA ENGINEER", tasks: 18, load: 98, status: "Away", badgeColor: "#f4f4f4", textColor: "#525252" },
    { name: "Elena Rodriguez", email: "e.rod@automator.io", role: "WORKFLOW SPECIALIST", tasks: 8, load: 65, status: "Online", badgeColor: "#f4f4f4", textColor: "#525252" }
  ];

  return (
    <MainLayout>
      <div className="dashboard-container" style={{ maxWidth: '1600px' }}>
        <div className="flex justify-between items-center" style={{ marginBottom: '8px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: '300' }}>Team Directory</h1>
            <p style={{ color: '#525252', marginTop: '4px' }}>Manage your automation engineering team and task allocation.</p>
          </div>
          <button className="btn-primary" style={{ width: 'auto', padding: '0 24px' }}>
            <span style={{ fontSize: '20px' }}>👤+</span>
            <span>Invite Member</span>
          </button>
        </div>

        <div className="stats-grid" style={{ marginTop: '32px' }}>
          <div className="stat-card">
            <h4>Total Members</h4>
            <div className="value">24</div>
          </div>
          <div className="stat-card">
            <h4>Active Tasks</h4>
            <div className="value">142</div>
          </div>
          <div className="stat-card">
            <h4>Avg. Load</h4>
            <div className="value" style={{ color: '#198038' }}>78%</div>
          </div>
          <div className="stat-card">
            <h4>System Health</h4>
            <div className="value" style={{ fontSize: '24px' }}>Optimal</div>
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e0e0e0', marginTop: '32px' }}>
          <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e0e0e0' }}>
            <div className="search-container" style={{ width: '400px', border: '1px solid #e0e0e0' }}>
              <span>🔍</span>
              <input placeholder="Filter by name or role..." style={{ border: 'none', marginBottom: 0 }} />
            </div>
            <div className="flex gap-16">
              <button className="btn-ghost" style={{ padding: '8px' }}>▽</button>
              <button className="btn-ghost" style={{ padding: '8px' }}>📥</button>
            </div>
          </div>

          <table className="team-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Current Task Load</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m, i) => (
                <tr key={i}>
                  <td>
                    <div className="flex items-center gap-16">
                      <div style={{ width: '40px', height: '40px', background: '#e0e0e0', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>👤</div>
                      <div>
                        <div style={{ fontWeight: '600' }}>{m.name}</div>
                        <div style={{ fontSize: '12px', color: '#525252' }}>{m.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="badge" style={{ background: m.badgeColor, color: m.textColor, padding: '4px 8px', fontSize: '10px' }}>{m.role}</span>
                  </td>
                  <td>
                    <div className="flex justify-between items-center" style={{ marginBottom: '4px' }}>
                      <span style={{ fontSize: '12px' }}>{m.tasks} Tasks</span>
                      <span style={{ fontSize: '12px', fontWeight: '600' }}>{m.load}%</span>
                    </div>
                    <div className="load-bar-container">
                      <div className="load-bar-fill" style={{ width: `${m.load}%`, background: m.load > 90 ? '#da1e28' : m.load > 70 ? '#0f62fe' : '#198038' }}></div>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center">
                      <span className="status-dot" style={{ background: m.status === 'Online' ? '#198038' : '#8d8d8d' }}></span>
                      <span style={{ fontSize: '13px' }}>{m.status}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-16">
                      <button className="btn-ghost" style={{ color: '#0f62fe', fontSize: '13px', fontWeight: '600' }}>View Profile</button>
                      <button className="btn-ghost" style={{ fontSize: '18px' }}>⋮</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          <div style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #e0e0e0', fontSize: '12px', color: '#525252' }}>
            <span>Showing 4 of 24 members</span>
            <div className="flex gap-8">
              <button className="btn-ghost" style={{ padding: '4px 12px', border: '1px solid #e0e0e0' }}>Previous</button>
              <button className="btn-ghost" style={{ padding: '4px 12px', border: '1px solid #e0e0e0' }}>Next</button>
            </div>
          </div>
        </div>

        <div className="stats-grid" style={{ marginTop: '32px', gridTemplateColumns: '1fr 1fr' }}>
          <div className="stat-card">
            <h4>Load Distribution</h4>
            <div style={{ marginTop: '24px' }}>
              {[
                { label: 'AUTOMATION ENGINE', val: 92, color: '#da1e28' },
                { label: 'LEGACY SUPPORT', val: 45, color: '#0f62fe' },
                { label: 'API INTEGRATION', val: 68, color: '#0f62fe' }
              ].map((item, i) => (
                <div key={i} style={{ marginBottom: '20px' }}>
                  <div className="flex justify-between" style={{ marginBottom: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: '600' }}>{item.label}</span>
                    <span style={{ fontSize: '11px', fontWeight: '700' }}>{item.val}%</span>
                  </div>
                  <div className="load-bar-container" style={{ width: '100%', height: '4px' }}>
                    <div className="load-bar-fill" style={{ width: `${item.val}%`, background: item.color }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="collaborative-card">
            <div className="icon-circle">
               <span style={{ fontSize: '24px' }}>🔗</span>
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: '400', marginBottom: '8px' }}>Collaborative Mode Active</h3>
            <p style={{ color: '#525252', fontSize: '13px', maxWidth: '300px', margin: '0 auto 24px', lineHeight: '1.5' }}>
              Team cross-functional assignments are currently optimized for Sprint 24 release cycles.
            </p>
            <div style={{ position: 'absolute', right: '32px', bottom: '32px' }}>
               <button className="btn-primary" style={{ width: '48px', height: '48px', borderRadius: '4px' }}>+</button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export function AnalyticsPage() {
  return (
    <MainLayout>
      <div className="dashboard-container">
        <h1 style={{ fontSize: '32px', marginBottom: '24px' }}>System Analytics</h1>
        <div className="stats-grid">
           <div className="stat-card">
             <h4>Uptime</h4>
             <div className="value">99.9%</div>
           </div>
           <div className="stat-card">
             <h4>Response Time</h4>
             <div className="value">142ms</div>
           </div>
        </div>
        <div className="stat-card" style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#8d8d8d' }}>Usage visualization loading...</p>
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px', alignItems: 'flex-end' }}>
              {[40, 70, 45, 90, 65, 80].map((h, i) => (
                <div key={i} style={{ width: '20px', height: `${h}px`, background: '#0f62fe' }}></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

export function SettingsPage() {
  return (
    <MainLayout>
      <div className="dashboard-container">
        <h1 style={{ fontSize: '32px', marginBottom: '24px' }}>Settings</h1>
        <div className="task-form-card" style={{ maxWidth: '600px' }}>
          <label>Profile Display Name</label>
          <input defaultValue="RUTHVIK KARNE" />
          <label>Notification Preference</label>
          <select>
            <option>All Alerts</option>
            <option>Errors Only</option>
            <option>Muted</option>
          </select>
          <button className="btn-primary" style={{ background: '#161616' }}>Update Settings</button>
        </div>
      </div>
    </MainLayout>
  );
}
