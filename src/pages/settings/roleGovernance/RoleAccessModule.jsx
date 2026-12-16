import { useId } from 'react';
import { CheckCircle2, ChevronDown, Shield, Sliders } from 'lucide-react';

import { MODULE_ICON_MAP } from './roleAccessDisplay.js';
import Toggle from '../../../components/ui/Toggle.jsx';
import { BudgetAccessWorkflow, LeaveAccessWorkflow } from './RoleAccessWorkflows.jsx';

export default function RoleAccessModule({ module, policy, isExpanded, canEdit, onExpand, onModuleChange, onActionChange, onWorkflowChange }) {
  const bodyId = useId();
  const Icon = MODULE_ICON_MAP[module.id] || Shield;
  const { actions } = module;
  const isEnabled = policy.modules.includes('*') || policy.modules.includes(module.id);
  const isAllowed = (id) => isEnabled && (policy.buttons.includes('*') || policy.buttons.includes(id));
  const enabledCount = actions.filter(({ id }) => isAllowed(id)).length;
  const canEditActions = canEdit && isEnabled;
  const showLeave = module.id === 'leave';
  const showBudget = module.id === 'budget';
  const isPortalRole = ['student', 'parent'].includes(policy.role);
  const workflow = policy.workflowSettings || {};
  const actionIds = actions.map(({ id }) => id);
  const canReview = ['APPROVE_LEAVE', 'REJECT_LEAVE'].some(isAllowed);
  const approvalScope = isEnabled && workflow.canApproveLeaves && workflow.leaveApprovalScope
    ? workflow.leaveApprovalScope.replaceAll('_', ' ')
    : 'None';
  const status = isEnabled ? 'Sidebar & Route Active' : 'Hidden from Navigation & Blocked';
  const statusStyle = isEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500';
  const iconStyle = isEnabled
    ? 'border-orange-200 bg-orange-50 text-orange-600 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-400'
    : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800';

  const actionCards = actions.map(({ id, label }) => {
    const isChecked = isAllowed(id);
    const cardStyle = isChecked ? 'bg-white dark:bg-slate-900' : 'bg-slate-100/60 dark:bg-slate-900/40';
    return (
      <label key={id} className={`flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-slate-200 p-3 dark:border-slate-800 ${cardStyle}`}>
        <span className="min-w-0">
          <span className="block break-words text-sm font-semibold">{label}</span>
          <span className="block break-all font-mono text-xs text-slate-500">{id}</span>
        </span>
        <Toggle aria-label={label} checked={isChecked} disabled={!canEditActions}
          onChange={(checked) => onActionChange([id], checked)} size="sm" color="orange" />
      </label>
    );
  });

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2.5 p-3 sm:gap-4 sm:p-4">
        <button type="button" aria-expanded={isExpanded} aria-controls={bodyId} onClick={onExpand}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left hover:text-orange-600 dark:hover:text-orange-400">
          <span className={`shrink-0 rounded-2xl border p-2.5 ${iconStyle}`}><Icon size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="break-words text-sm font-bold">{module.name}</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">{module.category}</span>
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
              <span className={`inline-flex items-center gap-1 font-semibold ${statusStyle}`}>{isEnabled && <CheckCircle2 size={12} />}{status}</span>
              {actions.length > 0 && <span>{enabledCount}/{actions.length} active buttons</span>}
              {showLeave && <span>Approval <strong className="capitalize">{approvalScope}</strong></span>}
            </span>
          </span>
          <ChevronDown aria-hidden="true" size={17} className={isExpanded ? 'shrink-0 rotate-180 text-orange-500' : 'shrink-0 text-slate-400'} />
        </button>
        <Toggle aria-label={`${module.name} access`} checked={isEnabled} disabled={!canEdit} onChange={onModuleChange} color="orange" />
      </div>
      {isExpanded && (
        <div id={bodyId} className="space-y-4 border-t border-slate-100 bg-slate-50/50 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/30">
          {actions.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-sm font-bold"><Sliders size={14} className="text-orange-500" />Action Buttons &amp; Capabilities</h4>
                {canEditActions && (
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <button type="button" onClick={() => onActionChange(actionIds, true)} className="text-orange-700 hover:underline dark:text-orange-400">Enable All</button>
                    <button type="button" onClick={() => onActionChange(actionIds, false)} className="text-slate-500 hover:underline">Disable All</button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">{actionCards}</div>
            </div>
          ) : <p className="text-sm text-slate-500">No configurable actions for this module.</p>}
          {showLeave && (
            <LeaveAccessWorkflow settings={workflow} isPortalRole={isPortalRole} canApply={isAllowed('APPLY_LEAVE')}
              canReview={canReview} disabled={!canEditActions} onChange={onWorkflowChange} />
          )}
          {showBudget && (
            <BudgetAccessWorkflow isEnabled={isEnabled} canRevise={isAllowed('REVISE_BUDGET')}
              allowsRevision={actionIds.includes('REVISE_BUDGET')} disabled={!canEdit} onModuleChange={onModuleChange}
              onRevisionChange={(checked) => onActionChange(['REVISE_BUDGET'], checked)} />
          )}
        </div>
      )}
    </section>
  );
}
