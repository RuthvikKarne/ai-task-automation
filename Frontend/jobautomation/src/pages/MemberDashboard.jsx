import { useState, useEffect } from "react";
import MainLayout from "../components/MainLayout";
import { getTasks } from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function MemberDashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const allTasks = await getTasks();
      // Filter tasks assigned to current user
      const myTasks = allTasks.filter(t => t.assignedUser?.username === user.username);
      setTasks(myTasks);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <MainLayout>
      <div className="member-dashboard">
        <header className="responsibility-header">
          <h1>Active Responsibilities</h1>
          <p>You have 4 tasks requiring attention today.</p>
        </header>

        <div className="task-responsibilities">
          {loading ? (
            <p style={{ color: '#8d8d8d' }}>Scanning your work queue...</p>
          ) : tasks.length === 0 ? (
            <div className="stat-card" style={{ textAlign: 'center', padding: '48px' }}>
              <span style={{ fontSize: '48px' }}>🎉</span>
              <h3 style={{ margin: '16px 0 8px' }}>All caught up!</h3>
              <p style={{ color: '#8d8d8d' }}>You have no active tasks assigned at the moment.</p>
            </div>
          ) : (
            tasks.map(task => (
              <div key={task.id} className="member-task-card">
                <div className="card-accent" style={{ background: task.priority >= 5 ? '#da1e28' : '#0f62fe' }}></div>
                <div className="task-icon-box" style={{ background: '#f4f4f4' }}>🤖</div>
                <div className="task-content">
                  <h3>
                    <span className="badge" style={{ background: '#e0e0e0', color: '#161616', marginLeft: 0, padding: '4px 8px' }}>
                      {task.priority >= 5 ? 'HIGH' : task.priority >= 3 ? 'MEDIUM' : 'LOW'}
                    </span>
                    {task.title}
                  </h3>
                  <p>{task.description}</p>
                  <div className="task-meta">
                    <div className="meta-item">🛠 Skills: {task.requiredSkills}</div>
                    <div className="meta-item">📊 Status: {task.status || 'ACTIVE'}</div>
                  </div>
                </div>
                <button className="btn-primary" style={{ width: '180px', height: '40px', fontSize: '12px' }}>
                  MARK AS COMPLETE
                </button>
              </div>
            ))
          )}
        </div>

        <div className="member-stats-ribbon">
          <div className="ribbon-card">
            <label>Weekly Performance</label>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0' }}>
              <span style={{ fontSize: '32px', fontWeight: '600' }}>92%</span>
              <span style={{ color: '#198038', fontSize: '12px', fontWeight: '600' }}>+4% vs last week</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: '92%' }}></div>
            </div>
          </div>

          <div className="ribbon-card">
            <label>Tasks Completed</label>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', margin: '8px 0' }}>
              <span style={{ fontSize: '32px', fontWeight: '600' }}>18</span>
              <span style={{ color: '#525252', fontSize: '12px' }}>this sprint</span>
            </div>
            <div className="segments">
              {[1, 1, 1, 1, 0, 0].map((v, i) => (
                <div key={i} className={`segment ${v ? 'filled' : ''}`}></div>
              ))}
            </div>
          </div>

          <div className="ribbon-card" style={{ position: 'relative', overflow: 'hidden' }}>
            <label>Support Ticket</label>
            <div style={{ margin: '8px 0' }}>
              <p style={{ fontWeight: '600', fontSize: '14px', marginBottom: '4px' }}>Need help with a task?</p>
              <a href="#" style={{ color: '#0f62fe', fontSize: '13px', fontWeight: '600', textDecoration: 'none' }}>Contact Manager →</a>
            </div>
            <div style={{ position: 'absolute', right: '-10px', bottom: '-10px', fontSize: '80px', opacity: 0.05, fontWeight: 'bold' }}>?</div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
