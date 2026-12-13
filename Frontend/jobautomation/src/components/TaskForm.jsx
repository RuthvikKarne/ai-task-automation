import { useState } from "react";
import { createTask } from "../api/api";

export default function TaskForm({ onTaskCreated }) {
  const [formData, setFormData] = useState({ title: "", description: "", requiredSkills: "", priority: "Low", dueDate: "", estimatedHours: 1, dependencies: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError("");
      
      // Map priority string to integer
      const priorityMap = { "Low": 1, "Medium": 3, "High": 5 };
      const dependencyIds = formData.dependencies.split(',').map(value => value.trim()).filter(Boolean).map(Number);
      if (dependencyIds.some(id => !Number.isInteger(id) || id < 1)) throw new Error('Dependency IDs must be positive task numbers.');
      const taskFields = { ...formData };
      delete taskFields.dependencies;
      const taskData = {
        ...taskFields,
        dependencyIds,
        priority: priorityMap[formData.priority] || 1,
        estimatedHours: Number(formData.estimatedHours)
      };

      await createTask(taskData);
      onTaskCreated();
      setFormData({ title: "", description: "", requiredSkills: "", priority: "Low", dueDate: "", estimatedHours: 1, dependencies: "" });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div id="create-task" className="task-form-card">
      <div className="form-header">
        <span>📋</span> Task Details
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="task-title">Task Name</label>
        <input id="task-title" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Weekly Server Migration" required maxLength={160} />

        <label htmlFor="task-description">Description</label>
        <textarea id="task-description" name="description" value={formData.description} onChange={handleChange} placeholder="Enter task objectives..." style={{ height: '100px', resize: 'none' }} />

        <label htmlFor="task-skills">Automation Stack (Required)</label>
        <input id="task-skills" name="requiredSkills" value={formData.requiredSkills} onChange={handleChange} placeholder="e.g. Java, PostgreSQL" required maxLength={500} />

        <label htmlFor="task-dependencies">Prerequisite task IDs (comma separated)</label>
        <input id="task-dependencies" name="dependencies" value={formData.dependencies} onChange={handleChange} placeholder="e.g. 12, 15" />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label htmlFor="task-priority">Priority</label>
            <select id="task-priority" name="priority" value={formData.priority} onChange={handleChange}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-due-date">Due Date</label>
            <input id="task-due-date" type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} />
          </div>
          <div>
            <label htmlFor="task-estimated-hours">Estimated Effort (hours)</label>
            <input id="task-estimated-hours" type="number" name="estimatedHours" min="1" max="1000" value={formData.estimatedHours} onChange={handleChange} required />
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading} style={{ background: '#161616', marginTop: '16px' }}>
           <span>💾</span> {loading ? 'Saving…' : 'Save Task'}
        </button>
      </form>
      {error && <p style={{ color: '#da1e28', marginTop: '12px', fontSize: '12px' }}>{error}</p>}
    </div>
  );
}
