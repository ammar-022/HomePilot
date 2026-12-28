import { Bar, Doughnut, Line } from 'react-chartjs-2';
import '../utils/chartSetup';
import { CHART_COLORS } from '../utils/chartSetup';
import { monthLabel } from '../utils/format';

const baseOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } } };

/** Income vs expenses vs purchases per month. */
export function IncomeExpenseChart({ monthly, show = ['income', 'expenses', 'purchases'] }) {
  const sets = {
    income: { label: 'Income', backgroundColor: '#8BAF86', data: monthly.map((m) => m.income) },
    expenses: { label: 'Expenses', backgroundColor: '#C4C6C8', data: monthly.map((m) => m.expenses) },
    purchases: { label: 'Purchases', backgroundColor: '#5F6368', data: monthly.map((m) => m.purchases) },
  };
  return (
    <div className="hp-chart">
      <Bar options={baseOptions} data={{ labels: monthly.map((m) => monthLabel(m.month)), datasets: show.map((k) => sets[k]) }} />
    </div>
  );
}

/** Expense category breakdown. */
export function CategoryChart({ categories }) {
  return (
    <div className="hp-chart">
      <Doughnut
        options={baseOptions}
        data={{ labels: categories.map((c) => c.category), datasets: [{ data: categories.map((c) => c.total), backgroundColor: CHART_COLORS, borderColor: '#24272A' }] }}
      />
    </div>
  );
}

/** Monthly balance and running (cumulative) balance. */
export function BalanceChart({ monthly }) {
  return (
    <div className="hp-chart">
      <Line
        options={baseOptions}
        data={{
          labels: monthly.map((m) => monthLabel(m.month)),
          datasets: [
            { label: 'Monthly balance', data: monthly.map((m) => m.balance), borderColor: '#C4C6C8', backgroundColor: '#C4C6C8', tension: 0.2 },
            { label: 'Running balance', data: monthly.map((m) => m.runningBalance), borderColor: '#8BAF86', backgroundColor: 'rgba(139,175,134,0.15)', fill: true, tension: 0.2 },
          ],
        }}
      />
    </div>
  );
}
