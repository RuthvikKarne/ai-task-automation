export default function TaskCard({ task, onDelete }) {
  const status = task.status || "ACTIVE";
  
  const getIcon = () => {
    if (task.title.toLowerCase().includes('sync')) return "⚡";
    if (task.title.toLowerCase().includes('audit')) return "🗄️";
    if (status === 'OVERDUE') return "❗";
    return "⚡";
  };

  const getStatusConfig = () => {
    if (status === 'OVERDUE') return { bg: '#da1e28', text: '#fff' };
    if (status === 'COMPLETED') return { bg: '#e5f6ed', text: '#198038' };
    return { bg: '#e5f6ed', text: '#198038' }; // Default to productive green for active/pending
  };

  const cfg = getStatusConfig();

  return (
    <div className="task-item">
      <div className="item-icon" style={{ background: status === 'OVERDUE' ? '#fff1f1' : '#f0f7ff' }}>
        {getIcon()}
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '4px' }}>
          <h4 style={{ margin: 0, fontSize: '15px' }}>{task.title}</h4>
          <span className="badge" style={{ background: cfg.bg, color: cfg.text }}>
            {status}
          </span>
        </div>
        <p style={{ fontSize: '13px', color: '#525252', marginBottom: '8px' }}>{task.description}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', color: '#8d8d8d' }}>
           <div style={{ display: 'flex' }}>
             <img src={`https://ui-avatars.com/api/?name=${task.assignedUser?.username || 'A'}&background=0f62fe&color=fff`} alt="Avatar" style={{ width: '20px', height: '20px', borderRadius: '50%' }} />
           </div>
           <span>🕐 Updated 2h ago</span>
        </div>
      </div>

      <div style={{ fontSize: '12px' }}>
        <label style={{ fontSize: '10px', color: '#8d8d8d', textTransform: 'uppercase', marginBottom: '4px', display: 'block' }}>Assignee</label>
        <div style={{ padding: '8px', background: '#f4f4f4', borderBottom: '1px solid #8d8d8d', display: 'flex', justifyContent: 'space-between' }}>
          <span>{task.assignedUser?.username || "Unassigned"}</span>
          <span>▼</span>
        </div>
      </div>

      <div className="flex gap-03 justify-end">
        <button className="btn-ghost" title="Edit" style={{ padding: 0 }}>✏️</button>
        <button className="btn-ghost" title="Delete" onClick={onDelete} style={{ padding: 0 }}>🗑️</button>
      </div>
    </div>
  );
}