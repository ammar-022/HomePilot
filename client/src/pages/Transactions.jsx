import { useEffect, useState } from 'react';
import useFetch from '../hooks/useFetch';
import { familyApi, transactionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ALL_TRANSACTION_CATEGORIES } from '../utils/constants';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';
import { EmptyState, ErrorMessage, Loading, PageHeader, Pagination } from '../components/StateViews';

export default function Transactions() {
  const { fmt } = useAuth();
  const [filters, setFilters] = useState({ from: '', to: '', type: '', category: '', familyMember: '', page: 1 });
  const [detail, setDetail] = useState(null);
  const members = useFetch(() => familyApi.list({ limit: 200 }).then((r) => r.data), []);
  const list = useFetch(() => transactionApi.list({ ...filters, limit: 15 }), [JSON.stringify(filters)]);

  const set = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));
  const active = filters.from || filters.to || filters.type || filters.category || filters.familyMember;
  const rows = list.data?.data || [];

  // Make sure the details dialog always shows fresh data from the API.
  const [detailData, setDetailData] = useState(null);
  useEffect(() => {
    if (!detail) { setDetailData(null); return; }
    transactionApi.get(detail.type, detail.id).then((r) => setDetailData(r.data)).catch(() => setDetailData(detail));
  }, [detail]);

  return (
    <>
      <PageHeader title="Transactions" subtitle="Income, expenses and purchases in one list. Each record appears once." />

      <div className="hp-toolbar no-print">
        <input className="form-control hp-input hp-filter" type="date" aria-label="From date" value={filters.from} onChange={(e) => set('from', e.target.value)} />
        <input className="form-control hp-input hp-filter" type="date" aria-label="To date" value={filters.to} onChange={(e) => set('to', e.target.value)} />
        <select className="form-select hp-input hp-filter" aria-label="Transaction type" value={filters.type} onChange={(e) => set('type', e.target.value)}>
          <option value="">Type: All</option><option>Income</option><option>Expense</option><option>Purchase</option>
        </select>
        <select className="form-select hp-input hp-filter" aria-label="Category" value={filters.category} onChange={(e) => set('category', e.target.value)}>
          <option value="">Category: All</option>
          {ALL_TRANSACTION_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="form-select hp-input hp-filter" aria-label="Family member" value={filters.familyMember} onChange={(e) => set('familyMember', e.target.value)}>
          <option value="">Member: All</option>
          {(members.data || []).map((m) => <option key={m._id} value={m._id}>{m.fullName}</option>)}
        </select>
        {active && <button type="button" className="btn-hp btn-hp-secondary" onClick={() => setFilters({ from: '', to: '', type: '', category: '', familyMember: '', page: 1 })}>Clear filters</button>}
      </div>

      {list.error && <ErrorMessage message={list.error} onRetry={list.reload} />}
      {list.loading && !list.data && <Loading />}
      {list.data && (
        <div className="hp-panel">
          <div className="hp-total-bar">
            Income: <strong>{fmt(list.data.totals.income)}</strong> &nbsp;|&nbsp; Spending (expenses + purchases): <strong>{fmt(list.data.totals.spending)}</strong>
            <span className="text-secondary"> ({list.data.pagination.total} transactions)</span>
          </div>
          {rows.length === 0 ? <EmptyState title="No transactions found" text={active ? 'Try clearing your filters.' : 'Add income, expenses or purchases first.'} /> : (
            <div className="table-responsive">
              <table className="table hp-table align-middle">
                <thead><tr><th>Date</th><th>Type</th><th>Title</th><th className="d-none d-md-table-cell">Category</th><th className="d-none d-lg-table-cell">Member</th><th className="text-end">Amount</th><th className="text-end no-print">Details</th></tr></thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={`${t.type}-${t.id}`}>
                      <td>{formatDate(t.date)}</td><td>{t.type}</td><td>{t.title}</td>
                      <td className="d-none d-md-table-cell">{t.category}</td><td className="d-none d-lg-table-cell">{t.familyMember || '-'}</td>
                      <td className="text-end">{t.type === 'Income' ? '+' : '-'}{fmt(t.amount)}</td>
                      <td className="text-end no-print"><button type="button" className="btn-hp btn-hp-record btn-hp-sm" onClick={() => setDetail(t)}><i className="bi bi-eye" /> View</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination pagination={list.data.pagination} onPage={(page) => setFilters((f) => ({ ...f, page }))} />
        </div>
      )}

      {detail && (
        <Modal title="Transaction details" onClose={() => setDetail(null)} footer={<button type="button" className="btn-hp btn-hp-secondary" onClick={() => setDetail(null)}>Close</button>}>
          {!detailData ? <Loading /> : (
            <dl className="hp-details">
              <div><dt>Type</dt><dd>{detailData.type}</dd></div>
              <div><dt>Title</dt><dd>{detailData.title}</dd></div>
              <div><dt>Amount</dt><dd>{fmt(detailData.amount)}</dd></div>
              <div><dt>Date</dt><dd>{formatDate(detailData.date)}</dd></div>
              <div><dt>Category</dt><dd>{detailData.category}</dd></div>
              <div><dt>Family member</dt><dd>{detailData.familyMember || '-'}</dd></div>
              <div><dt>Description</dt><dd>{detailData.description || '-'}</dd></div>
              {Object.entries(detailData.detail || {}).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}
            </dl>
          )}
          <p className="hp-hint mb-0">To change a record, open its own page (Income, Expenses or Purchases).</p>
        </Modal>
      )}
    </>
  );
}
