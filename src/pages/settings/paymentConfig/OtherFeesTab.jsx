import PropTypes from 'prop-types';
import { useMemo, useState } from 'react';
import {
  BadgePercent,
  BookOpen,
  CheckCircle2,
  Eye,
  FileBadge2,
  Lock,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  Wallet,
} from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import ConfirmDialog from '../../../components/ui/ConfirmDialog.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { Input, SelectInput, SwitchInput } from '../../../components/ui/FormControls.jsx';
import { formatClassLabel } from '../../../constants/index.js';
import {
  ACCOUNTING_TYPE_OPTIONS,
  ASSIGNMENT_MODE_OPTIONS,
  FEE_CATEGORY_OPTIONS,
  HEAD_FREQUENCY_OPTIONS,
  formatMoney,
  optionLabel,
} from './paymentConfigUtils.js';

const inputCls =
  'w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-orange-500 focus:outline-none';

const emptyHead = {
  name: '',
  code: '',
  category: 'custom',
  accountingType: 'revenue',
  defaultFrequency: 'one_time',
  defaultAmount: 0,
  isAmountEditable: true,
  taxRate: 0,
  taxInclusive: false,
  isRefundable: false,
  isDiscountable: true,
  allowPartialPayment: true,
  isOptional: false,
  assignmentMode: 'manual',
  defaultTargetRules: {
    classNames: [],
    studentTypes: [],
    admissionTypes: [],
    genders: [],
    studentCategories: [],
  },
  crossModuleSource: 'none',
  autoPostFromSource: false,
  allocationPriority: 50,
  description: '',
  isActive: true,
};

const renderCategoryIcon = (head) => {
  if (head.crossModuleSource === 'library') return <BookOpen size={14} className="text-sky-500" />;
  if (head.crossModuleSource === 'inventory') return <Package size={14} className="text-amber-500" />;
  if (head.crossModuleSource === 'certificate') return <FileBadge2 size={14} className="text-violet-500" />;
  if (head.accountingType === 'liability_deposit') return <ShieldCheck size={14} className="text-indigo-500" />;
  if (head.accountingType === 'fine') return <ShieldAlert size={14} className="text-rose-500" />;
  return <Tag size={14} className="text-emerald-500" />;
};

const OtherFeesTab = ({
  feeHeads,
  classes,
  globalPolicies,
  canEdit,
  isSaving,
  onSaveFeeHead,
  onDeleteFeeHead,
}) => {
  const currency = globalPolicies?.currencySymbol || '₹';
  const [filterMode, setFilterMode] = useState('all');
  const [search, setSearch] = useState('');
  const [viewingHead, setViewingHead] = useState(null);
  const [editingHead, setEditingHead] = useState(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyHead);

  const classNames = useMemo(
    () =>
      (classes || [])
        .map((c) => {
          const name = typeof c === 'string' ? c : c.name;
          const label = (typeof c === 'object' && c?.label) || formatClassLabel(name);
          return name ? { name, label } : null;
        })
        .filter(Boolean),
    [classes]
  );

  const filteredHeads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (feeHeads || []).filter((h) => {
      if (filterMode === 'custom' && h.isSystem) return false;
      if (filterMode === 'system' && !h.isSystem) return false;
      if (filterMode === 'deposit' && h.accountingType !== 'liability_deposit') return false;
      if (filterMode === 'fine' && h.accountingType !== 'fine') return false;
      if (filterMode === 'cross_module' && (!h.crossModuleSource || h.crossModuleSource === 'none')) return false;
      if (!term) return true;
      return (
        String(h.name || '').toLowerCase().includes(term) ||
        String(h.code || '').toLowerCase().includes(term) ||
        String(h.category || '').toLowerCase().includes(term)
      );
    });
  }, [feeHeads, filterMode, search]);

  const openCreateModal = () => {
    setEditingHead(null);
    setForm({
      ...emptyHead,
      defaultTargetRules: { classNames: [], studentTypes: [], admissionTypes: [], genders: [], studentCategories: [] },
    });
    setModalOpen(true);
  };

  const openEditModal = (head) => {
    setViewingHead(null);
    setEditingHead(head);
    setForm({
      ...emptyHead,
      ...head,
      defaultTargetRules: {
        classNames: head.defaultTargetRules?.classNames || [],
        studentTypes: head.defaultTargetRules?.studentTypes || [],
        admissionTypes: head.defaultTargetRules?.admissionTypes || [],
        genders: head.defaultTargetRules?.genders || [],
        studentCategories: head.defaultTargetRules?.studentCategories || [],
      },
    });
    setModalOpen(true);
  };

  const handleAccountingTypeChange = (val) => {
    const isDeposit = val === 'liability_deposit';
    const isFine = val === 'fine';
    setForm((prev) => ({
      ...prev,
      accountingType: val,
      isRefundable: isDeposit ? true : prev.isRefundable,
      isDiscountable: isDeposit || isFine ? false : prev.isDiscountable,
      allowPartialPayment: isDeposit || isFine ? false : prev.allowPartialPayment,
    }));
  };

  const handleToggleTargetClass = (cls) => {
    setForm((prev) => {
      const current = prev.defaultTargetRules?.classNames || [];
      const next = current.includes(cls) ? current.filter((c) => c !== cls) : [...current, cls];
      return {
        ...prev,
        defaultTargetRules: { ...(prev.defaultTargetRules || {}), classNames: next },
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSaveFeeHead(editingHead?._id || editingHead?.id || null, form);
    if (ok !== false) {
      setModalOpen(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const ok = await onDeleteFeeHead(deleteTarget._id || deleteTarget.id);
    if (ok !== false) {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <Sparkles size={17} className="text-orange-500" />
              All Fee Types, Cross-Module Charges &amp; Custom Fee Builder
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Inspect institutional fee heads in read-only view, or click Edit / Add Custom Fee Type to configure tax, refundability, discounts, and cross-module auto-posting.
            </p>
          </div>
          {canEdit && (
            <Button type="button" size="sm" variant="primary" icon={<Plus size={14} />} onClick={openCreateModal}>
              Add Custom Fee Type
            </Button>
          )}
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['all', `All (${feeHeads?.length || 0})`],
              ['custom', 'Custom Only'],
              ['cross_module', 'Library / Store / Certificates'],
              ['deposit', 'Refundable Deposits'],
              ['fine', 'Fines & Penalties'],
              ['system', 'System Core'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  filterMode === key
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, code, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Fee Heads Grid */}
      {!filteredHeads.length ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2.5">
          <Search size={28} className="mx-auto text-slate-400" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            No matching fee types found
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your search or switching the category filter.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setFilterMode('all');
              setSearch('');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredHeads.map((head) => (
            <div
              key={head._id || head.id || head.code}
              className={`rounded-2xl border p-4 space-y-3 transition flex flex-col justify-between ${
                head.isActive === false
                  ? 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-75'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-orange-500/30'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {renderCategoryIcon(head)}
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                        {head.name}
                      </h4>
                      {head.isSystem && (
                        <Lock size={11} className="text-slate-400 shrink-0" title="System Protected Head" />
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                      {head.code} · {optionLabel(FEE_CATEGORY_OPTIONS, head.category)} · #{head.allocationPriority ?? 50}
                    </p>
                  </div>
                  <span className="font-black text-xs text-slate-900 dark:text-white shrink-0">
                    {formatMoney(head.defaultAmount || 0, currency)}
                  </span>
                </div>

                {head.description && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {head.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {optionLabel(HEAD_FREQUENCY_OPTIONS, head.defaultFrequency)}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400">
                    {optionLabel(ASSIGNMENT_MODE_OPTIONS, head.assignmentMode)}
                  </span>
                  {head.isRefundable && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                      Refundable
                    </span>
                  )}
                  {head.taxRate > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      GST {head.taxRate}%
                    </span>
                  )}
                  {head.crossModuleSource !== 'none' && head.autoPostFromSource && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      Auto-Post ({head.crossModuleSource})
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    head.isActive === false
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  <CheckCircle2 size={10} />
                  {head.isActive === false ? 'Inactive' : 'Active'}
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    icon={<Eye size={12} />}
                    onClick={() => setViewingHead(head)}
                  >
                    View
                  </Button>
                  {canEdit && (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      icon={<Pencil size={11} />}
                      onClick={() => openEditModal(head)}
                    >
                      Edit
                    </Button>
                  )}
                  {canEdit && !head.isSystem && (
                    <Button
                      type="button"
                      size="xs"
                      variant="outline-danger"
                      icon={<Trash2 size={12} />}
                      onClick={() => setDeleteTarget(head)}
                    />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Read-Only View Modal */}
      <Modal
        open={Boolean(viewingHead)}
        onClose={() => setViewingHead(null)}
        title={viewingHead ? `${viewingHead.name} (${viewingHead.code})` : 'Fee Type Details'}
        size="md"
      >
        {viewingHead && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Category</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {optionLabel(FEE_CATEGORY_OPTIONS, viewingHead.category)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Accounting Type</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {optionLabel(ACCOUNTING_TYPE_OPTIONS, viewingHead.accountingType)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Default Amount</p>
                <p className="font-black text-sm text-orange-600 dark:text-orange-400 mt-0.5">
                  {formatMoney(viewingHead.defaultAmount || 0, currency)} ·{' '}
                  {optionLabel(HEAD_FREQUENCY_OPTIONS, viewingHead.defaultFrequency)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                <p className="text-[10px] font-bold uppercase text-slate-400">Assignment Mode</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5">
                  {optionLabel(ASSIGNMENT_MODE_OPTIONS, viewingHead.assignmentMode)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Status: {viewingHead.isActive === false ? 'Inactive' : 'Active'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                GST: {viewingHead.taxRate || 0}%
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Priority: #{viewingHead.allocationPriority ?? 50}
              </span>
              {viewingHead.isDiscountable && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Concession Eligible
                </span>
              )}
              {viewingHead.allowPartialPayment && (
                <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  Partial Payment Allowed
                </span>
              )}
              {viewingHead.isRefundable && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  Refundable Security Deposit
                </span>
              )}
            </div>

            {viewingHead.description && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-slate-600 dark:text-slate-300">
                {viewingHead.description}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="secondary" onClick={() => setViewingHead(null)}>
                Close
              </Button>
              {canEdit && (
                <Button
                  type="button"
                  variant="primary"
                  icon={<Pencil size={13} />}
                  onClick={() => openEditModal(viewingHead)}
                >
                  Edit Fee Head
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal
        open={isModalOpen}
        onClose={isSaving ? undefined : () => setModalOpen(false)}
        title={editingHead ? `Edit Fee Head — ${editingHead.name}` : 'Create Custom Fee Type'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Fee Name *
              </label>
              <Input
                required
                placeholder="e.g. Robotics Lab Kit"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Short Code {editingHead?.isSystem ? '(System Locked)' : '(Auto-generated if blank)'}
              </label>
              <Input
                disabled={Boolean(editingHead?.isSystem)}
                placeholder="e.g. ROBOTICS_KIT"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <SelectInput
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className={inputCls}
              >
                {FEE_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Accounting Classification
              </label>
              <SelectInput
                value={form.accountingType}
                onChange={(e) => handleAccountingTypeChange(e.target.value)}
                className={inputCls}
              >
                {ACCOUNTING_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Default Frequency
              </label>
              <SelectInput
                value={form.defaultFrequency}
                onChange={(e) => setForm((p) => ({ ...p, defaultFrequency: e.target.value }))}
                className={inputCls}
              >
                {HEAD_FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Assignment Mode
              </label>
              <SelectInput
                value={form.assignmentMode}
                onChange={(e) => setForm((p) => ({ ...p, assignmentMode: e.target.value }))}
                className={inputCls}
              >
                {ASSIGNMENT_MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Default Amount ({currency})
              </label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.defaultAmount}
                onChange={(e) => setForm((p) => ({ ...p, defaultAmount: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  GST / Tax (%)
                </label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={form.taxRate}
                  onChange={(e) => setForm((p) => ({ ...p, taxRate: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Priority (1=First)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="999"
                  value={form.allocationPriority}
                  onChange={(e) => setForm((p) => ({ ...p, allocationPriority: Number(e.target.value) }))}
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          {/* Behavioral Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3">
            <label className="flex items-center justify-between sm:col-span-2 pb-2 mb-0.5 border-b border-slate-200 dark:border-slate-700 cursor-pointer">
              <span className="font-bold text-slate-800 dark:text-slate-100">
                Fee Head Status ({form.isActive !== false ? 'Active' : 'Inactive'})
              </span>
              <SwitchInput
                size="sm"
                checked={form.isActive !== false}
                onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
              />
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isAmountEditable)}
                onChange={(e) => setForm((p) => ({ ...p, isAmountEditable: e.target.checked }))}
              />
              <span className="font-semibold">Amount Editable When Charging</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isOptional)}
                onChange={(e) => setForm((p) => ({ ...p, isOptional: e.target.checked }))}
              />
              <span className="font-semibold">Optional / Opt-In Fee</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={form.accountingType === 'liability_deposit' || form.accountingType === 'fine'}
                checked={Boolean(form.isDiscountable)}
                onChange={(e) => setForm((p) => ({ ...p, isDiscountable: e.target.checked }))}
              />
              <span className="flex items-center gap-1 font-semibold">
                <BadgePercent size={13} className="text-emerald-500" />
                Eligible for Concessions / Scholarships
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                disabled={form.accountingType === 'liability_deposit' || form.accountingType === 'fine'}
                checked={Boolean(form.allowPartialPayment)}
                onChange={(e) => setForm((p) => ({ ...p, allowPartialPayment: e.target.checked }))}
              />
              <span className="flex items-center gap-1 font-semibold">
                <Wallet size={13} className="text-sky-500" />
                Allow Partial Payment
              </span>
            </label>
            {form.crossModuleSource && form.crossModuleSource !== 'none' && (
              <label className="sm:col-span-2 flex items-center gap-2 cursor-pointer pt-1 border-t border-slate-200 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(form.autoPostFromSource)}
                  onChange={(e) => setForm((p) => ({ ...p, autoPostFromSource: e.target.checked }))}
                />
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  Auto-post charges directly from {form.crossModuleSource} events into Student Fee Ledger
                </span>
              </label>
            )}
          </div>

          {form.assignmentMode === 'rule_based' && classNames.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <p className="font-bold text-slate-700 dark:text-slate-200">
                Default Target Classes (Leave empty for All Classes)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {classNames.map(({ name: cls, label: clsLabel }) => {
                  const active = (form.defaultTargetRules?.classNames || []).includes(cls);
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => handleToggleTargetClass(cls)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        active
                          ? 'bg-orange-500 text-white border-orange-500'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600'
                      }`}
                    >
                      {clsLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Description / Notes
            </label>
            <Input
              placeholder="Explain when this fee applies..."
              value={form.description || ''}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={isSaving}>
              {editingHead ? 'Save Fee Head' : 'Create Custom Fee Head'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        danger
        title="Delete Custom Fee Head"
        message={`Delete "${deleteTarget?.name}" (${deleteTarget?.code})? Custom heads already used in class structures should be deactivated instead.`}
        confirmLabel="Delete"
        loading={isSaving}
      />
    </div>
  );
};

OtherFeesTab.propTypes = {
  feeHeads: PropTypes.array,
  classes: PropTypes.array,
  globalPolicies: PropTypes.object,
  canEdit: PropTypes.bool,
  isSaving: PropTypes.bool,
  onSaveFeeHead: PropTypes.func.isRequired,
  onDeleteFeeHead: PropTypes.func.isRequired,
};

export default OtherFeesTab;
