import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import ImageWithFallback from '../components/ImageWithFallback';

/** Shared two-column layout for Login and Register. Each page uses its own distinct interior photo. */
export function AuthShell({ title, subtitle, children, footer, imageSrc = '/images/auth-login.jpg', imageAlt = 'Bright modern home interior' }) {
  return (
    <div className="hp-auth">
      <div className="hp-auth-form-side">
        <Logo />
        <div className="hp-auth-card">
          <h1>{title}</h1>
          <p className="text-secondary">{subtitle}</p>
          {children}
          <p className="hp-auth-footer">{footer}</p>
        </div>
      </div>
      <div className="hp-auth-image-side d-none d-lg-block">
        <ImageWithFallback src={imageSrc} alt={imageAlt} />
      </div>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: undefined }); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const clientErrors = {};
    if (!form.email.trim()) clientErrors.email = 'Email is required';
    if (!form.password) clientErrors.password = 'Password is required';
    if (Object.keys(clientErrors).length) { setErrors(clientErrors); return; }

    setBusy(true); setFormError('');
    try {
      const household = await login({ email: form.email.trim(), password: form.password });
      navigate(household ? location.state?.from || '/home' : '/household', { replace: true });
    } catch (err) {
      const fe = {};
      (err.fieldErrors || []).forEach((x) => { fe[x.field] = x.message; });
      setErrors(fe);
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your household." footer={<>New to HomePilot? <Link to="/register">Create an account</Link></>}>
      {formError && <div className="hp-alert-box mb-3" role="alert"><i className="bi bi-exclamation-circle" /> {formError}</div>}
      <form onSubmit={submit} noValidate>
        <div className="mb-3">
          <label htmlFor="email" className="form-label hp-label">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" className={`form-control hp-input ${errors.email ? 'is-invalid' : ''}`} value={form.email} onChange={change} />
          {errors.email && <div className="hp-error">{errors.email}</div>}
        </div>
        <div className="mb-4">
          <label htmlFor="password" className="form-label hp-label">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" className={`form-control hp-input ${errors.password ? 'is-invalid' : ''}`} value={form.password} onChange={change} />
          {errors.password && <div className="hp-error">{errors.password}</div>}
        </div>
        <button type="submit" className="btn-hp btn-hp-primary w-100" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
      </form>
    </AuthShell>
  );
}
