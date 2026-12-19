import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  clearError,
  clearTwoFactorChallenge,
  loginUser,
  verifyLoginBackupCode,
  verifyLoginOtp,
} from '../store/slices/authSlice.js';
import api from '../services/api.js';
import authService from '../services/authService.js';
import ForgotPasswordModal from '../components/auth/ForgotPasswordModal.jsx';
import { SpinnerLoader } from '../components/ui/Loader.jsx';
import OtpCodeInput from '../components/ui/OtpCodeInput.jsx';
import rgLogo from '../assets/logo/rgesLogo.png';

function formatCountdown(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const Login = () => {
  const { isAuthenticated, loading, error, loginMeta, twoFactorChallenge } = useSelector(
    (state) => state.auth
  );
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [shouldShowSchoolCode, setShowSchoolCode] = useState(false);
  const [shouldShowPassword, setShowPassword] = useState(false);
  const [localErrors, setLocalErrors] = useState({});
  const [isCheckingSchool, setCheckingSchool] = useState(false);

  // 2FA Email OTP state
  const [otpCode, setOtpCode] = useState('');
  const [shouldUseBackupCode, setUseBackupCode] = useState(false);
  const [backupCode, setBackupCode] = useState('');
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);
  const [isResendingOtp, setResendingOtp] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');
  const [otpLocalError, setOtpLocalError] = useState('');

  // Forgot password modal state
  const [shouldShowForgotModal, setShowForgotModal] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (!twoFactorChallenge) {
      setOtpCode('');
      setUseBackupCode(false);
      setBackupCode('');
      setOtpExpirySeconds(0);
      setOtpResendCooldown(0);
      setOtpInfo('');
      setOtpLocalError('');
      return;
    }
    setOtpCode('');
    setBackupCode('');
    setUseBackupCode(
      Boolean(twoFactorChallenge.emailSendFailed && twoFactorChallenge.hasBackupCodes)
    );
    setOtpExpirySeconds(twoFactorChallenge.expiresInSeconds || 600);
    setOtpResendCooldown(twoFactorChallenge.resendAfterSeconds || 60);
    setOtpInfo(twoFactorChallenge.message || '');
    setOtpLocalError('');
  }, [twoFactorChallenge]);

  useEffect(() => {
    if (loginMeta?.requiresSchoolCode) {
      setShowSchoolCode(true);
    }
  }, [loginMeta]);

  useEffect(() => {
    if (!twoFactorChallenge || (otpExpirySeconds <= 0 && otpResendCooldown <= 0)) {
      return undefined;
    }
    const timer = setInterval(() => {
      setOtpExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setOtpResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [twoFactorChallenge, otpExpirySeconds, otpResendCooldown]);

  const validateForm = () => {
    const errors = {};
    if (!username.trim()) errors.username = 'Username, Email, or ID is required';
    if (!password) errors.password = 'Password is required';
    setLocalErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLogin = async (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!validateForm()) return;
    dispatch(clearError());
    setCheckingSchool(true);

    try {
      const schoolCheck = await api.get(
        `/auth/school-check?identifier=${encodeURIComponent(schoolCode.trim() || username.trim())}`
      );

      if (
        schoolCheck.data?.status === 'suspended' ||
        schoolCheck.data?.schoolStatus === 'suspended'
      ) {
        sessionStorage.setItem(
          'rges_suspended_info',
          JSON.stringify({
            schoolId: schoolCheck.data.schoolId,
            schoolName: schoolCheck.data.schoolName || 'Your School',
            message:
              schoolCheck.data.message ||
              `Access to '${schoolCheck.data.schoolName}' has been suspended. Please contact RGES Support.`,
          })
        );
        navigate('/suspended', { replace: true });
        return;
      }
    } catch (err) {
      if (
        err.response?.data?.status === 'suspended' ||
        err.response?.data?.schoolStatus === 'suspended' ||
        (err.response?.data?.message &&
          typeof err.response.data.message === 'string' &&
          err.response.data.message.toLowerCase().includes('suspended'))
      ) {
        sessionStorage.setItem(
          'rges_suspended_info',
          JSON.stringify({
            schoolId: err.response?.data?.schoolId,
            schoolName: err.response?.data?.schoolName || 'Your School',
            message: err.response?.data?.message,
          })
        );
        navigate('/suspended', { replace: true });
        return;
      }
    } finally {
      setCheckingSchool(false);
    }

    const result = await dispatch(
      loginUser({
        username: username.trim(),
        password,
        email: username.trim(),
        ...(schoolCode.trim() ? { schoolCode: schoolCode.trim() } : {}),
      })
    );

    if (
      result.meta.requestStatus === 'fulfilled' &&
      !result.payload?.requiresTwoFactor
    ) {
      navigate('/', { replace: true });
    }
  };

  const handleVerifyTwoFactor = async (e) => {
    if (e) e.preventDefault();
    setOtpLocalError('');

    if (shouldUseBackupCode) {
      const normalizedBackup = backupCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (normalizedBackup.length !== 8) {
        setOtpLocalError('Enter your 8-character backup recovery code (e.g. ABCD-EFGH).');
        return;
      }

      const result = await dispatch(
        verifyLoginBackupCode({
          twoFactorToken: twoFactorChallenge.twoFactorToken,
          backupCode: normalizedBackup,
        })
      );
      if (result.meta.requestStatus === 'fulfilled') {
        navigate('/', { replace: true });
      }
      return;
    }

    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setOtpLocalError('Please enter the complete 6-digit code sent to your email.');
      return;
    }

    const result = await dispatch(
      verifyLoginOtp({
        twoFactorToken: twoFactorChallenge.twoFactorToken,
        otp: cleanOtp,
      })
    );
    if (result.meta.requestStatus === 'fulfilled') {
      navigate('/', { replace: true });
    }
  };

  const handleResendTwoFactor = async () => {
    if (!twoFactorChallenge?.twoFactorToken || otpResendCooldown > 0 || isResendingOtp) {
      return;
    }
    setOtpLocalError('');
    dispatch(clearError());

    try {
      setResendingOtp(true);
      const data = await authService.resendLoginOtp({
        twoFactorToken: twoFactorChallenge.twoFactorToken,
      });
      setOtpCode('');
      setOtpExpirySeconds(data?.expiresInSeconds || 600);
      setOtpResendCooldown(data?.resendAfterSeconds || 60);
      setOtpInfo(data?.message || 'A fresh 6-digit verification code was sent.');
    } catch (err) {
      const payload = err?.response?.data;
      if (payload?.retryAfterSeconds) {
        setOtpResendCooldown(Number(payload.retryAfterSeconds));
      }
      if (payload?.challengeExpired) {
        dispatch(clearTwoFactorChallenge());
      }
      setOtpLocalError(payload?.message || 'Unable to resend verification code.');
    } finally {
      setResendingOtp(false);
    }
  };

  const handleBackToCredentials = () => {
    dispatch(clearTwoFactorChallenge());
    setPassword('');
    setOtpCode('');
    setBackupCode('');
    setUseBackupCode(false);
  };

  const activeError = otpLocalError || error;

  return (
    <div
      className="min-h-[100dvh] flex flex-col items-center justify-center font-sans px-3.5 sm:px-6 py-6 sm:py-10 relative overflow-x-hidden overflow-y-auto"
      style={{
        background: 'linear-gradient(135deg, #141312 0%, #26160C 50%, #141312 100%)',
      }}
    >
      {/* Warm ambient sunset orbs */}
      <div className="pointer-events-none fixed -top-24 -right-24 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-orange-500/10 blur-[100px]" />
      <div className="pointer-events-none fixed -bottom-24 -left-24 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-amber-500/10 blur-[100px]" />

      <div className="relative z-10 w-full max-w-[420px] bg-[#1C1B1A]/92 backdrop-blur-2xl border border-white/10 rounded-2xl sm:rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/70 my-auto">
        {/* Header */}
        <div className="text-center mb-5 sm:mb-6">
          <div className="relative mb-3 inline-flex items-center justify-center">
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-orange-500/25 via-amber-500/20 to-orange-500/25 blur-md" />
            <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl border border-white/10 bg-[#141312] p-2 shadow-xl ring-1 ring-orange-500/30 overflow-hidden">
              <img
                src={rgLogo}
                alt="RGES logo"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  mixBlendMode: 'screen',
                }}
                className="transition-transform duration-300 hover:scale-105"
              />
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">RGES</h1>
          <p className="text-xs text-stone-400 mt-0.5">
            {twoFactorChallenge
              ? 'Email Two-Factor Verification'
              : 'Sign in to your institutional portal'}
          </p>
        </div>

        {/* Error Banner */}
        {activeError && (
          <div
            role="alert"
            className="mb-4 p-3 bg-red-500/10 border border-red-500/25 text-red-200 text-xs rounded-xl flex items-start gap-2.5"
          >
            <AlertTriangle size={15} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">{activeError}</p>
          </div>
        )}

        {!twoFactorChallenge ? (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            {/* Username / Email */}
            <div>
              <label
                htmlFor="login-username"
                className="block text-stone-300 text-xs font-semibold mb-1.5"
              >
                Username / Official Email / ID
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 text-stone-500" size={16} />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. principal@school.edu or student ID"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (localErrors.username) {
                      setLocalErrors((prev) => ({ ...prev, username: '' }));
                    }
                  }}
                  className="w-full bg-[#121214]/80 border border-stone-800 rounded-xl py-2.5 pl-10 pr-4 text-white text-base sm:text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 placeholder-stone-500 transition-all"
                />
              </div>
              {localErrors.username && (
                <p className="text-red-400 text-[11px] mt-1 font-semibold">
                  {localErrors.username}
                </p>
              )}
            </div>

            {/* Optional School Code (shown when needed or toggled) */}
            {shouldShowSchoolCode && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-school-code"
                    className="block text-stone-300 text-xs font-semibold"
                  >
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
                    id="login-school-code"
                    name="schoolCode"
                    type="text"
                    placeholder="Enter school code (e.g. SCH01)"
                    value={schoolCode}
                    onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                    className="w-full bg-[#121214]/80 border border-stone-800 rounded-xl py-2.5 pl-10 pr-4 text-white text-base sm:text-sm uppercase focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 placeholder-stone-500 transition-all"
                  />
                </div>
              </div>
            )}

            {/* Password */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-stone-300 text-xs font-semibold"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-xs text-orange-400 hover:text-orange-300 hover:underline font-semibold cursor-pointer transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 text-stone-500" size={16} />
                <input
                  id="login-password"
                  name="password"
                  type={shouldShowPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localErrors.password) {
                      setLocalErrors((prev) => ({ ...prev, password: '' }));
                    }
                  }}
                  className="w-full bg-[#121214]/80 border border-stone-800 rounded-xl py-2.5 pl-10 pr-10 text-white text-base sm:text-sm focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 placeholder-stone-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-3 text-stone-500 hover:text-stone-300 transition-colors focus:outline-none cursor-pointer"
                  tabIndex={-1}
                  aria-label={shouldShowPassword ? 'Hide password' : 'Show password'}
                >
                  {shouldShowPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {localErrors.password && (
                <p className="text-red-400 text-[11px] mt-1 font-semibold">
                  {localErrors.password}
                </p>
              )}
            </div>

            {!shouldShowSchoolCode && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowSchoolCode(true)}
                  className="text-[11px] font-semibold text-stone-400 hover:text-orange-400 transition-colors cursor-pointer"
                >
                  Sign in with School Code?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || isCheckingSchool}
              className="w-full h-11 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 hover:from-orange-600 hover:to-amber-600 active:scale-[0.99] text-white font-bold px-4 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 disabled:opacity-50 cursor-pointer transition-all"
            >
              {loading || isCheckingSchool ? (
                <>
                  <SpinnerLoader size="xs" tone="white" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Log In to RGES</span>
              )}
            </button>
          </form>
        ) : (
          /* ── 2FA Email OTP / Backup Code Challenge View ───────────────────── */
          <form onSubmit={handleVerifyTwoFactor} className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-orange-500/10 border border-orange-500/25 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                <MailCheck size={18} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-white">
                  {shouldUseBackupCode ? 'Backup Recovery Code' : 'Check your email inbox'}
                </p>
                <p className="text-[11px] text-stone-300 leading-relaxed break-words">
                  {shouldUseBackupCode
                    ? 'Enter one of your single-use 8-character backup recovery codes to sign in without email OTP.'
                    : otpInfo ||
                      `Enter the 6-digit verification code sent to ${twoFactorChallenge.maskedEmail || 'your registered email'}.`}
                </p>
              </div>
            </div>

            {!shouldUseBackupCode ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-stone-300">6-Digit Security Code</label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 tabular-nums">
                    <Clock size={12} />
                    {otpExpirySeconds > 0
                      ? `Expires in ${formatCountdown(otpExpirySeconds)}`
                      : 'Code expired'}
                  </span>
                </div>

                <OtpCodeInput
                  value={otpCode}
                  onChange={setOtpCode}
                  disabled={loading}
                  autoFocus
                  variant="dark"
                  hasError={Boolean(activeError)}
                  idPrefix="login-2fa-otp"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="login-backup-code"
                  className="block text-xs font-semibold text-stone-300"
                >
                  8-Character Backup Recovery Code
                </label>
                <input
                  id="login-backup-code"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  placeholder="e.g. ABCD-EFGH"
                  value={backupCode}
                  onChange={(e) => {
                    setBackupCode(e.target.value.toUpperCase());
                    if (otpLocalError) setOtpLocalError('');
                  }}
                  className="w-full bg-[#121214]/80 border border-stone-700 rounded-xl py-2.5 px-3.5 text-center font-mono tracking-widest text-white text-base sm:text-sm uppercase focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 placeholder-stone-500 transition-all"
                />
                <p className="text-[11px] text-stone-400">
                  Lost your School Super Admin email &amp; backup codes? Contact RGES Platform Super Admin to update your recovery email.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              <button
                type="button"
                onClick={handleBackToCredentials}
                className="inline-flex items-center gap-1 text-stone-400 hover:text-white font-semibold cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Back to Sign In</span>
              </button>

              {!shouldUseBackupCode && (
                <button
                  type="button"
                  onClick={handleResendTwoFactor}
                  disabled={otpResendCooldown > 0 || isResendingOtp}
                  className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300 font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RefreshCw size={13} className={isResendingOtp ? 'animate-spin' : ''} />
                  <span>
                    {isResendingOtp
                      ? 'Sending...'
                      : otpResendCooldown > 0
                        ? `Resend in ${otpResendCooldown}s`
                        : 'Resend OTP'}
                  </span>
                </button>
              )}
            </div>

            {twoFactorChallenge?.hasBackupCodes && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setUseBackupCode((prev) => !prev);
                    setOtpLocalError('');
                    dispatch(clearError());
                  }}
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                >
                  {shouldUseBackupCode
                    ? 'Use 6-digit Email OTP instead'
                    : 'Lost access to email? Use a Backup Recovery Code'}
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                otpExpirySeconds <= 0 ||
                (shouldUseBackupCode
                  ? backupCode.trim().replace(/[^A-Za-z0-9]/g, '').length !== 8
                  : otpCode.length < 6)
              }
              className="w-full h-11 bg-gradient-to-r from-orange-500 via-orange-600 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 disabled:opacity-50 cursor-pointer transition-all"
            >
              {loading ? (
                <>
                  <SpinnerLoader size="xs" tone="white" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={16} />
                  <span>Verify &amp; Log In</span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
          <ShieldCheck size={13} className="text-orange-400 shrink-0" />
          <span>Protected by RGES Email OTP &amp; Lockout Security</span>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={shouldShowForgotModal}
        initialIdentifier={username}
        onClose={() => setShowForgotModal(false)}
        onResetComplete={(identifierHint) => {
          if (identifierHint) setUsername(identifierHint);
          setPassword('');
          dispatch(clearError());
        }}
      />
    </div>
  );
};

export default Login;
