import { useState } from "react";

export default function TaskCard({ task, onDelete, onRecommend, onAssign, onReject, onHistory, recommendations, history = [], recommendationError, loadingRecommendation }) {
  const status = task.status || "ACTIVE";
  const [rejectingUserId, setRejectingUserId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  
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
           <span>Task #{task.id} · Priority {task.priority} · {task.estimatedHours || 1} estimated hour(s)</span>
           {task.dueDate && <span>Due {task.dueDate}</span>}
        </div>
      </div>

      <div style={{ fontSize: '12px' }}>
        <label style={{ fontSize: '10px', color: '#8d8d8d', textTransform: 'uppercase', marginBottom: '4px', display: 'block' }}>Assignee</label>
        <div style={{ padding: '8px', background: '#f4f4f4', borderBottom: '1px solid #8d8d8d' }}>
          <span>{task.assignedUser?.username || "Unassigned"}</span>
        </div>
      </div>

      <div className="flex gap-03 justify-end">
        {!task.assignedUser && <button className="btn-primary" onClick={onRecommend} disabled={loadingRecommendation}>{loadingRecommendation ? "Ranking…" : "Recommendations"}</button>}
        <button className="btn-ghost" type="button" aria-expanded={showDetails} onClick={() => setShowDetails(current => !current)}>{showDetails ? "Hide details" : "Details"}</button>
        <button className="btn-ghost" type="button" aria-expanded={showHistory} onClick={() => { setShowHistory(current => !current); if (!showHistory) onHistory(); }}>History</button>
        <button className="btn-ghost" type="button" aria-label={`Delete task ${task.title}`} onClick={() => setConfirmDelete(true)}>Delete</button>
      </div>

      {showDetails && <section className="task-detail-panel" aria-label={`Details for ${task.title}`} style={{ gridColumn: '1 / -1', borderTop: '1px solid var(--border)', paddingTop: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: '12px' }}>
        <div><small>DESCRIPTION</small><p>{task.description || "No description provided."}</p></div>
        <div><small>REQUIRED SKILLS</small><p>{task.requiredSkills || "Not specified"}</p></div>
        <div><small>PRIORITY & EFFORT</small><p>Priority {task.priority ?? "—"} · {task.estimatedHours || 1} estimated hour(s)</p></div>
        <div><small>DUE DATE</small><p>{task.dueDate || "No due date"}</p></div>
        <div><small>ASSIGNMENT</small><p>{task.assignedUser?.username || "Awaiting assignment"}</p></div>
      </section>}
      {confirmDelete && <section role="alertdialog" aria-label={`Confirm deletion of ${task.title}`} className="delete-confirm-panel" style={{ gridColumn: '1 / -1', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
        <strong>Delete “{task.title}”?</strong><p>This removes the task from the workspace.</p>
        <div className="flex gap-03"><button type="button" className="btn-ghost" onClick={() => setConfirmDelete(false)}>Cancel</button><button type="button" className="btn-primary" onClick={onDelete}>Delete task</button></div>
      </section>}
      {showHistory && <section aria-label={`Decision history for ${task.title}`} style={{ gridColumn: '1 / -1', borderTop: '1px solid #e0e0e0', paddingTop: '12px' }}>
        <h5>Assignment decision history</h5>
        {history.length === 0 ? <p>No decisions have been recorded.</p> : history.map(event => (
          <p key={event.id}>{event.decision} · {event.username} · {event.actor} · {event.reason || 'No reason provided'} · {new Date(event.createdAt).toLocaleString()}</p>
        ))}
      </section>}

      {recommendationError && <p role="alert" style={{ color: '#da1e28', gridColumn: '1 / -1' }}>{recommendationError}</p>}
      {recommendations && <section aria-label={`Recommendations for ${task.title}`} style={{ gridColumn: '1 / -1', borderTop: '1px solid #e0e0e0', paddingTop: '12px' }}>
        <h5>{recommendations.rankingMode === 'deterministic-exact-skill'
          ? 'Eligible employees ranked by exact skills and workload'
          : 'Eligible employees ranked by semantic relevance and workload'}</h5>
        {recommendations.recommendations.length === 0 ? <p>No eligible employees. Review the exclusions below or adjust required skills and capacity.</p> : recommendations.recommendations.map(candidate => (
          <div key={candidate.userId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #eee' }}>
            <div><strong>{candidate.username}</strong> · {candidate.skillMatchScore}% exact skill coverage · {candidate.activeTaskCount}/{recommendations.maxActiveTasksPerEmployee} active tasks
              {recommendations.rankingMode !== 'deterministic-exact-skill' && <div>Cosine relevance: {candidate.semanticScore.toFixed(3)} · {recommendations.rankingMode} (ranking signal, not probability)</div>}
              <div style={{ fontSize: '12px', color: '#525252' }}>{candidate.activeEffortHours}h planned / {candidate.availableEffortHours}h capacity · {candidate.reasons.join(' · ')}</div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn-primary" onClick={() => onAssign(candidate.userId)}>Approve assignment</button>
              <button className="btn-ghost" onClick={() => { setRejectingUserId(candidate.userId); setRejectionReason(''); }}>Reject suggestion</button>
            </div>
            {rejectingUserId === candidate.userId && <form onSubmit={async (event) => {
              event.preventDefault();
              try { await onReject(candidate.userId, rejectionReason); setRejectingUserId(null); }
              catch { /* parent displays the API error */ }
            }} style={{ width: '100%', marginTop: '8px' }}>
              <label htmlFor={`rejection-reason-${task.id}-${candidate.userId}`}>Reason for rejecting {candidate.username}</label>
              <textarea id={`rejection-reason-${task.id}-${candidate.userId}`} value={rejectionReason}
                onChange={event => setRejectionReason(event.target.value)} required maxLength={1000} />
              <button className="btn-ghost" type="submit">Save feedback</button>
            </form>}
          </div>
        ))}
        {recommendations.excluded.length > 0 && <details style={{ marginTop: '8px' }}><summary>Why employees were excluded ({recommendations.excluded.length})</summary>
          {recommendations.excluded.map(person => <p key={person.userId}>{person.username}: {person.reasons.join('; ')}</p>)}
        </details>}
      </section>}
    </div>
  );
}
