import { useState } from 'react';
import { ArrowRight, CheckCircle2, CircleHelp, ShieldCheck, Zap } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Brand from '../components/Brand';
import useAuth from '../context/useAuth';
import { dashboardPathForRole } from '../utils/authPaths';

const features = [
  { icon: Zap, title: 'Get back to work, faster', text: 'Every issue finds the right person, without the back-and-forth.' },
  { icon: ShieldCheck, title: 'A clear view of every issue', text: 'Follow progress from the first report to the final resolution.' },
  { icon: CheckCircle2, title: 'Your team, in sync', text: 'One calm, organized place for your whole support workflow.' },
];

export default function AuthPage({ register = false, role = 'user' }) {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dashboardPath = dashboardPathForRole(role);
  if (user) return <Navigate to={dashboardPathForRole(user.role)} replace />;

  const accountLabel = role === 'admin' ? 'Admin' : role === 'it_employee' ? 'IT Team' : 'Employee';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (register) await signUp(form);
      else await signIn({ email: form.email, password: form.password }, role);
      navigate(register ? '/workspace' : dashboardPath, { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not connect to Fixo. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-aside">
        <Brand />
        <div className="auth-hero-copy">
          <span className="auth-kicker"><span /> INCIDENT MANAGEMENT, REIMAGINED</span>
          <h1>Make room for<br />better work<span>.</span></h1>
          <p>Less time chasing issues. More time solving what matters.</p>
          <div className="auth-features">
            {features.map(({ icon: Icon, title, text }) => <div className="auth-feature" key={title}><span className="auth-feature-icon"><Icon size={18} /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}
          </div>
        </div>
        <div className="auth-aside-foot"><span>© 2026 Fixo Dot Com</span><a href="mailto:support@fixo.example"><CircleHelp size={15} /> Help center</a></div>
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-card">
          <div className="auth-welcome"><span className="eyebrow">{register ? 'GET STARTED' : `${accountLabel.toUpperCase()} SIGN IN`}</span><h2>{register ? 'Create your account' : `Sign in to Fixo${role === 'user' ? '' : ` as ${accountLabel}`}`}</h2><p>{register ? 'Join your team and keep every issue moving.' : 'Pick up right where you left off.'}</p></div>
          <form className="form-stack" onSubmit={submit}>
            {register && <label>Full name<input autoComplete="name" required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
            <label>Work email<input type="email" autoComplete="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" /></label>
            <label>Password<input type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 8 : undefined} maxLength="72" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={register ? 'At least 8 characters' : 'Enter your password'} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} {!loading && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">{register ? 'Already have an account?' : role === 'user' ? 'New to Fixo?' : 'Need another sign-in?'} <Link to={register ? '/login' : role === 'user' ? '/register' : '/login'}>{register ? 'Sign in' : role === 'user' ? 'Create an account' : 'Employee sign in'}</Link></p>
          {role === 'user' && !register && <p className="auth-switch"><Link to="/adminlogin">Admin sign in</Link><span> · </span><Link to="/itlogin">IT Team sign in</Link></p>}
          <div className="auth-secure-note"><ShieldCheck size={15} /> Your account is protected with secure authentication</div>
        </div>
        <div className="auth-main-foot"><span>Simple, thoughtful support operations.</span><span>Terms <i>·</i> Privacy</span></div>
      </section>
    </main>
  );
}
