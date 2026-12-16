import { configureStore } from '@reduxjs/toolkit';
import { selectSessionRolePolicy, setCurrentRoleAccess } from '../config/access.jsx';
import authReducer from './slices/authSlice.js';
import roleAccessReducer from './slices/roleAccessSlice.js';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    roleAccess: roleAccessReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

store.subscribe(() => {
  const state = store.getState();
  setCurrentRoleAccess(selectSessionRolePolicy(state), state.roleAccess.allButtons);
});
