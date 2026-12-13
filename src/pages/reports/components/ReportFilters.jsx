import Button from '../../../components/ui/Button.jsx';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';

function ReportFilters({ filters, classOptions, values, onChange, onApply, onClear, dateError }) {
  const fields = filters.map((field) => {
    if (field.type === 'class') return { ...field, options: classOptions.map(({ name, label }) => ({ value: name, label: label || name })) };
    return {
      ...field,
      options: field.values?.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })),
    };
  });

  return (
    <form className="min-w-0 grow space-y-2" onSubmit={onApply} role="search" aria-label="Filter report">
      <div className="flex flex-wrap items-end gap-4">
        {fields.map(({ name, label, options, type }) => {
          const value = values[name] ?? '';
          const handleChange = (event) => onChange(name, event.target.value);
          return (
            <div key={name} className="w-full sm:w-40">
              {options ? (
                <SelectInput label={label} value={value} onChange={handleChange}>
                  <option value="">All</option>
                  {options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </SelectInput>
              ) : (
                <Input label={label} type={type} value={value} onChange={handleChange} required={type === 'month'} />
              )}
            </div>
          );
        })}
        <div className="flex gap-2">
          <Button type="submit" size="sm" variant="outline" className="reports-primary-action">Apply filters</Button>
          <Button type="button" size="sm" variant="outline" className="reports-secondary-action" onClick={onClear}>Clear</Button>
        </div>
      </div>
      {dateError && <p role="alert" className="reports-error text-sm">{dateError}</p>}
    </form>
  );
}

export default ReportFilters;
