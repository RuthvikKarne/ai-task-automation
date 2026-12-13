import { useEffect, useState } from "react";
import MainLayout from "../components/MainLayout";
import { getTaskStats, getTasks, getTeam } from "../api/api";

export function AutomationsPage() {
  const items = [
    { title: "Deterministic recommendations", state: "Available", description: "Exact required-skill coverage and active-task capacity checks." },
    { title: "Semantic skill matching", state: "Planned", description: "No embedding model or semantic matching endpoint is implemented yet." },
    { title: "Constraint optimization", state: "Planned", description: "No batch optimizer or OR-Tools integration is implemented yet." },
    { title: "LLM explanations", state: "Disabled", description: "The legacy provider client is not called by the assignment workflow." },
  ];
  return <MainLayout><div className="dashboard-container">
    <h1 style={{ fontSize: 32, marginBottom: 8 }}>Allocation capabilities</h1>
    <p style={{ color: '#525252', marginBottom: 24 }}>Current system capabilities and planned work.</p>
    <div className="stats-grid">{items.map(item => <article key={item.title} className="stat-card">
      <span className="badge">{item.state}</span><h2 style={{ margin: '16px 0 8px', fontSize: 18 }}>{item.title}</h2><p>{item.description}</p>
    </article>)}</div>
  </div></MainLayout>;
}

export function TeamPage() {
  const [members, setMembers] = useState([]);
  const [activeByUser, setActiveByUser] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([getTeam(), getTasks()]).then(([people, tasks]) => {
      setMembers(people);
      const counts = {};
      tasks.filter(task => !task.status || task.status === 'ACTIVE').forEach(task => {
        const id = task.assignedUser?.id;
        if (id != null) counts[id] = (counts[id] || 0) + 1;
      });
      setActiveByUser(counts);
    }).catch(err => setError(err.message)).finally(() => setLoading(false));
  }, []);
  return <MainLayout><div className="dashboard-container">
    <h1 style={{ fontSize: 32, marginBottom: 8 }}>Team directory</h1>
    <p style={{ color: '#525252', marginBottom: 24 }}>Skill profiles and active assigned task counts.</p>
    {loading && <p>Loading team…</p>}{error && <p role="alert" style={{ color: '#da1e28' }}>{error}</p>}
    {!loading && !error && members.length === 0 && <p>No team members are registered yet.</p>}
    {!loading && !error && members.length > 0 && <div style={{ overflowX: 'auto', background: '#fff' }}>
      <table className="team-table"><thead><tr><th>Member</th><th>Role</th><th>Skills</th><th>Active tasks</th><th>Weekly capacity</th></tr></thead>
        <tbody>{members.map(member => <tr key={member.id}>
          <td>{member.fullName || member.username}<div style={{ fontSize: 12, color: '#525252' }}>@{member.username}</div></td>
          <td>{member.designation || 'Team member'}</td><td>{member.skills || 'No skills listed'}</td><td>{activeByUser[member.id] || 0}</td><td>{member.weeklyCapacityHours} h</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div></MainLayout>;
}

export function AnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { getTaskStats().then(setStats).catch(err => setError(err.message)); }, []);
  return <MainLayout><div className="dashboard-container">
    <h1 style={{ fontSize: 32, marginBottom: 8 }}>Workforce metrics</h1>
    <p style={{ color: '#525252', marginBottom: 24 }}>Live task counts from the current database. No performance or adoption estimates are shown.</p>
    {error && <p role="alert" style={{ color: '#da1e28' }}>{error}</p>}
    {!stats && !error && <p>Loading metrics…</p>}
    {stats && <div className="stats-grid">
      <article className="stat-card"><h2>Active tasks</h2><div className="value">{stats.active}</div></article>
      <article className="stat-card"><h2>Completed tasks</h2><div className="value">{stats.completed}</div></article>
      <article className="stat-card"><h2>Overdue tasks</h2><div className="value">{stats.overdue}</div></article>
      <article className="stat-card"><h2>Completion rate</h2><div className="value">{stats.completionRate}%</div><p>Completed tasks divided by all tasks</p></article>
    </div>}
  </div></MainLayout>;
}

export function SettingsPage() {
  return <MainLayout><div className="dashboard-container"><h1>Settings</h1><p>Profile preferences are available from the Profile page. Organization-level settings are not implemented yet.</p></div></MainLayout>;
}
