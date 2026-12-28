import ResourcePage from '../components/ResourcePage';
import { familyApi } from '../services/api';
import { MEMBER_ROLES } from '../utils/constants';

const config = {
  title: 'Family Members',
  subtitle: 'People in your household. You can pick them when recording income, expenses and purchases.',
  singular: 'Member',
  api: familyApi,
  filters: [{ name: 'role', label: 'Role', options: MEMBER_ROLES }],
  fields: [
    { name: 'fullName', label: 'Full name', required: true },
    { name: 'relationship', label: 'Relationship', required: true, placeholder: 'e.g. Spouse, Son, Mother' },
    { name: 'contactNumber', label: 'Contact number' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'role', label: 'Role', type: 'select', options: MEMBER_ROLES, default: 'Adult' },
    { name: 'notes', label: 'Notes', type: 'textarea', wide: true },
  ],
  columns: [
    { label: 'Name', key: 'fullName', sortKey: 'fullName' },
    { label: 'Relationship', key: 'relationship' },
    { label: 'Role', key: 'role' },
    { label: 'Contact', key: 'contactNumber' },
    { label: 'Email', key: 'email', className: 'd-none d-lg-table-cell' },
  ],
};

export default function FamilyMembers() {
  return <ResourcePage config={config} />;
}
