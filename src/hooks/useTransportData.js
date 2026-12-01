import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { transportRequest } from '../services/transportService.js';

export default function useTransportData(path, sessionId, enabled = true) {
  const account = useSelector((state) => state.auth.user);
  const [version, refresh] = useState(0);
  const [state, setState] = useState(null);
  const reload = useCallback(() => refresh((value) => value + 1), []);
  const key = JSON.stringify([path, sessionId, version, account?._id || account?.id, account?.schoolId]);

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    transportRequest(path, { sessionId, signal: controller.signal }).then(
      (data) => { if (!controller.signal.aborted) setState({ key, data }); },
      (error) => { if (!controller.signal.aborted) setState({ key, error }); },
    );
    return () => controller.abort();
  }, [key, path, sessionId, enabled]);

  const current = enabled && state?.key === key ? state : null;
  return { data: current?.data, error: current?.error, loading: enabled && !current, reload };
}
