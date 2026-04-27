import { useEffect, useState } from "react";
import { getTasks, deleteTask } from "../api/api";
import TaskCard from "./TaskCard";

export default function TaskList({ refresh, onTasksUpdated }) {
  const [tasks, setTasks] = useState([]);
  const [currentTab, setCurrentTab] = useState("All Tasks");

  useEffect(() => { loadTasks(); }, [refresh]);

  const loadTasks = async () => {
    try {
      const data = await getTasks();
      setTasks(data.sort((a, b) => b.id - a.id));
    } catch (e) { console.error(e); }
  };

  const filteredTasks = tasks.filter(t => {
    if (currentTab === "In Progress") return (t.status || "ACTIVE") === "ACTIVE";
    if (currentTab === "Completed") return t.status === "COMPLETED";
    return true;
  });

  return (
    <div className="task-list-wrapper">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <div className="task-tabs">
          {["All Tasks", "In Progress", "Completed"].map(tab => (
            <div key={tab} className={`tab ${currentTab === tab ? 'active' : ''}`} onClick={() => setCurrentTab(tab)}>
              {tab}
            </div>
          ))}
        </div>
        <div style={{ fontSize: '13px', color: '#0f62fe', cursor: 'pointer' }}>
          <span>▽</span> Filter
        </div>
      </div>

      <div>
        {filteredTasks.slice(0, 3).map(task => (
          <TaskCard key={task.id} task={task} onDelete={() => deleteTask(task.id).then(onTasksUpdated)} />
        ))}
      </div>

      <div className="flex justify-between items-center" style={{ marginTop: '24px', fontSize: '13px', color: '#525252' }}>
         <span>Showing 3 of {tasks.length} tasks</span>
         <div className="flex gap-02">
            <button style={{ background: '#fff', border: '1px solid #e0e0e0', padding: '4px 12px', cursor: 'pointer' }}>{"<"}</button>
            <button style={{ background: '#fff', border: '1px solid #e0e0e0', padding: '4px 12px', cursor: 'pointer' }}>{">"}</button>
         </div>
      </div>
    </div>
  );
}