import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import {
  CheckCircle2,
  Clock,
  Download,
  FileText,
  History,
  KeyRound,
  RefreshCw,
  Send,
  Shield,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'react-toastify';

import { getUserFromStorage, normalizeRole, useRoleAccess } from '../../config/access.jsx';
import { notifyApiError } from '../../services/apiErrors.js';
import { updateUserProfile } from '../../store/slices/authSlice.js';
import {
  cancelPasswordChangeRequest,
  changeOwnPassword,
  directPasswordReset,
  getPasswordChangeRequests,
  reviewPasswordChangeRequest,
  searchResettableAccounts,
  submitPasswordChangeRequest,
} from '../../services/passwordRequestService.js';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { ListFeedSkeleton, Skeleton } from '../../components/ui/Loader.jsx';
import {
  AccountSecurityPanel,
  AuditTrailModal,
  DirectResetPanel,
  formatRoleLabel,
  formatTimestamp,
  PendingRequestsTable,
  RequestHistoryTable,
  ReviewRequestModal,
} from './PasswordSecurityPanels.jsx';
import TwoFactorSettingsPanel from './TwoFactorSettingsPanel.jsx';

function getAuthorityInfo(role, { canReview, canDirectReset }) {
  const norm = normalizeRole(role);
  if (norm === 'super-admin') {
    return {
      badge: 'Super Admin Authority',
      subtitle:
        'Review incoming password requests across all school roles, run direct resets, update your own credentials, and audit security logs.',
    };
  }
  if (canReview || canDirectReset) {
    return {
      badge: `${formatRoleLabel(norm)} Authority`,
      subtitle:
        'Review password change requests within your role scope, execute direct resets, and maintain institutional security audit records.',
    };
  }
  if (norm === 'student') {
    return {
      badge: 'Student Portal',
      subtitle:
        'Submit a password change request to School Administration and track real-time approval status and remarks.',
    };
  }
  return {
    badge: `${formatRoleLabel(norm)} Security`,
    subtitle:
      'Update your own password with current verification or submit a supervised password request for administrative approval.',
  };
}

function calculatePasswordStrength(password) {
  if (!password) return { score: 0, label: '', color: 'bg-stone-300 dark:bg-stone-700' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;

  switch (score) {
    case 1:
      return { score: 25, label: 'Weak', color: 'bg-rose-500' };
    case 2:
      return { score: 50, label: 'Fair', color: 'bg-amber-500' };
    case 3:
      return { score: 75, label: 'Good', color: 'bg-orange-500' };
    case 4:
      return { score: 100, label: 'Strong', color: 'bg-emerald-500' };
    default:
      return { score: 0, label: '', color: 'bg-stone-300 dark:bg-stone-700' };
  }
}

function generateStrongPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#$';
  let result = 'Rg@';
  for (let i = 0; i < 7; i += 1) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function escapeCsvCell(value) {
  const str = String(value ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

export default function PasswordSecuritySettings() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const authUserFromStore = useSelector((state) => state.auth?.user);
  const { can, hasModule, policy } = useRoleAccess();

  const user = authUserFromStore || getUserFromStorage() || {};
  const userId = String(user?.id || user?._id || '');
  const userRole = normalizeRole(user?.role || '');
  const isSuperAdmin = userRole === 'super-admin';
  const isStudent = userRole === 'student';

  const isPolicyReady = Boolean(policy);
  const hasProfileAccess = Boolean(policy && hasModule('profile'));
  const canReview = Boolean(hasProfileAccess && can('REVIEW_PASSWORD_REQUESTS'));
  const canDirectReset = Boolean(hasProfileAccess && can('DIRECT_PASSWORD_RESET'));
  const canRequestReset = Boolean(hasProfileAccess && can('REQUEST_PASSWORD_RESET'));
  const canChangeOwn = Boolean(hasProfileAccess && can('CHANGE_OWN_PASSWORD'));
  const hasAdminView = canReview || canDirectReset;
  const canFetchRequests = Boolean(hasProfileAccess && (canReview || canDirectReset || canRequestReset));

  const fallbackDefaultTab = canReview
    ? 'pending'
    : canDirectReset
      ? 'direct-reset'
      : canRequestReset || canChangeOwn
        ? 'account-security'
        : hasProfileAccess
          ? 'two-factor'
          : 'history';

  const initialTab =
    requestedTab === 'two-factor' && hasProfileAccess
      ? 'two-factor'
      : requestedTab === 'account-security' && (canRequestReset || canChangeOwn)
        ? 'account-security'
        : fallbackDefaultTab;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
  const [isLoading, setLoading] = useState(canFetchRequests);

  const submitLockRef = useRef(false);

  const [pendingRoleFilter, setPendingRoleFilter] = useState('all');
  const [pendingSearch, setPendingSearch] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');

  const [personalMode, setPersonalMode] = useState(
    isSuperAdmin || !canRequestReset ? 'self-change' : 'request'
  );

  const [reqNewPassword, setReqNewPassword] = useState('');
  const [reqConfirmPassword, setReqConfirmPassword] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [isSubmittingRequest, setSubmittingRequest] = useState(false);

  const [selfForm, setSelfForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingSelf, setChangingSelf] = useState(false);

  const [showPwd, setShowPwd] = useState({
    current: false,
    selfNew: false,
    selfConfirm: false,
    reqNew: false,
    reqConfirm: false,
    direct: false,
  });

  const [accountTypeFilter, setAccountTypeFilter] = useState('all');
  const [accountSearchQuery, setAccountSearchQuery] = useState('');
  const [accountResults, setAccountResults] = useState([]);
  const [isSearchingAccounts, setSearchingAccounts] = useState(false);
  const [isDirectSubmitting, setDirectSubmitting] = useState(false);
  const [directReset, setDirectReset] = useState({
    targetUserId: '',
    targetModel: '',
    targetName: '',
    targetEmail: '',
    targetRole: '',
    targetCode: '',
    targetSubline: '',
    newPassword: '',
    forcePasswordChange: false,
    adminNotes: `Direct Administrative Reset by ${formatRoleLabel(userRole)}`,
  });

  const [reviewingId, setReviewingId] = useState(null);
  const [reviewModal, setReviewModal] = useState({
    isOpen: false,
    request: null,
    action: 'approve',
    adminNotes: '',
  });
  const [detailModal, setDetailModal] = useState({
    isOpen: false,
    request: null,
  });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isCancelling, setCancelling] = useState(false);

  const fetchRequests = useCallback(async () => {
    if (!canFetchRequests) {
      setRequests([]);
      setStats({ total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await getPasswordChangeRequests();
      const list = Array.isArray(res?.requests) ? res.requests : [];
      setRequests(list);
      if (res?.stats) {
        setStats({
          total: res.stats.total ?? list.length,
          pending: res.stats.pending ?? list.filter((r) => r.status === 'pending').length,
          approved: res.stats.approved ?? list.filter((r) => r.status === 'approved').length,
          rejected: res.stats.rejected ?? list.filter((r) => r.status === 'rejected').length,
          cancelled: res.stats.cancelled ?? list.filter((r) => r.status === 'cancelled').length,
        });
      } else {
        setStats({
          total: list.length,
          pending: list.filter((r) => r.status === 'pending').length,
          approved: list.filter((r) => r.status === 'approved').length,
          rejected: list.filter((r) => r.status === 'rejected').length,
          cancelled: list.filter((r) => r.status === 'cancelled').length,
        });
      }
    } catch (err) {
      notifyApiError(err, 'Failed to load password security records');
    } finally {
      setLoading(false);
    }
  }, [canFetchRequests]);

  useEffect(() => {
    if (!isPolicyReady) return;
    if (!canFetchRequests) {
      setRequests([]);
      setStats({ total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
      setLoading(false);
      return;
    }
    fetchRequests();
  }, [isPolicyReady, canFetchRequests, fetchRequests]);

  useEffect(() => {
    if (!isPolicyReady) return;
    if (requestedTab === 'two-factor' && hasProfileAccess) {
      setActiveTab('two-factor');
    } else if (requestedTab === 'account-security' && (canRequestReset || canChangeOwn)) {
      setActiveTab('account-security');
    }
  }, [isPolicyReady, requestedTab, hasProfileAccess, canRequestReset, canChangeOwn]);

  useEffect(() => {
    if (!isPolicyReady) return;
    const fallbackTab = canReview
      ? 'pending'
      : canDirectReset
        ? 'direct-reset'
        : canRequestReset || canChangeOwn
          ? 'account-security'
          : hasProfileAccess
            ? 'two-factor'
            : 'history';

    if (
      (activeTab === 'pending' && !canReview) ||
      (activeTab === 'direct-reset' && !canDirectReset) ||
      (activeTab === 'history' && !canFetchRequests) ||
      (activeTab === 'account-security' && !canRequestReset && !canChangeOwn) ||
      (activeTab === 'two-factor' && !hasProfileAccess)
    ) {
      setActiveTab(fallbackTab);
    }
  }, [isPolicyReady, activeTab, canReview, canDirectReset, canFetchRequests, canRequestReset, canChangeOwn, hasProfileAccess]);

  const handleTabSelect = useCallback(
    (tabId) => {
      setActiveTab(tabId);
      if (searchParams.has('tab')) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.set('tab', tabId);
        setSearchParams(nextParams, { replace: true });
      }
    },
    [searchParams, setSearchParams]
  );

  const handleTwoFactorSynced = useCallback(
    (patch) => {
      dispatch(updateUserProfile(patch));
    },
    [dispatch]
  );

  useEffect(() => {
    if (isSuperAdmin) {
      setPersonalMode('self-change');
    } else if (!canRequestReset && canChangeOwn) {
      setPersonalMode('self-change');
    } else if (canRequestReset && !canChangeOwn) {
      setPersonalMode('request');
    }
  }, [isSuperAdmin, canRequestReset, canChangeOwn]);

  useEffect(() => {
    if (!isPolicyReady || !canDirectReset || activeTab !== 'direct-reset' || directReset.targetUserId) {
      if (!canDirectReset) {
        setAccountResults([]);
      }
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setSearchingAccounts(true);
        const res = await searchResettableAccounts({
          search: accountSearchQuery.trim(),
          accountType: accountTypeFilter,
          limit: 12,
        });
        if (!cancelled) {
          setAccountResults(Array.isArray(res?.accounts) ? res.accounts : []);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('Resettable account lookup error:', err);
          setAccountResults([]);
        }
      } finally {
        if (!cancelled) setSearchingAccounts(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isPolicyReady, canDirectReset, activeTab, accountSearchQuery, accountTypeFilter, directReset.targetUserId]);

  const pendingRequests = useMemo(() => {
    let list = requests.filter((r) => r.status === 'pending');
    if (pendingRoleFilter === 'student') {
      list = list.filter((r) => normalizeRole(r.userRole) === 'student');
    } else if (pendingRoleFilter === 'staff') {
      list = list.filter((r) => normalizeRole(r.userRole) !== 'student');
    }
    if (pendingSearch.trim()) {
      const q = pendingSearch.trim().toLowerCase();
      list = list.filter((r) =>
        [
          r.userName,
          r.userEmail,
          r.userRole,
          r.admissionNumber,
          r.employeeId,
          r.className,
          r.department,
          r.notes,
        ].some((val) => String(val || '').toLowerCase().includes(q))
      );
    }
    return list;
  }, [requests, pendingRoleFilter, pendingSearch]);

  const ownPendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'pending' && (r.isOwnRequest || String(r.userId) === userId)),
    [requests, userId]
  );
  const ownPendingRequest = ownPendingRequests[0] || null;

  const filteredHistory = useMemo(() => {
    let result = [...requests];
    if (statusFilter !== 'all') {
      result = result.filter((r) => r.status === statusFilter);
    }
    if (roleFilter !== 'all') {
      if (roleFilter === 'staff') {
        result = result.filter((r) => normalizeRole(r.userRole) !== 'student');
      } else {
        result = result.filter((r) => normalizeRole(r.userRole) === roleFilter);
      }
    }
    if (typeFilter !== 'all') {
      result = result.filter((r) => (r.actionType || 'request') === typeFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((r) =>
        [
          r.userName,
          r.userEmail,
          r.userRole,
          r.admissionNumber,
          r.employeeId,
          r.className,
          r.sectionName,
          r.department,
          r.designation,
          r.notes,
          r.adminNotes,
          r.reviewedByName,
        ].some((val) => String(val || '').toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime();
      const dateB = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [requests, statusFilter, roleFilter, typeFilter, searchQuery, sortOrder]);

  const reqPwdStrength = useMemo(() => calculatePasswordStrength(reqNewPassword), [reqNewPassword]);
  const selfPwdStrength = useMemo(
    () => calculatePasswordStrength(selfForm.newPassword),
    [selfForm.newPassword]
  );

  const statusTabCounts = useMemo(
    () => ({
      all: stats.total,
      pending: stats.pending,
      approved: stats.approved,
      rejected: stats.rejected,
      cancelled: stats.cancelled,
    }),
    [stats]
  );

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!canRequestReset || submitLockRef.current) return;
    if (ownPendingRequest) {
      toast.info('You already have a pending password request. Only one active request is allowed at a time.');
      setActiveTab('history');
      return;
    }
    if (!reqNewPassword || reqNewPassword.trim().length < 6) {
      toast.error('Requested new password must be at least 6 characters long.');
      return;
    }
    if (reqNewPassword !== reqConfirmPassword) {
      toast.error('New password and confirmation password do not match.');
      return;
    }
    if (!reqNotes.trim()) {
      toast.error('Please write a brief reason for requesting this password change.');
      return;
    }

    try {
      submitLockRef.current = true;
      setSubmittingRequest(true);
      const res = await submitPasswordChangeRequest({
        newPassword: reqNewPassword,
        notes: reqNotes.trim(),
      });
      toast.success(res?.message || 'Password change request submitted.');
      setReqNewPassword('');
      setReqConfirmPassword('');
      setReqNotes('');
      await fetchRequests();
      setActiveTab('history');
    } catch (err) {
      notifyApiError(err, 'Failed to submit password change request');
    } finally {
      submitLockRef.current = false;
      setSubmittingRequest(false);
    }
  };

  const handleSelfPasswordChange = async (e) => {
    e.preventDefault();
    if (!canChangeOwn) return;
    if (!selfForm.currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (!selfForm.newPassword || selfForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.');
      return;
    }
    if (selfForm.newPassword !== selfForm.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    try {
      setChangingSelf(true);
      const res = await changeOwnPassword({
        currentPassword: selfForm.currentPassword,
        newPassword: selfForm.newPassword,
      });
      toast.success(res?.message || 'Your password has been updated.');
      setSelfForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      notifyApiError(err, 'Failed to update your password');
    } finally {
      setChangingSelf(false);
    }
  };

  const handleOpenReview = (request, action) => {
    const actorTitle = formatRoleLabel(userRole);
    setReviewModal({
      isOpen: true,
      request,
      action,
      adminNotes:
        action === 'approve'
          ? `Approved by ${actorTitle}`
          : `Rejected by ${actorTitle}`,
    });
  };

  const handleConfirmReview = async () => {
    if (!canReview || !reviewModal.request) return;
    const { request, action, adminNotes } = reviewModal;
    const id = request._id || request.id;
    setReviewingId(id);

    try {
      const res = await reviewPasswordChangeRequest(id, {
        action,
        adminNotes: adminNotes.trim(),
      });
      toast.success(
        res?.message || `Request ${action === 'approve' ? 'approved' : 'rejected'} successfully.`
      );
      setReviewModal({ isOpen: false, request: null, action: 'approve', adminNotes: '' });
      await fetchRequests();
    } catch (err) {
      notifyApiError(err, `Failed to ${action} request`);
    } finally {
      setReviewingId(null);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || !cancelTarget.canCancel) return;
    const id = cancelTarget._id || cancelTarget.id;
    try {
      setCancelling(true);
      const res = await cancelPasswordChangeRequest(id);
      toast.success(res?.message || 'Password change request cancelled.');
      setCancelTarget(null);
      await fetchRequests();
    } catch (err) {
      notifyApiError(err, 'Failed to cancel request');
    } finally {
      setCancelling(false);
    }
  };

  const handleSelectAccountForReset = (acc) => {
    const code = acc.admissionNumber || acc.employeeId || acc.username || '';
    const subline =
      acc.targetModel === 'Student'
        ? [acc.className, acc.sectionName ? `(${acc.sectionName})` : ''].filter(Boolean).join(' ')
        : [acc.designation, acc.department].filter(Boolean).join(' · ');

    setDirectReset({
      targetUserId: acc.id,
      targetModel: acc.targetModel,
      targetName: acc.name,
      targetEmail: acc.email,
      targetRole: acc.role,
      targetCode: code,
      targetSubline: subline,
      newPassword: '',
      forcePasswordChange: false,
      adminNotes: `Direct password reset by ${formatRoleLabel(userRole)} for ${acc.name}`,
    });
    setAccountSearchQuery('');
  };

  const handleGenerateDirectPassword = () => {
    const generated = generateStrongPassword();
    setDirectReset((prev) => ({ ...prev, newPassword: generated }));
    setShowPwd((prev) => ({ ...prev, direct: true }));
  };

  const handleSubmitDirectReset = async (e) => {
    e.preventDefault();
    if (!canDirectReset) return;
    if (!directReset.targetUserId) {
      toast.error('Please select a user or student account.');
      return;
    }
    if (!directReset.newPassword || directReset.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.');
      return;
    }

    try {
      setDirectSubmitting(true);
      const res = await directPasswordReset({
        targetUserId: directReset.targetUserId,
        targetModel: directReset.targetModel,
        newPassword: directReset.newPassword,
        adminNotes: directReset.adminNotes.trim(),
        forcePasswordChange: directReset.forcePasswordChange,
      });
      toast.success(res?.message || 'Password directly updated and recorded.');
      setDirectReset({
        targetUserId: '',
        targetModel: '',
        targetName: '',
        targetEmail: '',
        targetRole: '',
        targetCode: '',
        targetSubline: '',
        newPassword: '',
        forcePasswordChange: false,
        adminNotes: `Direct Administrative Reset by ${formatRoleLabel(userRole)}`,
      });
      await fetchRequests();
      setActiveTab('history');
    } catch (err) {
      notifyApiError(err, 'Failed to reset user password');
    } finally {
      setDirectSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (!filteredHistory.length) {
      toast.info('No records available to export.');
      return;
    }

    const headers = [
      'Request ID',
      'Name',
      'Email',
      'Role',
      'ID / Code',
      'Class / Dept',
      'Type',
      'Status',
      'Requested At',
      'Request Notes',
      'Reviewed By',
      'Reviewed At',
      'Admin Remarks',
    ];

    const rows = filteredHistory.map((r) => [
      escapeCsvCell(r._id || r.id || ''),
      escapeCsvCell(r.userName || ''),
      escapeCsvCell(r.userEmail || ''),
      escapeCsvCell(formatRoleLabel(r.userRole)),
      escapeCsvCell(r.admissionNumber || r.employeeId || ''),
      escapeCsvCell(
        r.className
          ? `${r.className}${r.sectionName ? ` (${r.sectionName})` : ''}`
          : [r.designation, r.department].filter(Boolean).join(' / ')
      ),
      escapeCsvCell(r.actionType === 'direct_admin_reset' ? 'Direct Reset' : 'User Request'),
      escapeCsvCell(r.status || ''),
      escapeCsvCell(formatTimestamp(r.createdAt)),
      escapeCsvCell(r.notes || ''),
      escapeCsvCell(r.reviewedByName || ''),
      escapeCsvCell(formatTimestamp(r.reviewedAt)),
      escapeCsvCell(r.adminNotes || ''),
    ]);

    const csvString = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Password_Security_Log_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Security history exported as CSV.');
  };

  const authority = getAuthorityInfo(userRole, { canReview, canDirectReset });
  const actionablePendingCount = pendingRequests.filter(
    (r) => r.canApproveOrReject || (canReview && !r.isOwnRequest)
  ).length;

  const canShowPersonalTab = canRequestReset || canChangeOwn;
  const canShowAnyFeature = Boolean(hasProfileAccess || canFetchRequests || canChangeOwn);

  const kpiCards = [
    {
      label: 'Total Requests',
      value: stats.total,
      caption: stats.cancelled > 0 ? `${stats.cancelled} cancelled` : 'All tracked records',
      Icon: FileText,
      iconClass: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
    },
    {
      label: 'Pending Review',
      value: stats.pending,
      caption: 'Awaiting decision',
      Icon: Clock,
      iconClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
    },
    {
      label: 'Approved',
      value: stats.approved,
      caption: 'Applied to accounts',
      Icon: CheckCircle2,
      iconClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    },
    {
      label: 'Rejected',
      value: stats.rejected,
      caption: 'Declined requests',
      Icon: XCircle,
      iconClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
    },
  ];

  const tabs = [
    canReview && {
      id: 'pending',
      label: 'Pending Approvals',
      Icon: Clock,
      badge: actionablePendingCount > 0 ? actionablePendingCount : null,
      badgeUrgent: true,
    },
    canFetchRequests && {
      id: 'history',
      label: hasAdminView ? 'Institutional History & Audit Log' : 'My Request History',
      Icon: History,
      badge: requests.length,
    },
    canDirectReset && {
      id: 'direct-reset',
      label: 'Direct Password Reset',
      Icon: Shield,
    },
    canShowPersonalTab && {
      id: 'account-security',
      label: isSuperAdmin
        ? 'Change My Password'
        : isStudent && !canChangeOwn
          ? 'Submit Password Request'
          : 'My Password & Request',
      Icon: isSuperAdmin ? KeyRound : Send,
    },
    hasProfileAccess && {
      id: 'two-factor',
      label: 'Two-Factor Auth (2FA)',
      Icon: ShieldCheck,
      badge: user?.twoFactorEnabled ? 'ON' : null,
    },
  ].filter(Boolean);

  if (!isPolicyReady) {
    return (
      <div className="py-4">
        <ListFeedSkeleton rows={3} label="Verifying role security permissions..." />
      </div>
    );
  }

  if (!hasProfileAccess || !canShowAnyFeature) {
    return (
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-8 text-center space-y-2 shadow-xs">
        <Shield size={28} className="mx-auto text-orange-500 opacity-80" />
        <h3 className="text-sm font-bold text-[var(--text-primary)]">
          Password Security Access Restricted
        </h3>
        <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
          Your current role does not have permission to view or manage password security actions. Contact your School Administrator if you need access.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 flex items-center justify-center shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Password &amp; Security Management
              </h2>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border-color)]">
                {authority.badge}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {authority.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch md:self-auto justify-end shrink-0">
          {canFetchRequests && (
            <button
              type="button"
              onClick={fetchRequests}
              disabled={isLoading}
              className="h-8 px-3 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] hover:border-orange-500/40 text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin text-orange-500' : ''} />
              <span>Refresh</span>
            </button>
          )}
          {hasAdminView && (
            <button
              type="button"
              onClick={handleExportCSV}
              className="h-8 px-3.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      {canFetchRequests && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {kpiCards.map(({ label, value, caption, Icon, iconClass }) => (
            <div
              key={label}
              className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-3.5 flex items-center justify-between gap-3 shadow-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">
                  {label}
                </p>
                <div className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
                  {isLoading && !requests.length ? <Skeleton className="h-6 w-10 mt-0.5" accent /> : value}
                </div>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">{caption}</p>
              </div>
              <div
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${iconClass}`}
              >
                <Icon size={17} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Segmented Underline Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--border-color)] overflow-x-auto no-scrollbar">
        {tabs.map(({ id, label, Icon, badge, badgeUrgent }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleTabSelect(id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-orange-500 text-orange-600 dark:text-orange-400'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-color)]'
              }`}
            >
              <Icon size={15} />
              <span>{label}</span>
              {badge !== undefined && badge !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
                    badgeUrgent
                      ? 'bg-rose-500 text-white'
                      : isActive
                        ? 'bg-orange-500/15 text-orange-600 dark:text-orange-300'
                        : 'bg-[var(--surface-2)] text-[var(--text-secondary)]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Views */}
      {canReview && activeTab === 'pending' && (
        <PendingRequestsTable
          requests={pendingRequests}
          isLoading={isLoading}
          search={pendingSearch}
          onSearchChange={setPendingSearch}
          roleFilter={pendingRoleFilter}
          onRoleFilterChange={setPendingRoleFilter}
          reviewingId={reviewingId}
          onOpenReview={handleOpenReview}
          onCancelRequest={setCancelTarget}
          onOpenDetail={(req) => setDetailModal({ isOpen: true, request: req })}
        />
      )}

      {canFetchRequests && activeTab === 'history' && (
        <RequestHistoryTable
          requests={filteredHistory}
          hasAdminView={hasAdminView}
          user={user}
          userRole={userRole}
          isLoading={isLoading}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          statusTabCounts={statusTabCounts}
          sortOrder={sortOrder}
          onToggleSort={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
          onResetFilters={() => {
            setSearchQuery('');
            setStatusFilter('all');
            setRoleFilter('all');
            setTypeFilter('all');
          }}
          onOpenReview={handleOpenReview}
          onCancelRequest={setCancelTarget}
          onOpenDetail={(req) => setDetailModal({ isOpen: true, request: req })}
        />
      )}

      {canDirectReset && activeTab === 'direct-reset' && (
        <DirectResetPanel
          accountTypeFilter={accountTypeFilter}
          onAccountTypeChange={setAccountTypeFilter}
          accountSearchQuery={accountSearchQuery}
          onAccountSearchChange={setAccountSearchQuery}
          accountResults={accountResults}
          isSearchingAccounts={isSearchingAccounts}
          directReset={directReset}
          onSelectAccount={handleSelectAccountForReset}
          onClearTarget={() =>
            setDirectReset((prev) => ({
              ...prev,
              targetUserId: '',
              targetModel: '',
              targetName: '',
              targetEmail: '',
              targetRole: '',
              targetCode: '',
              targetSubline: '',
            }))
          }
          onChangeField={(field, val) => setDirectReset((prev) => ({ ...prev, [field]: val }))}
          onGeneratePassword={handleGenerateDirectPassword}
          showDirectPwd={showPwd.direct}
          onToggleShowDirectPwd={() => setShowPwd((prev) => ({ ...prev, direct: !prev.direct }))}
          isSubmitting={isDirectSubmitting}
          onSubmit={handleSubmitDirectReset}
        />
      )}

      {canShowPersonalTab && activeTab === 'account-security' && (
        <AccountSecurityPanel
          user={user}
          userRole={userRole}
          isSuperAdmin={isSuperAdmin}
          canChangeOwn={canChangeOwn}
          canRequestReset={canRequestReset}
          personalMode={personalMode}
          onPersonalModeChange={setPersonalMode}
          ownPendingRequest={ownPendingRequest}
          ownPendingCount={ownPendingRequests.length}
          onViewHistory={() => setActiveTab('history')}
          onCancelPending={setCancelTarget}
          reqNewPassword={reqNewPassword}
          onReqNewPasswordChange={setReqNewPassword}
          reqConfirmPassword={reqConfirmPassword}
          onReqConfirmPasswordChange={setReqConfirmPassword}
          reqNotes={reqNotes}
          onReqNotesChange={setReqNotes}
          reqPwdStrength={reqPwdStrength}
          isSubmittingRequest={isSubmittingRequest}
          onSubmitRequest={handleSubmitRequest}
          selfForm={selfForm}
          onSelfFormChange={(field, val) => setSelfForm((prev) => ({ ...prev, [field]: val }))}
          selfPwdStrength={selfPwdStrength}
          isChangingSelf={isChangingSelf}
          onSubmitSelfChange={handleSelfPasswordChange}
          showPwd={showPwd}
          onTogglePwd={(field) => setShowPwd((prev) => ({ ...prev, [field]: !prev[field] }))}
          twoFactorEnabled={Boolean(user?.twoFactorEnabled)}
          onOpenTwoFactor={() => handleTabSelect('two-factor')}
        />
      )}

      {hasProfileAccess && activeTab === 'two-factor' && (
        <TwoFactorSettingsPanel onTwoFactorSynced={handleTwoFactorSynced} />
      )}

      <ReviewRequestModal
        reviewModal={reviewModal}
        reviewingId={reviewingId}
        onClose={() => setReviewModal({ isOpen: false, request: null, action: 'approve', adminNotes: '' })}
        onChangeNotes={(val) => setReviewModal((prev) => ({ ...prev, adminNotes: val }))}
        onConfirm={handleConfirmReview}
      />

      <AuditTrailModal
        detailModal={detailModal}
        onClose={() => setDetailModal({ isOpen: false, request: null })}
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={isCancelling}
        danger
        title="Cancel Password Request?"
        message="This withdraws your pending password change request so it will no longer be queued for review."
        confirmText="Yes, Cancel Request"
      />
    </div>
  );
}
