import PropTypes from 'prop-types';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Bus,
  CalendarDays,
  Copy,
  CreditCard,
  GraduationCap,
  Lock,
  RefreshCw,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useRoleAccess } from '../../config/access.jsx';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import { FormSkeleton } from '../../components/ui/Loader.jsx';
import { SelectInput } from '../../components/ui/FormControls.jsx';
import { API_BASE_URL } from '../../services/api.js';
import paymentConfigService from '../../services/paymentConfigService.js';
import { notifyApiError } from '../../services/apiErrors.js';
import GlobalPoliciesModal from './paymentConfig/GlobalPoliciesModal.jsx';
import HostelFeesTab from './paymentConfig/HostelFeesTab.jsx';
import OtherFeesTab from './paymentConfig/OtherFeesTab.jsx';
import SchoolFeesTab from './paymentConfig/SchoolFeesTab.jsx';
import TransportFeesTab from './paymentConfig/TransportFeesTab.jsx';
import { isTransportConfigured } from './paymentConfig/paymentConfigUtils.js';

const FinanceSettings = ({ refreshSettings }) => {
  const { can } = useRoleAccess();
  const canEdit = can('UPDATE_SETTINGS');

  const [activeTab, setActiveTab] = useState('school');
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [workspace, setWorkspace] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSaving, setSaving] = useState(false);

  const latestRequestRef = useRef(0);
  const activeControllerRef = useRef(null);

  const [isGlobalModalOpen, setGlobalModalOpen] = useState(false);
  const [isCloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloneForm, setCloneForm] = useState({
    sourceSessionId: '',
    scopes: ['school', 'transport', 'hostel'],
  });

  const loadWorkspace = useCallback(async (sessionIdArg = '', { signal } = {}) => {
    const requestId = ++latestRequestRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await paymentConfigService.getWorkspace(sessionIdArg, { signal });
      if (requestId !== latestRequestRef.current) return;
      setWorkspace(data);
      setSelectedSessionId(data?.session?._id || sessionIdArg || '');
    } catch (error) {
      if (
        signal?.aborted ||
        error?.code === 'ERR_CANCELED' ||
        error?.name === 'CanceledError' ||
        requestId !== latestRequestRef.current
      ) {
        return;
      }
      const status = error?.response?.status || error?.status || null;
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to load payment configuration.';
      setLoadError({ status, message });
      notifyApiError(error, 'Failed to load payment configuration.');
    } finally {
      if (requestId === latestRequestRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    activeControllerRef.current = controller;
    loadWorkspace('', { signal: controller.signal });
    return () => {
      controller.abort();
    };
  }, [loadWorkspace]);

  const handleSessionChange = (nextSessionId) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    setSelectedSessionId(nextSessionId);
    loadWorkspace(nextSessionId, { signal: controller.signal });
  };

  const handleRetryLoad = () => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;
    loadWorkspace(selectedSessionId || workspace?.session?._id || '', {
      signal: controller.signal,
    });
  };

  const session = workspace?.session;
  const sessions = workspace?.sessions || [];
  const globalPolicies = workspace?.globalPolicies || {};
  const isReadOnly = !canEdit || Boolean(session?.readOnly);
  const canEditOtherHeads = canEdit;

  const otherSessions = sessions.filter((s) => s._id !== session?._id);

  const runSave = async (action, successMessage, { reloadGlobalSettings = false } = {}) => {
    setSaving(true);
    try {
      await action();
      toast.success(successMessage);
      await loadWorkspace(selectedSessionId);
      if (reloadGlobalSettings && refreshSettings) refreshSettings();
      return true;
    } catch (error) {
      notifyApiError(error, 'Unable to save payment configuration.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGlobalPolicies = async (payload) => {
    const ok = await runSave(
      () => paymentConfigService.saveGlobalPolicies(payload),
      'Global payment policies updated.',
      { reloadGlobalSettings: true }
    );
    if (ok) setGlobalModalOpen(false);
  };

  const handleSaveClassStructure = (payload) =>
    runSave(
      () => paymentConfigService.saveClassStructure(payload),
      `Saved fee structure for ${payload.className}.`
    );

  const handleBulkApplyClasses = (payload) =>
    runSave(
      () => paymentConfigService.bulkApplyClassStructure(payload),
      `Applied fee structure to ${payload.targetClassNames?.length || 0} class(es).`
    );

  const handleSaveTransportConfig = (payload) =>
    runSave(
      () => paymentConfigService.saveTransportConfig(payload),
      'Transport fee configuration saved.'
    );

  const handleSimulateTransportFare = async (payload) => {
    try {
      return await paymentConfigService.simulateTransportFare({
        ...payload,
        sessionId: session?._id,
      });
    } catch (error) {
      notifyApiError(error, 'Could not simulate transport fare.');
      return null;
    }
  };

  const handleSaveHostelConfig = (payload) =>
    runSave(
      () => paymentConfigService.saveHostelConfig(payload),
      'Hostel fee configuration saved.'
    );

  const handleSaveFeeHead = (id, payload) =>
    runSave(
      () =>
        id
          ? paymentConfigService.updateFeeHead(id, payload)
          : paymentConfigService.createFeeHead(payload),
      id ? 'Fee head updated.' : 'Custom fee head created.'
    );

  const handleDeleteFeeHead = (id) =>
    runSave(
      () => paymentConfigService.deleteFeeHead(id),
      'Custom fee head deleted.'
    );

  const handleOpenClone = () => {
    setCloneForm({
      sourceSessionId: otherSessions[0]?._id || '',
      scopes: ['school', 'transport', 'hostel'],
    });
    setCloneModalOpen(true);
  };

  const handleToggleScope = (scope) => {
    setCloneForm((prev) => ({
      ...prev,
      scopes: prev.scopes.includes(scope)
        ? prev.scopes.filter((s) => s !== scope)
        : [...prev.scopes, scope],
    }));
  };

  const handleConfirmClone = async () => {
    const ok = await runSave(
      () => paymentConfigService.cloneFromSession(cloneForm),
      'Payment rules copied into the active session.'
    );
    if (ok) setCloneModalOpen(false);
  };

  const transportRuleCount =
    (workspace?.transportConfig?.zones?.length || 0) +
    (workspace?.transportConfig?.distanceSlabs?.length || 0) +
    (workspace?.transportConfig?.routeConfigs?.length || 0) +
    (workspace?.transportConfig?.vehicleOverrides?.length || 0) +
    (workspace?.transportConfig?.vehicleTypeRules?.filter((r) => r.adjustmentMode !== 'none').length || 0);
  const transportConfigured = isTransportConfigured(workspace?.transportConfig);

  const tabs = [
    {
      id: 'school',
      label: 'School Fees',
      icon: GraduationCap,
      count: workspace?.classStructures?.length || 0,
    },
    {
      id: 'transport',
      label: 'Transport',
      icon: Bus,
      count: transportRuleCount,
    },
    {
      id: 'hostel',
      label: 'Hostel',
      icon: Building2,
      count: workspace?.hostelConfigs?.length || 0,
    },
    {
      id: 'other',
      label: 'Other & Custom',
      icon: Sparkles,
      count: workspace?.feeHeads?.length || 0,
    },
  ];

  if (isLoading && !workspace) {
    return <FormSkeleton sections={3} fields={6} label="Loading payment configuration..." />;
  }

  if (loadError && !workspace) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="p-2.5 rounded-xl bg-rose-500/15 text-rose-500 shrink-0">
              <AlertTriangle size={20} />
            </span>
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Unable to load Payment Configuration
                {loadError.status ? ` (HTTP ${loadError.status})` : ''}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">{loadError.message}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                API Endpoint: <code className="font-mono">{API_BASE_URL}/finance/config</code>
                {loadError.status === 404
                  ? ' — Verify that your connected backend server has the latest finance configuration routes running.'
                  : ''}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            icon={<RefreshCw size={13} />}
            loading={isLoading}
            onClick={handleRetryLoad}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const transportCount = workspace?.transportReference?.routes?.length || 0;
  const hostelCount = workspace?.hostels?.length || 0;
  const customHeadsCount = (workspace?.feeHeads || []).filter((h) => !h.isSystem).length;

  return (
    <div className="space-y-5">
      {/* Header & Session Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-orange-50/70 via-white to-amber-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-orange-950/20 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="p-2 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
                <CreditCard size={18} />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Payment Configuration
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Configure class-wise school fees, zone/distance/vehicle transport fares, hostel room tariffs, and custom fee heads.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sessions.length > 0 && (
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
                <CalendarDays size={14} className="text-orange-500 shrink-0" />
                <SelectInput
                  aria-label="Academic session"
                  value={selectedSessionId || session?._id || ''}
                  onChange={(e) => handleSessionChange(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  {sessions.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.sessionName} {s.isCurrent ? '(Active)' : `(${s.status})`}
                    </option>
                  ))}
                </SelectInput>
              </div>
            )}

            {!isReadOnly && otherSessions.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<Copy size={13} />}
                onClick={handleOpenClone}
              >
                Copy From Session
              </Button>
            )}

            {canEdit && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                icon={<SlidersHorizontal size={13} />}
                onClick={() => setGlobalModalOpen(true)}
              >
                Global Policies
              </Button>
            )}
          </div>
        </div>

        {/* Non-blocking load error notice when switching sessions */}
        {loadError && workspace && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Could not refresh payment configuration{loadError.status ? ` (${loadError.status})` : ''}: {loadError.message}
              </span>
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={<RefreshCw size={12} />}
              onClick={handleRetryLoad}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Read-only notice */}
        {session?.readOnly && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <Lock size={14} className="shrink-0" />
            <span>
              Viewing historical/inactive session <strong>{session.sessionName}</strong> in read-only mode. Switch to the active academic session to edit fee rules.
            </span>
          </div>
        )}

        {/* Global Policy Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">Currency &amp; Cycle</p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
              INR (₹) · {globalPolicies.feePaymentCycle || 'Quarterly'}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">Late Fine Rule</p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
              {globalPolicies.lateFeePolicy || 'Flat Fee'} · {globalPolicies.invoiceGraceDays ?? 7}d grace
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">School Classes</p>
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {workspace?.classStructures?.length || 0} / {workspace?.classes?.length || 0} configured
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">Transport Setup</p>
            <p className={`text-xs font-extrabold mt-0.5 ${transportConfigured ? 'text-sky-600 dark:text-sky-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {transportConfigured
                ? `${transportCount} routes · ${workspace?.transportConfig?.zones?.length || 0} zones`
                : `${transportCount} routes · Not configured`}
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">Hostel Tariffs</p>
            <p className="text-xs font-extrabold text-violet-600 dark:text-violet-400 mt-0.5">
              {workspace?.hostelConfigs?.length || 0} / {hostelCount} hostels
            </p>
          </div>
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase text-slate-400">Fee Catalog & TC Gate</p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1">
              <span>{customHeadsCount} custom</span>
              <span>·</span>
              <ShieldCheck
                size={12}
                className={globalPolicies.blockTcOnUnpaidFees ? 'text-emerald-500' : 'text-slate-400'}
              />
              <span>{globalPolicies.blockTcOnUnpaidFees ? 'TC Locked' : 'TC Open'}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Four Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      <div>
        {activeTab === 'school' && (
          <SchoolFeesTab
            classes={workspace?.classes}
            classStructures={workspace?.classStructures}
            feeHeads={workspace?.feeHeads}
            globalPolicies={globalPolicies}
            isReadOnly={isReadOnly}
            isSaving={isSaving}
            onSaveClass={handleSaveClassStructure}
            onBulkApply={handleBulkApplyClasses}
          />
        )}

        {activeTab === 'transport' && (
          <TransportFeesTab
            transportConfig={workspace?.transportConfig}
            transportReference={workspace?.transportReference}
            globalPolicies={globalPolicies}
            isReadOnly={isReadOnly}
            isSaving={isSaving}
            onSaveTransport={handleSaveTransportConfig}
            onSimulateFare={handleSimulateTransportFare}
          />
        )}

        {activeTab === 'hostel' && (
          <HostelFeesTab
            hostels={workspace?.hostels}
            hostelConfigs={workspace?.hostelConfigs}
            globalPolicies={globalPolicies}
            isReadOnly={isReadOnly}
            isSaving={isSaving}
            onSaveHostel={handleSaveHostelConfig}
          />
        )}

        {activeTab === 'other' && (
          <OtherFeesTab
            feeHeads={workspace?.feeHeads}
            classes={workspace?.classes}
            globalPolicies={globalPolicies}
            canEdit={canEditOtherHeads}
            isSaving={isSaving}
            onSaveFeeHead={handleSaveFeeHead}
            onDeleteFeeHead={handleDeleteFeeHead}
          />
        )}
      </div>

      {/* Global Policies Modal */}
      <GlobalPoliciesModal
        open={isGlobalModalOpen}
        onClose={() => setGlobalModalOpen(false)}
        policies={globalPolicies}
        onSave={handleSaveGlobalPolicies}
        isSaving={isSaving}
      />

      {/* Clone From Session Modal */}
      <Modal
        open={isCloneModalOpen}
        onClose={isSaving ? undefined : () => setCloneModalOpen(false)}
        title="Copy Payment Configuration From Previous Session"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-500">
            Copy existing fee structures and facility tariffs into <strong>{session?.sessionName}</strong>. Existing entries in this session for selected scopes will be updated cleanly.
          </p>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Source Academic Session
            </label>
            <SelectInput
              value={cloneForm.sourceSessionId}
              onChange={(e) => setCloneForm((p) => ({ ...p, sourceSessionId: e.target.value }))}
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs"
            >
              {otherSessions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.sessionName} ({s.status})
                </option>
              ))}
            </SelectInput>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Select Configuration Scopes to Copy
            </p>
            {[
              ['school', 'School Fees (All Class Structures)'],
              ['transport', 'Transport (Zones, Distance Slabs, Vehicle & Route Overrides)'],
              ['hostel', 'Hostel (Hostel-Wise & Room-Type Tariffs)'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={cloneForm.scopes.includes(key)}
                  onChange={() => handleToggleScope(key)}
                />
                <span className="font-semibold">{label}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCloneModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              icon={<Settings2 size={13} />}
              disabled={!cloneForm.sourceSessionId || !cloneForm.scopes.length}
              loading={isSaving}
              onClick={handleConfirmClone}
            >
              Copy Into {session?.sessionName}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

FinanceSettings.propTypes = {
  refreshSettings: PropTypes.func,
};

export default FinanceSettings;
