import { useState } from 'react';
import { X } from 'lucide-react';

export default function TeamForm({ onClose, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create the account.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="employee-title">
      <div className="dialog-heading"><div><span className="eyebrow">TEAM MANAGEMENT</span><h2 id="employee-title">Add IT Team member</h2></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
        <p className="dialog-intro">Create an account for a specialist who can investigate incidents.</p>
        <form onSubmit={handleSubmit} className="form-stack">
          <label>Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Jordan Lee" /></label>
          <label>Work email<input type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="jordan@company.com" /></label>
          <label>Temporary password<input type="password" required minLength="8" maxLength="72" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Creating…' : 'Create account'}</button></div>
        </form>
      </section>
    </div>
  );
}
