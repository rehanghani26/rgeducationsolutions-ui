/**
 * @file authService.js
 * @description Authentication API service for login, 2FA Email OTP, and OTP password reset.
 */

import { toast } from 'react-toastify';
import api, { clearStoredAuth, storeSchoolContext } from './api.js';
import { AUTH_URLS } from '../constants/urls.js';

function persistSchoolFromAuth(data, fallbackIdentifier = '') {
  const school = data?.school || data?.data?.school;
  const fallbackId =
    data?.schoolId ||
    data?.data?.schoolId ||
    fallbackIdentifier?.toLowerCase().trim() ||
    '';
  if (school || fallbackId) {
    storeSchoolContext(school, fallbackId);
  }
}

export async function loginUser(credentials) {
  const response = await api.post(AUTH_URLS.LOGIN, credentials, { localErrorUi: true });
  const data = response.data;
  if (data?.requiresTwoFactor) {
    return data;
  }
  persistSchoolFromAuth(data, credentials?.collectionName);
  toast.success('Login successful!');
  return data;
}

export async function verifyLoginOtp({ twoFactorToken, otp }) {
  const response = await api.post(
    AUTH_URLS.LOGIN_VERIFY_OTP,
    { twoFactorToken, otp },
    { localErrorUi: true }
  );
  const data = response.data;
  persistSchoolFromAuth(data);
  toast.success('Two-factor verification successful!');
  return data;
}

export async function verifyLoginBackupCode({ twoFactorToken, backupCode }) {
  const response = await api.post(
    AUTH_URLS.LOGIN_VERIFY_BACKUP_CODE,
    { twoFactorToken, backupCode },
    { localErrorUi: true }
  );
  const data = response.data;
  persistSchoolFromAuth(data);
  toast.success('Backup recovery code accepted!');
  return data;
}

export async function resendLoginOtp({ twoFactorToken }) {
  const response = await api.post(
    AUTH_URLS.LOGIN_RESEND_OTP,
    { twoFactorToken },
    { localErrorUi: true }
  );
  return response.data;
}

export async function forgotPasswordSendOtp({ identifier, schoolCode = '' }) {
  const response = await api.post(
    AUTH_URLS.FORGOT_SEND_OTP,
    { identifier, ...(schoolCode ? { schoolCode } : {}) },
    { localErrorUi: true }
  );
  return response.data;
}

export async function forgotPasswordVerifyOtp({ challengeToken, otp }) {
  const response = await api.post(
    AUTH_URLS.FORGOT_VERIFY_OTP,
    { challengeToken, otp },
    { localErrorUi: true }
  );
  return response.data;
}

export async function forgotPasswordResendOtp({ challengeToken }) {
  const response = await api.post(
    AUTH_URLS.FORGOT_RESEND_OTP,
    { challengeToken },
    { localErrorUi: true }
  );
  return response.data;
}

export async function forgotPasswordReset({ resetToken, newPassword, confirmPassword }) {
  const response = await api.post(
    AUTH_URLS.FORGOT_RESET,
    { resetToken, newPassword, confirmPassword },
    { localErrorUi: true }
  );
  return response.data;
}

export async function signupUser(signupData) {
  const response = await api.post(AUTH_URLS.SIGNUP, signupData);
  toast.success('Registration successful! Please login.');
  return response.data;
}

export async function logoutUser() {
  try {
    const response = await api.post(AUTH_URLS.LOGOUT);
    return response.data;
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    clearStoredAuth();
  }
}

export async function refreshToken() {
  try {
    const response = await api.post(AUTH_URLS.REFRESH, {}, { withCredentials: true });
    return response.data;
  } catch (error) {
    console.error('Refresh token error:', error);
    throw error;
  }
}

export async function getMe() {
  try {
    const response = await api.get(AUTH_URLS.ME);
    return response.data;
  } catch (error) {
    console.error('Error fetching current user profile:', error);
    throw error;
  }
}

const authService = {
  login: loginUser,
  verifyLoginOtp,
  verifyLoginBackupCode,
  resendLoginOtp,
  forgotPasswordSendOtp,
  forgotPasswordVerifyOtp,
  forgotPasswordResendOtp,
  forgotPasswordReset,
  signup: signupUser,
  logout: logoutUser,
  refresh: refreshToken,
  me: getMe,
};

export default authService;
