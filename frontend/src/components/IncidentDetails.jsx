import { useState } from 'react';
import { ArrowUpRight, Clock3, UserRound, X } from 'lucide-react';

export default function IncidentDetails({ incident, user, employees, onClose, onAssign, onUpdate }) {
  const [assignedTo, setAssignedTo] = useState(incident.assignedTo?._id || incident.assignedTo?.id || '');
  const [status, setStatus] = useState(incident.status);
  const [message, setMessage] = useState('');
  const [resolution, setResolution] = useState(incident.resolution || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const canWork = user.role === 'it_employee' || user.role === 'admin';
  const canAssign = user.role === 'admin' && !['Resolved', 'Closed'].includes(incident.status);
  const statusOptions = {
    Open: ['Open'],
    Assigned: ['Assigned', 'In Progress'],
    'In Progress': ['In Progress', 'Resolved'],
    Resolved: user.role === 'admin' ? ['Resolved', 'Closed'] : ['Resolved'],
    Closed: [],
  }[incident.status];

  async function submit(action) {
    setError('');
    setSaving(true);
    try {
      if (action === 'assign') await onAssign(incident._id, assignedTo);
      else {
        await onUpdate(incident._id, { status, message, resolution });
        setMessage('');
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update this incident.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop detail-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="detail-panel" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div className="detail-top">
          <span className="eyebrow">INCIDENT DETAILS</span>
          <button className="icon-button" onClick={onClose} aria-label="Close details"><X size={19} /></button>
        </div>
        <div className="detail-id">#{incident._id.slice(-6).toUpperCase()} <StatusPill status={incident.status} /></div>
        <h2 id="detail-title" className="detail-title">{incident.title}</h2>
        <p className="detail-description">{incident.description}</p>
        <div className="detail-meta">
          <div><span>Category</span><strong>{incident.category}</strong></div>
          <div><span>Priority</span><strong className={`priority-text priority-${incident.priority.toLowerCase()}`}>{incident.priority}</strong></div>
          <div><span>Reported by</span><strong>{incident.createdBy?.name || 'Unknown'}</strong></div>
          <div><span>Assigned to</span><strong>{incident.assignedTo?.name || 'Unassigned'}</strong></div>
          <div><span>Created</span><strong>{new Date(incident.createdAt).toLocaleDateString()}</strong></div>
          <div><span>Last updated</span><strong>{new Date(incident.updatedAt).toLocaleDateString()}</strong></div>
        </div>
        {incident.resolution && <div className="resolution-box"><strong>Resolution</strong><p>{incident.resolution}</p></div>}
        {canAssign && (
          <div className="detail-action">
            <h3>Assign to IT</h3>
            <div className="inline-form">
              <select aria-label="IT employee" value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)}>
                <option value="">Select an employee</option>
                {employees.filter((employee) => employee.active).map((employee) => <option key={employee._id || employee.id} value={employee._id || employee.id}>{employee.name}</option>)}
              </select>
              <button className="button button-primary" disabled={!assignedTo || saving} onClick={() => submit('assign')}>Assign</button>
            </div>
          </div>
        )}
        {canWork && incident.status !== 'Closed' && (
          <div className="detail-action">
            <h3>Update progress</h3>
            <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>
              {statusOptions.map((option) => <option key={option}>{option}</option>)}
            </select></label>
            {status === 'Resolved' && <label>Resolution details<textarea rows="2" value={resolution} onChange={(event) => setResolution(event.target.value)} placeholder="How was this resolved?" /></label>}
            <label>Work note<textarea rows="3" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add an update for the incident history…" /></label>
            <button type="button" className="button button-primary full-button" onClick={() => submit('update')} disabled={saving || message.trim().length < 3}>{saving ? 'Saving…' : 'Save update'} <ArrowUpRight size={16} /></button>
          </div>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="history-heading"><h3>Activity</h3><span>{incident.updates?.length || 0} updates</span></div>
        <div className="activity-list">
          {(incident.updates || []).length === 0 && <p className="empty-activity">No activity yet.</p>}
          {[...(incident.updates || [])].reverse().map((update) => (
            <div className="activity-item" key={update._id}>
              <div className="activity-icon"><Clock3 size={15} /></div>
              <div><div className="activity-author">{update.author?.name || 'Team member'} <span>· Updated incident{update.status ? ` to ${update.status}` : ''}</span></div><p>{update.message}</p><small>{new Date(update.createdAt).toLocaleString()}</small></div>
            </div>
          ))}
          <div className="activity-item">
            <div className="activity-icon"><UserRound size={15} /></div>
            <div><div className="activity-author">{incident.createdBy?.name || 'User'} <span>· Reported</span></div><p>Incident reported</p><small>{new Date(incident.createdAt).toLocaleString()}</small></div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function StatusPill({ status }) {
  return <span className={`status-pill status-${status.toLowerCase().replaceAll(' ', '-')}`}>{status}</span>;
}
