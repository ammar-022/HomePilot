import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import { settingsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorMessage, Loading, PageHeader } from '../components/StateViews';

/** Reusable small hook for a settings form: tracks saving state and field errors. */
function useSettingsForm(submitFn, onDone) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const submit = async (event, validate) => {
    event.preventDefault();
    if (saving) return;
    const clientErrors = validate ? validate() : {};
    if (Object.keys(clientErrors).length) { setErrors(clientErrors); return; }
    setSaving(true);
    try {
      const res = await submitFn();
      toast.success(res.message || 'Saved.');
      setErrors({});
      if (onDone) onDone(res);
    } catch (err) {
      const fe = {};
      (err.fieldErrors || []).forEach((x) => { fe[x.field] = x.message; });
      setErrors(Object.keys(fe).length ? fe : { form: err.message });
    }
    setSaving(false);
  };
  return { saving, errors, setErrors, submit };
}

const Field = ({ id, label, type = 'text', value, onChange, error, hint, ...rest }) => (
  <div className="mb-3">
    <label htmlFor={id} className="form-label hp-label">{label}</label>
    <input id={id} type={type} className={`form-control hp-input ${error ? 'is-invalid' : ''}`} value={value} onChange={onChange} {...rest} />
    {error ? <div className="hp-error">{error}</div> : hint && <div className="hp-hint">{hint}</div>}
  </div>
);

function ProfileForm({ settings }) {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ fullName: settings.profile.fullName, email: settings.profile.email, currentPassword: '' });
  const emailChanged = form.email.trim().toLowerCase() !== user.email;
  const { saving, errors, submit } = useSettingsForm(
    () => settingsApi.updateProfile({ fullName: form.fullName.trim(), email: form.email.trim(), currentPassword: form.currentPassword }),
    (res) => { setUser(res.data); setForm((f) => ({ ...f, currentPassword: '' })); }
  );
  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (emailChanged && !form.currentPassword) e.currentPassword = 'Enter your current password to change your email';
    return e;
  };
  return (
    <form className="hp-panel" onSubmit={(e) => submit(e, validate)} noValidate>
      <h2 className="hp-panel-title">Account profile</h2>
      {errors.form && <div className="hp-alert-box mb-3" role="alert">{errors.form}</div>}
      <Field id="pf-name" label="Full name" value={form.fullName} error={errors.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      <Field id="pf-email" label="Email" type="email" value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} hint="Changing your email requires your current password." />
      {emailChanged && <Field id="pf-pass" label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} error={errors.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />}
      <button type="submit" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
    </form>
  );
}

function PasswordForm() {
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [form, setForm] = useState(empty);
  const { saving, errors, submit } = useSettingsForm(() => settingsApi.changePassword(form), () => setForm(empty));
  const validate = () => {
    const e = {};
    if (!form.currentPassword) e.currentPassword = 'Current password is required';
    if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/[0-9]/.test(form.newPassword)) e.newPassword = 'Use at least 8 characters with a letter and a number';
    if (form.confirmPassword !== form.newPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });
  return (
    <form className="hp-panel" onSubmit={(e) => submit(e, validate)} noValidate>
      <h2 className="hp-panel-title">Change password</h2>
      {errors.form && <div className="hp-alert-box mb-3" role="alert">{errors.form}</div>}
      <Field id="pw-current" label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} error={errors.currentPassword} onChange={set('currentPassword')} />
      <Field id="pw-new" label="New password" type="password" autoComplete="new-password" value={form.newPassword} error={errors.newPassword} onChange={set('newPassword')} />
      <Field id="pw-confirm" label="Confirm new password" type="password" autoComplete="new-password" value={form.confirmPassword} error={errors.confirmPassword} onChange={set('confirmPassword')} />
      <button type="submit" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Change password'}</button>
    </form>
  );
}

function HouseholdPrefsForm({ settings }) {
  const { loadHousehold } = useAuth();
  const [form, setForm] = useState({ currency: settings.household.currency, monthlyBudget: settings.household.monthlyBudget || '' });
  const { saving, errors, submit } = useSettingsForm(
    () => settingsApi.updatePreferences({ currency: form.currency, monthlyBudget: form.monthlyBudget === '' ? 0 : Number(form.monthlyBudget) }),
    () => loadHousehold()
  );
  const validate = () => (form.monthlyBudget !== '' && Number(form.monthlyBudget) < 0 ? { monthlyBudget: 'Budget cannot be negative' } : {});
  return (
    <form className="hp-panel" onSubmit={(e) => submit(e, validate)} noValidate>
      <h2 className="hp-panel-title">Household preferences</h2>
      {errors.form && <div className="hp-alert-box mb-3" role="alert">{errors.form}</div>}
      <div className="mb-3">
        <label htmlFor="hh-currency" className="form-label hp-label">Currency</label>
        <select id="hh-currency" className="form-select hp-input" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
          {settings.currencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <Field id="hh-budget" label="Monthly budget (optional)" type="number" min="0" step="any" value={form.monthlyBudget} error={errors.monthlyBudget} onChange={(e) => setForm({ ...form, monthlyBudget: e.target.value })} hint="Used for budget alerts and recommendations. Leave empty for no budget." />
      <button type="submit" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Save preferences'}</button>
    </form>
  );
}

function NotificationPrefsForm({ settings }) {
  const { refreshUnread } = useAuth();
  const [prefs, setPrefs] = useState(settings.notifications);
  const { saving, errors, submit } = useSettingsForm(() => settingsApi.updatePreferences(prefs), refreshUnread);
  const toggle = (name) => setPrefs({ ...prefs, [name]: !prefs[name] });
  const options = [
    ['notifyActivity', 'Activity notifications', 'A message when you add, edit or delete a record.'],
    ['notifyLowStock', 'Inventory alerts', 'Low stock and items that are expiring or expired.'],
    ['notifyDeadlines', 'Savings deadline alerts', 'Goals that are close to or past their target date.'],
  ];
  return (
    <form className="hp-panel" onSubmit={(e) => submit(e)} noValidate>
      <h2 className="hp-panel-title">Notification preferences</h2>
      {errors.form && <div className="hp-alert-box mb-3" role="alert">{errors.form}</div>}
      {options.map(([name, label, hint]) => (
        <div className="form-check form-switch hp-switch mb-3" key={name}>
          <input className="form-check-input" type="checkbox" role="switch" id={name} checked={prefs[name]} onChange={() => toggle(name)} />
          <label className="form-check-label" htmlFor={name}>{label}<small className="d-block hp-hint">{hint}</small></label>
        </div>
      ))}
      <button type="submit" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Save notification settings'}</button>
    </form>
  );
}

export default function Settings() {
  const { data, loading, error, reload } = useFetch(() => settingsApi.get().then((r) => r.data), []);

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your account, household and notification preferences." />
      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loading />}
      {data && (
        <div className="row g-3">
          <div className="col-12 col-xl-6"><ProfileForm settings={data} /></div>
          <div className="col-12 col-xl-6"><PasswordForm /></div>
          {data.household
            ? <div className="col-12 col-xl-6"><HouseholdPrefsForm settings={data} /></div>
            : <div className="col-12 col-xl-6"><div className="hp-panel"><h2 className="hp-panel-title">Household preferences</h2><p className="mb-0">Create a household first to set the currency and monthly budget.</p></div></div>}
          <div className="col-12 col-xl-6"><NotificationPrefsForm settings={data} /></div>
        </div>
      )}
    </>
  );
}
