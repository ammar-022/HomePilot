import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import { homeApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime } from '../utils/format';
import { BalanceChart, CategoryChart, IncomeExpenseChart } from '../components/Charts';
import { EmptyState, ErrorMessage, Loading, PageHeader } from '../components/StateViews';

function StatCard({ label, value, hint, icon, image }) {
  return (
    <div className="hp-stat" style={image ? { '--img': `url('${image}')` } : undefined}>
      <div className="hp-stat-top"><span>{label}</span><i className={`bi ${icon}`} aria-hidden="true" /></div>
      <div className="hp-stat-value">{value}</div>
      {hint && <div className="hp-stat-hint">{hint}</div>}
    </div>
  );
}

export default function Home() {
  const { fmt, user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => homeApi.get().then((r) => r.data), []);

  if (loading && !data) return <Loading text="Loading your household..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const { month, allTime, savings, monthly, expenseCategories, recentTransactions, recentActivities, alerts, inventoryAlerts, recommendations, household } = data;
  const budgetPct = household.monthlyBudget > 0 ? Math.min(Math.round((month.spending / household.monthlyBudget) * 100), 100) : null;

  return (
    <>
      <PageHeader title="Home" subtitle={`Welcome, ${user.fullName.split(' ')[0]}. Here is the overview of ${household.name} for this month.`} />

      <div className="row g-3 mb-3">
        <div className="col-6 col-lg"><StatCard label="Monthly income" value={fmt(month.income)} icon="bi-cash-coin" image="/images/stat-home-income.jpg" /></div>
        <div className="col-6 col-lg"><StatCard label="Monthly expenses" value={fmt(month.expenses)} icon="bi-receipt" image="/images/stat-home-expenses.jpg" /></div>
        <div className="col-6 col-lg"><StatCard label="Purchases" value={fmt(month.purchases)} icon="bi-bag" hint="This month" image="/images/stat-home-purchases.jpg" /></div>
        <div className="col-6 col-lg"><StatCard label="Remaining balance" value={fmt(month.balance)} icon="bi-wallet2" hint={`All time: ${fmt(allTime.balance)}`} image="/images/stat-home-balance.jpg" /></div>
        <div className="col-12 col-lg"><StatCard label="Total savings" value={fmt(savings.saved)} icon="bi-piggy-bank" hint={`${savings.goals} goal${savings.goals === 1 ? '' : 's'}`} image="/images/stat-home-savings.jpg" /></div>
      </div>

      {budgetPct !== null && (
        <div className="hp-panel mb-3">
          <div className="d-flex justify-content-between mb-2"><strong>Monthly budget</strong><span>{fmt(month.spending)} of {fmt(household.monthlyBudget)} ({budgetPct}%)</span></div>
          <div className="progress hp-progress" role="progressbar" aria-label="Budget used" aria-valuenow={budgetPct} aria-valuemin="0" aria-valuemax="100"><div className="progress-bar" style={{ width: `${budgetPct}%` }} /></div>
        </div>
      )}

      <p className="hp-hint">Remaining balance = income - (expenses + purchases). Each record is counted once.</p>

      <div className="row g-3 mb-3">
        <div className="col-12 col-xl-7">
          <section className="hp-panel hp-panel-subtle h-100" style={{ '--panel-img': "url('/images/panel-home-chart1.jpg')" }}><h2 className="hp-panel-title">Income and spending (last 6 months)</h2><IncomeExpenseChart monthly={monthly} /></section>
        </div>
        <div className="col-12 col-xl-5">
          <section className="hp-panel hp-panel-subtle h-100" style={{ '--panel-img': "url('/images/panel-home-chart2.jpg')" }}>
            <h2 className="hp-panel-title">Expenses by category (this month)</h2>
            {expenseCategories.length ? <CategoryChart categories={expenseCategories} /> : <EmptyState icon="bi-pie-chart" title="No expenses this month" />}
          </section>
        </div>
        <div className="col-12">
          <section className="hp-panel hp-panel-subtle" style={{ '--panel-img': "url('/images/panel-home-chart3.jpg')" }}><h2 className="hp-panel-title">Balance trend</h2><BalanceChart monthly={monthly} /></section>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-12 col-xl-7">
          <section className="hp-panel hp-panel-subtle h-100" style={{ '--panel-img': "url('/images/panel-home-tx.jpg')" }}>
            <div className="hp-panel-head"><h2 className="hp-panel-title">Recent transactions</h2><Link to="/transactions" className="hp-link">View all</Link></div>
            {recentTransactions.length === 0 ? <EmptyState title="No transactions yet" text="Add income, expenses or purchases to see them here." /> : (
              <div className="table-responsive">
                <table className="table hp-table align-middle mb-0">
                  <thead><tr><th>Date</th><th>Title</th><th className="d-none d-md-table-cell">Type</th><th className="text-end">Amount</th></tr></thead>
                  <tbody>
                    {recentTransactions.map((t) => (
                      <tr key={`${t.type}-${t.id}`}>
                        <td>{formatDate(t.date)}</td><td>{t.title}</td><td className="d-none d-md-table-cell">{t.type}</td>
                        <td className="text-end">{t.type === 'Income' ? '+' : '-'}{fmt(t.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
        <div className="col-12 col-xl-5">
          <section className="hp-panel hp-panel-photo h-100" style={{ '--panel-img': "url('/images/panel-home-reco.jpg')" }}>
            <div className="hp-panel-head"><h2 className="hp-panel-title">Recommendations</h2><Link to="/recommendations" className="hp-link">View all</Link></div>
            {recommendations.length === 0 ? <EmptyState icon="bi-lightbulb" title="Nothing to suggest right now" text="Your household looks on track." /> : (
              <ul className="hp-list">
                {recommendations.map((r) => (
                  <li key={r.id}><Link to={r.link}><strong>{r.title}</strong><span>{r.message}</span></Link></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-4">
          <section className="hp-panel hp-panel-photo h-100" style={{ '--panel-img': "url('/images/panel-home-alerts.jpg')" }}>
            <div className="hp-panel-head"><h2 className="hp-panel-title">Alerts</h2><Link to="/notifications" className="hp-link">Open</Link></div>
            {alerts.length === 0 ? <EmptyState icon="bi-bell" title="No alerts" /> : (
              <ul className="hp-list">{alerts.map((n) => <li key={n._id}><Link to={n.link || '/notifications'}><strong>{n.title}</strong><span>{n.message}</span></Link></li>)}</ul>
            )}
          </section>
        </div>
        <div className="col-12 col-lg-4">
          <section className="hp-panel hp-panel-photo h-100" style={{ '--panel-img': "url('/images/panel-home-inventory.jpg')" }}>
            <div className="hp-panel-head"><h2 className="hp-panel-title">Inventory alerts</h2><Link to="/inventory" className="hp-link">Open</Link></div>
            {inventoryAlerts.length === 0 ? <EmptyState icon="bi-box-seam" title="All items well stocked" /> : (
              <ul className="hp-list">{inventoryAlerts.map((i) => <li key={i._id}><Link to="/inventory"><strong>{i.name}</strong><span>{i.quantity} {i.unit} left (minimum {i.minQuantity})</span></Link></li>)}</ul>
            )}
          </section>
        </div>
        <div className="col-12 col-lg-4">
          <section className="hp-panel hp-panel-photo h-100" style={{ '--panel-img': "url('/images/panel-home-activity.jpg')" }}>
            <h2 className="hp-panel-title">Recent activity</h2>
            {recentActivities.length === 0 ? <EmptyState icon="bi-clock-history" title="No activity yet" /> : (
              <ul className="hp-list">{recentActivities.map((n) => <li key={n._id}><div><strong>{n.title}</strong><span>{n.message}</span><small>{formatDateTime(n.createdAt)}</small></div></li>)}</ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
