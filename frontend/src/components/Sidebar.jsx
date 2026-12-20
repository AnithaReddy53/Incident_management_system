import { useState } from 'react';
import { Activity, ChevronDown, CircleHelp, LayoutDashboard, LogOut, Menu, Plus, ShieldCheck, Users, X } from 'lucide-react';
import Brand from './Brand';
import useAuth from '../context/useAuth';

const labels = {
  admin: { role: 'Administrator', heading: 'Admin workspace', description: 'Manage your organization' },
  user: { role: 'Team member', heading: 'My workspace', description: 'Your incidents, all in one place' },
  it_employee: { role: 'IT specialist', heading: 'IT workspace', description: 'Your assigned work queue' },
};

export default function Sidebar({ activeView, onViewChange, onCreateIncident, onManageTeam }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const label = labels[user.role];
  const links = [
    { id: 'overview', name: 'Overview', icon: LayoutDashboard },
    { id: 'incidents', name: user.role === 'user' ? 'My incidents' : user.role === 'admin' ? 'All incidents' : 'Assigned to me', icon: Activity },
    ...(user.role === 'admin' ? [{ id: 'team', name: 'Team members', icon: Users }] : []),
  ];

  function selectView(id) {
    onViewChange(id);
    setOpen(false);
  }

  return (
    <>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X /> : <Menu />}</button>
      {open && <button className="mobile-scrim" onClick={() => setOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar${open ? ' sidebar-open' : ''}`}>
        <div className="sidebar-brand"><Brand /></div>
        <div className="workspace-switcher">
          <div className="workspace-icon"><ShieldCheck size={17} /></div>
          <div><strong>{label.heading}</strong><span>{label.description}</span></div>
          <ChevronDown size={15} className="workspace-chevron" />
        </div>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {links.map(({ id, name, icon: Icon }) => (
            <button key={id} className={`nav-link${activeView === id ? ' nav-link-active' : ''}`} onClick={() => selectView(id)}>
              <Icon size={18} strokeWidth={1.8} /><span>{name}</span>
              {id === 'incidents' && <span className="nav-count">{id === 'incidents' ? '' : ''}</span>}
            </button>
          ))}
        </nav>
        {user.role === 'user' && <button className="new-report-button" onClick={() => { onCreateIncident(); setOpen(false); }}><Plus size={17} /> New incident</button>}
        {user.role === 'admin' && <button className="new-report-button" onClick={() => { onManageTeam(); setOpen(false); }}><Plus size={17} /> Add IT employee</button>}
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><p>Our support team is here to help.</p><a href="mailto:support@fixo.example">Get support <span>↗</span></a></div>
          <div className="profile-menu">
            <div className="avatar">{user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div>
            <div className="profile-info"><strong>{user.name}</strong><span>{label.role}</span></div>
            <button className="profile-logout" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
