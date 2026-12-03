import { useEffect, useState } from 'react';
import { useRoleAccess } from '../config/access.jsx';

export function useProcurementAccess() {
  const { can, hasModule } = useRoleAccess();
  return {
    canAllocate: can('SAVE_BUDGET'),
    canReviseBudget: can('REVISE_BUDGET'),
    canReadBudget: hasModule('budget'),
  };
}

export function useProcurementResource(load, enabled = true) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    load().then(
      (data) => { if (current) setResult({ load, version, data }); },
      (error) => { if (current) setResult({ load, version, error }); }
    );
    return () => { current = false; };
  }, [load, enabled, version]);
  const settled = result?.load === load && result?.version === version;
  return {
    data: settled ? result.data : undefined,
    error: settled ? result.error : undefined,
    loading: enabled && !settled,
    refresh: () => setVersion((value) => value + 1),
  };
}

export function useDebouncedSearch(value) {
  const [search, setSearch] = useState(value.trim());
  useEffect(() => {
    const timeout = setTimeout(() => setSearch(value.trim()), 220);
    return () => clearTimeout(timeout);
  }, [value]);
  return search;
}
