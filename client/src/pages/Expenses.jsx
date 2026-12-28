import ResourcePage from '../components/ResourcePage';
import { expenseApi } from '../services/api';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../utils/constants';
import { formatDate, today } from '../utils/format';

const config = {
  title: 'Expenses',
  subtitle: 'Bills and services such as rent, electricity and groceries. Goods you buy go under Purchases.',
  singular: 'Expense',
  api: expenseApi,
  totalLabel: 'Total expenses (current filter)',
  dateFilter: true,
  memberFilter: true,
  filters: [
    { name: 'category', label: 'Category', options: EXPENSE_CATEGORIES },
    { name: 'paymentMethod', label: 'Payment', options: PAYMENT_METHODS },
  ],
  fields: [
    { name: 'title', label: 'Title', required: true },
    { name: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01, money: true },
    { name: 'category', label: 'Category', type: 'select', options: EXPENSE_CATEGORIES, required: true, default: 'Groceries' },
    { name: 'date', label: 'Date', type: 'date', required: true, default: today() },
    { name: 'familyMember', label: 'Family member', type: 'member' },
    { name: 'paymentMethod', label: 'Payment method', type: 'select', options: PAYMENT_METHODS, default: 'Cash' },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Date', render: (r) => formatDate(r.date), sortKey: 'date' },
    { label: 'Title', key: 'title', sortKey: 'title' },
    { label: 'Category', key: 'category' },
    { label: 'Payment', key: 'paymentMethod', className: 'd-none d-lg-table-cell' },
    { label: 'Member', render: (r) => r.familyMember?.fullName || '-', className: 'd-none d-lg-table-cell' },
    { label: 'Amount', render: (r, fmt) => fmt(r.amount), sortKey: 'amount', className: 'text-end' },
  ],
};

export default function Expenses() {
  return <ResourcePage config={config} />;
}
