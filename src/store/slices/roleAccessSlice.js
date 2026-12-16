import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { roleAccessService } from '../../services/roleAccessService.js';

export const fetchRolePermissions = createAsyncThunk(
  'roleAccess/fetchRolePermissions',
  async ({ token }, { getState, requestId, signal, rejectWithValue }) => {
    try {
      const access = await roleAccessService.getMyPermissions({ signal });
      const { auth, roleAccess } = getState();
      if (auth.token !== token || roleAccess.requestId !== requestId) return rejectWithValue(null);
      if (!access?.role || !Array.isArray(access.permissions?.modules) ||
          !Array.isArray(access.permissions.buttons) || !Array.isArray(access.allButtons)) {
        throw new Error('The server did not return an active role policy.');
      }
      return { ...access, token };
    } catch (error) {
      return rejectWithValue({ message: error.message, status: error.response?.status, subscription: error.response?.data?.subscription });
    }
  },
  {
    condition: ({ token, force }, { getState }) => {
      const { auth, roleAccess } = getState();
      return Boolean(token && auth.token === token && (force || roleAccess.loadingToken !== token));
    },
  },
);

export const fetchRoleCatalog = createAsyncThunk(
  'roleAccess/fetchRoleCatalog',
  async (token, { signal }) => {
    const catalog = await roleAccessService.getRolePermissions({ signal, localErrorUi: true });
    if (!Array.isArray(catalog?.roles) || !Array.isArray(catalog.allModules) || !Array.isArray(catalog.allButtons)) {
      throw new Error('The server did not return the role catalog.');
    }
    return catalog;
  },
  { condition: (token, { getState }) => Boolean(token && getState().auth.token === token) },
);

const emptyCatalog = { token: null, requestId: null, data: null, error: null };
const initialState = {
  permissions: null,
  subscription: null,
  blockedToken: null,
  allButtons: [],
  loadingToken: null,
  requestId: null,
  token: null,
  error: null,
  catalog: emptyCatalog,
};

const slice = createSlice({
  name: 'roleAccess',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRolePermissions.pending, (state, action) => {
        state.loadingToken = action.meta.arg.token;
        state.requestId = action.meta.requestId;
        state.error = null;
      })
      .addCase(fetchRolePermissions.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        Object.assign(state, action.payload, { blockedToken: null, loadingToken: null, requestId: null, error: null });
        const modules = state.permissions.modules;
        if (!modules.includes('*') && !modules.includes('role-access')) state.catalog = emptyCatalog;
      })
      .addCase(fetchRolePermissions.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loadingToken = null;
        state.requestId = null;
        state.error = action.payload?.message || 'Unable to load role permissions';
        if ([401, 402, 403].includes(action.payload?.status)) {
          state.subscription = action.payload.subscription || null;
          state.blockedToken = action.payload.status === 402 ? action.meta.arg.token : null;
          state.permissions = null;
          state.allButtons = [];
          state.token = null;
          state.catalog = emptyCatalog;
        }
      })
      .addCase(fetchRoleCatalog.pending, (state, action) => {
        state.catalog = { ...emptyCatalog, token: action.meta.arg, requestId: action.meta.requestId };
      })
      .addCase(fetchRoleCatalog.fulfilled, (state, action) => {
        if (state.catalog.requestId !== action.meta.requestId) return;
        state.catalog.data = action.payload;
        state.catalog.requestId = null;
      })
      .addCase(fetchRoleCatalog.rejected, (state, action) => {
        if (state.catalog.requestId !== action.meta.requestId) return;
        state.catalog.error = action.error.message || 'Unable to load role governance.';
        state.catalog.requestId = null;
      })
      .addCase('auth/loginUser/fulfilled', () => initialState)
      .addCase('auth/signupUser/fulfilled', () => initialState)
      .addCase('auth/logoutUser/fulfilled', () => initialState);
  },
});

export default slice.reducer;
