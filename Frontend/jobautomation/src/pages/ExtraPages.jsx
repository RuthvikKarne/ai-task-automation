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
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sortBy, setSortBy] = useState("load");

  useEffect(() => {
    Promise.all([getTeam(), getTasks()])
      .then(([people, taskList]) => { setMembers(people); setTasks(taskList); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const rows = members.map(member => {
    const activeTasks = tasks.filter(task => (task.status || "ACTIVE") === "ACTIVE" && task.assignedUser?.id === member.id);
    const plannedHours = activeTasks.reduce((total, task) => total + Number(task.estimatedHours || 1), 0);
    const capacity = Number(member.weeklyCapacityHours || 40);
    return { member, activeTasks: activeTasks.length, plannedHours, capacity, load: capacity > 0 ? plannedHours / capacity : 0 };
  });

  const visible = rows.filter(row => {
    const member = row.member;
    const text = [member.fullName, member.username, member.designation, member.skills].join(" ").toLowerCase();
    if (query.trim() && !text.includes(query.trim().toLowerCase())) return false;
    if (filter === "attention" && row.load < .8) return false;
    if (filter === "available" && row.load >= .8) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === "name") return String(a.member.fullName || a.member.username).localeCompare(String(b.member.fullName || b.member.username));
    if (sortBy === "active") return b.activeTasks - a.activeTasks;
    return b.load - a.load;
  });

  return <MainLayout><div className="dashboard-container">
    <header className="team-page-header"><div><span className="welcome-kicker">PEOPLE & CAPACITY</span><h1>Team workload</h1><p>Compare assigned estimates with each teammate’s weekly capacity.</p></div><span className="team-count">{members.length} people</span></header>
    {error && <p className="member-error" role="alert">{error}<button type="button" className="btn-ghost" onClick={() => { setLoading(true); setError(""); Promise.all([getTeam(), getTasks()]).then(([people, taskList]) => { setMembers(people); setTasks(taskList); }).catch(err => setError(err.message)).finally(() => setLoading(false)); }}>Retry</button></p>}
    <section className="team-toolbar" aria-label="Team search and filters">
      <label className="team-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search people, skills, roles" aria-label="Search teammates" /></label>
      <label className="team-select"><span>View</span><select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Everyone</option><option value="attention">Over 80% planned</option><option value="available">Under 80% planned</option></select></label>
      <label className="team-select"><span>Sort</span><select value={sortBy} onChange={event => setSortBy(event.target.value)}><option value="load">Highest planned load</option><option value="active">Most active tasks</option><option value="name">Name</option></select></label>
    </section>
    <div className="team-load-note"><span>ⓘ</span>Planning estimate only: active task hours compared with weekly capacity. It is not a timesheet or utilization measurement.</div>
    {loading && <p className="team-loading">Loading team workload…</p>}
    {!loading && !error && visible.length === 0 && <div className="empty-state"><span>♧</span><strong>{members.length ? "No teammates match this view" : "No team members yet"}</strong><p>Change the filters or add team members to see workload estimates.</p></div>}
    {!loading && !error && visible.length > 0 && <div className="team-workload-list">
      {visible.map(({ member, activeTasks, plannedHours, capacity, load }) => {
        const percent = Math.min(100, Math.round(load * 100));
        const status = load >= 1 ? "At capacity" : load >= .8 ? "Near capacity" : "Available";
        return <article className="team-workload-card" key={member.id}>
          <div className="team-person-avatar" aria-hidden="true">{(member.fullName || member.username || "?").split(/\s+/).map(part => part[0]).join("").slice(0,2).toUpperCase()}</div>
          <div className="team-person-info"><strong>{member.fullName || member.username}</strong><span>@{member.username} · {member.designation || "Team member"}</span><div className="skill-chip-list">{(member.skills || "").split(",").map(skill => skill.trim()).filter(Boolean).slice(0,5).map(skill => <span key={skill}>{skill}</span>)}</div></div>
          <div className="team-load-column"><div className="team-load-label"><span>{plannedHours}h planned / {capacity}h capacity</span><strong className={load >= .8 ? "load-warn" : ""}>{percent}%</strong></div><div className="team-load-track" role="progressbar" aria-label={`${member.fullName || member.username} planned workload`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}><span style={{ width: `${percent}%` }} className={load >= 1 ? "over-capacity" : load >= .8 ? "near-capacity" : ""} /></div><small>{activeTasks} active task{activeTasks === 1 ? "" : "s"} · {status}</small></div>
        </article>;
      })}
    </div>}
    <p className="team-results-count">Showing {visible.length} of {members.length} teammates</p>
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
