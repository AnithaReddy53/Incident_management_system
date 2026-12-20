import { useState } from 'react';
import { X } from 'lucide-react';

const initialForm = { title: '', category: 'Software', priority: 'Medium', description: '' };

export default function IncidentForm({ onClose, onSubmit }) {
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit the incident.');
    } finally {
      setSaving(false);
    }
  }

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <div className="dialog-heading">
          <div><span className="eyebrow">NEW REQUEST</span><h2 id="report-title">Report an incident</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        </div>
        <p className="dialog-intro">Tell us what happened and our team will get on it.</p>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>Incident title<input name="title" value={form.title} onChange={update} placeholder="e.g. Can't connect to office Wi-Fi" minLength="4" maxLength="120" required /></label>
          <div className="form-two">
            <label>Category<select name="category" value={form.category} onChange={update}>
              {['Hardware', 'Software', 'Network', 'Access', 'Other'].map((option) => <option key={option}>{option}</option>)}
            </select></label>
            <label>Priority<select name="priority" value={form.priority} onChange={update}>
              {['Low', 'Medium', 'High', 'Critical'].map((option) => <option key={option}>{option}</option>)}
            </select></label>
          </div>
          <label>Description<textarea name="description" value={form.description} onChange={update} placeholder="Share the details that will help us investigate…" rows="4" minLength="10" maxLength="5000" required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit incident'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
