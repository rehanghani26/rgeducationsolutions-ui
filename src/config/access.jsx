import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';

let currentAccess = null;
let actionModules = new Map();

// The store publishes only the signed-in account's current server policy.
export function setCurrentRoleAccess(policy, buttons = []) {
  currentAccess = policy;
  actionModules = new Map(buttons.map(({ id, module }) => [id, module]));
}

export function normalizeRole(value) {
  const role = String(value || '').trim().toLowerCase().replaceAll('_', '-');
  if (role === 'superadmin') return 'super-admin';
  if (role === 'admin') return 'school-admin';
  if (['finance', 'finance-admin', 'finance-officer'].includes(role)) return 'accountant';
  return role;
}

export function getUserFromStorage() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

export function getUserRole(userOrRole = getUserFromStorage()) {
  return normalizeRole(typeof userOrRole === 'string' ? userOrRole : userOrRole?.role);
}

export function getCustomRolePermissions(role) {
  return normalizeRole(role) === currentAccess?.role ? currentAccess : null;
}

function accessFor(userOrRole) {
  return getCustomRolePermissions(getUserRole(userOrRole));
}

export function hasModuleAccess(userOrRole, module) {
  const access = accessFor(userOrRole);
  return Boolean(access?.modules.includes('*') || access?.modules.includes(module));
}

export function canAccessButton(userOrRole, id) {
  const module = actionModules.get(id);
  const access = accessFor(userOrRole);
  return Boolean(module && hasModuleAccess(userOrRole, module) &&
    (access.buttons.includes('*') || access.buttons.includes(id)));
}

export function selectSessionRolePolicy({ auth, roleAccess }) {
  return auth.token && auth.token === roleAccess.token ? roleAccess.permissions : null;
}

export function useRoleAccess() {
  const policy = useSelector(selectSessionRolePolicy);
  return {
    policy,
    can: (id) => Boolean(policy && canAccessButton(policy.role, id)),
    hasModule: (module) => Boolean(policy && hasModuleAccess(policy.role, module)),
  };
}

export function AccessGuard({ children, module, fallback = <Navigate to="/dashboard" replace /> }) {
  const { hasModule } = useRoleAccess();
  return hasModule(module) ? children : fallback;
}

export function CanButton({ id, buttonId, children, fallback = null }) {
  const { can } = useRoleAccess();
  return can(id || buttonId) ? children : fallback;
}

export const ActionButtonAccess = CanButton;

export default { getUserFromStorage, getUserRole, hasModuleAccess, canAccessButton, AccessGuard };
