import { useState, useEffect, useCallback } from "react";
import TaskForm from "../components/TaskForm";
import TaskList from "../components/TaskList";
import MainLayout from "../components/MainLayout";
import { getTaskStats, getActivities } from "../api/api";

export default function LeadDashboard() {
  const [refresh, setRefresh] = useState(0);
  const [stats, setStats] = useState({ active: 0, completed: 0, overdue: 0, total: 0, completionRate: 0 });
  const [activities, setActivities] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const [s, a] = await Promise.all([getTaskStats(), getActivities()]);
      setStats(s);
      setActivities(a);
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData, refresh]);

  return (
    <MainLayout>
      <div className="dashboard-container">
        <div className="flex justify-between items-start" style={{ marginBottom: '40px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: '400', color: '#161616', marginBottom: '8px' }}>Task Management</h1>
            <p style={{ color: '#525252', fontSize: '14px' }}>Oversee and automate operational workflows across your department.</p>
          </div>
          <button className="btn-primary" onClick={() => document.getElementById('create-task')?.scrollIntoView({ behavior: 'smooth' })} style={{ width: 'auto', padding: '0 24px' }}>
             <span style={{ fontSize: '20px' }}>+</span> Create New Task
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <h4>Active Tasks</h4>
            <div className="value">
              {stats.active}
            </div>
          </div>
          <div className="stat-card">
            <h4>Completed</h4>
            <div className="value">
              {stats.completed} <span style={{ color: '#198038', fontSize: '18px' }}>✓</span>
            </div>
          </div>
          <div className="stat-card" style={{ border: '2px solid #da1e28' }}>
            <h4>Overdue</h4>
            <div className="value" style={{ color: '#da1e28' }}>{stats.overdue}</div>
          </div>
          <div className="stat-card">
            <h4>Completion Rate</h4>
            <div className="value">
              {stats.completionRate}%
            </div>
          </div>
        </div>

        <div className="section-grid">
           <aside>
             <TaskForm onTaskCreated={() => setRefresh(prev => prev + 1)} />
           </aside>
           <section>
             <TaskList refresh={refresh} onTasksUpdated={() => setRefresh(prev => prev + 1)} />
           </section>
        </div>

        <section className="activity-list">
          <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#525252', textTransform: 'uppercase', marginBottom: '24px' }}>Recent Team Activity</h3>
          {activities.length === 0 && <p style={{ color: '#8d8d8d', fontSize: '13px' }}>Awaiting system events...</p>}
          {activities.map((act) => (
            <div key={act.id} className="activity-row">
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: act.icon === '➕' ? '#f0f7ff' : '#fff1f1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                {act.icon === '➕' ? '👤' : act.icon === '🗑️' ? '🗑️' : '🔔'}
              </div>
              <div style={{ flex: 1, fontSize: '14px' }}>
                <strong>{act.actor}</strong> {act.action} <strong>{act.subject}</strong>
              </div>
              <div style={{ color: '#8d8d8d', fontSize: '12px' }}>
                {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </MainLayout>
  );
}
