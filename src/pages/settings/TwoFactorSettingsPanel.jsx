import PropTypes from 'prop-types';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import OtpCodeInput from '../../components/ui/OtpCodeInput.jsx';
import {
  disableTwoFactorAuth,
  enableTwoFactorAuth,
  getTwoFactorStatus,
  regenerateTwoFactorBackupCodes,
  sendSuperAdminEmailChangeOtp,
  sendTwoFactorSettingsOtp,
  updateSchoolTwoFactorPolicy,
  verifySuperAdminEmailChangeOtp,
} from '../../services/passwordRequestService.js';

function formatCountdown(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getApiErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

export default function TwoFactorSettingsPanel({ onTwoFactorSynced }) {
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Enable OTP challenge state
  const [enableChallenge, setEnableChallenge] = useState(null);
  const [enableOtp, setEnableOtp] = useState('');
  const [isSendingEnableOtp, setIsSendingEnableOtp] = useState(false);
  const [isVerifyingEnable, setIsVerifyingEnable] = useState(false);
  const [enableError, setEnableError] = useState('');

  // Disable flow state
  const [isDisableOpen, setIsDisableOpen] = useState(false);
  const [disableMethod, setDisableMethod] = useState('password'); // 'password' | 'otp'
  const [currentPassword, setCurrentPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [disableChallenge, setDisableChallenge] = useState(null);
  const [disableOtp, setDisableOtp] = useState('');
  const [isSendingDisableOtp, setIsSendingDisableOtp] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);
  const [disableError, setDisableError] = useState('');

  // School-wide policy state
  const [pendingPolicyConfirm, setPendingPolicyConfirm] = useState(null); // boolean | null
  const [isUpdatingPolicy, setIsUpdatingPolicy] = useState(false);
  const [policyWarningCount, setPolicyWarningCount] = useState(null);

  // Backup recovery codes state
  const [generatedBackupCodes, setGeneratedBackupCodes] = useState([]);
  const [hasCopiedBackupCodes, setHasCopiedBackupCodes] = useState(false);
  const [isRegenOpen, setIsRegenOpen] = useState(false);
  const [regenPassword, setRegenPassword] = useState('');
  const [showRegenPwd, setShowRegenPwd] = useState(false);
  const [isRegeneratingCodes, setIsRegeneratingCodes] = useState(false);
  const [regenError, setRegenError] = useState('');

  // Super Admin lost-email / recovery email change state
  const [isEmailChangeOpen, setIsEmailChangeOpen] = useState(false);
  const [newRecoveryEmail, setNewRecoveryEmail] = useState('');
  const [emailChangePassword, setEmailChangePassword] = useState('');
  const [showEmailChangePwd, setShowEmailChangePwd] = useState(false);
  const [shouldSyncSchoolContact, setShouldSyncSchoolContact] = useState(true);
  const [emailChangeChallenge, setEmailChangeChallenge] = useState(null);
  const [emailChangeOtp, setEmailChangeOtp] = useState('');
  const [isSendingEmailChangeOtp, setIsSendingEmailChangeOtp] = useState(false);
  const [isVerifyingEmailChange, setIsVerifyingEmailChange] = useState(false);
  const [emailChangeError, setEmailChangeError] = useState('');
  const [emailChangeSecondsLeft, setEmailChangeSecondsLeft] = useState(0);
  const [emailChangeResendLeft, setEmailChangeResendLeft] = useState(0);

  // Shared OTP countdown timers (seconds)
  const [expirySecondsLeft, setExpirySecondsLeft] = useState(0);
  const [resendSecondsLeft, setResendSecondsLeft] = useState(0);

  const onTwoFactorSyncedRef = useRef(onTwoFactorSynced);
  onTwoFactorSyncedRef.current = onTwoFactorSynced;

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await getTwoFactorStatus();
      const twoFactor = data?.twoFactor || null;
      setStatus(twoFactor);
      if (twoFactor && typeof onTwoFactorSyncedRef.current === 'function') {
        onTwoFactorSyncedRef.current({
          twoFactorEnabled: Boolean(twoFactor.personalEnabled),
          isEmailVerified: Boolean(twoFactor.isEmailVerified),
        });
      }
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Failed to load two-factor authentication settings.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    if (
      expirySecondsLeft <= 0 &&
      resendSecondsLeft <= 0 &&
      emailChangeSecondsLeft <= 0 &&
      emailChangeResendLeft <= 0
    ) {
      return undefined;
    }
    const timer = setInterval(() => {
      setExpirySecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setResendSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setEmailChangeSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setEmailChangeResendLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [expirySecondsLeft, resendSecondsLeft, emailChangeSecondsLeft, emailChangeResendLeft]);

  const resetEnableFlow = () => {
    setEnableChallenge(null);
    setEnableOtp('');
    setEnableError('');
    setExpirySecondsLeft(0);
    setResendSecondsLeft(0);
  };

  const resetDisableFlow = () => {
    setIsDisableOpen(false);
    setDisableMethod('password');
    setCurrentPassword('');
    setShowCurrentPassword(false);
    setDisableChallenge(null);
    setDisableOtp('');
    setDisableError('');
    setExpirySecondsLeft(0);
    setResendSecondsLeft(0);
  };

  const handleSendEnableOtp = async () => {
    setEnableError('');
    setIsSendingEnableOtp(true);
    try {
      const data = await sendTwoFactorSettingsOtp({ action: 'enable' });
      setEnableChallenge({
        challengeToken: data.challengeToken,
        maskedEmail: data.maskedEmail || status?.maskedEmail || '',
      });
      setEnableOtp('');
      setExpirySecondsLeft(Number(data.expiresInSeconds) || 600);
      setResendSecondsLeft(Number(data.resendAfterSeconds) || 60);
      toast.success(data.message || 'Verification code sent to your email.');
    } catch (error) {
      const retry = Number(error?.response?.data?.retryAfterSeconds) || 0;
      if (retry > 0) setResendSecondsLeft(retry);
      setEnableError(getApiErrorMessage(error, 'Could not send verification code.'));
    } finally {
      setIsSendingEnableOtp(false);
    }
  };

  const handleVerifyEnable = async (e) => {
    e?.preventDefault?.();
    if (!enableChallenge?.challengeToken) return;
    if (enableOtp.trim().length !== 6) {
      setEnableError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setEnableError('');
    setIsVerifyingEnable(true);
    try {
      const data = await enableTwoFactorAuth({
        challengeToken: enableChallenge.challengeToken,
        otp: enableOtp.trim(),
      });
      resetEnableFlow();
      const freshCodes = Array.isArray(data?.backupCodes) ? data.backupCodes : [];
      setGeneratedBackupCodes(freshCodes);
      setHasCopiedBackupCodes(false);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              personalEnabled: true,
              effectiveEnabled: true,
              isEmailVerified: Boolean(data?.isEmailVerified ?? true),
              remainingBackupCodesCount:
                Number(data?.remainingBackupCodesCount) || freshCodes.length,
            }
          : prev
      );
      if (typeof onTwoFactorSynced === 'function') {
        onTwoFactorSynced({
          twoFactorEnabled: true,
          isEmailVerified: Boolean(data?.isEmailVerified ?? true),
        });
      }
      toast.success(data?.message || 'Two-factor authentication is now enabled.');
    } catch (error) {
      const payload = error?.response?.data;
      if (payload?.challengeExpired) {
        setEnableChallenge(null);
        setEnableOtp('');
      }
      setEnableError(getApiErrorMessage(error, 'Invalid or expired verification code.'));
    } finally {
      setIsVerifyingEnable(false);
    }
  };

  const handleSendDisableOtp = async () => {
    setDisableError('');
    setIsSendingDisableOtp(true);
    try {
      const data = await sendTwoFactorSettingsOtp({ action: 'disable' });
      setDisableChallenge({
        challengeToken: data.challengeToken,
        maskedEmail: data.maskedEmail || status?.maskedEmail || '',
      });
      setDisableOtp('');
      setExpirySecondsLeft(Number(data.expiresInSeconds) || 600);
      setResendSecondsLeft(Number(data.resendAfterSeconds) || 60);
      toast.success(data.message || 'Verification code sent to your email.');
    } catch (error) {
      const retry = Number(error?.response?.data?.retryAfterSeconds) || 0;
      if (retry > 0) setResendSecondsLeft(retry);
      setDisableError(getApiErrorMessage(error, 'Could not send verification code.'));
    } finally {
      setIsSendingDisableOtp(false);
    }
  };

  const handleDisableSubmit = async (e) => {
    e?.preventDefault?.();
    setDisableError('');

    const payload =
      disableMethod === 'otp'
        ? {
            challengeToken: disableChallenge?.challengeToken,
            otp: disableOtp.trim(),
          }
        : { currentPassword };

    if (disableMethod === 'password' && !currentPassword) {
      setDisableError('Enter your current password to disable 2FA.');
      return;
    }
    if (disableMethod === 'otp' && (!disableChallenge?.challengeToken || disableOtp.trim().length !== 6)) {
      setDisableError('Request and enter the 6-digit email verification code.');
      return;
    }

    setIsDisabling(true);
    try {
      const data = await disableTwoFactorAuth(payload);
      const schoolStillEnabled = Boolean(data?.schoolPolicyEnabled);
      resetDisableFlow();
      setGeneratedBackupCodes([]);
      setIsRegenOpen(false);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              personalEnabled: false,
              schoolPolicyEnabled: schoolStillEnabled,
              effectiveEnabled: schoolStillEnabled,
              remainingBackupCodesCount: 0,
            }
          : prev
      );
      if (typeof onTwoFactorSynced === 'function') {
        onTwoFactorSynced({ twoFactorEnabled: false });
      }
      toast.success(data?.message || 'Personal two-factor authentication disabled.');
    } catch (error) {
      const resp = error?.response?.data;
      if (resp?.challengeExpired) {
        setDisableChallenge(null);
        setDisableOtp('');
      }
      setDisableError(getApiErrorMessage(error, 'Verification failed. Could not disable 2FA.'));
    } finally {
      setIsDisabling(false);
    }
  };

  const handleConfirmSchoolPolicy = async (nextEnabled) => {
    setIsUpdatingPolicy(true);
    try {
      const data = await updateSchoolTwoFactorPolicy({ enableTwoFactor: nextEnabled });
      const enabled = Boolean(data?.schoolPolicyEnabled);
      const missingCount = Number(data?.accountsWithoutEmailCount) || 0;
      setPolicyWarningCount(enabled ? missingCount : null);
      setPendingPolicyConfirm(null);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              schoolPolicyEnabled: enabled,
              effectiveEnabled: Boolean(prev.personalEnabled || enabled),
            }
          : prev
      );
      toast.success(data?.message || 'School-wide two-factor policy updated.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to update school-wide two-factor policy.'));
    } finally {
      setIsUpdatingPolicy(false);
    }
  };

  const handleCopyBackupCodes = async () => {
    if (!generatedBackupCodes.length) return;
    try {
      await navigator.clipboard?.writeText(generatedBackupCodes.join('\n'));
      setHasCopiedBackupCodes(true);
      toast.success('Backup recovery codes copied to clipboard.');
      setTimeout(() => setHasCopiedBackupCodes(false), 2500);
    } catch {
      toast.info('Select and copy the backup recovery codes manually.');
    }
  };

  const handleDownloadBackupCodes = () => {
    if (!generatedBackupCodes.length) return;
    const textContent = [
      'RGES Two-Factor Authentication Backup Recovery Codes',
      `Account Email: ${status?.email || 'Super Admin'}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Each code can be used ONCE if you lose access to your email inbox:',
      ...generatedBackupCodes.map((code, idx) => `${idx + 1}. ${code}`),
    ].join('\n');
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rges-2fa-backup-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleRegenerateBackupCodes = async (e) => {
    e?.preventDefault?.();
    if (!regenPassword) {
      setRegenError('Enter your current password to regenerate backup codes.');
      return;
    }
    setRegenError('');
    setIsRegeneratingCodes(true);
    try {
      const data = await regenerateTwoFactorBackupCodes({ currentPassword: regenPassword });
      const freshCodes = Array.isArray(data?.backupCodes) ? data.backupCodes : [];
      setGeneratedBackupCodes(freshCodes);
      setHasCopiedBackupCodes(false);
      setRegenPassword('');
      setShowRegenPwd(false);
      setIsRegenOpen(false);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              remainingBackupCodesCount: Number(data?.remainingBackupCodesCount) || freshCodes.length,
            }
          : prev
      );
      toast.success(data?.message || 'Backup recovery codes regenerated.');
    } catch (error) {
      setRegenError(getApiErrorMessage(error, 'Could not regenerate backup recovery codes.'));
    } finally {
      setIsRegeneratingCodes(false);
    }
  };

  const resetEmailChangeFlow = () => {
    setIsEmailChangeOpen(false);
    setNewRecoveryEmail('');
    setEmailChangePassword('');
    setShowEmailChangePwd(false);
    setEmailChangeChallenge(null);
    setEmailChangeOtp('');
    setEmailChangeError('');
    setEmailChangeSecondsLeft(0);
    setEmailChangeResendLeft(0);
  };

  const handleSendEmailChangeOtp = async (e) => {
    e?.preventDefault?.();
    const cleanEmail = newRecoveryEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setEmailChangeError('Enter a valid new email address.');
      return;
    }
    if (!emailChangePassword) {
      setEmailChangeError('Enter your current password to authorize this email change.');
      return;
    }

    setEmailChangeError('');
    setIsSendingEmailChangeOtp(true);
    try {
      const data = await sendSuperAdminEmailChangeOtp({
        currentPassword: emailChangePassword,
        newEmail: cleanEmail,
      });
      setEmailChangeChallenge({
        challengeToken: data.challengeToken,
        maskedNewEmail: data.maskedNewEmail || cleanEmail,
      });
      setEmailChangeOtp('');
      setEmailChangeSecondsLeft(Number(data.expiresInSeconds) || 600);
      setEmailChangeResendLeft(Number(data.resendAfterSeconds) || 60);
      toast.success(data.message || 'Verification OTP sent to your new email address.');
    } catch (error) {
      const retry = Number(error?.response?.data?.retryAfterSeconds) || 0;
      if (retry > 0) setEmailChangeResendLeft(retry);
      setEmailChangeError(getApiErrorMessage(error, 'Could not send OTP to the new email address.'));
    } finally {
      setIsSendingEmailChangeOtp(false);
    }
  };

  const handleVerifyEmailChangeOtp = async (e) => {
    e?.preventDefault?.();
    if (!emailChangeChallenge?.challengeToken || emailChangeOtp.trim().length !== 6) {
      setEmailChangeError('Enter the 6-digit verification code sent to your new email.');
      return;
    }

    setEmailChangeError('');
    setIsVerifyingEmailChange(true);
    try {
      const data = await verifySuperAdminEmailChangeOtp({
        challengeToken: emailChangeChallenge.challengeToken,
        otp: emailChangeOtp.trim(),
        syncSchoolContactEmail: shouldSyncSchoolContact,
      });
      const updatedEmail = data?.email || newRecoveryEmail.trim().toLowerCase();
      resetEmailChangeFlow();
      setEnableChallenge(null);
      setDisableChallenge(null);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              email: updatedEmail,
              maskedEmail: updatedEmail,
              hasValidEmail: true,
              isEmailVerified: true,
            }
          : prev
      );
      if (typeof onTwoFactorSynced === 'function') {
        onTwoFactorSynced({
          email: updatedEmail,
          ...(data?.username ? { username: data.username } : {}),
          isEmailVerified: true,
        });
      }
      toast.success(data?.message || 'Super Admin email updated successfully.');
    } catch (error) {
      const resp = error?.response?.data;
      if (resp?.challengeExpired) {
        setEmailChangeChallenge(null);
        setEmailChangeOtp('');
      }
      setEmailChangeError(getApiErrorMessage(error, 'Invalid or expired verification code.'));
    } finally {
      setIsVerifyingEmailChange(false);
    }
  };

  const statusSummary = useMemo(() => {
    if (!status) {
      return {
        label: 'Checking',
        toneClass:
          'border-[var(--border-color)] bg-[var(--surface-2)] text-[var(--text-secondary)]',
        description: '',
      };
    }
    if (status.personalEnabled) {
      return {
        label: 'Active (Personal + Email OTP)',
        toneClass:
          'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        description:
          'Every sign-in requires your password followed by a one-time 6-digit code sent to your email.',
      };
    }
    if (status.schoolPolicyEnabled) {
      return {
        label: 'Enforced by School Policy',
        toneClass:
          'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
        description:
          'Your administrator requires Email OTP verification on every login across this school.',
      };
    }
    return {
      label: 'Disabled',
      toneClass:
        'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      description:
        'Add an extra layer of account security by requiring an email verification code at login.',
    };
  }, [status]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-5 space-y-4">
          <div className="h-5 w-48 rounded bg-[var(--surface-2)] animate-pulse" />
          <div className="h-20 rounded-xl bg-[var(--surface-2)] animate-pulse" />
          <div className="h-11 w-52 rounded-xl bg-[var(--surface-2)] animate-pulse" />
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-5 space-y-3">
          <div className="h-5 w-40 rounded bg-[var(--surface-2)] animate-pulse" />
          <div className="h-28 rounded-xl bg-[var(--surface-2)] animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !status) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-[var(--surface-1)] p-6 text-center space-y-3">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
          <ShieldAlert size={20} />
        </div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {loadError || 'Unable to load two-factor settings right now.'}
        </p>
        <button
          type="button"
          onClick={loadStatus}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 cursor-pointer"
        >
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  const canStartOtp = Boolean(status.hasValidEmail && status.emailConfigured);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Main Interactive Column */}
      <div className="lg:col-span-7 space-y-5 min-w-0">
        {/* Personal Email 2FA Card */}
        <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-color)]">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  status.effectiveEnabled
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                }`}
              >
                <ShieldCheck size={19} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Personal Email Two-Factor Auth (2FA)
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Receive a 6-digit verification code on your email each time you sign in.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex self-start sm:self-center shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusSummary.toneClass}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status.effectiveEnabled ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {statusSummary.label}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {statusSummary.description}
          </p>

          {/* Registered Delivery Email Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3.5">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <Mail size={16} className="text-primary shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  OTP Delivery Email
                </p>
                {status.hasValidEmail ? (
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] break-all">
                    {status.email || status.maskedEmail}
                  </p>
                ) : (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    No valid email configured on this account
                  </p>
                )}
              </div>
            </div>

            {status.hasValidEmail ? (
              <span
                className={`inline-flex self-start sm:self-center shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                  status.isEmailVerified
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'bg-sky-500/10 text-sky-700 dark:text-sky-300'
                }`}
              >
                <CheckCircle2 size={12} />
                {status.isEmailVerified ? 'Verified' : 'Will verify on OTP'}
              </span>
            ) : (
              <Link
                to="/settings/profile"
                className="inline-flex self-start sm:self-center shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors"
              >
                Add Email in Profile
              </Link>
            )}
          </div>

          {!status.emailConfigured && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>
                Email delivery is not configured on this server right now, so Email OTP challenges cannot be dispatched.
              </span>
            </div>
          )}

          {/* Action Flow: Enable Personal 2FA */}
          {!status.personalEnabled && (
            <div className="space-y-3 pt-1">
              {!enableChallenge ? (
                <button
                  type="button"
                  onClick={handleSendEnableOtp}
                  disabled={!canStartOtp || isSendingEnableOtp}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
                >
                  <ShieldCheck size={16} />
                  {isSendingEnableOtp ? 'Sending OTP...' : 'Enable Email 2FA (Send OTP)'}
                </button>
              ) : (
                <form
                  onSubmit={handleVerifyEnable}
                  className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                        Enter 6-Digit Email Verification Code
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Sent to <span className="font-semibold">{enableChallenge.maskedEmail}</span>
                      </p>
                    </div>
                    {expirySecondsLeft > 0 && (
                      <span className="inline-flex self-start sm:self-center rounded-lg bg-[var(--surface-1)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] tabular-nums">
                        Expires {formatCountdown(expirySecondsLeft)}
                      </span>
                    )}
                  </div>

                  <OtpCodeInput
                    value={enableOtp}
                    onChange={(next) => {
                      setEnableOtp(next);
                      if (enableError) setEnableError('');
                    }}
                    disabled={isVerifyingEnable}
                    autoFocus
                    variant="surface"
                    hasError={Boolean(enableError)}
                    idPrefix="enable-2fa-otp"
                  />

                  {enableError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {enableError}
                    </p>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSendEnableOtp}
                        disabled={resendSecondsLeft > 0 || isSendingEnableOtp || isVerifyingEnable}
                        className="text-xs font-bold text-primary hover:underline disabled:text-[var(--text-muted)] disabled:no-underline disabled:cursor-not-allowed cursor-pointer"
                      >
                        {resendSecondsLeft > 0
                          ? `Resend in ${resendSecondsLeft}s`
                          : isSendingEnableOtp
                            ? 'Resending...'
                            : 'Resend Code'}
                      </button>
                      <button
                        type="button"
                        onClick={resetEnableFlow}
                        disabled={isVerifyingEnable}
                        className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isVerifyingEnable || enableOtp.trim().length !== 6}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      <CheckCircle2 size={15} />
                      {isVerifyingEnable ? 'Verifying...' : 'Verify & Enable 2FA'}
                    </button>
                  </div>
                </form>
              )}

              {enableError && !enableChallenge && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{enableError}</p>
              )}
            </div>
          )}

          {/* Newly Generated Single-Use Backup Recovery Codes */}
          {generatedBackupCodes.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Save Your One-Time Backup Recovery Codes
                  </h4>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Use any code below to sign in if you ever lose access to your email inbox. These codes will only be shown once.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyBackupCodes}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text-primary)] hover:border-primary/40 cursor-pointer"
                  >
                    {hasCopiedBackupCodes ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    <span>{hasCopiedBackupCodes ? 'Copied' : 'Copy All'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBackupCodes}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95 cursor-pointer"
                  >
                    <Download size={12} />
                    <span>Download .txt</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {generatedBackupCodes.map((code) => (
                  <div
                    key={code}
                    className="rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1.5 text-center font-mono text-xs font-bold tracking-wider text-[var(--text-primary)] select-all"
                  >
                    {code}
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setGeneratedBackupCodes([])}
                  className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  I have saved these codes
                </button>
              </div>
            </div>
          )}

          {/* Manage Backup Recovery Codes */}
          {status.effectiveEnabled && (
            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[var(--text-primary)]">
                    Backup Recovery Codes ({status.remainingBackupCodesCount || 0} remaining)
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Sign in securely even if you lose access to your registered email.
                  </p>
                </div>
                {!isRegenOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegenOpen(true);
                      setRegenError('');
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-primary/40 cursor-pointer"
                  >
                    <RefreshCw size={13} />
                    <span>Regenerate Codes</span>
                  </button>
                )}
              </div>

              {isRegenOpen && (
                <form onSubmit={handleRegenerateBackupCodes} className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="regen-backup-password"
                      className="block text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Confirm Current Password
                    </label>
                    <div className="relative">
                      <input
                        id="regen-backup-password"
                        type={showRegenPwd ? 'text' : 'password'}
                        value={regenPassword}
                        onChange={(e) => {
                          setRegenPassword(e.target.value);
                          if (regenError) setRegenError('');
                        }}
                        autoComplete="current-password"
                        placeholder="Enter your password to invalidate old codes and generate 8 new ones"
                        className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2 pr-10 text-base sm:text-sm text-[var(--text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegenPwd((prev) => !prev)}
                        aria-label={showRegenPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
                      >
                        {showRegenPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  {regenError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{regenError}</p>
                  )}
                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegenOpen(false);
                        setRegenPassword('');
                        setRegenError('');
                      }}
                      className="w-full sm:w-auto rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isRegeneratingCodes || !regenPassword}
                      className="w-full sm:w-auto rounded-lg bg-primary px-3.5 py-1.5 text-xs font-bold text-white hover:opacity-95 disabled:opacity-50 cursor-pointer"
                    >
                      {isRegeneratingCodes ? 'Generating...' : 'Generate 8 Backup Codes'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Action Flow: Disable Personal 2FA */}
          {status.personalEnabled && (
            <div className="space-y-3 pt-1">
              {!isDisableOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsDisableOpen(true);
                    setDisableError('');
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs sm:text-sm font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 cursor-pointer transition"
                >
                  <ShieldOff size={15} />
                  Disable Personal 2FA
                </button>
              ) : (
                <form
                  onSubmit={handleDisableSubmit}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                        Confirm Identity to Disable Personal 2FA
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Verify using your current password or a one-time code sent to your email.
                      </p>
                    </div>
                  </div>

                  {/* Verification method switcher */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDisableMethod('password');
                        setDisableError('');
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        disableMethod === 'password'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <KeyRound size={13} />
                      Password
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDisableMethod('otp');
                        setDisableError('');
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        disableMethod === 'otp'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Mail size={13} />
                      Email OTP
                    </button>
                  </div>

                  {disableMethod === 'password' ? (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="disable-2fa-password"
                        className="block text-xs font-semibold text-[var(--text-primary)]"
                      >
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          id="disable-2fa-password"
                          type={showCurrentPassword ? 'text' : 'password'}
                          value={currentPassword}
                          onChange={(e) => {
                            setCurrentPassword(e.target.value);
                            if (disableError) setDisableError('');
                          }}
                          autoComplete="current-password"
                          placeholder="Enter your current password"
                          className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2.5 pr-10 text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword((prev) => !prev)}
                          aria-label={showCurrentPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {!disableChallenge ? (
                        <button
                          type="button"
                          onClick={handleSendDisableOtp}
                          disabled={!canStartOtp || isSendingDisableOtp}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-primary/40 disabled:opacity-50 cursor-pointer"
                        >
                          <Mail size={14} />
                          {isSendingDisableOtp
                            ? 'Sending Code...'
                            : `Send Code to ${status.maskedEmail || 'Email'}`}
                        </button>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                            <span>
                              Code sent to <strong className="text-[var(--text-primary)]">{disableChallenge.maskedEmail}</strong>
                            </span>
                            {expirySecondsLeft > 0 && (
                              <span className="font-semibold tabular-nums">
                                Expires {formatCountdown(expirySecondsLeft)}
                              </span>
                            )}
                          </div>
                          <OtpCodeInput
                            value={disableOtp}
                            onChange={(next) => {
                              setDisableOtp(next);
                              if (disableError) setDisableError('');
                            }}
                            disabled={isDisabling}
                            autoFocus
                            variant="surface"
                            hasError={Boolean(disableError)}
                            idPrefix="disable-2fa-otp"
                          />
                          <button
                            type="button"
                            onClick={handleSendDisableOtp}
                            disabled={resendSecondsLeft > 0 || isSendingDisableOtp || isDisabling}
                            className="text-xs font-bold text-primary hover:underline disabled:text-[var(--text-muted)] disabled:no-underline cursor-pointer"
                          >
                            {resendSecondsLeft > 0
                              ? `Resend in ${resendSecondsLeft}s`
                              : isSendingDisableOtp
                                ? 'Resending...'
                                : 'Resend Code'}
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {status.schoolPolicyEnabled && (
                    <div className="flex items-start gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-2.5 text-[11px] text-indigo-800 dark:text-indigo-200">
                      <Building2 size={14} className="shrink-0 mt-0.5" />
                      <span>
                        School-wide 2FA is currently active, so you will still receive an Email OTP at login even after disabling your personal toggle.
                      </span>
                    </div>
                  )}

                  {disableError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {disableError}
                    </p>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={resetDisableFlow}
                      disabled={isDisabling}
                      className="w-full sm:w-auto rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={
                        isDisabling ||
                        (disableMethod === 'password'
                          ? !currentPassword
                          : !disableChallenge?.challengeToken || disableOtp.trim().length !== 6)
                      }
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
                    >
                      <ShieldOff size={14} />
                      {isDisabling ? 'Disabling...' : 'Confirm Disable 2FA'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Super Admin Lost-Email / Recovery Email Update Card */}
        {status.canChangeOwnEmail && (
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  <Mail size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      Super Admin Email &amp; Lost-Email Recovery
                    </h3>
                    <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-300">
                      Super Admin
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    Lost access to your old email? Verify your password and a one-time code sent directly to your <strong>new</strong> email address to replace your Super Admin login &amp; 2FA email without needing the old inbox.
                  </p>
                </div>
              </div>

              {!isEmailChangeOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setIsEmailChangeOpen(true);
                    setEmailChangeError('');
                  }}
                  className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-500/35 bg-orange-500/10 px-3.5 py-2 text-xs font-bold text-orange-700 dark:text-orange-300 hover:bg-orange-500/15 cursor-pointer transition"
                >
                  <Mail size={14} />
                  <span>Change Super Admin Email</span>
                </button>
              )}
            </div>

            {isEmailChangeOpen && !emailChangeChallenge && (
              <form
                onSubmit={handleSendEmailChangeOtp}
                className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-3.5"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="sa-new-email"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    New Super Admin Email Address
                  </label>
                  <input
                    id="sa-new-email"
                    type="email"
                    value={newRecoveryEmail}
                    onChange={(e) => {
                      setNewRecoveryEmail(e.target.value);
                      if (emailChangeError) setEmailChangeError('');
                    }}
                    placeholder="new.superadmin@school.edu"
                    autoComplete="email"
                    className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sa-change-email-pwd"
                    className="block text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Current Account Password
                  </label>
                  <div className="relative">
                    <input
                      id="sa-change-email-pwd"
                      type={showEmailChangePwd ? 'text' : 'password'}
                      value={emailChangePassword}
                      onChange={(e) => {
                        setEmailChangePassword(e.target.value);
                        if (emailChangeError) setEmailChangeError('');
                      }}
                      placeholder="Confirm your current password"
                      autoComplete="current-password"
                      className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3.5 py-2.5 pr-10 text-base sm:text-sm text-[var(--text-primary)] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmailChangePwd((prev) => !prev)}
                      aria-label={showEmailChangePwd ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
                    >
                      {showEmailChangePwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={shouldSyncSchoolContact}
                    onChange={(e) => setShouldSyncSchoolContact(e.target.checked)}
                    className="mt-0.5 rounded border-[var(--border-color)] text-primary focus:ring-primary"
                  />
                  <span>Also update Official School Contact Email in School Settings &amp; Profile</span>
                </label>

                {emailChangeError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {emailChangeError}
                  </p>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetEmailChangeFlow}
                    disabled={isSendingEmailChangeOtp}
                    className="w-full sm:w-auto rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-4 py-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingEmailChangeOtp || !newRecoveryEmail.trim() || !emailChangePassword}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Mail size={14} />
                    <span>{isSendingEmailChangeOtp ? 'Sending OTP...' : 'Send Verification OTP to New Email'}</span>
                  </button>
                </div>
              </form>
            )}

            {isEmailChangeOpen && emailChangeChallenge && (
              <form
                onSubmit={handleVerifyEmailChangeOtp}
                className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      Verify New Super Admin Email
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Enter the 6-digit OTP sent to <strong>{emailChangeChallenge.maskedNewEmail}</strong>
                    </p>
                  </div>
                  {emailChangeSecondsLeft > 0 && (
                    <span className="inline-flex self-start sm:self-center rounded-lg bg-[var(--surface-1)] border border-[var(--border-color)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)] tabular-nums">
                      Expires {formatCountdown(emailChangeSecondsLeft)}
                    </span>
                  )}
                </div>

                <OtpCodeInput
                  value={emailChangeOtp}
                  onChange={(next) => {
                    setEmailChangeOtp(next);
                    if (emailChangeError) setEmailChangeError('');
                  }}
                  disabled={isVerifyingEmailChange}
                  autoFocus
                  variant="surface"
                  hasError={Boolean(emailChangeError)}
                  idPrefix="sa-email-change-otp"
                />

                {emailChangeError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {emailChangeError}
                  </p>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSendEmailChangeOtp}
                      disabled={emailChangeResendLeft > 0 || isSendingEmailChangeOtp || isVerifyingEmailChange}
                      className="text-xs font-bold text-primary hover:underline disabled:text-[var(--text-muted)] disabled:no-underline cursor-pointer"
                    >
                      {emailChangeResendLeft > 0
                        ? `Resend in ${emailChangeResendLeft}s`
                        : isSendingEmailChangeOtp
                          ? 'Resending...'
                          : 'Resend OTP'}
                    </button>
                    <button
                      type="button"
                      onClick={resetEmailChangeFlow}
                      disabled={isVerifyingEmailChange}
                      className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isVerifyingEmailChange || emailChangeOtp.trim().length !== 6}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 size={15} />
                    <span>{isVerifyingEmailChange ? 'Updating Email...' : 'Confirm New Email'}</span>
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* Admin School-Wide Policy Card */}
        {status.canManageSchoolPolicy && (
          <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Building2 size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      School-Wide Mandatory Email 2FA
                    </h3>
                    <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                      Admin Policy
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    When enabled, every staff member, teacher, and student in this school must enter a 6-digit Email OTP when signing in.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={Boolean(status.schoolPolicyEnabled)}
                aria-label="Toggle mandatory school-wide Email Two-Factor Authentication"
                disabled={isUpdatingPolicy}
                onClick={() => setPendingPolicyConfirm(!status.schoolPolicyEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                  status.schoolPolicyEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    status.schoolPolicyEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {pendingPolicyConfirm !== null && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <p className="leading-relaxed">
                    {pendingPolicyConfirm
                      ? 'Confirm enabling mandatory Email 2FA for the whole school? Active users without a valid email address on file will not be able to sign in until an email is added to their profile.'
                      : 'Confirm disabling the school-wide 2FA mandate? Users who enabled personal 2FA will remain protected.'}
                  </p>
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    type="button"
                    disabled={isUpdatingPolicy}
                    onClick={() => setPendingPolicyConfirm(null)}
                    className="w-full sm:w-auto rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingPolicy}
                    onClick={() => handleConfirmSchoolPolicy(pendingPolicyConfirm)}
                    className="w-full sm:w-auto rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                  >
                    {isUpdatingPolicy
                      ? 'Saving Policy...'
                      : pendingPolicyConfirm
                        ? 'Enable for School'
                        : 'Disable School Mandate'}
                  </button>
                </div>
              </div>
            )}

            {policyWarningCount > 0 && status.schoolPolicyEnabled && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-100">
                <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  Heads up: <strong>{policyWarningCount}</strong> active account(s) in this school do not yet have a deliverable email address and will need one before logging in with 2FA.
                </span>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Right Context & Security Checklist Card */}
      <aside className="lg:col-span-5 rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-3 pb-3.5 border-b border-[var(--border-color)]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Lock size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[var(--text-primary)]">
              How Email 2FA Protects You
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Zero-trust sign-in defense
            </p>
          </div>
        </div>

        <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
          <li className="flex items-start gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--text-primary)]">No token before OTP:</strong> Session tokens are only issued after your 6-digit email verification code succeeds.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--text-primary)]">Short-lived &amp; single-use:</strong> Verification codes expire in 10 minutes and become invalid immediately after use or 5 failed guesses.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--text-primary)]">Cross-device ready:</strong> Works in any email inbox on desktop and mobile with no authenticator app setup required.
            </span>
          </li>
        </ul>

        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3 flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-secondary)] font-medium">Current protection</span>
          <span
            className={`font-bold ${
              status.effectiveEnabled
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {status.effectiveEnabled ? 'Enabled' : 'Password only'}
          </span>
        </div>
      </aside>
    </div>
  );
}

TwoFactorSettingsPanel.propTypes = {
  onTwoFactorSynced: PropTypes.func,
};
