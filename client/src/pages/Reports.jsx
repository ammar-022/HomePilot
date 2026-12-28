import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import { reportApi, toQuery } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';
import { BalanceChart, CategoryChart, IncomeExpenseChart } from '../components/Charts';
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/StateViews';

const iso = (d) => d.toISOString().slice(0, 10);

/** Quick period buttons. All dates are calculated in the browser; the server calculates the data. */
function presetRange(name) {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const end = iso(now);
  if (name === 'month') return { from: iso(new Date(Date.UTC(y, m, 1))), to: end };
  if (name === '3m') return { from: iso(new Date(Date.UTC(y, m - 2, 1))), to: end };
  if (name === '6m') return { from: iso(new Date(Date.UTC(y, m - 5, 1))), to: end };
  return { from: iso(new Date(Date.UTC(y, 0, 1))), to: end };
}

export default function Reports() {
  const { fmt } = useAuth();
  const [range, setRange] = useState(presetRange('6m'));
  const { data, loading, error, reload } = useFetch(() => reportApi.get(range).then((r) => r.data), [range.from, range.to]);

  const invalid = range.from && range.to && range.from > range.to;
  const noData = data && data.monthly.every((m) => !m.income && !m.expenses && !m.purchases);

  return (
    <>
      <PageHeader title="Reports" subtitle="Charts and tables built from your saved records.">
        <button type="button" className="btn-hp btn-hp-primary" onClick={() => window.print()}><i className="bi bi-printer" /> Print report</button>
        <a className="btn-hp btn-hp-secondary" href={`/api/reports/export.csv${toQuery(range)}`}><i className="bi bi-download" /> Export CSV</a>
      </PageHeader>

      <div className="hp-toolbar no-print">
        <label className="hp-inline-label" htmlFor="rep-from">From</label>
        <input id="rep-from" className="form-control hp-input hp-filter" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <label className="hp-inline-label" htmlFor="rep-to">To</label>
        <input id="rep-to" className="form-control hp-input hp-filter" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
        {[['month', 'This month'], ['3m', 'Last 3 months'], ['6m', 'Last 6 months'], ['year', 'This year']].map(([key, label]) => (
          <button key={key} type="button" className="btn-hp btn-hp-record" onClick={() => setRange(presetRange(key))}>{label}</button>
        ))}
      </div>
      {invalid && <div className="hp-alert-box mb-3" role="alert">The "From" date must be before the "To" date.</div>}

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loading />}

      {data && !invalid && (
        <div className="hp-report">
          <p className="hp-print-only">HomePilot report: {formatDate(data.period.from)} to {formatDate(data.period.to)}</p>
          <div className="row g-3 mb-3">
            {[['Income', data.totals.income, '/images/stat-rep-income.jpg'], ['Expenses', data.totals.expenses, '/images/stat-rep-expenses.jpg'], ['Purchases', data.totals.purchases, '/images/stat-rep-purchases.jpg'], ['Balance', data.totals.balance, '/images/stat-rep-balance.jpg']].map(([label, value, img]) => (
              <div className="col-6 col-lg-3" key={label}><div className="hp-stat" style={{ '--img': `url('${img}')` }}><div className="hp-stat-top"><span>{label}</span></div><div className="hp-stat-value">{fmt(value)}</div></div></div>
            ))}
          </div>

          {noData ? (
            <div className="hp-panel"><EmptyState icon="bi-bar-chart" title="No records in this period" text="Choose a different period or add some records." /></div>
          ) : (
            <>
              <div className="row g-3 mb-3">
                <div className="col-12 col-xl-6"><section className="hp-panel h-100"><h2 className="hp-panel-title">Monthly income</h2><IncomeExpenseChart monthly={data.monthly} show={['income']} /></section></div>
                <div className="col-12 col-xl-6"><section className="hp-panel h-100"><h2 className="hp-panel-title">Monthly expenses</h2><IncomeExpenseChart monthly={data.monthly} show={['expenses']} /></section></div>
                <div className="col-12 col-xl-7"><section className="hp-panel h-100"><h2 className="hp-panel-title">Income versus expenses and purchases</h2><IncomeExpenseChart monthly={data.monthly} /></section></div>
                <div className="col-12 col-xl-5"><section className="hp-panel h-100"><h2 className="hp-panel-title">Expense category breakdown</h2>{data.expenseCategories.length ? <CategoryChart categories={data.expenseCategories} /> : <EmptyState title="No expenses in this period" />}</section></div>
                <div className="col-12"><section className="hp-panel"><h2 className="hp-panel-title">Financial balance trend</h2><BalanceChart monthly={data.monthly} /></section></div>
              </div>

              <section className="hp-panel mb-3">
                <h2 className="hp-panel-title">Monthly summary</h2>
                <div className="table-responsive">
                  <table className="table hp-table mb-0">
                    <thead><tr><th>Month</th><th className="text-end">Income</th><th className="text-end">Expenses</th><th className="text-end">Purchases</th><th className="text-end">Balance</th></tr></thead>
                    <tbody>{data.monthly.map((m) => <tr key={m.month}><td>{m.month}</td><td className="text-end">{fmt(m.income)}</td><td className="text-end">{fmt(m.expenses)}</td><td className="text-end">{fmt(m.purchases)}</td><td className="text-end">{fmt(m.balance)}</td></tr>)}</tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          <section className="hp-panel mb-3">
            <h2 className="hp-panel-title">Purchase history</h2>
            {data.purchases.length === 0 ? <EmptyState icon="bi-bag" title="No purchases in this period" /> : (
              <div className="table-responsive">
                <table className="table hp-table mb-0">
                  <thead><tr><th>Date</th><th>Product</th><th className="d-none d-md-table-cell">Store</th><th>Qty</th><th className="text-end">Total</th></tr></thead>
                  <tbody>{data.purchases.map((p) => <tr key={p._id}><td>{formatDate(p.date)}</td><td>{p.productName}</td><td className="d-none d-md-table-cell">{p.store || '-'}</td><td>{p.quantity}</td><td className="text-end">{fmt(p.totalPrice)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>

          <section className="hp-panel">
            <h2 className="hp-panel-title">Savings progress</h2>
            {data.savings.length === 0 ? <EmptyState icon="bi-piggy-bank" title="No savings goals yet" /> : data.savings.map((g) => (
              <div className="mb-3" key={g.title}>
                <div className="d-flex justify-content-between"><span>{g.title} <small className="text-secondary">({g.status})</small></span><span>{fmt(g.savedAmount)} / {fmt(g.targetAmount)} ({g.percent}%)</span></div>
                <div className="progress hp-progress" role="progressbar" aria-label={`${g.title} progress`} aria-valuenow={g.percent} aria-valuemin="0" aria-valuemax="100"><div className="progress-bar" style={{ width: `${g.percent}%` }} /></div>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  );
}
