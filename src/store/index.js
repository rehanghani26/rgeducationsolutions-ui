import { setCurrentRoleAccess } from '../config/access.jsx';
import { configureStore } from '@reduxjs/toolkit';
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
  const { auth, roleAccess } = store.getState();
  const policy = auth.token && auth.token === roleAccess.token ? roleAccess.permissions : null;
  setCurrentRoleAccess(policy, roleAccess.allButtons);
});
