import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';

import { notifyApiError } from '../../services/apiErrors.js';
import { roleAccessService } from '../../services/roleAccessService.js';
import { fetchRoleCatalog, fetchRolePermissions } from '../../store/slices/roleAccessSlice.js';
import { getRoleDisplay } from './roleGovernance/roleAccessDisplay.js';
import { Button, ConfirmDialog, Loader } from '../../components/index.js';
import CreateRoleDialog from './roleGovernance/CreateRoleDialog.jsx';
import RoleAccessModule from './roleGovernance/RoleAccessModule.jsx';
import { RoleAccessFilters, RoleAccessSummary, RoleAccessToolbar } from './roleGovernance/RoleAccessToolbar.jsx';

function getRoleModules(catalog, role) {
  if (!catalog || !role) return [];
  const allowedModules = new Set(role.allowedModules);
  const allowedButtons = new Set(role.allowedButtons);
  const actionsByModule = new Map();
  for (const action of catalog.allButtons) {
    if (!allowedButtons.has(action.id)) continue;
    const actions = actionsByModule.get(action.module) || [];
    actions.push(action);
    actionsByModule.set(action.module, actions);
  }
  return catalog.allModules.filter(({ id }) => allowedModules.has(id))
    .map((module) => ({ ...module, actions: actionsByModule.get(module.id) || [] }));
}

function getCategories(modules) {
  const counts = new Map();
  for (const { category } of modules) counts.set(category, (counts.get(category) || 0) + 1);
  return [
    { id: 'all', name: 'All Categories', count: modules.length },
    ...Array.from(counts, ([name, count]) => ({ id: name, name, count })),
  ];
}

function filterModules(modules, category, search) {
  const term = search.trim().toLowerCase();
  return modules.filter(({ name, id, category: moduleCategory, actions }) => {
    if (category !== 'all' && moduleCategory !== category) return false;
    return [name, id, moduleCategory, ...actions.flatMap((action) => [action.label, action.id])]
      .some((value) => value.toLowerCase().includes(term));
  });
}

function updateSelection(values, ids, checked) {
  const selection = new Set(values);
  for (const id of ids) {
    if (checked) selection.add(id);
    else selection.delete(id);
  }
  return [...selection];
}

function getValidationMessage(policy) {
  const workflow = policy?.workflowSettings;
  const hasApprovalAction = policy?.buttons.some((id) => ['APPROVE_LEAVE', 'REJECT_LEAVE'].includes(id));
  const needsScope = policy?.modules.includes('leave') && hasApprovalAction &&
    workflow?.canApproveLeaves && (!workflow.leaveApprovalScope || workflow.leaveApprovalScope === 'none');
  return needsScope ? 'Select an Approval Jurisdiction Scope in the Leave module.' : '';
}

export default function RoleAndAccessSettings() {
  const token = useSelector((state) => state.auth.token);
  const catalogState = useSelector((state) => state.roleAccess.catalog);
  const dispatch = useDispatch();
  const [selectedRole, setSelectedRole] = useState('teacher');
  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [expanded, setExpanded] = useState([]);
  const [pendingRole, setPendingRole] = useState(null);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    dispatch(fetchRoleCatalog(token));
  }, [dispatch, token]);

  const isCurrentCatalog = catalogState.token === token;
  const catalog = isCurrentCatalog ? catalogState.data : null;
  const catalogError = isCurrentCatalog ? catalogState.error : null;
  const role = catalog?.roles.find(({ role: key }) => key === selectedRole) || catalog?.roles[0];
  const modules = useMemo(() => getRoleModules(catalog, role), [catalog, role]);
  const categories = useMemo(() => getCategories(modules), [modules]);
  const activeCategory = categories.some(({ id }) => id === category) ? category : 'all';
  const visibleModules = useMemo(() => filterModules(modules, activeCategory, search), [modules, activeCategory, search]);

  async function changeRolePolicy(task, successMessage) {
    setIsSaving(true);
    try {
      await task();
      setDraft(null);
      toast.success(successMessage);
      await Promise.all([
        dispatch(fetchRoleCatalog(token)),
        dispatch(fetchRolePermissions({ token, force: true })),
      ]);
    } catch (error) {
      notifyApiError(error);
    } finally {
      setIsSaving(false);
    }
  }

  function selectRole(nextRole) {
    setSelectedRole(nextRole);
    setDraft(null);
    setCategory('all');
    setExpanded([]);
  }

  function handleSelectRole(nextRole) {
    if (nextRole === role?.role) return;
    if (draft && draft !== role) setPendingRole(nextRole);
    else selectRole(nextRole);
  }

  function handleConfirmRoleSwitch() {
    selectRole(pendingRole);
    setPendingRole(null);
  }

  function handleCreateRole(name) {
    changeRolePolicy(async () => {
      const { rolePermission } = await roleAccessService.createRole(name);
      selectRole(rolePermission.role);
      setSearch('');
      setIsCreateOpen(false);
    }, 'Role created. Configure its permissions here, then assign it in User Management.');
  }

  function handleSave() {
    const { modules: selectedModules, buttons, workflowSettings } = draft;
    changeRolePolicy(
      () => roleAccessService.updateRolePermissions(role.role, { modules: selectedModules, buttons, workflowSettings }),
      'Role permissions saved.',
    );
  }

  function handleReset() {
    setIsResetOpen(false);
    changeRolePolicy(() => roleAccessService.resetRolePermissions(role.role), 'Default permissions restored.');
  }

  function handleModuleChange(module, checked) {
    setDraft((previous) => {
      const assignedModules = updateSelection(previous.modules, [module.id], checked);
      const buttons = checked ? previous.buttons : updateSelection(previous.buttons, module.actions.map(({ id }) => id), false);
      return { ...previous, modules: assignedModules, buttons };
    });
  }

  function handleActionChange(ids, checked) {
    setDraft((previous) => ({ ...previous, buttons: updateSelection(previous.buttons, ids, checked) }));
  }

  function handleWorkflowChange(key, value) {
    setDraft((previous) => {
      const workflowSettings = { ...previous.workflowSettings, [key]: value };
      if (key === 'canApproveLeaves' && value === false) workflowSettings.leaveApprovalScope = 'none';
      return { ...previous, workflowSettings };
    });
  }

  function handleExpandAll(shouldExpand) {
    const ids = visibleModules.map(({ id }) => id);
    setExpanded((previous) => updateSelection(previous, ids, shouldExpand));
  }

  if (catalogError) {
    return (
      <div role="alert" className="space-y-3 p-4 text-sm">
        <p>{catalogError}</p>
        <Button onClick={() => dispatch(fetchRoleCatalog(token))}>Retry</Button>
      </div>
    );
  }
  if (!catalog) return <Loader variant="table" rows={6} cols={4} showHeader={false} text="Loading role policies…" />;
  if (!role) return <p className="p-4 text-sm text-slate-500">No roles are available for this school.</p>;

  const roleLabel = getRoleDisplay(role).label;
  const policy = draft || role;
  const canEdit = role.role !== 'super-admin';
  const canReset = canEdit && !role.isCustom && role.isCustomized;
  const isEditing = Boolean(draft);
  const validationMessage = isEditing ? getValidationMessage(draft) : '';
  const canSave = Boolean(draft && draft !== role && !isSaving && !validationMessage);
  const canEditModules = canEdit && isEditing && !isSaving;
  const resetMessage = 'Restore the built-in module access, actions, and workflows for ' + roleLabel + '?';
  const moduleRows = visibleModules.map((module) => (
    <RoleAccessModule key={module.id} module={module} policy={policy} canEdit={canEditModules}
      isExpanded={expanded.includes(module.id)} onExpand={() => setExpanded((previous) => updateSelection(previous, [module.id], !previous.includes(module.id)))}
      onModuleChange={(checked) => handleModuleChange(module, checked)} onActionChange={handleActionChange} onWorkflowChange={handleWorkflowChange} />
  ));

  return (
    <div className="w-full min-w-0 space-y-4 text-slate-800 dark:text-slate-100">
      <RoleAccessToolbar isEditing={isEditing} isSaving={isSaving} canEdit={canEdit} canReset={canReset} canSave={canSave}
        onEdit={() => setDraft(role)} onCancel={() => setDraft(null)} onSave={handleSave}
        onReset={() => setIsResetOpen(true)} onCreate={() => setIsCreateOpen(true)} />
      {validationMessage && <p role="status" className="text-sm font-semibold text-amber-800 dark:text-amber-300">{validationMessage}</p>}
      <RoleAccessSummary role={role} roles={catalog.roles} policy={policy} moduleCount={catalog.allModules.length}
        actionCount={catalog.allButtons.length} disabled={isSaving} onRoleChange={handleSelectRole} />
      <RoleAccessFilters categories={categories} category={activeCategory} search={search} onCategoryChange={setCategory}
        onSearchChange={setSearch} onExpand={() => handleExpandAll(true)} onCollapse={() => handleExpandAll(false)} />
      <div className="space-y-3">{moduleRows}</div>
      {moduleRows.length === 0 && <p className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800">No modules match your filters.</p>}
      {isCreateOpen && <CreateRoleDialog isSaving={isSaving} onClose={() => setIsCreateOpen(false)} onCreate={handleCreateRole} />}
      {pendingRole && (
        <ConfirmDialog isOpen title="Discard unsaved permissions?" message="Switching roles will discard the current edits."
          confirmText="Discard and switch" onClose={() => setPendingRole(null)} onConfirm={handleConfirmRoleSwitch} />
      )}
      {isResetOpen && (
        <ConfirmDialog isOpen danger title="Reset Role Permissions to Factory Default?" message={resetMessage}
          confirmText="Yes, Reset to Defaults" onClose={() => setIsResetOpen(false)} onConfirm={handleReset} />
      )}
    </div>
  );
}
