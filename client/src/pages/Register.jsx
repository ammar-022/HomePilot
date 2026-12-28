import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AuthShell } from './Login';

const FIELDS = [
  { name: 'fullName', label: 'Full name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters, with a letter and a number.' },
  { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: undefined }); };

  // Same rules as the server (the server always re-checks them).
  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) e.password = 'Password must be at least 8 characters with a letter and a number';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password';
    else if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (busy) return;
    const clientErrors = validate();
    if (Object.keys(clientErrors).length) { setErrors(clientErrors); return; }

    setBusy(true); setFormError('');
    try {
      await register({ ...form, fullName: form.fullName.trim(), email: form.email.trim() });
      navigate('/household', { replace: true }); // next step: create the household
    } catch (err) {
      const fe = {};
      (err.fieldErrors || []).forEach((x) => { fe[x.field] = x.message; });
      setErrors(fe);
      setFormError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start managing your home in a smarter way."
      imageSrc="/images/auth-register.jpg"
      imageAlt="Welcoming modern home interior"
      footer={<>Already registered? <Link to="/login">Log in</Link></>}
    >
      {formError && <div className="hp-alert-box mb-3" role="alert"><i className="bi bi-exclamation-circle" /> {formError}</div>}
      <form onSubmit={submit} noValidate>
        {FIELDS.map((f) => (
          <div className="mb-3" key={f.name}>
            <label htmlFor={f.name} className="form-label hp-label">{f.label}</label>
            <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} className={`form-control hp-input ${errors[f.name] ? 'is-invalid' : ''}`} value={form[f.name]} onChange={change} />
            {errors[f.name] ? <div className="hp-error">{errors[f.name]}</div> : f.hint && <div className="hp-hint">{f.hint}</div>}
          </div>
        ))}
        <button type="submit" className="btn-hp btn-hp-primary w-100 mt-2" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
