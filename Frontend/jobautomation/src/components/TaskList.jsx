import { useEffect, useState } from "react";
import { assignTask, getTaskHistory, getTaskRecommendations, getTasks, deleteTask, submitRecommendationFeedback } from "../api/api";
import TaskCard from "./TaskCard";

export default function TaskList({ refresh, onTasksUpdated }) {
  const [tasks, setTasks] = useState([]);
  const [currentTab, setCurrentTab] = useState("All Tasks");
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

  const filteredTasks = tasks.filter(t => {
    if (currentTab === "In Progress") return (t.status || "ACTIVE") === "ACTIVE";
    if (currentTab === "Completed") return t.status === "COMPLETED";
    return true;
  });

  const loadRecommendations = async (taskId) => {
    setLoadingRecommendation(taskId);
    setRecommendationErrors(current => ({ ...current, [taskId]: "" }));
    try {
      const [data, history] = await Promise.all([getTaskRecommendations(taskId), getTaskHistory(taskId)]);
      setRecommendations(current => ({ ...current, [taskId]: data }));
      setHistories(current => ({ ...current, [taskId]: history }));
    } catch (error) {
      setRecommendationErrors(current => ({ ...current, [taskId]: error.message }));
    } finally {
      setLoadingRecommendation(null);
    }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <div className="task-tabs" role="tablist" aria-label="Task status filter">
          {["All Tasks", "In Progress", "Completed"].map(tab => (
            <button type="button" role="tab" aria-selected={currentTab === tab} key={tab} className={`tab ${currentTab === tab ? 'active' : ''}`} onClick={() => setCurrentTab(tab)}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div>
        {loadError && <p role="alert" style={{ color: '#da1e28' }}>{loadError}</p>}
        {!loadError && filteredTasks.length === 0 && <p>No tasks in this view yet.</p>}
        {filteredTasks.map(task => (
          <TaskCard
            key={task.id}
            task={task}
            onDelete={() => deleteTask(task.id).then(onTasksUpdated)}
            onRecommend={() => loadRecommendations(task.id)}
            onAssign={(userId) => approveAssignment(task.id, userId)}
            onReject={(userId, reason) => rejectSuggestion(task.id, userId, reason)}
            onHistory={() => loadHistory(task.id)}
            recommendations={recommendations[task.id]}
            history={histories[task.id]}
            recommendationError={recommendationErrors[task.id]}
            loadingRecommendation={loadingRecommendation === task.id}
          />
        ))}
      </div>

      <div className="flex justify-between items-center" style={{ marginTop: '24px', fontSize: '13px', color: '#525252' }}>
         <span>Showing {filteredTasks.length} task(s)</span>
      </div>
    </div>
  );
}
