import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const demoDateOffset = days => {\n  const date = new Date();\n  date.setHours(12, 0, 0, 0);\n  date.setDate(date.getDate() + days);\n  return date.toISOString().slice(0, 10);\n};\n\nconst sampleTasks = [
  { id: "WW-104", title: "Prepare quarterly service review", description: "Consolidate service health notes and highlight open follow-ups for the team review.", skills: "Operations, Reporting", priority: 5, status: "ACTIVE", dueDate: demoDateOffset(3), hours: 5, assignee: "Maya Chen" },
  { id: "WW-103", title: "Refresh onboarding checklist", description: "Review the first-week checklist and update the links to current internal tools.", skills: "Documentation", priority: 3, status: "ACTIVE", dueDate: demoDateOffset(5), hours: 3, assignee: "Noah Williams" },
  { id: "WW-102", title: "Audit access request flow", description: "Map the current approval steps and document where requests are waiting.", skills: "Security, Process design", priority: 4, status: "ACTIVE", dueDate: demoDateOffset(2), hours: 4, assignee: "Aarav Patel" },
  { id: "WW-101", title: "Publish release notes", description: "Summarize the completed changes and share the release notes with stakeholders.", skills: "Writing", priority: 2, status: "COMPLETED", dueDate: demoDateOffset(-1), hours: 2, assignee: "Maya Chen" },
];

export default function DemoPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("dueDate");
  const tasks = useMemo(() => sampleTasks.filter(task => {
    if (filter !== "ALL" && task.status !== filter) return false;
    const text = [task.title, task.description, task.skills, task.assignee].join(" ").toLowerCase();
    return !query.trim() || text.includes(query.trim().toLowerCase());
  }).sort((a, b) => sortBy === "priority" ? b.priority - a.priority : a.dueDate.localeCompare(b.dueDate)), [query, filter, sortBy]);
  const active = sampleTasks.filter(task => task.status === "ACTIVE").length;
  const completed = sampleTasks.filter(task => task.status === "COMPLETED").length;
  const overdue = sampleTasks.filter(task => task.status === "ACTIVE" && task.dueDate < new Date().toISOString().slice(0, 10)).length;

  return <main className="demo-shell"><header className="demo-topbar"><Link to="/login" className="demo-brand"><span className="brand-mark">w</span><span><strong>workwise</strong><small>TEAM OPERATIONS</small></span></Link><Link to="/login" className="demo-login">Sign in</Link></header><div className="dashboard-container demo-page">
    <div className="demo-banner"><span><strong>INTERACTIVE SAMPLE WORKSPACE</strong><small>These example tasks are static and separate from your account.</small></span><span className="demo-readonly">READ ONLY</span></div>
    <header className="demo-hero"><div><span className="welcome-kicker">WORKWISE AI · SAMPLE</span><h1>Team operations, at a glance.</h1><p>Explore how task planning, capacity signals, and completion status fit together.</p></div><Link to="/signup" className="demo-cta">Create your workspace <span aria-hidden="true">→</span></Link></header>
    <section className="member-summary" aria-label="Sample task summary">
      <article className="member-summary-card"><span className="summary-icon summary-icon-active">◷</span><div><small>Active tasks</small><strong>{active}</strong></div></article>
      <article className="member-summary-card"><span className="summary-icon summary-icon-done">✓</span><div><small>Completed</small><strong>{completed}</strong></div></article>
      <article className="member-summary-card"><span className="summary-icon summary-icon-late">!</span><div><small>Overdue</small><strong>{overdue}</strong></div></article>
    </section>
    <section className="member-work-panel">
      <div className="member-work-heading"><div><h2>Example tasks</h2><p>Filter the sample list to explore the interface.</p></div><label className="member-sort"><span>Sort by</span><select value={sortBy} onChange={event => setSortBy(event.target.value)}><option value="dueDate">Due date</option><option value="priority">Priority</option></select></label></div>
      <div className="member-controls"><div className="member-tabs" role="tablist" aria-label="Sample task filter">{[["ALL","All tasks"],["ACTIVE","Active"],["COMPLETED","Completed"]].map(([value,label]) => <button type="button" role="tab" aria-selected={filter === value} className={filter === value ? "selected" : ""} key={value} onClick={() => setFilter(value)}>{label}<span>{sampleTasks.filter(task => value === "ALL" || task.status === value).length}</span></button>)}</div><label className="member-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search example tasks" aria-label="Search example tasks" /></label></div>
      {tasks.length === 0 ? <div className="member-empty"><strong>No sample tasks match</strong><p>Try another search or status filter.</p></div> : <div className="member-task-list">{tasks.map(task => <article className={`member-task-card polished-task ${task.status === "COMPLETED" ? "is-completed" : ""}`} key={task.id}><span className={`task-priority-rail ${task.priority >= 5 ? "priority-urgent" : task.priority >= 3 ? "priority-medium" : "priority-low"}`} /><div className="task-priority-icon" aria-hidden="true">{task.status === "COMPLETED" ? "✓" : "✳"}</div><div className="task-content"><div className="member-task-title"><h3>{task.title}</h3><span className={`task-status-pill ${task.status === "COMPLETED" ? "status-complete" : "status-active"}`}>{task.status === "COMPLETED" ? "Completed" : "Active"}</span></div><p>{task.description}</p><div className="task-meta"><span className="meta-item"><b>Owner</b> {task.assignee}</span><span className="meta-item">◷ Due {new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span><span className="meta-item">Priority {task.priority}/5</span><span className="meta-item">{task.hours}h</span></div></div></article>)}</div>}
      <div className="member-list-footer">Sample data only · {tasks.length} example task(s)</div>
    </section>
  </div></main>;
}
