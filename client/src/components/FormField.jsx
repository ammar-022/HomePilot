/** One labelled form control with its validation message. Supports text, number, date, select, textarea. */
export default function FormField({ field, value, error, onChange, members = [] }) {
  const id = `field-${field.name}`;
  const common = {
    id,
    name: field.name,
    className: `form-control hp-input${error ? ' is-invalid' : ''}`,
    value: value ?? '',
    onChange: (e) => onChange(field.name, e.target.value),
    required: field.required,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
  };

  let control;
  if (field.type === 'textarea') {
    control = <textarea rows={3} {...common} />;
  } else if (field.type === 'select' || field.type === 'member') {
    const options = field.type === 'member'
      ? members.map((m) => ({ value: m._id, label: m.fullName }))
      : field.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
    control = (
      <select {...common} className={common.className.replace('form-control', 'form-select')}>
        {!field.required && <option value="">{field.type === 'member' ? '- None -' : '- Select -'}</option>}
        {field.required && field.type === 'select' && value === '' && <option value="" disabled>- Select -</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else {
    control = (
      <input
        type={field.type || 'text'}
        step={field.type === 'number' ? field.step || 'any' : undefined}
        min={field.min}
        placeholder={field.placeholder}
        {...common}
      />
    );
  }

  return (
    <div className={`col-12 ${field.wide ? '' : 'col-md-6'}`}>
      <label htmlFor={id} className="form-label hp-label">
        {field.label}{field.required && <span aria-hidden="true"> *</span>}
      </label>
      {control}
      {error && <div id={`${id}-error`} className="hp-error">{error}</div>}
    </div>
  );
}
