import { useState } from 'react';
import Modal from './Modal';
import FormField from './FormField';
import { toInputDate } from '../utils/format';

/** Build the starting form values from a record (edit) or defaults (add). */
function buildInitialValues(fields, record) {
  const values = {};
  fields.forEach((f) => {
    let v = record ? record[f.name] : f.default;
    if (f.type === 'member') v = v && typeof v === 'object' ? v._id : v;
    if (f.type === 'date') v = toInputDate(v);
    values[f.name] = v ?? (f.type === 'select' && f.required && f.options ? f.options[0] : '');
  });
  return values;
}

/**
 * Generic add/edit form in a modal.
 * - checks required fields in the browser first
 * - shows server validation errors next to the right field
 * - disables the button while saving so a form cannot be submitted twice
 */
export default function RecordFormModal({ title, fields, record, members, onSubmit, onClose }) {
  const [values, setValues] = useState(() => buildInitialValues(fields, record));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const clientErrors = {};
    fields.forEach((f) => {
      const v = String(values[f.name] ?? '').trim();
      if (f.required && !v) clientErrors[f.name] = `${f.label} is required`;
      else if (f.type === 'number' && v !== '' && (Number.isNaN(Number(v)) || (f.min !== undefined && Number(v) < f.min))) {
        clientErrors[f.name] = `${f.label} must be a number${f.min !== undefined ? ` of at least ${f.min}` : ''}`;
      }
    });
    if (Object.keys(clientErrors).length) { setErrors(clientErrors); return; }

    setSaving(true);
    setFormError('');
    try {
      await onSubmit(values);
    } catch (err) {
      const fieldErrors = {};
      (err.fieldErrors || []).forEach((e) => { fieldErrors[e.field] = e.message; });
      setErrors(fieldErrors);
      setFormError(Object.keys(fieldErrors).length ? 'Please fix the highlighted fields.' : err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn-hp btn-hp-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="record-form" className="btn-hp btn-hp-primary" disabled={saving}>
            {saving ? 'Saving...' : record ? 'Save changes' : 'Save'}
          </button>
        </>
      )}
    >
      <form id="record-form" onSubmit={handleSubmit} noValidate>
        {formError && <div className="hp-alert-box mb-3" role="alert"><i className="bi bi-exclamation-circle" /> {formError}</div>}
        <div className="row g-3">
          {fields.map((f) => (
            <FormField key={f.name} field={f} value={values[f.name]} error={errors[f.name]} onChange={handleChange} members={members} />
          ))}
        </div>
      </form>
    </Modal>
  );
}
