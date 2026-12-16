import { useState, useEffect, useCallback, useMemo } from "react";
import MainLayout from "../components/MainLayout";
import { completeTask, getTasks } from "../api/api";

const toDateLabel = value => {
  if (!value) return "No due date";
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function MemberDashboard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ACTIVE");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("dueDate");
  const [completingId, setCompletingId] = useState(null);

  const loadTasks = useCallback(async () => {
    try {
      setError("");
      const myTasks = await getTasks();
      setTasks(myTasks);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => ({
    active: tasks.filter(task => (task.status || "ACTIVE") === "ACTIVE").length,
    completed: tasks.filter(task => task.status === "COMPLETED").length,
    overdue: tasks.filter(task => task.status === "OVERDUE").length,
  }), [tasks]);

  const visibleTasks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks.filter(task => {
      const status = task.status || "ACTIVE";
      if (filter !== "ALL" && status !== filter) return false;
      if (needle && ![task.title, task.description, task.requiredSkills].some(value => String(value || "").toLowerCase().includes(needle))) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === "priority") return Number(b.priority || 0) - Number(a.priority || 0);
      if (sortBy === "title") return String(a.title || "").localeCompare(String(b.title || ""));
      return String(a.dueDate || "9999-12-31").localeCompare(String(b.dueDate || "9999-12-31"));
    });
  }, [tasks, filter, query, sortBy]);

  const markComplete = async taskId => {
    setCompletingId(taskId);
    setError("");
    try {
      await completeTask(taskId);
      await loadTasks();
    } catch (err) { setError(err.message); }
    finally { setCompletingId(null); }
  };

  return (
    <MainLayout>
      <div className="member-dashboard">
        <header className="member-hero">
          <div>
            <span className="welcome-kicker">MY WORKSPACE</span>
            <h1>Active Responsibilities</h1>
            <p>A focused view of what needs your attention.</p>
          </div>
          <div className="member-hero-mark" aria-hidden="true">✳</div>
        </header>

        <section className="member-summary" aria-label="Task summary">
          <article className="member-summary-card"><span className="summary-icon summary-icon-active">◷</span><div><small>Active</small><strong>{counts.active}</strong></div></article>
          <article className="member-summary-card"><span className="summary-icon summary-icon-done">✓</span><div><small>Completed</small><strong>{counts.completed}</strong></div></article>
          <article className="member-summary-card"><span className="summary-icon summary-icon-late">!</span><div><small>Overdue</small><strong>{counts.overdue}</strong></div></article>
        </section>

        {error && <div className="member-error" role="alert"><span>{error}</span><button type="button" className="btn-ghost" onClick={() => { setLoading(true); loadTasks(); }}>Retry</button></div>}

        <section className="member-work-panel">
          <div className="member-work-heading">
            <div><h2>Task list</h2><p>Search, prioritize, and keep your work moving.</p></div>
            <label className="member-sort"><span>Sort by</span><select value={sortBy} onChange={event => setSortBy(event.target.value)}><option value="dueDate">Due date</option><option value="priority">Priority</option><option value="title">Title</option></select></label>
          </div>
          <div className="member-controls">
            <div className="member-tabs" role="tablist" aria-label="Filter tasks">
              {[["ACTIVE","Active"],["COMPLETED","Completed"],["ALL","All tasks"]].map(([value,label]) => <button key={value} type="button" role="tab" aria-selected={filter === value} className={filter === value ? "selected" : ""} onClick={() => setFilter(value)}>{label}<span>{value === "ACTIVE" ? counts.active : value === "COMPLETED" ? counts.completed : tasks.length}</span></button>)}
            </div>
            <label className="member-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search your tasks" aria-label="Search your tasks" /></label>
          </div>

          {loading ? <div className="member-loading"><span className="loading-pulse" />Loading your tasks…</div>
            : visibleTasks.length === 0 ? <div className="member-empty"><span aria-hidden="true">{tasks.length ? "⌕" : "✓"}</span><strong>{tasks.length ? "No tasks match your search" : "All caught up!"}</strong><p>{tasks.length ? "Try another keyword or switch the status filter." : "When a task is assigned to you, it will show up here."}</p>{query && <button type="button" className="btn-ghost" onClick={() => setQuery("")}>Clear search</button>}</div>
            : <div className="member-task-list">{visibleTasks.map(task => {
              const status = task.status || "ACTIVE";
              const isOverdue = task.dueDate && new Date(`${task.dueDate}T23:59:59`) < new Date() && status === "ACTIVE";
              const priority = Number(task.priority || 1);
              return <article key={task.id} className={`member-task-card polished-task ${status === "COMPLETED" ? "is-completed" : ""}`}>
                <span className={`task-priority-rail ${priority >= 5 ? "priority-urgent" : priority >= 3 ? "priority-medium" : "priority-low"}`} />
                <div className="task-priority-icon" aria-hidden="true">{status === "COMPLETED" ? "✓" : "✳"}</div>
                <div className="task-content">
                  <div className="member-task-title"><h3>{task.title}</h3><span className={`task-status-pill ${status === "COMPLETED" ? "status-complete" : isOverdue ? "status-overdue" : "status-active"}`}>{status === "COMPLETED" ? "Completed" : isOverdue ? "Overdue" : "Active"}</span></div>
                  {task.description && <p>{task.description}</p>}
                  <div className="task-meta">
                    {task.requiredSkills && <span className="meta-item"><b>Skills</b> {task.requiredSkills}</span>}
                    <span className={`meta-item ${isOverdue ? "meta-overdue" : ""}`}>◷ {isOverdue ? "Past due" : "Due"} {toDateLabel(task.dueDate)}</span>
                    <span className="meta-item">Priority {priority}/5</span>
                    {task.estimatedHours && <span className="meta-item">{task.estimatedHours}h</span>}
                  </div>
                </div>
                {status === "ACTIVE" && <button className="btn-primary complete-task-button" disabled={completingId === task.id} onClick={() => markComplete(task.id)}>{completingId === task.id ? "Saving…" : "Mark as complete"}<span aria-hidden="true">✓</span></button>}
              </article>;
            })}</div>}
          <div className="member-list-footer">Showing {visibleTasks.length} of {tasks.length} assigned task(s)</div>
        </section>
      </div>
    </MainLayout>
  );
}
