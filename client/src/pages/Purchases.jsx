import ResourcePage from '../components/ResourcePage';
import { purchaseApi } from '../services/api';
import { PURCHASE_CATEGORIES } from '../utils/constants';
import { formatDate, today } from '../utils/format';

const config = {
  title: 'Purchases',
  subtitle: 'Goods bought for the home. The total price is calculated automatically (quantity x unit price) and is never counted twice.',
  singular: 'Purchase',
  api: purchaseApi,
  totalLabel: 'Total purchases (current filter)',
  dateFilter: true,
  memberFilter: true,
  filters: [{ name: 'category', label: 'Category', options: PURCHASE_CATEGORIES }],
  fields: [
    { name: 'productName', label: 'Product name', required: true },
    { name: 'category', label: 'Product category', type: 'select', options: PURCHASE_CATEGORIES, required: true, default: 'Food & Grocery' },
    { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 0.01, default: 1 },
    { name: 'unitPrice', label: 'Unit price', type: 'number', required: true, min: 0, money: true },
    { name: 'date', label: 'Purchase date', type: 'date', required: true, default: today() },
    { name: 'purchasedBy', label: 'Purchased by', type: 'member' },
    { name: 'store', label: 'Store / supplier' },
    { name: 'notes', label: 'Notes', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Date', render: (r) => formatDate(r.date), sortKey: 'date' },
    { label: 'Product', key: 'productName', sortKey: 'productName' },
    { label: 'Qty', key: 'quantity', className: 'd-none d-md-table-cell' },
    { label: 'Unit price', render: (r, fmt) => fmt(r.unitPrice), className: 'd-none d-md-table-cell' },
    { label: 'Store', key: 'store', className: 'd-none d-lg-table-cell' },
    { label: 'Total', render: (r, fmt) => fmt(r.totalPrice), sortKey: 'totalPrice', className: 'text-end' },
  ],
  detailExtra: (record, fmt) => (
    <div><dt>Total price</dt><dd>{fmt(record.totalPrice)}</dd></div>
  ),
};

export default function Purchases() {
  return <ResourcePage config={config} />;
}
