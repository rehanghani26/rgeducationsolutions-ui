import { CheckCircle2, Edit3, Filter, Lock, Plus, RotateCcw, Save, Search, Shield, X } from 'lucide-react';

import { getRoleDisplay, groupRoles } from './roleAccessDisplay.js';
import { Input } from '../../../components/ui/FormControls.jsx';
import RoleAccessDropdown from './RoleAccessDropdown.jsx';

const editButton = 'h-8 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-3.5 text-sm font-bold text-white shadow-sm hover:from-orange-600 hover:to-amber-600 disabled:opacity-50';
const outlineButton = 'h-8 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800';

export function RoleAccessToolbar({
  isEditing, isSaving, canEdit, canSave, canReset, onEdit, onCancel, onSave, onReset, onCreate,
}) {
  const modeText = isEditing ? 'Editing Mode' : 'View Mode';
  const modeStyle = isEditing
    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  const saveText = isSaving ? 'Saving…' : 'Save Role Configuration';

  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
      <div className="flex items-center gap-2.5">
        <span className="shrink-0 rounded-xl bg-orange-500/10 p-2 text-orange-600 dark:text-orange-400"><Shield size={20} /></span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Role &amp; Permission Governance Hub</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${modeStyle}`}>{modeText}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Manage module access, action buttons, and approval workflows by role.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {isEditing && (
          <>
            <button type="button" onClick={onCancel} disabled={isSaving} className={outlineButton}><X size={14} />Cancel</button>
            <button type="button" onClick={onSave} disabled={!canSave} className={editButton}><Save size={14} />{saveText}</button>
          </>
        )}
        {!isEditing && (
          <>
            {canEdit && <button type="button" onClick={onEdit} disabled={isSaving} className={editButton}><Edit3 size={14} />Edit Permissions</button>}
            <button type="button" onClick={onCreate} disabled={isSaving} className={outlineButton}><Plus size={14} />Create Role</button>
          </>
        )}
        {canReset && <button type="button" onClick={onReset} disabled={isSaving} className={outlineButton}><RotateCcw size={14} />Reset Defaults</button>}
      </div>
    </div>
  );
}

function countEnabled(ids, total) {
  return ids.includes('*') ? total : ids.length;
}

export function RoleAccessSummary({ role, roles, policy, moduleCount, actionCount, disabled, onRoleChange }) {
  const { label, icon: RoleIcon, badge, category } = getRoleDisplay(role);
  const roleGroups = groupRoles(roles);
  const metrics = [
    { label: 'Modules', active: countEnabled(policy.modules, moduleCount), total: moduleCount },
    { label: 'Buttons', active: countEnabled(policy.buttons, actionCount), total: actionCount },
  ];
  const trigger = (
    <span className="flex min-w-0 items-center gap-3">
      <span className="rounded-xl border border-orange-200 bg-orange-100 p-2 text-orange-600 dark:border-orange-900 dark:bg-orange-950/60 dark:text-orange-400"><RoleIcon size={18} /></span>
      <span className="min-w-0"><span className="block truncate">{label}</span><span className="block text-xs font-medium text-slate-500">{category}</span></span>
    </span>
  );

  function renderRoleGroups(closeDropdown) {
    return roleGroups.map((group) => (
      <div key={group.title} className="space-y-1 pb-2 last:pb-0">
        <p className="px-2.5 pt-1 text-xs font-semibold text-slate-500">{group.title}</p>
        {group.roles.map((item) => {
          const { label: roleLabel, icon: Icon } = getRoleDisplay(item);
          const isSelected = role.role === item.role;
          const modules = countEnabled(item.modules, moduleCount);
          const buttonClass = isSelected
            ? 'bg-orange-50 text-orange-800 dark:bg-orange-950/50 dark:text-orange-200'
            : 'hover:bg-slate-50 dark:hover:bg-slate-800';
          return (
            <button key={item.role} type="button" aria-pressed={isSelected} className={`flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left ${buttonClass}`}
              onClick={() => { closeDropdown(); onRoleChange(item.role); }}>
              <Icon size={17} className="shrink-0 text-orange-500" />
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold">{roleLabel}</span>
                <span className="block text-xs text-slate-500">{modules} modules</span>
              </span>
              {isSelected && <CheckCircle2 size={16} className="shrink-0 text-orange-500" />}
            </button>
          );
        })}
      </div>
    ));
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="w-full min-w-0 sm:w-64 lg:w-72">
          <span className="mb-1 block text-xs font-semibold text-slate-500">Selected Role</span>
          <RoleAccessDropdown label={`Selected role: ${label}`} trigger={trigger} disabled={disabled}>{renderRoleGroups}</RoleAccessDropdown>
        </div>
        <div className="flex min-w-0 flex-wrap gap-2">
          <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${badge}`}>{category}</span>
          {role.isCustomized && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Customized for School</span>}
          {role.role === 'super-admin' && <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:text-purple-300"><Lock size={12} />Fixed permissions</span>}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:min-w-52">
        {metrics.map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-center dark:border-slate-800 dark:bg-slate-950/50">
            <p className="text-xs font-semibold text-slate-500">{metric.label}</p>
            <p className="text-base font-bold">{metric.active} / {metric.total}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RoleAccessFilters({ categories, category, search, onCategoryChange, onSearchChange, onExpand, onCollapse }) {
  const categoryLabel = category === 'all' ? 'All Categories' : category;
  const categoryTrigger = <span className="flex items-center gap-2"><Filter size={14} className="shrink-0 text-orange-500" />{categoryLabel}</span>;

  function renderCategories(closeDropdown) {
    return categories.map(({ id, name, count }) => {
      const isSelected = id === category;
      return (
        <button key={id} type="button" aria-pressed={isSelected}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-orange-50 dark:hover:bg-orange-950/50"
          onClick={() => { onCategoryChange(id); closeDropdown(); }}>
          <span className="flex-1">{name}</span>
          <span className="text-xs text-slate-500">{count}</span>
          {isSelected && <CheckCircle2 size={14} className="text-orange-500" />}
        </button>
      );
    });
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <RoleAccessDropdown label={`Module category: ${categoryLabel}`} trigger={categoryTrigger} className="w-full lg:w-56">{renderCategories}</RoleAccessDropdown>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 lg:min-w-64">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-slate-400" />
          <Input type="search" aria-label="Search modules and action buttons" placeholder="Search module or button…" value={search}
            onChange={(event) => onSearchChange(event.target.value)} inputClassName="!pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={outlineButton} onClick={onExpand}>Expand All</button>
          <button type="button" className={outlineButton} onClick={onCollapse}>Collapse All</button>
        </div>
      </div>
    </div>
  );
}
