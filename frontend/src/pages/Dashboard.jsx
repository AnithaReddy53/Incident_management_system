import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Check, ChevronDown, CircleAlert, Clock3, Plus, Search, SlidersHorizontal, Users, X } from 'lucide-react';
import api from '../services/api';
import useAuth from '../context/useAuth';
import Brand from '../components/Brand';
import Sidebar from '../components/Sidebar';
import IncidentForm from '../components/IncidentForm';
import IncidentDetails, { StatusPill } from '../components/IncidentDetails';
import TeamForm from '../components/TeamForm';

const greetingByRole = {
  admin: ['Your team is in control.', 'Here’s what’s happening across your organization.'],
  user: ['How can we help today?', 'Your reported incidents and their latest updates.'],
  it_employee: ['Ready to make an impact?', 'Your assigned incidents, all in one place.'],
};
const TODAY_LABEL = new Date().toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).toUpperCase();

async function fetchWorkspace(role) {
  const requests = [api.get('/incidents')];
  if (role === 'admin') requests.push(api.get('/users'));
  const results = await Promise.all(requests);
  return {
    incidents: results[0].data.incidents,
    teamMembers: results[1]?.data.users || [],
  };
}

function StatCard({ icon: Icon, label, value, note, tone }) {
  return <article className="stat-card"><div className="stat-card-top"><span className={`stat-icon ${tone}`}><Icon size={18} /></span><span className="stat-note">{note}</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div></article>;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [view, setView] = useState('overview');
  const [filter, setFilter] = useState('All incidents');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [showIncidentForm, setShowIncidentForm] = useState(false);
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setError('');
    setLoading(true);
    try {
      const workspace = await fetchWorkspace(user.role);
      setIncidents(workspace.incidents);
      if (user.role === 'admin') setTeamMembers(workspace.teamMembers);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load your workspace. Check the API connection.');
    } finally {
      setLoading(false);
    }
  }, [user.role]);

  useEffect(() => {
    let active = true;
    fetchWorkspace(user.role)
      .then((workspace) => {
        if (!active) return;
        setIncidents(workspace.incidents);
        if (user.role === 'admin') setTeamMembers(workspace.teamMembers);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your workspace. Check the API connection.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user.role]);
  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const counts = useMemo(() => ({
    open: incidents.filter((incident) => ['Open', 'Assigned'].includes(incident.status)).length,
    progress: incidents.filter((incident) => incident.status === 'In Progress').length,
    resolved: incidents.filter((incident) => ['Resolved', 'Closed'].includes(incident.status)).length,
    critical: incidents.filter((incident) => incident.priority === 'Critical' && incident.status !== 'Resolved' && incident.status !== 'Closed').length,
  }), [incidents]);
  const employees = useMemo(
    () => teamMembers.filter((account) => account.role === 'it_employee'),
    [teamMembers],
  );

  const visibleIncidents = useMemo(() => incidents.filter((incident) => {
    const matchesSearch = `${incident.title} ${incident.category} ${incident.createdBy?.name || ''}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All incidents'
      || (filter === 'Open' && ['Open', 'Assigned'].includes(incident.status))
      || (filter === 'In progress' && incident.status === 'In Progress')
      || (filter === 'Resolved' && ['Resolved', 'Closed'].includes(incident.status));
    return matchesSearch && matchesFilter;
  }), [incidents, search, filter]);

  async function createIncident(form) {
    const { data } = await api.post('/incidents', form);
    setIncidents((current) => [data.incident, ...current]);
    setShowIncidentForm(false);
    setToast('Your incident was submitted successfully.');
  }

  async function assignIncident(id, assignedTo) {
    const { data } = await api.patch(`/incidents/${id}/assign`, { assignedTo });
    replaceIncident(data.incident);
    setToast('Incident assigned successfully.');
  }

  async function updateIncident(id, update) {
    const { data } = await api.patch(`/incidents/${id}/status`, update);
    replaceIncident(data.incident);
    setToast('Incident progress updated.');
  }

  function replaceIncident(updated) {
    setIncidents((current) => current.map((incident) => incident._id === updated._id ? updated : incident));
    setSelected(updated);
  }

  async function createEmployee(details) {
    const { data } = await api.post('/users/it-employee', details);
    setTeamMembers((current) => [data.user, ...current]);
    setShowTeamForm(false);
    setToast('IT employee account created.');
  }

  async function toggleEmployee(employee) {
    try {
      const { data } = await api.patch(`/users/${employee._id || employee.id}/active`, { active: !employee.active });
      setTeamMembers((current) => current.map((item) => (item._id || item.id) === (employee._id || employee.id) ? data.user : item));
      setToast(`${data.user.name} is now ${data.user.active ? 'active' : 'inactive'}.`);
    } catch (requestError) {
      setToast(requestError.response?.data?.message || 'Could not update the account.');
    }
  }

  const greeting = greetingByRole[user.role];
  const pageHeading = view === 'team' ? 'Team members' : view === 'incidents' ? (user.role === 'user' ? 'My incidents' : user.role === 'admin' ? 'All incidents' : 'Assigned to me') : 'Overview';

  return (
    <div className="dashboard-shell">
      <Sidebar activeView={view} onViewChange={setView} onCreateIncident={() => setShowIncidentForm(true)} onManageTeam={() => setShowTeamForm(true)} />
      <main className="dashboard-main">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-dot">/</span><strong>{pageHeading}</strong></div>
          <div className="topbar-actions"><span className="system-status"><i /> All systems operational</span><span className="topbar-icon" aria-hidden="true"><Activity size={18} /></span><div className="topbar-avatar">{user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div></div>
        </header>
        <div className="dashboard-content">
          {error && <div className="notice-error" role="alert"><CircleAlert size={18} /><span>{error}</span><button className="icon-button" onClick={loadData} aria-label="Retry"><Activity size={16} /> Retry</button></div>}
          {loading ? <div className="workspace-loading"><span className="loading-spinner" /> Loading workspace</div> : (
            <>
              {view !== 'team' && <section className="welcome-row">
                <div><span className="eyebrow">{TODAY_LABEL}</span><h1>{greeting[0]}</h1><p>{greeting[1]}</p></div>
                {user.role === 'user' && <button className="button button-primary" onClick={() => setShowIncidentForm(true)}><Plus size={17} /> Report an issue</button>}
                {user.role === 'admin' && <button className="button button-primary" onClick={() => setView('team')}><Users size={17} /> Manage team</button>}
              </section>}
              {view === 'team' && <section className="page-title-row"><div><span className="eyebrow">PEOPLE & ACCESS</span><h1>People & access</h1><p>Manage user and IT specialist accounts across your organization.</p></div><button className="button button-primary" onClick={() => setShowTeamForm(true)}><Plus size={17} /> Add IT employee</button></section>}
              {view !== 'team' && <section className="stats-grid">
                <StatCard icon={Activity} label={user.role === 'admin' ? 'Open incidents' : user.role === 'user' ? 'Active incidents' : 'In your queue'} value={counts.open} note={<><ArrowUpRight size={13} /> Needs attention</>} tone="blue" />
                <StatCard icon={Clock3} label="In progress" value={counts.progress} note={<><Activity size={13} /> Being worked on</>} tone="violet" />
                <StatCard icon={Check} label="Resolved" value={counts.resolved} note={<><ArrowDownRight size={13} /> Completed</>} tone="green" />
                <StatCard icon={CircleAlert} label="Critical priority" value={counts.critical} note={<>{counts.critical ? 'Requires attention' : 'All clear'}</>} tone="orange" />
              </section>}
              {view !== 'team' && <section className="content-card">
                <div className="card-heading"><div><h2>{view === 'overview' ? 'Recent incidents' : pageHeading}</h2><p>{user.role === 'admin' ? 'Keep track of everything happening across your team.' : user.role === 'it_employee' ? 'Your latest assigned work and progress.' : 'Updates from the issues you have reported.'}</p></div>{view === 'overview' && <button className="text-button" onClick={() => setView('incidents')}>View all <ArrowUpRight size={15} /></button>}</div>
                <div className="table-controls"><div className="filter-tabs">{['All incidents', 'Open', 'In progress', 'Resolved'].map((option) => <button key={option} className={filter === option ? 'filter-active' : ''} onClick={() => setFilter(option)}>{option}{option === 'All incidents' && <span>{incidents.length}</span>}</button>)}</div><label className="search-control"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incidents" aria-label="Search incidents" />{search && <button aria-label="Clear search" onClick={() => setSearch('')}><X size={14} /></button>}</label></div>
                <div className="incident-table-wrap"><table className="incident-table"><thead><tr><th>INCIDENT</th><th>PRIORITY</th><th>STATUS</th><th>{user.role === 'user' ? 'REPORTED' : user.role === 'it_employee' ? 'REPORTED BY' : 'ASSIGNED TO'}</th><th>UPDATED</th><th /></tr></thead><tbody>
                  {visibleIncidents.slice(0, view === 'overview' ? 5 : undefined).map((incident) => <tr key={incident._id} onClick={() => setSelected(incident)} tabIndex="0" onKeyDown={(event) => { if (event.key === 'Enter') setSelected(incident); }}>
                    <td><div className="incident-name"><span className={`incident-category category-${incident.category.toLowerCase()}`}>{incident.category.slice(0, 1)}</span><div><strong>{incident.title}</strong><span>#{incident._id.slice(-6).toUpperCase()} · {incident.category}</span></div></div></td>
                    <td><span className={`priority-cell priority-${incident.priority.toLowerCase()}`}><i />{incident.priority}</span></td>
                    <td><StatusPill status={incident.status} /></td>
                    <td><div className="assigned-person"><span className="mini-avatar">{(user.role === 'user' ? incident.createdBy?.name : user.role === 'it_employee' ? incident.createdBy?.name : incident.assignedTo?.name || '—')?.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() || '—'}</span><span>{user.role === 'user' ? 'You' : user.role === 'it_employee' ? incident.createdBy?.name || '—' : incident.assignedTo?.name || 'Unassigned'}</span></div></td>
                    <td className="date-cell">{new Date(incident.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</td><td><ChevronDown className="row-chevron" size={16} /></td>
                  </tr>)}
                  {visibleIncidents.length === 0 && <tr><td colSpan="6"><div className="empty-state"><div className="empty-icon"><SlidersHorizontal size={19} /></div><strong>{search || filter !== 'All incidents' ? 'No matching incidents' : 'Nothing to see here yet'}</strong><span>{search || filter !== 'All incidents' ? 'Try adjusting your search or filter.' : user.role === 'user' ? 'Report an issue and your support team will take it from here.' : 'New incidents will show up here when they are reported.'}</span>{user.role === 'user' && !search && <button className="button button-primary" onClick={() => setShowIncidentForm(true)}><Plus size={16} /> Report an issue</button>}</div></td></tr>}
                </tbody></table></div>
                <div className="table-footer"><span>Showing <strong>{Math.min(visibleIncidents.length, view === 'overview' ? 5 : visibleIncidents.length)}</strong> of <strong>{visibleIncidents.length}</strong> incidents</span><span>Updated just now <Activity size={13} /></span></div>
              </section>}
              {view === 'overview' && user.role === 'admin' && <section className="bottom-grid"><div className="bottom-card"><div className="bottom-card-head"><span className="stat-icon blue"><Users size={17} /></span><span className="eyebrow">YOUR IT TEAM</span><button className="text-button" onClick={() => setView('team')}>View team <ArrowUpRight size={14} /></button></div><div className="team-preview"><div className="avatar-stack">{employees.slice(0, 4).map((employee, index) => <span className={`mini-avatar team-avatar-${index}`} key={employee._id}>{employee.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>)}{employees.length > 4 && <span className="mini-avatar team-more">+{employees.length - 4}</span>}</div><div><strong>{employees.length} specialists</strong><span>{employees.filter((employee) => employee.active).length} active and ready</span></div></div></div><div className="bottom-card priority-insight"><div className="bottom-card-head"><span className="stat-icon orange"><CircleAlert size={17} /></span><span className="eyebrow">PRIORITY CHECK</span></div><strong>{counts.critical ? `${counts.critical} critical ${counts.critical === 1 ? 'incident needs' : 'incidents need'} attention` : 'Your queue is looking good'}</strong><p>{counts.critical ? 'Review the critical incidents and make sure they have an owner.' : 'There are no critical incidents in your active queue.'}</p></div></section>}
              {view === 'team' && <section className="content-card team-card"><div className="card-heading"><div><h2>Organization accounts</h2><p>{teamMembers.length} accounts · Manage access and availability</p></div></div><div className="incident-table-wrap"><table className="incident-table"><thead><tr><th>TEAM MEMBER</th><th>ROLE</th><th>STATUS</th><th>JOINED</th><th>ACCESS</th></tr></thead><tbody>{teamMembers.map((member) => <tr key={member._id || member.id}><td><div className="incident-name"><span className="mini-avatar team-person-avatar">{member.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><strong>{member.name}</strong><span>{member.email}</span></div></div></td><td>{member.role === 'it_employee' ? 'IT specialist' : member.role === 'admin' ? 'Administrator' : 'Team member'}</td><td><span className={`account-status ${member.active ? 'account-active' : 'account-inactive'}`}><i />{member.active ? 'Active' : 'Inactive'}</span></td><td className="date-cell">{member.createdAt ? new Date(member.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td><td>{member.role === 'admin' ? <span className="date-cell">Admin access</span> : <button className="access-button" onClick={() => toggleEmployee(member)}>{member.active ? 'Deactivate' : 'Activate'} <ChevronDown size={14} /></button>}</td></tr>)}{teamMembers.length === 0 && <tr><td colSpan="5"><div className="empty-state"><div className="empty-icon"><Users size={19} /></div><strong>No accounts yet</strong><span>Add IT specialists or invite users to register.</span><button className="button button-primary" onClick={() => setShowTeamForm(true)}><Plus size={16} /> Add IT employee</button></div></td></tr>}</tbody></table></div></section>}
            </>
          )}
          <footer className="dashboard-footer"><Brand compact /><span>Support that keeps work moving.</span><span className="footer-version">FIXO DOT COM <i>·</i> 2026</span></footer>
        </div>
      </main>
      {showIncidentForm && <IncidentForm onClose={() => setShowIncidentForm(false)} onSubmit={createIncident} />}
      {showTeamForm && <TeamForm onClose={() => setShowTeamForm(false)} onSubmit={createEmployee} />}
      {selected && <IncidentDetails key={selected._id} incident={selected} user={user} employees={employees} onClose={() => setSelected(null)} onAssign={assignIncident} onUpdate={updateIncident} />}
      {toast && <div className="toast-message" role="status"><Check size={17} />{toast}<button onClick={() => setToast('')} aria-label="Dismiss"><X size={15} /></button></div>}
    </div>
  );
}
