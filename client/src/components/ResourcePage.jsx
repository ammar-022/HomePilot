import { useEffect, useState } from 'react';
import useFetch from '../hooks/useFetch';
import { familyApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import RecordFormModal from './RecordFormModal';
import { EmptyState, ErrorMessage, Loading, PageHeader, Pagination } from './StateViews';

/** Show one field of a record as readable text (used in the details dialog). */
function displayValue(field, record, fmt) {
  const v = record[field.name];
  if (v === null || v === undefined || v === '') return '-';
  if (field.type === 'member') return v.fullName || '-';
  if (field.type === 'date') return formatDate(v);
  if (field.money) return fmt(v);
  return String(v);
}

/**
 * ResourcePage - one reusable page for any CRUD module (Income, Expenses, Purchases, Inventory, ...).
 * Each module only passes a config object (fields, table columns, filters, API functions).
 */
export default function ResourcePage({ config }) {
  const { title, subtitle, singular, api, fields, columns, filters = [], dateFilter, memberFilter, totalLabel, extraActions, detailExtra, canAdd = true } = config;
  const { fmt, refreshUnread } = useAuth();
  const toast = useToast();

  const [params, setParams] = useState({ q: '', page: 1, sortBy: '', order: 'desc', from: '', to: '', familyMember: '' });
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null); // { mode: 'add'|'edit'|'view'|'delete', record }

  const needsMembers = fields.some((f) => f.type === 'member') || memberFilter;
  const members = useFetch(() => (needsMembers ? familyApi.list({ limit: 200 }).then((r) => r.data) : Promise.resolve([])), []);
  const list = useFetch(() => api.list({ ...params, limit: 15 }), [JSON.stringify(params)]);

  // Wait 350ms after typing before searching, so we do not call the API on every key press.
  useEffect(() => {
    const timer = setTimeout(() => setParams((p) => (p.q === search ? p : { ...p, q: search, page: 1 })), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const setParam = (name, value) => setParams((p) => ({ ...p, [name]: value, page: 1 }));
  const afterChange = () => { setDialog(null); list.reload(); refreshUnread(); };

  const handleSave = async (values) => {
    const result = dialog.mode === 'edit' ? await api.update(dialog.record._id, values) : await api.create(values);
    toast.success(result.message || 'Saved.');
    afterChange();
  };

  const handleDelete = async () => {
    const result = await api.remove(dialog.record._id);
    toast.success(result.message || 'Deleted.');
    afterChange();
  };

  const toggleSort = (key) => setParams((p) => ({ ...p, sortBy: key, order: p.sortBy === key && p.order === 'desc' ? 'asc' : 'desc', page: 1 }));
  const records = list.data?.data || [];
  const filtersActive = params.q || params.from || params.to || params.familyMember || filters.some((f) => params[f.name]);

  const clearFilters = () => {
    setSearch('');
    setParams((p) => ({ ...p, q: '', from: '', to: '', familyMember: '', page: 1, ...Object.fromEntries(filters.map((f) => [f.name, ''])) }));
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        {canAdd && (
          <button type="button" className="btn-hp btn-hp-primary" onClick={() => setDialog({ mode: 'add' })}>
            <i className="bi bi-plus-lg" /> Add {singular}
          </button>
        )}
      </PageHeader>

      <div className="hp-toolbar no-print">
        <div className="hp-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input className="form-control hp-input" type="search" placeholder={`Search ${title.toLowerCase()}...`} aria-label={`Search ${title}`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {filters.map((f) => (
          <select key={f.name} className="form-select hp-input hp-filter" aria-label={f.label} value={params[f.name] || ''} onChange={(e) => setParam(f.name, e.target.value)}>
            <option value="">{f.label}: All</option>
            {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ))}
        {memberFilter && (
          <select className="form-select hp-input hp-filter" aria-label="Family member" value={params.familyMember} onChange={(e) => setParam('familyMember', e.target.value)}>
            <option value="">Member: All</option>
            {(members.data || []).map((m) => <option key={m._id} value={m._id}>{m.fullName}</option>)}
          </select>
        )}
        {dateFilter && (
          <>
            <input className="form-control hp-input hp-filter" type="date" aria-label="From date" value={params.from} onChange={(e) => setParam('from', e.target.value)} />
            <input className="form-control hp-input hp-filter" type="date" aria-label="To date" value={params.to} onChange={(e) => setParam('to', e.target.value)} />
          </>
        )}
        {filtersActive && <button type="button" className="btn-hp btn-hp-secondary" onClick={clearFilters}>Clear filters</button>}
      </div>

      {list.error && <ErrorMessage message={list.error} onRetry={list.reload} />}
      {list.loading && !list.data && <Loading />}

      {list.data && (
        <div className="hp-panel">
          {totalLabel && (
            <div className="hp-total-bar">
              {totalLabel}: <strong>{fmt(list.data.totalAmount)}</strong>
              <span className="text-secondary"> ({list.data.pagination.total} record{list.data.pagination.total === 1 ? '' : 's'})</span>
            </div>
          )}
          {records.length === 0 ? (
            <EmptyState icon="bi-inbox" title={filtersActive ? 'No matching records' : `No ${title.toLowerCase()} yet`} text={filtersActive ? 'Try changing or clearing your filters.' : `Use the "Add ${singular}" button to create your first record.`} />
          ) : (
            <div className="table-responsive">
              <table className="table hp-table align-middle">
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c.label} scope="col" className={c.className}>
                        {c.sortKey ? (
                          <button type="button" className="hp-sort" onClick={() => toggleSort(c.sortKey)}>
                            {c.label} {params.sortBy === c.sortKey && <i className={`bi ${params.order === 'asc' ? 'bi-arrow-up' : 'bi-arrow-down'}`} />}
                          </button>
                        ) : c.label}
                      </th>
                    ))}
                    <th scope="col" className="text-end no-print">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((row) => (
                    <tr key={row._id}>
                      {columns.map((c) => <td key={c.label} className={c.className}>{c.render ? c.render(row, fmt) : (row[c.key] ?? '-')}</td>)}
                      <td className="text-end hp-row-actions no-print">
                        {extraActions && extraActions(row, { reload: afterChange, toast })}
                        <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setDialog({ mode: 'view', record: row })}><i className="bi bi-eye" /> View</button>
                        <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setDialog({ mode: 'edit', record: row })}><i className="bi bi-pencil" /> Edit</button>
                        <button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setDialog({ mode: 'delete', record: row })}><i className="bi bi-trash" /> Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={list.data.pagination} onPage={(page) => setParams((p) => ({ ...p, page }))} />
        </div>
      )}

      {(dialog?.mode === 'add' || dialog?.mode === 'edit') && (
        <RecordFormModal
          title={dialog.mode === 'add' ? `Add ${singular}` : `Edit ${singular}`}
          fields={fields}
          record={dialog.record}
          members={members.data || []}
          onSubmit={handleSave}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.mode === 'view' && (
        <Modal title={`${singular} details`} onClose={() => setDialog(null)} footer={<button type="button" className="btn-hp btn-hp-secondary" onClick={() => setDialog(null)}>Close</button>}>
          <dl className="hp-details">
            {fields.map((f) => (
              <div key={f.name}><dt>{f.label}</dt><dd>{displayValue(f, dialog.record, fmt)}</dd></div>
            ))}
            {detailExtra && detailExtra(dialog.record, fmt)}
            <div><dt>Created</dt><dd>{formatDate(dialog.record.createdAt)}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDate(dialog.record.updatedAt)}</dd></div>
          </dl>
        </Modal>
      )}

      {dialog?.mode === 'delete' && (
        <ConfirmDialog
          title={`Delete ${singular.toLowerCase()}`}
          message={`Are you sure you want to delete this ${singular.toLowerCase()}? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  );
}
