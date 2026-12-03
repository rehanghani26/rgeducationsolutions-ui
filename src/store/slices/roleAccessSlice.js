import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { roleAccessService } from '../../services/roleAccessService.js';

export const fetchRolePermissions = createAsyncThunk(
  'roleAccess/fetchRolePermissions',
  async (token) => ({ ...await roleAccessService.getMyPermissions(), token }),
  { condition: (token, { getState }) => Boolean(token && getState().roleAccess.loadingToken !== token) },
);

const initialState = { permissions: null, allButtons: [], loadingToken: null, token: null, error: null };

const slice = createSlice({
  name: 'roleAccess',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRolePermissions.pending, (state, action) => {
        state.loadingToken = action.meta.arg;
        state.error = null;
      })
      .addCase(fetchRolePermissions.fulfilled, (state, action) => {
        if (state.loadingToken !== action.meta.arg) return;
        Object.assign(state, action.payload, { loadingToken: null, error: null });
      })
      .addCase(fetchRolePermissions.rejected, (state, action) => {
        if (state.loadingToken !== action.meta.arg) return;
        state.loadingToken = null;
        state.error = action.error.message || 'Unable to load role permissions';
      })
      .addCase('auth/logoutUser/fulfilled', () => initialState);
  },
});

export default slice.reducer;
