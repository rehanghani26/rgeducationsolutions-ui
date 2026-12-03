import { canAccessButton, useRoleAccess } from './access.jsx';

export { canAccessButton };

export function CanButton({ id, buttonId, children, fallback = null }) {
  const { can } = useRoleAccess();
  return can(id || buttonId) ? children : fallback;
}

export const ActionButtonAccess = CanButton;

export default { canAccessButton, CanButton, ActionButtonAccess };
