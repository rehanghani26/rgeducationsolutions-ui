import { getFileId } from '../../../services/fileService.js';
import FileImage from '../../../components/ui/FileImage.jsx';
import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { CanButton } from '../../../config/access.jsx';
import { userService } from '../../../services/userService.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import { formatDateTime } from '../../../utils/index.js';
import { Input, SwitchInput } from '../../../components/ui/FormControls.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Button from '../../../components/ui/Button.jsx';
import {
  generateSecurePassword,
  getRoleConfig,
  getUserId,
  getUserInitials,
  normalizeStaffRole,
} from './userManagementConfig.js';

const AVATAR_SIZE_CLASSES = {
  sm: 'w-9 h-9 rounded-xl text-xs',
  md: 'w-11 h-11 rounded-xl text-sm',
  lg: 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-base sm:text-lg',
  hero: 'w-16 h-16 sm:w-24 sm:h-24 rounded-2xl text-lg sm:text-2xl',
};

export function UserAvatar({
  user,
  size = 'sm',
  showStatusDot = false,
  className = '',
  children,
}) {
  const [hasImageError, setImageError] = useState(false);
  const avatarSrc = getFileId(user?.imagesRef) || user?.avatar || user?.photo || user?.imagesRef?.img || '';
  const initials = getUserInitials(user?.name, user?.username);
  const sizeClass = AVATAR_SIZE_CLASSES[size] || AVATAR_SIZE_CLASSES.sm;
  const isActive = user?.isActive !== false;

  useEffect(() => {
    setImageError(false);
  }, [avatarSrc]);

  return (
    <div className={`relative inline-flex shrink-0 select-none ${className}`}>
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center font-extrabold shadow-sm border border-orange-200/50 dark:border-orange-800/40 ${sizeClass}`}
      >
        {avatarSrc && !hasImageError ? (
          <FileImage
            src={avatarSrc}
            alt={user?.name || 'Staff user'}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
            loading="lazy"
          />
        ) : (
          <span className="uppercase tracking-wider">{initials}</span>
        )}
        {children}
      </div>

      {showStatusDot && (
        <span
          title={isActive ? 'Active Account' : 'Inactive Account'}
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
            isActive ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
        />
      )}
    </div>
  );
}

export function UserRoleBadge({ role, customName = '', onHero = false, className = '' }) {
  const cfg = getRoleConfig(role, customName);
  const RoleIcon = cfg.icon;
  const toneClass = onHero ? cfg.heroBadge : cfg.badge;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-tight ${toneClass} ${className}`}
    >
      <RoleIcon className="h-3 w-3 shrink-0" />
      <span className="truncate">{cfg.label}</span>
    </span>
  );
}

export function UserFactsGrid({ items }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/80 space-y-1 min-w-0"
        >
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            {label}
          </dt>
          <dd className="font-bold text-slate-800 dark:text-slate-100 break-words">
            {value == null || value === '' ? '—' : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CopyValueButton({
  value,
  label,
  copiedKey,
  onCopy,
  tone = 'orange',
  compact = false,
}) {
  if (!value || value === '—') return null;
  const isCopied = copiedKey === label;

  const toneClasses =
    tone === 'emerald'
      ? 'text-emerald-400 hover:text-emerald-300 bg-emerald-500/15 border-emerald-500/25'
      : 'text-orange-500 hover:text-orange-400 bg-orange-500/10 border-orange-500/20 dark:text-orange-400';

  return (
    <button
      type="button"
      onClick={() => onCopy(value, label)}
      className={`inline-flex items-center gap-1 rounded-md border font-semibold transition cursor-pointer shrink-0 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${toneClasses}`}
    >
      {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      <span>{isCopied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function UserCredentialsModal({
  user,
  onClose,
  isJustCreated = false,
  onOpenResetPassword,
}) {
  const [shouldShowPassword, setShowPassword] = useState(isJustCreated);
  const [copiedField, setCopiedField] = useState('');

  useEffect(() => {
    setShowPassword(Boolean(isJustCreated));
    setCopiedField('');
  }, [user, isJustCreated]);

  if (!user) return null;

  const roleConfig = getRoleConfig(user.role);
  const isActive = user.isActive !== false;
  const displayPassword = user.tempPassword || user.password || '';
  const loginHandle = user.username || user.email || '—';

  const handleCopyText = async (value, label) => {
    if (!value || value === '—') return;
    try {
      await navigator.clipboard.writeText(String(value));
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, `Could not copy ${label.toLowerCase()}.`);
    }
  };

  const handleCopyAll = async () => {
    const lines = [
      `Staff Name: ${user.name || '—'}`,
      `Role: ${roleConfig.label}`,
      `Username: ${user.username || '—'}`,
      `Email: ${user.email || '—'}`,
      user.employeeId ? `Employee ID: ${user.employeeId}` : null,
      displayPassword ? `Password: ${displayPassword}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    await handleCopyText(lines, 'Account Credentials');
  };

  return (
    <Modal
      open={Boolean(user)}
      onClose={onClose}
      title={isJustCreated ? 'Staff Account Created' : 'Staff Credentials & Access'}
      subtitle={
        isJustCreated
          ? 'Share these portal sign-in credentials securely with the staff member'
          : 'Institutional authentication summary & login identifiers'
      }
      size="md"
    >
      <div className="space-y-4 text-xs font-sans">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserAvatar user={user} size="md" showStatusDot />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Staff Member
                </p>
                <p className="text-sm font-extrabold text-white truncate">
                  {user.name || 'Staff User'}
                </p>
                <p className="text-[11px] font-medium text-slate-400">
                  {roleConfig.label}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              {isActive ? 'Active Account' : 'Inactive Account'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Username
              </p>
              <p className="text-sm font-mono font-bold text-orange-400 truncate">
                {loginHandle}
              </p>
            </div>
            <CopyValueButton
              value={loginHandle}
              label="Username"
              copiedKey={copiedField}
              onCopy={handleCopyText}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Email Address
              </p>
              <p className="text-sm font-mono text-slate-200 truncate">
                {user.email || '—'}
              </p>
            </div>
            <CopyValueButton
              value={user.email}
              label="Email"
              copiedKey={copiedField}
              onCopy={handleCopyText}
            />
          </div>

          {user.employeeId && (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase">
                  Employee ID
                </p>
                <p className="text-sm font-mono font-semibold text-slate-200 truncate">
                  {user.employeeId}
                </p>
              </div>
              <CopyValueButton
                value={user.employeeId}
                label="Employee ID"
                copiedKey={copiedField}
                onCopy={handleCopyText}
              />
            </div>
          )}

          <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-emerald-400 uppercase">
                {isJustCreated ? 'Generated Initial Password' : 'Temporary / Active Password'}
              </p>
              {displayPassword && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                >
                  {shouldShowPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span>{shouldShowPassword ? 'Hide' : 'Reveal'}</span>
                </button>
              )}
            </div>

            <div className="text-sm font-mono font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg flex items-center justify-between gap-2">
              <span className="truncate select-all">
                {displayPassword
                  ? shouldShowPassword
                    ? displayPassword
                    : '•••••••••••• (Protected)'
                  : 'Encrypted in database (reset below to issue new password)'}
              </span>
              {displayPassword && (
                <CopyValueButton
                  value={displayPassword}
                  label="Password"
                  copiedKey={copiedField}
                  onCopy={handleCopyText}
                  tone="emerald"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-slate-400">
            <div className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
              <span className="block text-[9px] uppercase font-bold text-slate-500">
                Last Login
              </span>
              <span className="text-slate-200 font-medium">
                {user.lastLogin ? formatDateTime(user.lastLogin) : 'Never logged in'}
              </span>
            </div>
            <div className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
              <span className="block text-[9px] uppercase font-bold text-slate-500">
                Password Policy
              </span>
              <span className="text-slate-200 font-medium">
                {user.forcePasswordChange ? 'Reset Required' : 'Standard'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button variant="primary" size="sm" icon={Copy} onClick={handleCopyAll}>
            {copiedField === 'Account Credentials' ? 'Copied All' : 'Copy Login Details'}
          </Button>

          <div className="flex items-center gap-2 ml-auto">
            {onOpenResetPassword && normalizeStaffRole(user.role) !== 'super-admin' && (
              <CanButton id="RESET_USER_PASSWORD">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={KeyRound}
                  onClick={() => {
                    onClose();
                    onOpenResetPassword(user);
                  }}
                >
                  Reset Password
                </Button>
              </CanButton>
            )}
            <Button variant="outline" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function ResetUserPasswordModal({ open, user, onClose, onSuccess }) {
  const [password, setPassword] = useState('');
  const [shouldShowPassword, setShowPassword] = useState(true);
  const [shouldForceChange, setForceChange] = useState(true);
  const [isSubmitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [resetResult, setResetResult] = useState(null);

  useEffect(() => {
    if (open) {
      setPassword(generateSecurePassword());
      setShowPassword(true);
      setForceChange(true);
      setResetResult(null);
      setCopiedField('');
    }
  }, [open, user]);

  if (!user) return null;

  const targetId = getUserId(user);
  const roleCfg = getRoleConfig(user.role);

  const handleCopy = async (text, fieldName) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopiedField(fieldName);
      toast.success(`${fieldName} copied to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, 'Could not copy to clipboard.');
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!password || password.trim().length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await userService.resetPassword(targetId, password, shouldForceChange);
      if (res?.success) {
        toast.success(`Password reset for ${user.name}.`);
        setResetResult({
          username: user.username || user.email || '—',
          email: user.email || '—',
          password,
        });
        if (onSuccess) {
          onSuccess({ password, forcePasswordChange: shouldForceChange, res });
        }
      } else {
        toast.error(res?.message || 'Could not reset password.');
      }
    } catch (error) {
      notifyApiError(error, 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(open)}
      onClose={onClose}
      title={resetResult ? 'Password Reset Complete' : 'Reset Staff Password'}
      subtitle={
        resetResult
          ? 'Share the updated credential securely with the staff member'
          : `Set a new institutional login password for ${user.name}`
      }
      size="md"
    >
      {resetResult ? (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="font-semibold">
              Password updated for {user.name} ({roleCfg.label}).
            </span>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase text-slate-400">
                  Username
                </span>
                <span className="text-sm font-mono font-bold text-orange-400 truncate block">
                  {resetResult.username}
                </span>
              </div>
              <CopyValueButton
                value={resetResult.username}
                label="Username"
                copiedKey={copiedField}
                onCopy={handleCopy}
              />
            </div>

            <div className="pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold uppercase text-emerald-400">
                  New Password
                </span>
              </div>
              <div className="text-sm font-mono font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg flex items-center justify-between gap-2">
                <span className="truncate select-all">{resetResult.password}</span>
                <CopyValueButton
                  value={resetResult.password}
                  label="Password"
                  copiedKey={copiedField}
                  onCopy={handleCopy}
                  tone="emerald"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="primary"
              size="sm"
              icon={Copy}
              onClick={() =>
                handleCopy(
                  `Name: ${user.name}\nUsername: ${resetResult.username}\nEmail: ${resetResult.email}\nNew Password: ${resetResult.password}`,
                  'Credentials'
                )
              }
            >
              {copiedField === 'Credentials' ? 'Copied' : 'Copy Full Credentials'}
            </Button>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3">
            <UserAvatar user={user} size="md" showStatusDot />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                @{user.username} • {roleCfg.label}
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                New Temporary Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateSecurePassword());
                  setShowPassword(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Auto-Generate</span>
              </button>
            </div>

            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Input
                  type={shouldShowPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  inputClassName="font-mono font-bold pr-16"
                  required
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title={shouldShowPassword ? 'Hide password' : 'Show password'}
                  >
                    {shouldShowPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(password, 'Password')}
                    className="p-1 text-slate-400 hover:text-orange-500 cursor-pointer"
                    title="Copy password"
                  >
                    {copiedField === 'Password' ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 p-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Require password change on next login
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Recommended when sharing temporary credentials.
                </p>
              </div>
            </div>
            <SwitchInput
              checked={shouldForceChange}
              onChange={(e) => setForceChange(e.target.checked)}
              aria-label="Require password change on next login"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={KeyRound}
              loading={isSubmitting}
            >
              Confirm Password Reset
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

