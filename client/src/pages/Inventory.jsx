import { useState } from 'react';
import ResourcePage from '../components/ResourcePage';
import Modal from '../components/Modal';
import { inventoryApi } from '../services/api';
import { ITEM_CATEGORIES, UNITS } from '../utils/constants';
import { formatDate } from '../utils/format';

/** Small dialog for quickly changing the stock quantity of one item. */
function QuantityDialog({ item, onClose, onSaved, toast }) {
  const [quantity, setQuantity] = useState(item.quantity);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (quantity === '' || Number(quantity) < 0 || Number.isNaN(Number(quantity))) { setError('Enter a quantity of 0 or more'); return; }
    setSaving(true);
    try {
      await inventoryApi.setQuantity(item._id, Number(quantity));
      toast.success(`${item.name} quantity updated.`);
      onSaved();
    } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <Modal title={`Change quantity: ${item.name}`} onClose={onClose} size="sm"
      footer={(<>
        <button type="button" className="btn-hp btn-hp-secondary" onClick={onClose} disabled={saving}>Cancel</button>
        <button type="submit" form="qty-form" className="btn-hp btn-hp-primary" disabled={saving}>{saving ? 'Saving...' : 'Update quantity'}</button>
      </>)}>
      <form id="qty-form" onSubmit={save} noValidate>
        <label htmlFor="qty" className="form-label hp-label">New quantity ({item.unit})</label>
        <input id="qty" type="number" min="0" step="any" className={`form-control hp-input ${error ? 'is-invalid' : ''}`} value={quantity} onChange={(e) => { setQuantity(e.target.value); setError(''); }} autoFocus />
        {error && <div className="hp-error">{error}</div>}
        <p className="hp-hint mt-2 mb-0">Minimum threshold: {item.minQuantity} {item.unit}</p>
      </form>
    </Modal>
  );
}

function QuantityButton({ item, reload, toast }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setOpen(true)}><i className="bi bi-123" /> Quantity</button>
      {open && <QuantityDialog item={item} toast={toast} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); reload(); }} />}
    </>
  );
}

const config = {
  title: 'Household Items',
  subtitle: 'Your home inventory. Items below their minimum quantity raise an alert automatically.',
  singular: 'Item',
  api: inventoryApi,
  filters: [{ name: 'category', label: 'Category', options: ITEM_CATEGORIES }],
  fields: [
    { name: 'name', label: 'Item name', required: true },
    { name: 'category', label: 'Category', type: 'select', options: ITEM_CATEGORIES, required: true, default: 'Food & Pantry' },
    { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0, default: 1 },
    { name: 'unit', label: 'Unit', type: 'select', options: UNITS, required: true, default: 'pcs' },
    { name: 'minQuantity', label: 'Minimum quantity threshold', type: 'number', min: 0, default: 0 },
    { name: 'storageLocation', label: 'Storage location', placeholder: 'e.g. Pantry, Fridge' },
    { name: 'purchaseDate', label: 'Purchase date', type: 'date' },
    { name: 'expiryDate', label: 'Expiry date', type: 'date' },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Item', key: 'name', sortKey: 'name' },
    { label: 'Category', key: 'category', className: 'd-none d-md-table-cell' },
    {
      label: 'Quantity', sortKey: 'quantity',
      render: (r) => (
        <span>
          {r.quantity} {r.unit}
          {r.minQuantity > 0 && r.quantity < r.minQuantity && <span className="hp-tag ms-2">Low stock</span>}
        </span>
      ),
    },
    { label: 'Minimum', render: (r) => `${r.minQuantity} ${r.unit}`, className: 'd-none d-lg-table-cell' },
    { label: 'Location', key: 'storageLocation', className: 'd-none d-lg-table-cell' },
    { label: 'Expiry', render: (r) => formatDate(r.expiryDate), sortKey: 'expiryDate', className: 'd-none d-md-table-cell' },
  ],
  extraActions: (row, { reload, toast }) => <QuantityButton item={row} reload={reload} toast={toast} />,
};

export default function Inventory() {
  return <ResourcePage config={config} />;
}
