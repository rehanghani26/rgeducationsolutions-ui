import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMe } from '../store/slices/authSlice.js';
import { fetchRolePermissions } from '../store/slices/roleAccessSlice.js';

export default function SessionBootstrap({ children }) {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) dispatch(fetchMe());
  }, [dispatch, token, user]);

  useEffect(() => {
    if (!token) return undefined;
    const refresh = () => dispatch(fetchRolePermissions({ token }));
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('school:access-changed', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('school:access-changed', refresh);
      window.clearInterval(timer);
    };
  }, [dispatch, token]);

  return children;
}
