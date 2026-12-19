/**
 * @file authSlice.js
 * @description Redux slice for authentication state including Email OTP 2FA challenge flow.
 */

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../../services/authService.js';
import { clearStoredAuth, storeSchoolContext } from '../../services/api.js';

function saveAuthenticatedSession(data) {
  if (data?.accessToken) {
    localStorage.setItem('token', data.accessToken);
  }
  if (data?.user) {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  if (data?.school || data?.schoolId) {
    storeSchoolContext(data.school, data.schoolId);
  }
}

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials);
      const data = response?.data || response;
      if (data?.requiresTwoFactor) {
        return {
          requiresTwoFactor: true,
          twoFactorToken: data.twoFactorToken,
          maskedEmail: data.maskedEmail || '',
          hasBackupCodes: Boolean(data.hasBackupCodes),
          emailSendFailed: Boolean(data.emailSendFailed),
          expiresInSeconds: data.expiresInSeconds || 600,
          resendAfterSeconds: data.resendAfterSeconds || 60,
          message: data.message || '',
        };
      }
      saveAuthenticatedSession(data);
      return data;
    } catch (error) {
      const data = error?.response?.data;
      return rejectWithValue({
        message: data?.message || error?.message || 'Login failed',
        requiresSchoolCode: Boolean(data?.requiresSchoolCode),
        isLocked: Boolean(data?.isLocked),
        remainingMinutes: data?.remainingMinutes || null,
        remainingAttempts: data?.remainingAttempts ?? null,
        code: data?.code || null,
      });
    }
  }
);

export const verifyLoginOtp = createAsyncThunk(
  'auth/verifyLoginOtp',
  async ({ twoFactorToken, otp }, { rejectWithValue }) => {
    try {
      const response = await authService.verifyLoginOtp({ twoFactorToken, otp });
      const data = response?.data || response;
      saveAuthenticatedSession(data);
      return data;
    } catch (error) {
      const data = error?.response?.data;
      return rejectWithValue({
        message: data?.message || error?.message || 'Invalid or expired verification code',
        challengeExpired: Boolean(data?.challengeExpired),
        remainingAttempts: data?.remainingAttempts ?? null,
      });
    }
  }
);

export const verifyLoginBackupCode = createAsyncThunk(
  'auth/verifyLoginBackupCode',
  async ({ twoFactorToken, backupCode }, { rejectWithValue }) => {
    try {
      const response = await authService.verifyLoginBackupCode({ twoFactorToken, backupCode });
      const data = response?.data || response;
      saveAuthenticatedSession(data);
      return data;
    } catch (error) {
      const data = error?.response?.data;
      return rejectWithValue({
        message: data?.message || error?.message || 'Invalid or already used backup recovery code',
        challengeExpired: Boolean(data?.challengeExpired),
        remainingAttempts: data?.remainingAttempts ?? null,
      });
    }
  }
);

export const signupUser = createAsyncThunk(
  'auth/signupUser',
  async (signupData, { rejectWithValue }) => {
    try {
      const response = await authService.signup(signupData);
      const data = response?.data || response;
      saveAuthenticatedSession(data);
      return data;
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || 'Registration failed';
      return rejectWithValue(msg);
    }
  }
);

export const logoutUser = createAsyncThunk('auth/logoutUser', async () => {
  try {
    await authService.logout();
  } catch {
    // Ignore server errors on logout — we clear local state regardless
  }
  clearStoredAuth();
  return true;
});

export const fetchMe = createAsyncThunk(
  'auth/fetchMe',
  async (_, { rejectWithValue, getState }) => {
    try {
      const data = await authService.me();
      const user = data?.user || data?.data?.user || data;
      const school = data?.school || data?.data?.school;

      if (school) {
        storeSchoolContext(school);
      }

      if (user && user.id) {
        localStorage.setItem('user', JSON.stringify(user));
        return { user, school };
      }
      const existingUser = getState().auth.user;
      return { user: existingUser, school };
    } catch (error) {
      if (error?.response?.status === 401) {
        clearStoredAuth();
        return rejectWithValue('Session expired. Please login again.');
      }
      const existingUser = getState().auth.user;
      return existingUser;
    }
  }
);

const rawToken = localStorage.getItem('token');
const initialToken = rawToken && rawToken !== 'undefined' && rawToken !== 'null' ? rawToken : null;

const rawUser = localStorage.getItem('user');
let initialUser = null;
if (rawUser && rawUser !== 'undefined' && rawUser !== 'null') {
  try {
    initialUser = JSON.parse(rawUser);
  } catch {
    initialUser = null;
  }
}

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: initialUser,
    token: initialToken,
    loading: false,
    error: null,
    loginMeta: null,
    twoFactorChallenge: null,
    isAuthenticated: Boolean(initialToken),
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.loginMeta = null;
    },
    clearTwoFactorChallenge: (state) => {
      state.twoFactorChallenge = null;
      state.error = null;
      state.loginMeta = null;
    },
    updateUserProfile: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
        try {
          localStorage.setItem('user', JSON.stringify(state.user));
        } catch {
          // ignore storage quota errors
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase('roleAccess/fetchRolePermissions/fulfilled', (state, action) => {
        if (state.user && state.token === action.payload.token) {
          state.user.role = action.payload.role;
        }
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.loginMeta = null;
      })
      .addCase(loginUser.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.error = null;
        state.loginMeta = null;
        if (payload?.requiresTwoFactor) {
          state.twoFactorChallenge = payload;
          state.isAuthenticated = false;
          return;
        }
        state.twoFactorChallenge = null;
        state.user = payload.user;
        state.token = payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(loginUser.rejected, (state, { payload }) => {
        state.loading = false;
        state.isAuthenticated = false;
        if (payload && typeof payload === 'object') {
          state.error = payload.message || 'Login failed';
          state.loginMeta = payload;
        } else {
          state.error = payload || 'Login failed';
          state.loginMeta = null;
        }
      })

      .addCase(verifyLoginOtp.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyLoginOtp.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.error = null;
        state.loginMeta = null;
        state.twoFactorChallenge = null;
        state.user = payload.user;
        state.token = payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(verifyLoginOtp.rejected, (state, { payload }) => {
        state.loading = false;
        state.isAuthenticated = false;
        if (payload && typeof payload === 'object') {
          state.error = payload.message || 'Verification failed';
          state.loginMeta = payload;
          if (payload.challengeExpired) {
            state.twoFactorChallenge = null;
          }
        } else {
          state.error = payload || 'Verification failed';
        }
      })

      .addCase(verifyLoginBackupCode.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyLoginBackupCode.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.error = null;
        state.loginMeta = null;
        state.twoFactorChallenge = null;
        state.user = payload.user;
        state.token = payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(verifyLoginBackupCode.rejected, (state, { payload }) => {
        state.loading = false;
        state.isAuthenticated = false;
        if (payload && typeof payload === 'object') {
          state.error = payload.message || 'Backup code verification failed';
          state.loginMeta = payload;
          if (payload.challengeExpired) {
            state.twoFactorChallenge = null;
          }
        } else {
          state.error = payload || 'Backup code verification failed';
        }
      })

      .addCase(signupUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(signupUser.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload.user;
        state.token = payload.accessToken;
        state.isAuthenticated = true;
      })
      .addCase(signupUser.rejected, (state, { payload }) => {
        state.loading = false;
        state.error = payload;
        state.isAuthenticated = false;
      })

      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.twoFactorChallenge = null;
        state.loginMeta = null;
        state.isAuthenticated = false;
        state.error = null;
      })

      .addCase(fetchMe.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMe.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.user = payload?.user || payload;
        if (payload?.school) {
          state.school = payload.school;
        }
        state.isAuthenticated = true;
      })
      .addCase(fetchMe.rejected, (state, { payload }) => {
        state.loading = false;
        if (payload && typeof payload === 'string' && payload.includes('expired')) {
          state.user = null;
          state.token = null;
          state.twoFactorChallenge = null;
          state.isAuthenticated = false;
        }
      });
  },
});

export const { clearError, clearTwoFactorChallenge, updateUserProfile } = authSlice.actions;
export default authSlice.reducer;
