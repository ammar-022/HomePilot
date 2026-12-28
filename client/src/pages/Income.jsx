import ResourcePage from '../components/ResourcePage';
import { incomeApi } from '../services/api';
import { INCOME_CATEGORIES } from '../utils/constants';
import { formatDate, today } from '../utils/format';

const config = {
  title: 'Income',
  subtitle: 'Record every source of money coming into your household.',
  singular: 'Income',
  api: incomeApi,
  totalLabel: 'Total income (current filter)',
  dateFilter: true,
  memberFilter: true,
  filters: [{ name: 'category', label: 'Category', options: INCOME_CATEGORIES }],
  fields: [
    { name: 'title', label: 'Title', required: true },
    { name: 'amount', label: 'Amount', type: 'number', required: true, min: 0.01, money: true },
    { name: 'source', label: 'Income source', required: true, placeholder: 'e.g. Company, Shop, Client' },
    { name: 'category', label: 'Category', type: 'select', options: INCOME_CATEGORIES, required: true, default: 'Salary' },
    { name: 'date', label: 'Date', type: 'date', required: true, default: today() },
    { name: 'familyMember', label: 'Family member', type: 'member' },
    { name: 'description', label: 'Description', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Date', render: (r) => formatDate(r.date), sortKey: 'date' },
    { label: 'Title', key: 'title', sortKey: 'title' },
    { label: 'Source', key: 'source', className: 'd-none d-md-table-cell' },
    { label: 'Category', key: 'category', className: 'd-none d-lg-table-cell' },
    { label: 'Member', render: (r) => r.familyMember?.fullName || '-', className: 'd-none d-lg-table-cell' },
    { label: 'Amount', render: (r, fmt) => fmt(r.amount), sortKey: 'amount', className: 'text-end' },
  ],
};

export default function Income() {
  return <ResourcePage config={config} />;
}
