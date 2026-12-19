import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import authService from '../../services/authService.js';
import { SpinnerLoader } from '../ui/Loader.jsx';
import OtpCodeInput from '../ui/OtpCodeInput.jsx';

const STEP_LABELS = ['Account', 'Email OTP', 'New Password'];

function formatTimer(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function evaluatePasswordRules(password, confirmPassword) {
  const hasMinLength = password.length >= 8;
  const hasMaxLength = password.length <= 128;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const hasUpperLower = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const matchesConfirm = Boolean(password && confirmPassword && password === confirmPassword);

  let score = 0;
  if (hasMinLength) score += 25;
  if (hasLetter && hasNumber) score += 25;
  if (hasUpperLower) score += 25;
  if (hasSymbol || password.length >= 12) score += 25;

  let label = 'Weak';
  let barClass = 'bg-rose-500';
  if (score >= 100) {
    label = 'Strong';
    barClass = 'bg-emerald-500';
  } else if (score >= 75) {
    label = 'Good';
    barClass = 'bg-amber-400';
  } else if (score >= 50) {
    label = 'Fair';
    barClass = 'bg-orange-500';
  }

  return {
    hasMinLength,
    hasMaxLength,
    hasLetter,
    hasNumber,
    matchesConfirm,
    isValid: hasMinLength && hasMaxLength && hasLetter && hasNumber && matchesConfirm,
    score,
    label,
    barClass,
  };
}

export default function ForgotPasswordModal({
  isOpen,
  initialIdentifier = '',
  onClose,
  onResetComplete,
}) {
  const [step, setStep] = useState(1); // 1: identify, 2: otp, 3: new password, 4: success
  const [identifier, setIdentifier] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [shouldShowSchoolCode, setShowSchoolCode] = useState(false);

  const [challengeToken, setChallengeToken] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [shouldShowNewPwd, setShowNewPwd] = useState(false);
  const [shouldShowConfirmPwd, setShowConfirmPwd] = useState(false);

  const [expirySeconds, setExpirySeconds] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isLoading, setLoading] = useState(false);
  const [isResending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setIdentifier(initialIdentifier || '');
    setSchoolCode('');
    setShowSchoolCode(false);
    setChallengeToken('');
    setOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPwd(false);
    setShowConfirmPwd(false);
    setExpirySeconds(0);
    setResendCooldown(0);
    setErrorMessage('');
    setInfoMessage('');
  }, [isOpen, initialIdentifier]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isLoading, onClose]);

  useEffect(() => {
    if (!isOpen || (expirySeconds <= 0 && resendCooldown <= 0)) return undefined;
    const timer = setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, expirySeconds, resendCooldown]);

  const pwdCheck = useMemo(
    () => evaluatePasswordRules(newPassword, confirmPassword),
    [newPassword, confirmPassword]
  );

  if (!isOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanId = identifier.trim();
    if (!cleanId) {
      setErrorMessage('Please enter your registered Email, Username, or Admission/Employee ID.');
      return;
    }

    try {
      setLoading(true);
      const data = await authService.forgotPasswordSendOtp({
        identifier: cleanId,
        schoolCode: schoolCode.trim(),
      });
      setChallengeToken(data?.challengeToken || '');
      setOtp('');
      setExpirySeconds(data?.expiresInSeconds || 600);
      setResendCooldown(data?.resendAfterSeconds || 60);
      setInfoMessage(
        data?.message ||
          'If an active account matching your details has a registered email address, a 6-digit verification code has been sent.'
      );
      setStep(2);
    } catch (err) {
      const payload = err?.response?.data;
      if (payload?.requiresSchoolCode) {
        setShowSchoolCode(true);
      }
      if (payload?.retryAfterSeconds) {
        setResendCooldown(Number(payload.retryAfterSeconds));
      }
      setErrorMessage(
        payload?.message || 'Unable to send verification code. Please verify your details.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      setLoading(true);
      const data = await authService.forgotPasswordVerifyOtp({
        challengeToken,
        otp: cleanOtp,
      });
      setResetToken(data?.resetToken || '');
      setExpirySeconds(data?.expiresInSeconds || 600);
      setInfoMessage('');
      setStep(3);
    } catch (err) {
      const payload = err?.response?.data;
      if (payload?.challengeExpired) {
        setStep(1);
        setChallengeToken('');
        setOtp('');
      }
      setErrorMessage(payload?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending || !challengeToken) return;
    setErrorMessage('');

    try {
      setResending(true);
      const data = await authService.forgotPasswordResendOtp({ challengeToken });
      setOtp('');
      setExpirySeconds(data?.expiresInSeconds || 600);
      setResendCooldown(data?.resendAfterSeconds || 60);
      setInfoMessage(data?.message || 'A fresh 6-digit verification code has been sent.');
    } catch (err) {
      const payload = err?.response?.data;
      if (payload?.retryAfterSeconds) {
        setResendCooldown(Number(payload.retryAfterSeconds));
      }
      if (payload?.challengeExpired) {
        setStep(1);
        setChallengeToken('');
        setOtp('');
      }
      setErrorMessage(payload?.message || 'Unable to resend verification code right now.');
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!pwdCheck.hasMinLength) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (!pwdCheck.hasLetter || !pwdCheck.hasNumber) {
      setErrorMessage('New password must include at least one letter and one number.');
      return;
    }
    if (!pwdCheck.matchesConfirm) {
      setErrorMessage('New password and confirmation password do not match.');
      return;
    }

    try {
      setLoading(true);
      const data = await authService.forgotPasswordReset({
        resetToken,
        newPassword,
        confirmPassword,
      });
      setInfoMessage(
        data?.message ||
          'Your password has been updated securely. All previous sessions were signed out.'
      );
      setNewPassword('');
      setConfirmPassword('');
      setResetToken('');
      setStep(4);
      if (typeof onResetComplete === 'function') {
        onResetComplete(data?.user?.identifierHint || identifier.trim());
      }
    } catch (err) {
      const payload = err?.response?.data;
      setErrorMessage(payload?.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4"
      onClick={() => !isLoading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-md bg-[#1C1B1A] border border-orange-500/20 rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl text-left max-h-[92dvh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          aria-label="Close password reset modal"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 text-stone-400 hover:text-white p-1.5 rounded-xl hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pr-8">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/25 flex items-center justify-center text-orange-400 shrink-0">
            {step === 2 ? (
              <MailCheck size={18} />
            ) : step === 4 ? (
              <ShieldCheck size={18} className="text-emerald-400" />
            ) : (
              <KeyRound size={18} />
            )}
          </div>
          <div className="min-w-0">
            <h3 id="forgot-password-title" className="text-base sm:text-lg font-bold text-white tracking-tight">
              Reset Password Safely
            </h3>
            <p className="text-stone-400 text-xs">
              Email OTP verification for students, faculty, and staff
            </p>
          </div>
        </div>

        {/* 3-Step Indicator */}
        {step < 4 && (
          <div className="grid grid-cols-3 gap-2 mb-5">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const isCompleted = step > num;
              const isCurrent = step === num;
              return (
                <div key={label} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      isCompleted
                        ? 'bg-emerald-500'
                        : isCurrent
                          ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                          : 'bg-stone-800'
                    }`}
                  />
                  <div className="flex items-center gap-1 text-[11px] font-semibold truncate">
                    <span
                      className={
                        isCompleted
                          ? 'text-emerald-400'
                          : isCurrent
                            ? 'text-orange-400'
                            : 'text-stone-500'
                      }
                    >
                      {num}. {label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3 bg-red-500/10 border border-red-500/25 text-red-200 text-xs rounded-xl flex items-start gap-2.5"
          >
            <AlertTriangle size={15} className="text-red-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Step 1: Identify Account */}
        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-stone-300 text-xs font-semibold mb-1.5">
                Registered Email, Username, or Admission / Employee ID
              </label>
              <input
                type="text"
                autoComplete="username"
                placeholder="e.g. jiya@gmail.com or STD-2026-0001"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full bg-[#121214] border border-stone-700/70 rounded-xl py-2.5 px-3.5 text-white text-base sm:text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 placeholder-stone-500"
                required
              />
            </div>

            {shouldShowSchoolCode ? (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-stone-300 text-xs font-semibold">
                    School Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSchoolCode(false);
                      setSchoolCode('');
                    }}
                    className="text-[11px] text-stone-400 hover:text-stone-200 cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 text-stone-500" size={16} />
                  <input
                    type="text"
                    placeholder="e.g. SCH01"
                    value={schoolCode}
                    onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                    className="w-full bg-[#121214] border border-stone-700/70 rounded-xl py-2.5 pl-10 pr-3.5 text-white text-base sm:text-sm uppercase focus:outline-none focus:border-orange-500 placeholder-stone-500"
                  />
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowSchoolCode(true)}
                  className="text-[11px] font-semibold text-stone-400 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Have a School Code?
                </button>
              </div>
            )}

            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-stone-400 leading-relaxed">
              A 6-digit one-time verification code will be sent to the email registered on your account.
            </div>

            <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-10 sm:h-10 px-4 rounded-xl text-stone-300 hover:text-white border border-stone-700 text-xs font-semibold hover:bg-white/5 transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || resendCooldown > 0}
                className="flex-1 h-10 sm:h-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <SpinnerLoader size="xs" tone="white" />
                    <span>Sending OTP...</span>
                  </>
                ) : resendCooldown > 0 ? (
                  <span>Wait {resendCooldown}s</span>
                ) : (
                  <span>Send Email OTP</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 2: Verify 6-Digit Email OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {infoMessage && (
              <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/25 text-stone-200 text-xs leading-relaxed">
                {infoMessage}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-stone-300">Enter 6-Digit Code</label>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 tabular-nums">
                  <Clock size={12} />
                  {expirySeconds > 0 ? `Expires in ${formatTimer(expirySeconds)}` : 'Code expired'}
                </span>
              </div>

              <OtpCodeInput
                value={otp}
                onChange={setOtp}
                disabled={isLoading}
                autoFocus
                variant="dark"
                hasError={Boolean(errorMessage)}
                idPrefix="forgot-otp"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setErrorMessage('');
                }}
                className="inline-flex items-center gap-1 text-stone-400 hover:text-white font-semibold cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Change account</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || isResending}
                className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300 font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <RefreshCw size={13} className={isResending ? 'animate-spin' : ''} />
                <span>
                  {isResending
                    ? 'Sending...'
                    : resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : 'Resend OTP'}
                </span>
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length < 6 || expirySeconds <= 0}
              className="w-full h-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <SpinnerLoader size="xs" tone="white" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <span>Verify Code &amp; Continue</span>
              )}
            </button>
          </form>
        )}

        {/* Step 3: Set Strong Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="p-2.5 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 size={14} className="shrink-0" />
                Email OTP Verified
              </span>
              <span className="text-[11px] tabular-nums">{formatTimer(expirySeconds)} left</span>
            </div>

            <div>
              <label className="block text-stone-300 text-xs font-semibold mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 text-stone-500" size={15} />
                <input
                  type={shouldShowNewPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 chars, letter & number"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#121214] border border-stone-700/70 rounded-xl py-2.5 pl-10 pr-10 text-white text-base sm:text-sm focus:outline-none focus:border-orange-500 placeholder-stone-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((prev) => !prev)}
                  aria-label={shouldShowNewPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  {shouldShowNewPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {newPassword && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-400">
                      Strength: <strong className="text-white">{pwdCheck.label}</strong>
                    </span>
                    <span className="text-stone-400 tabular-nums">{pwdCheck.score}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${pwdCheck.barClass}`}
                      style={{ width: `${pwdCheck.score}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-stone-300 text-xs font-semibold mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 text-stone-500" size={15} />
                <input
                  type={shouldShowConfirmPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-[#121214] border border-stone-700/70 rounded-xl py-2.5 pl-10 pr-10 text-white text-base sm:text-sm focus:outline-none focus:border-orange-500 placeholder-stone-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((prev) => !prev)}
                  aria-label={shouldShowConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-3 text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  {shouldShowConfirmPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] bg-white/[0.03] border border-white/10 rounded-xl p-3">
              {[
                { ok: pwdCheck.hasMinLength, text: 'At least 8 characters' },
                { ok: pwdCheck.hasLetter, text: 'Contains a letter (A-Z)' },
                { ok: pwdCheck.hasNumber, text: 'Contains a number (0-9)' },
                { ok: pwdCheck.matchesConfirm, text: 'Passwords match' },
              ].map((rule) => (
                <div
                  key={rule.text}
                  className={`flex items-center gap-1.5 ${rule.ok ? 'text-emerald-400' : 'text-stone-400'}`}
                >
                  <Check size={12} className={rule.ok ? 'text-emerald-400' : 'text-stone-600'} />
                  <span>{rule.text}</span>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading || !pwdCheck.isValid}
              className="w-full h-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <SpinnerLoader size="xs" tone="white" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <span>Update Password Securely</span>
              )}
            </button>
          </form>
        )}

        {/* Step 4: Success */}
        {step === 4 && (
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 size={24} />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Password Reset Successful</h4>
              <p className="text-xs text-stone-300 leading-relaxed">{infoMessage}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full h-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition-all cursor-pointer"
            >
              <span>Return to Sign In</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

ForgotPasswordModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  initialIdentifier: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onResetComplete: PropTypes.func,
};
