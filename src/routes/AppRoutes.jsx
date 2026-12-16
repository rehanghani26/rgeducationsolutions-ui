/**
 * @file AppRoutes.jsx
 * @description Declarative React Router definitions mapping over appRoutes array.
 * Mirrors the EODSrc/routes/index.jsx architectural pattern.
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from './routes.js';
import appRoutes from './appRoutes.js';
import { fetchRolePermissions } from '../store/slices/roleAccessSlice.js';
import { useRoleAccess } from '../config/access.jsx';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import SubscriptionGate from '../components/SubscriptionGate.jsx';
import { AccessDeniedPage, AppGateLoader } from '../components/index.js';

/** Redirects unauthenticated users to /login */
const AuthGuard = ({ children }) => {
  const { isAuthenticated, token, user } = useSelector((state) => state.auth);
  const access = useSelector((state) => state.roleAccess);
  const dispatch = useDispatch();
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  if (token && access.blockedToken === token && access.subscription) {
    return <SubscriptionGate subscription={access.subscription} />;
  }
  if (!user || access.token !== token) {
    if (access.error) return (
      <div className="p-8 text-center">
        <p>Role permissions could not be loaded.</p>
        <button type="button" className="proc-btn mt-4" onClick={() => dispatch(fetchRolePermissions({ token }))}>Retry</button>
      </div>
    );
    return (
      <AppGateLoader
        title="Loading role permissions…"
        subtitle="Verifying your workspace access and navigation policies"
      />
    );
  }
  if (!access.subscription?.required) return children;
  return <>{children}<SubscriptionGate subscription={access.subscription} /></>;
};

const RoleGuard = ({ children, module, action }) => {
  const { hasModule, can } = useRoleAccess();
  if ((!module || hasModule(module)) && (!action || can(action))) return children;
  return <AccessDeniedPage title="Access denied" message="Your role does not have access to this page." />;
};

const AppRoutes = () => {
  const publicRoutes = appRoutes.filter((r) => r.public);
  const fullScreenRoutes = appRoutes.filter((r) => !r.public && r.fullScreen);
  const protectedRoutes = appRoutes.filter((r) => !r.public && !r.fullScreen);

  return (
    <Routes>
      {/* ── Public Routes (Login, Signup) ─────────────────────────────────── */}
      {publicRoutes.map((route, idx) => {
        const Component = route.element;
        return <Route key={idx} path={route.path} element={<Component />} />;
      })}

      {/* ── Full-Screen Protected Routes (AI Mode) ────────────────────────── */}
      {fullScreenRoutes.map((route, idx) => {
        const Component = route.element;
        return (
          <Route
            key={`fs-${idx}`}
            path={route.path}
            element={
              <AuthGuard>
                <RoleGuard module={route.module} action={route.action}>
                  <Component />
                </RoleGuard>
              </AuthGuard>
            }
          />
        );
      })}

      {/* ── Protected App Shell (DashboardLayout) ─────────────────────────── */}
      <Route
        element={
          <AuthGuard>
            <DashboardLayout />
          </AuthGuard>
        }
      >
        <Route path="/audit-logs" element={<Navigate to={ROUTES.AUDIT_LOGS} replace />} />
        {protectedRoutes.map((route, idx) => {
          const Component = route.element;
          if (route.children && Array.isArray(route.children)) {
            return (
              <Route
                key={idx}
                path={route.path}
                element={
                  <RoleGuard module={route.module} action={route.action}>
                    <Component />
                  </RoleGuard>
                }
              >
                {route.children.map((child, cIdx) => (
                  <Route
                    key={cIdx}
                    index={child.index}
                    path={child.index ? undefined : child.path}
                    element={<RoleGuard module={child.module} action={child.action}><child.Component /></RoleGuard>}
                  />
                ))}
              </Route>
            );
          }
          return (
            <Route
              key={idx}
              path={route.path}
              element={
                <RoleGuard module={route.module} action={route.action}>
                  <Component />
                </RoleGuard>
              }
            />
          );
        })}
      </Route>

      {/* ── Catch-all Fallback Redirect ───────────────────────────────────── */}
      <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
    </Routes>
  );
};

export default AppRoutes;
