/**
 * @file authService.js
 * @description Authentication API service following the EODSrc/services pattern.
 *
 * Uses the shared API client to report request errors,
 * plus default authService export for backward compatibility.
 */

import { toast } from 'react-toastify';
import api, { clearStoredAuth, storeSchoolContext } from './api.js';
import { AUTH_URLS } from '../constants/urls.js';

export async function loginUser(credentials) {
  const response = await api.post(AUTH_URLS.LOGIN, credentials);
  const school = response.data?.school || response.data?.data?.school;
  const fallbackId =
    response.data?.schoolId ||
    response.data?.data?.schoolId ||
    credentials?.collectionName?.toLowerCase().trim() ||
    '';
  if (school || fallbackId) {
    storeSchoolContext(school, fallbackId);
  }
  toast.success('Login successful!');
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
  signup: signupUser,
  logout: logoutUser,
  refresh: refreshToken,
  me: getMe,
};

export default authService;
