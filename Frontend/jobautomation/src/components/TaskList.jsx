import { useEffect, useMemo, useState } from "react";
import { assignTask, getTaskHistory, getTaskRecommendations, getTasks, deleteTask, submitRecommendationFeedback } from "../api/api";
import TaskCard from "./TaskCard";

export default function TaskList({ refresh, onTasksUpdated }) {
  const [tasks, setTasks] = useState([]);
  const [currentTab, setCurrentTab] = useState("All Tasks");
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [sortBy, setSortBy] = useState("newest");
  const [recommendations, setRecommendations] = useState({});
  const [histories, setHistories] = useState({});
  const [recommendationErrors, setRecommendationErrors] = useState({});
  const [loadingRecommendation, setLoadingRecommendation] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => { loadTasks(); }, [refresh]);

  const loadTasks = async () => {
    try {
      setLoadError("");
      const data = await getTasks();
      setTasks(data.sort((a, b) => b.id - a.id));
    } catch (e) { setLoadError(e.message); }
  };

  const filteredTasks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks.filter(task => {
      const status = task.status || "ACTIVE";
      if (currentTab === "In Progress" && status !== "ACTIVE") return false;
      if (currentTab === "Completed" && status !== "COMPLETED") return false;
      if (priorityFilter !== "All priorities" && Number(task.priority) !== Number(priorityFilter)) return false;
      if (needle && ![task.title, task.description, task.requiredSkills, task.assignedUser?.username]
        .some(value => String(value || "").toLowerCase().includes(needle))) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === "priority") return Number(b.priority || 0) - Number(a.priority || 0);
      if (sortBy === "dueDate") return String(a.dueDate || "9999").localeCompare(String(b.dueDate || "9999"));
      return Number(b.id) - Number(a.id);
    });
  }, [tasks, currentTab, query, priorityFilter, sortBy]);

  const removeTask = async (taskId) => {
    try {
      await deleteTask(taskId);
      onTasksUpdated();
    } catch (error) {
      setLoadError(error.message);
    }
  };

  const loadRecommendations = async (taskId) => {
    setLoadingRecommendation(taskId);
    setRecommendationErrors(current => ({ ...current, [taskId]: "" }));
    try {
      const [data, history] = await Promise.all([getTaskRecommendations(taskId), getTaskHistory(taskId)]);
      setRecommendations(current => ({ ...current, [taskId]: data }));
      setHistories(current => ({ ...current, [taskId]: history }));
    } catch (error) {
      setRecommendationErrors(current => ({ ...current, [taskId]: error.message }));
    } finally { setLoadingRecommendation(null); }
  };

  const loadHistory = async (taskId) => {
    try {
      const history = await getTaskHistory(taskId);
      setHistories(current => ({ ...current, [taskId]: history }));
    } catch (error) {
      setRecommendationErrors(current => ({ ...current, [taskId]: error.message }));
    }
  };

  const rejectSuggestion = async (taskId, userId, reason) => {
    try {
      await submitRecommendationFeedback(taskId, userId, reason);
      await loadRecommendations(taskId);
    } catch (error) {
      setRecommendationErrors(current => ({ ...current, [taskId]: error.message }));
      throw error;
    }
  };

  const approveAssignment = async (taskId, userId) => {
    try {
      await assignTask(taskId, userId);
      setRecommendations(current => ({ ...current, [taskId]: null }));
      onTasksUpdated();
    } catch (error) {
      setRecommendationErrors(current => ({ ...current, [taskId]: error.message }));
      await loadRecommendations(taskId);
    }
  };

  return (
    <div className="task-list-wrapper">
      <div className="task-tabs" role="tablist" aria-label="Task status filter">
        {["All Tasks", "In Progress", "Completed"].map(tab => (
          <button type="button" role="tab" aria-selected={currentTab === tab} key={tab} className={`tab ${currentTab === tab ? 'active' : ''}`} onClick={() => setCurrentTab(tab)}>{tab}</button>
        ))}
      </div>
      <div className="task-toolbar" aria-label="Task search and filters">
        <label className="task-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search title, skill, or assignee" aria-label="Search tasks" /></label>
        <label className="filter-control"><span>Priority</span><select value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option>All priorities</option><option value="5">5 · Urgent</option><option value="4">4 · High</option><option value="3">3 · Medium</option><option value="2">2 · Low</option><option value="1">1 · Lowest</option></select></label>
        <label className="filter-control"><span>Sort</span><select value={sortBy} onChange={event => setSortBy(event.target.value)}><option value="newest">Recently created</option><option value="priority">Highest priority</option><option value="dueDate">Soonest due</option></select></label>
      </div>
      <div>
        {loadError && <p role="alert" style={{ color: 'var(--danger)' }}>{loadError}</p>}
        {!loadError && filteredTasks.length === 0 && <div className="empty-state"><span aria-hidden="true">✦</span><strong>{tasks.length ? "No tasks match these filters" : "No tasks here yet"}</strong><p>{tasks.length ? "Try changing your search or priority filter." : "Create a task to start building your team workflow."}</p></div>}
        {filteredTasks.map(task => (
          <TaskCard key={task.id} task={task}
            onDelete={() => removeTask(task.id)}
            onRecommend={() => loadRecommendations(task.id)}
            onAssign={(userId) => approveAssignment(task.id, userId)}
            onReject={(userId, reason) => rejectSuggestion(task.id, userId, reason)}
            onHistory={() => loadHistory(task.id)}
            recommendations={recommendations[task.id]} history={histories[task.id]}
            recommendationError={recommendationErrors[task.id]} loadingRecommendation={loadingRecommendation === task.id} />
        ))}
      </div>
      <div className="task-results-count">Showing {filteredTasks.length} of {tasks.length} task(s)</div>
    </div>
  );
}
