import { useState, useEffect, useCallback } from "react";
import TaskForm from "../components/TaskForm";
import TaskList from "../components/TaskList";
import MainLayout from "../components/MainLayout";
import { assignTask, getAssignmentPlan, getTaskStats, getActivities } from "../api/api";

export default function LeadDashboard() {
  const [refresh, setRefresh] = useState(0);
  const [stats, setStats] = useState({ active: 0, completed: 0, overdue: 0, total: 0, completionRate: 0 });
  const [activities, setActivities] = useState([]);
  const [batchPlan, setBatchPlan] = useState(null);
  const [planError, setPlanError] = useState("");
  const [planning, setPlanning] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [s, a] = await Promise.all([getTaskStats(), getActivities()]);
      setStats(s);
      setActivities(a);
    } catch (err) { console.error(err); }
  }, []);

  const createPlan = async () => {
    setPlanning(true);
    setPlanError("");
    try {
      setBatchPlan(await getAssignmentPlan());
    } catch (err) {
      setPlanError(err.message);
    } finally {
      setPlanning(false);
    }
  };

  const approvePlannedAssignment = async (assignment) => {
    try {
      await assignTask(assignment.taskId, assignment.userId);
      setBatchPlan(null);
      setRefresh(current => current + 1);
    } catch (err) {
      setPlanError(err.message);
    }
  };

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

        <section className="stat-card" style={{ marginBottom: '24px' }}>
          <div className="flex justify-between items-center" style={{ gap: '16px' }}>
            <div>
              <h3 style={{ marginBottom: '4px' }}>Batch assignment plan</h3>
              <p style={{ color: '#525252', fontSize: '13px' }}>Generate a capacity-aware plan for unassigned tasks. Each assignment still needs your approval.</p>
            </div>
            <button className="btn-primary" disabled={planning} onClick={createPlan} style={{ width: 'auto', padding: '0 20px' }}>
              {planning ? 'Planning…' : 'Generate plan'}
            </button>
          </div>
          {planError && <p role="alert" style={{ color: '#da1e28', marginTop: '12px' }}>{planError}</p>}
          {batchPlan && <div style={{ marginTop: '16px' }}>
            <p style={{ fontSize: '12px', color: '#525252' }}>Planner: {batchPlan.optimizer}. Unassigned tasks: {batchPlan.unassignedTaskIds.length}.</p>
            {batchPlan.assignments.length === 0 ? <p>No eligible batch assignments are available.</p> : batchPlan.assignments.map(item => (
              <div key={item.taskId} className="activity-row">
                <div style={{ flex: 1 }}><strong>{item.taskTitle}</strong> → {item.username} · {item.estimatedHours}h · score {item.score.toFixed(3)}</div>
                <button className="btn-primary" onClick={() => approvePlannedAssignment(item)}>Approve</button>
              </div>
            ))}
          </div>}
        </section>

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
