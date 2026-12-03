import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { roleAccessService } from '../../services/roleAccessService.js';
import { fetchRolePermissions } from '../../store/slices/roleAccessSlice.js';
import { ConfirmDialog, Loader } from '../../components/index.js';

const getRoleLabel = (role) => role.name || role.role.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const getErrorMessage = (error) => error.response?.data?.message || error.message;
const toggleSelection = (values, id) => values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
const leaveScopes = [
  ['none', 'No approval scope'],
  ['class_students', 'Assigned class students'],
  ['all_students', 'All students'],
  ['staff_and_teachers', 'Teachers and staff'],
  ['all', 'Everyone in the school'],
];

export default function RoleAndAccessSettings() {
  const token = useSelector((state) => state.auth.token);
  const dispatch = useDispatch();
  const [catalog, setCatalog] = useState(null);
  const [selection, setSelection] = useState('teacher');
  const [draft, setDraft] = useState(null);
  const [name, setName] = useState('');
  const [isCreating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isBusy, setBusy] = useState(false);
  const [isConfirmingReset, setConfirmReset] = useState(false);

  const [pendingRole, setPendingRole] = useState(null);

  const loadRoleCatalog = useCallback(async () => {
    try {
      setError('');
      setCatalog(await roleAccessService.getRolePermissions());
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, []);

  useEffect(() => { loadRoleCatalog(); }, [loadRoleCatalog]);

  const stored = catalog?.roles.find(({ role }) => role === selection);
  const config = draft || stored;
  const isLocked = selection === 'super-admin';
  const term = search.trim().toLowerCase();
  const enabled = (id) => config.modules.includes('*') || config.modules.includes(id);

  async function saveRoleChange(task, success) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await task();
      await loadRoleCatalog();
      dispatch(fetchRolePermissions(token));
      setDraft(null);
      setMessage(success);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function handleCreateRole(event) {
    event.preventDefault();
    if (!name.trim()) return;
    saveRoleChange(async () => {
      const { rolePermission } = await roleAccessService.createRole(name.trim());
      setSelection(rolePermission.role);
      setName('');
      setCreating(false);
    }, 'Role created. Choose its access below, then assign it in User Management.');
  }

  function handleToggleModule(id) {
    const modules = toggleSelection(config.modules, id);
    const removed = new Set(catalog.allButtons.filter(({ module }) => module === id).map(({ id }) => id));
    setDraft({ ...config, modules, buttons: modules.includes(id) ? config.buttons : config.buttons.filter((id) => !removed.has(id)) });
  }

  function handleToggleAction(actionId) {
    setDraft({ ...config, buttons: toggleSelection(config.buttons, actionId) });
  }

  function updateWorkflow(key, value) {
    setDraft({ ...config, workflowSettings: { ...config.workflowSettings, [key]: value } });
  }

  function selectRole(role) {
    setSelection(role);
    setDraft(null);
    setMessage('');
  }

  function handleRoleSelection(event) {
    const nextRole = event.target.value;
    if (draft) {
      setPendingRole(nextRole);
      return;
    }
    selectRole(nextRole);
  }

  function handleConfirmRoleSelection() {
    selectRole(pendingRole);
    setPendingRole(null);
  }

  function handleSavePermissions() {
    saveRoleChange(() => roleAccessService.updateRolePermissions(selection, draft), 'Role permissions saved.');
  }

  function handleConfirmReset() {
    setConfirmReset(false);
    saveRoleChange(() => roleAccessService.resetRolePermissions(selection), 'Default permissions restored.');
  }

  function handleLeaveScopeChange(event) {
    const leaveApprovalScope = event.target.value;
    setDraft({
      ...config,
      workflowSettings: {
        ...config.workflowSettings,
        leaveApprovalScope,
        canApproveLeaves: leaveApprovalScope !== 'none',
      },
    });
  }

  if (!catalog && !error) return <Loader variant="table" rows={6} cols={4} showHeader={false} text="Loading role policies…" />;
  if (!catalog) {
    return (
      <div role="alert" className="space-y-3 p-4">
        <p>{error}</p>
        <button type="button" className="proc-btn proc-btn-sm !text-sm" onClick={loadRoleCatalog}>Retry</button>
      </div>
    );
  }

  const visibleModules = catalog.allModules.filter(({ id, name: moduleName }) =>
    config?.allowedModules.includes(id) &&
    (!term || moduleName.toLowerCase().includes(term) ||
      catalog.allButtons.some((action) => action.module === id && action.label.toLowerCase().includes(term))));
  const canEditRole = Boolean(stored && !isLocked);
  const canRestoreDefaults = Boolean(stored && !stored.isCustom && stored.isCustomized);
  const canConfigureLeaveReview = !['student', 'parent'].includes(selection);
  const isCreateDisabled = isBusy || !name.trim();
  const isSaveDisabled = !draft || isBusy;
  const isPolicyReadOnly = isLocked || isBusy;
  const roleOptions = catalog.roles.map((role) => (
    <option key={role.role} value={role.role}>{getRoleLabel(role)}</option>
  ));
  const scopeOptions = leaveScopes.map(([value, scopeName]) => (
    <option key={value} value={value}>{scopeName}</option>
  ));
  const resetMessage = stored && `Restore the built-in permissions for ${getRoleLabel(stored)}?`;

  const canApplyOwnLeave = config?.workflowSettings?.canApplyLeaveSelf !== false;
  const canApplyLeaveForOthers = Boolean(config?.workflowSettings?.canApplyLeaveOnBehalf);
  const leaveApprovalScope = config?.workflowSettings?.leaveApprovalScope || 'none';
  const moduleCards = visibleModules.map((module) => {
    const actions = catalog.allButtons.filter(({ module: moduleId, id }) =>
      moduleId === module.id && config.allowedButtons.includes(id));
    const isModuleEnabled = enabled(module.id);
    const isActionDisabled = isPolicyReadOnly || !isModuleEnabled;
    const hasLeaveSettings = module.id === 'leave' && isModuleEnabled;
    const summary = actions.length ? 'Actions' : 'Module access';
    const actionControls = actions.map((action) => {
      const isActionEnabled = isModuleEnabled && (isLocked || config.buttons.includes(action.id));
      return (
        <label key={action.id} className="flex items-start gap-2 text-sm">
          <input className="mt-0.5" type="checkbox" checked={isActionEnabled}
            disabled={isActionDisabled} onChange={() => handleToggleAction(action.id)} />
          {action.label}
        </label>
      );
    });
    return (
      <div key={module.id} className="rounded-lg border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between gap-3 px-4 pt-3">
          <h3 className="text-base font-semibold">{module.name}</h3>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isModuleEnabled} disabled={isPolicyReadOnly} onChange={() => handleToggleModule(module.id)} />
            Open module
            <span className="sr-only"> {module.name}</span>
          </label>
        </div>
        <details className="px-4 py-3">
          <summary className="cursor-pointer text-sm text-slate-600 dark:text-slate-300">
            {summary}
          </summary>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {actionControls}
          </div>
          {hasLeaveSettings && (
            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-3 text-sm dark:border-slate-700">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={canApplyOwnLeave}
                  disabled={isPolicyReadOnly} onChange={(event) => updateWorkflow('canApplyLeaveSelf', event.target.checked)} />
                Apply for own leave
              </label>
              {canConfigureLeaveReview && (
                <>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={canApplyLeaveForOthers}
                      disabled={isPolicyReadOnly} onChange={(event) => updateWorkflow('canApplyLeaveOnBehalf', event.target.checked)} />
                    Apply on behalf of others
                  </label>
                  <label className="grid gap-1">Review scope
                    <select className="proc-input" value={leaveApprovalScope}
                      disabled={isPolicyReadOnly} onChange={handleLeaveScopeChange}>
                      {scopeOptions}
                    </select>
                  </label>
                </>
              )}
            </div>
          )}
        </details>
      </div>
    );
  });

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Role &amp; Permission Governance</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Access changes apply to every account assigned to the role.</p>
        </div>
        <button type="button" className="proc-btn proc-btn-sm !text-sm proc-primary" disabled={isBusy} onClick={() => setCreating(!isCreating)}>Create role</button>
      </header>

      {isCreating && (
        <form onSubmit={handleCreateRole} className="rounded-lg border border-slate-200 p-4 dark:border-slate-700">
          <label className="block text-xs font-semibold" htmlFor="new-role-name">Role name</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input id="new-role-name" className="proc-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={64} required />
            <button type="submit" className="proc-btn proc-btn-sm !text-sm proc-primary inline-flex items-center gap-1.5" disabled={isCreateDisabled}>{isBusy && <Loader size="xs" tone="white" />}Create</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm font-semibold">
          Role
          <select className="proc-input" value={selection} disabled={isBusy} onChange={handleRoleSelection}>
            {roleOptions}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Search modules and actions
          <input className="proc-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        {canEditRole && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="proc-btn proc-btn-sm !text-sm proc-primary inline-flex items-center gap-1.5" disabled={isSaveDisabled} onClick={handleSavePermissions}>
              {isBusy && <Loader size="xs" tone="white" />}
              {isBusy ? 'Saving…' : 'Save permissions'}
            </button>
            {draft && <button type="button" className="proc-btn proc-btn-sm !text-sm" disabled={isBusy} onClick={() => setDraft(null)}>Discard changes</button>}
            {canRestoreDefaults && (
              <button type="button" className="proc-btn proc-btn-sm !text-sm" disabled={isBusy} onClick={() => setConfirmReset(true)}>Restore defaults</button>
            )}
          </div>
        )}
      </div>

      {isLocked && <p className="text-sm text-slate-500 dark:text-slate-400">Super Admin has permanent access to all modules and actions.</p>}
      {moduleCards}
      {visibleModules.length === 0 && <p className="text-sm text-slate-500">No modules match this search.</p>}
      {pendingRole && (
        <ConfirmDialog isOpen title="Discard unsaved permissions?"
          message="Switching roles will discard your unsaved changes."
          confirmText="Discard and switch" onClose={() => setPendingRole(null)} onConfirm={handleConfirmRoleSelection} />
      )}
      {isConfirmingReset && (
        <ConfirmDialog isOpen title="Restore default permissions?"
          message={resetMessage}
          confirmText="Restore defaults" onClose={() => setConfirmReset(false)} onConfirm={handleConfirmReset} />
      )}
    </section>
  );
}
