import { Palmtree, Wallet } from 'lucide-react';

import Toggle from '../../../components/ui/Toggle.jsx';

const leaveScopes = [
  ['class_students', 'Class Students Only'],
  ['all_students', 'All Students in School'],
  ['staff_and_teachers', 'Faculty & Support Staff'],
  ['all', 'Everyone in School'],
];

function WorkflowToggle({ label, description, checked, disabled, onChange, color }) {
  return (
    <label className="flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
      <Toggle aria-label={label} checked={checked} disabled={disabled} onChange={onChange} size="sm" color={color} />
    </label>
  );
}

export function LeaveAccessWorkflow({ settings, isPortalRole, canApply, canReview, disabled, onChange }) {
  const fields = [
    { key: 'canApplyLeaveSelf', label: 'Apply for Self', description: 'Submit personal leave requests', checked: settings.canApplyLeaveSelf !== false, disabled: disabled || !canApply },
  ];
  if (!isPortalRole) {
    fields.push(
      { key: 'canApplyLeaveOnBehalf', label: 'Apply On Behalf', description: 'Submit leave for students or staff', checked: Boolean(settings.canApplyLeaveOnBehalf), disabled: disabled || !canApply },
      { key: 'canApproveLeaves', label: 'Review & Approve', description: 'Review leave requests within the selected scope', checked: Boolean(settings.canApproveLeaves), disabled: disabled || !canReview },
    );
  }
  const showScope = !isPortalRole && Boolean(settings.canApproveLeaves);

  return (
    <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
      <h4 className="flex items-center gap-2 text-sm font-bold text-indigo-950 dark:text-indigo-200"><Palmtree size={18} />Leave Hub Workflow &amp; Approval</h4>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map(({ key, ...field }) => (
          <WorkflowToggle key={key} {...field} color="indigo" onChange={(value) => onChange(key, value)} />
        ))}
      </div>
      {showScope && (
        <fieldset disabled={disabled || !canReview} className="min-w-0 space-y-2">
          <legend className="mb-1 text-xs font-bold text-indigo-950 dark:text-indigo-200">Approval Jurisdiction Scope</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {leaveScopes.map(([id, label]) => {
              const isSelected = settings.leaveApprovalScope === id;
              const style = isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
              return (
                <button key={id} type="button" aria-pressed={isSelected} onClick={() => onChange('leaveApprovalScope', id)}
                  className={`rounded-xl border p-2.5 text-left text-sm font-semibold ${style}`}>
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}

export function BudgetAccessWorkflow({ isEnabled, canRevise, allowsRevision, disabled, onModuleChange, onRevisionChange }) {
  return (
    <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/50 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
      <h4 className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200"><Wallet size={18} />Budget Allocation &amp; Revisions</h4>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <WorkflowToggle label="View Session Budget" description="See expenditure and balances" color="orange"
          checked={isEnabled} disabled={disabled} onChange={onModuleChange} />
        {allowsRevision && (
          <WorkflowToggle label="Perform Budget Revisions" description="Adjust budget allocations" color="orange"
            checked={canRevise} disabled={disabled || !isEnabled} onChange={onRevisionChange} />
        )}
      </div>
    </div>
  );
}
