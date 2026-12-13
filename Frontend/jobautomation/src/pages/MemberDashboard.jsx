import { useState, useEffect, useCallback } from "react";
import MainLayout from "../components/MainLayout";
import { completeTask, getTasks } from "../api/api";

export default function MemberDashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTasks = useCallback(async () => {
    try {
      const myTasks = await getTasks();
      setTasks(myTasks);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTasks();
  }, [loadTasks]);

  const markComplete = async (taskId) => {
    setError("");
    try {
      await completeTask(taskId);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <MainLayout>
      <div className="member-dashboard">
        <header className="responsibility-header">
          <h1>Active Responsibilities</h1>
          <p>{tasks.filter(task => task.status === 'ACTIVE').length} active task(s) assigned to you.</p>
        </header>

        {error && <p role="alert" style={{ color: '#da1e28' }}>{error}</p>}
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
                {task.status === 'ACTIVE' && <button className="btn-primary" onClick={() => markComplete(task.id)} style={{ width: '180px', height: '40px', fontSize: '12px' }}>
                  MARK AS COMPLETE
                </button>}
              </div>
            ))
          )}
        </div>

      </div>
    </MainLayout>
  );
}
