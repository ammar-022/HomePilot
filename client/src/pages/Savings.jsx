import { useState } from 'react';
import ResourcePage from '../components/ResourcePage';
import Modal from '../components/Modal';
import { savingsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { GOAL_STATUSES } from '../utils/constants';
import { formatDate, today } from '../utils/format';

/** Dialog to add money to a savings goal. */
function AddMoneyDialog({ goal, onClose, onSaved, toast }) {
  const { fmt } = useAuth();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!amount || Number(amount) <= 0) { setError('Enter an amount greater than zero'); return; }
    setSaving(true);
    try {
      await savingsApi.contribute(goal._id, Number(amount));
      toast.success('Money added to your goal.');
      onSaved();
    } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal title={`Add money: ${goal.title}`} onClose={onClose} size="sm"
      footer={(<>
        <button type="button" className="btn-hp btn-hp-secondary" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" form="money-form" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Add money'}</button>
      </>)}>
      <form id="money-form" onSubmit={save} noValidate>
        <p className="hp-hint">Still needed: {fmt(Math.max(goal.targetAmount - goal.savedAmount, 0))}</p>
        <label htmlFor="money" className="form-label hp-label">Amount to add</label>
        <input id="money" type="number" min="0.01" step="any" className={`form-control hp-input ${error ? 'is-invalid' : ''}`} value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} autoFocus />
        {error && <div className="hp-error">{error}</div>}
      </form>
    </Modal>
  );
}

function AddMoneyButton({ goal, reload, toast }) {
  const [open, setOpen] = useState(false);
  if (goal.status === 'Completed') return null;
  return (
    <>
      <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setOpen(true)}><i className="bi bi-plus-circle" /> Add money</button>
      {open && <AddMoneyDialog goal={goal} toast={toast} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); reload(); }} />}
    </>
  );
}

const percentOf = (g) => Math.min(Math.round((g.savedAmount / g.targetAmount) * 100), 100);

const config = {
  title: 'Savings',
  subtitle: 'Set goals, add money to them and watch your progress.',
  singular: 'Goal',
  api: savingsApi,
  filters: [{ name: 'status', label: 'Status', options: GOAL_STATUSES }],
  fields: [
    { name: 'title', label: 'Goal title', required: true },
    { name: 'targetAmount', label: 'Target amount', type: 'number', required: true, min: 1, money: true },
    { name: 'savedAmount', label: 'Current saved amount', type: 'number', min: 0, default: 0, money: true },
    { name: 'status', label: 'Status', type: 'select', options: GOAL_STATUSES, default: 'Active' },
    { name: 'startDate', label: 'Start date', type: 'date', required: true, default: today() },
    { name: 'targetDate', label: 'Target date', type: 'date', required: true },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Goal', key: 'title', sortKey: 'title' },
    {
      label: 'Progress',
      render: (g, fmt) => (
        <div className="hp-goal-progress">
          <div className="progress hp-progress" role="progressbar" aria-label={`${g.title} progress`} aria-valuenow={percentOf(g)} aria-valuemin="0" aria-valuemax="100">
            <div className="progress-bar" style={{ width: `${percentOf(g)}%` }} />
          </div>
          <small>{fmt(g.savedAmount)} of {fmt(g.targetAmount)} ({percentOf(g)}%)</small>
        </div>
      ),
    },
    { label: 'Remaining', render: (g, fmt) => fmt(Math.max(g.targetAmount - g.savedAmount, 0)), className: 'd-none d-md-table-cell' },
    { label: 'Target date', render: (g) => formatDate(g.targetDate), sortKey: 'targetDate', className: 'd-none d-md-table-cell' },
    { label: 'Status', key: 'status', className: 'd-none d-lg-table-cell' },
  ],
  detailExtra: (g, fmt) => (
    <>
      <div><dt>Remaining amount</dt><dd>{fmt(Math.max(g.targetAmount - g.savedAmount, 0))}</dd></div>
      <div><dt>Progress</dt><dd>{percentOf(g)}%</dd></div>
    </>
  ),
  extraActions: (row, { reload, toast }) => <AddMoneyButton goal={row} reload={reload} toast={toast} />,
};

export default function Savings() {
  return <ResourcePage config={config} />;
}
