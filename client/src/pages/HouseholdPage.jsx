import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { householdApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';
import FormField from '../components/FormField';
import RecordFormModal from '../components/RecordFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { PageHeader } from '../components/StateViews';

const FIELDS = [
  { name: 'name', label: 'Household name', required: true, wide: true, placeholder: 'e.g. The Khan Family Home' },
  { name: 'location', label: 'Address or general location', wide: true },
  { name: 'description', label: 'Description', type: 'textarea', wide: true },
];

/** Step shown right after registration: create the household. */
function CreateHousehold() {
  const { setHousehold, loadHousehold, refreshUnread } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', location: '', description: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!values.name.trim()) { setErrors({ name: 'Household name is required' }); return; }
    setBusy(true);
    try {
      const res = await householdApi.create(values);
      setHousehold(res.data);
      await loadHousehold();
      refreshUnread();
      toast.success('Household created. Welcome to HomePilot!');
      navigate('/home', { replace: true });
    } catch (err) {
      const fe = {};
      (err.fieldErrors || []).forEach((x) => { fe[x.field] = x.message; });
      setErrors(Object.keys(fe).length ? fe : { name: err.message });
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Create your household" subtitle="Everything in HomePilot belongs to a household. Set yours up to get started." />
      <form className="hp-panel hp-narrow" onSubmit={submit} noValidate>
        <div className="row g-3">
          {FIELDS.map((f) => (
            <FormField key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={(n, v) => { setValues({ ...values, [n]: v }); setErrors({}); }} />
          ))}
        </div>
        <div className="mt-4"><button type="submit" className="btn-hp btn-hp-primary" disabled={busy}>{busy ? 'Creating...' : 'Create household'}</button></div>
      </form>
    </>
  );
}

export default function HouseholdPage() {
  const { household, setHousehold, user, loadHousehold } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);

  if (!household) return <CreateHousehold />;

  const handleUpdate = async (values) => {
    const res = await householdApi.update(values);
    setHousehold(res.data);
    toast.success('Household updated.');
    setDialog(null);
  };

  const handleDelete = async () => {
    await householdApi.remove();
    await loadHousehold();
    toast.success('Household deleted.');
    navigate('/household', { replace: true });
  };

  return (
    <>
      <PageHeader title="Household" subtitle="Details of your household.">
        <button type="button" className="btn-hp btn-hp-primary" onClick={() => setDialog('edit')}><i className="bi bi-pencil" /> Edit household</button>
        <button type="button" className="btn-hp btn-hp-secondary" onClick={() => setDialog('delete')}><i className="bi bi-trash" /> Delete household</button>
      </PageHeader>

      <section className="hp-panel hp-narrow">
        <dl className="hp-details">
          <div><dt>Name</dt><dd>{household.name}</dd></div>
          <div><dt>Location</dt><dd>{household.location || '-'}</dd></div>
          <div><dt>Description</dt><dd>{household.description || '-'}</dd></div>
          <div><dt>Owner</dt><dd>{user.fullName} ({user.email})</dd></div>
          <div><dt>Currency</dt><dd>{household.currency} (change in <Link to="/settings">Settings</Link>)</dd></div>
          <div><dt>Created</dt><dd>{formatDate(household.createdAt)}</dd></div>
        </dl>
        <p className="mb-0">Add the people who live in your home on the <Link to="/family">Family Members</Link> page.</p>
      </section>

      {dialog === 'edit' && (
        <RecordFormModal title="Edit household" fields={FIELDS} record={household} members={[]} onSubmit={handleUpdate} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title="Delete household"
          message="This permanently deletes the household and ALL of its family members, income, expenses, purchases, items, savings goals and notifications. This cannot be undone."
          confirmLabel="Delete household"
          onConfirm={handleDelete}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  );
}
