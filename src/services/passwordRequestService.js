
import api from "./api.js";

export async function submitPasswordChangeRequest({ newPassword, notes }) {
  const res = await api.post("/profile/password-change-request", {
    newPassword,
    notes,
  });
  return res.data;
}

export async function getPasswordChangeRequests(params = {}) {
  const res = await api.get("/profile/password-change-requests", { params });
  return res.data;
}

export async function reviewPasswordChangeRequest(id, { action, adminNotes }) {
  const res = await api.patch(
    `/profile/password-change-requests/${id}/review`,
    {
      action,
      adminNotes,
    }
  );
  return res.data;
}

export async function cancelPasswordChangeRequest(id) {
  const res = await api.patch(`/profile/password-change-requests/${id}/cancel`);
  return res.data;
}

export async function searchResettableAccounts(params = {}) {
  const res = await api.get("/profile/resettable-accounts", { params });
  return res.data;
}

export async function directPasswordReset({
  targetUserId,
  targetModel,
  newPassword,
  adminNotes,
  forcePasswordChange = false,
}) {
  const res = await api.post("/profile/direct-password-reset", {
    targetUserId,
    targetModel,
    newPassword,
    adminNotes,
    forcePasswordChange,
  });
  return res.data;
}

export async function changeOwnPassword({ currentPassword, newPassword }) {
  const res = await api.patch(
    "/profile/change-password",
    {
      currentPassword,
      newPassword,
    },
    { skipAuthRefresh: true }
  );
  return res.data;
}

export async function getTwoFactorStatus() {
  const res = await api.get("/profile/two-factor/status", {
    localErrorUi: true,
    skipAuthRefresh: true,
  });
  return res.data;
}

export async function sendTwoFactorSettingsOtp({ action }) {
  const res = await api.post(
    "/profile/two-factor/send-otp",
    { action },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}

export async function enableTwoFactorAuth({ challengeToken, otp }) {
  const res = await api.post(
    "/profile/two-factor/enable",
    { challengeToken, otp },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}

export async function disableTwoFactorAuth(payload) {
  const res = await api.post("/profile/two-factor/disable", payload, {
    localErrorUi: true,
    skipAuthRefresh: true,
  });
  return res.data;
}

export async function updateSchoolTwoFactorPolicy({ enableTwoFactor }) {
  const res = await api.put(
    "/profile/two-factor/school-policy",
    { enableTwoFactor },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}

export async function regenerateTwoFactorBackupCodes({ currentPassword }) {
  const res = await api.post(
    "/profile/two-factor/backup-codes",
    { currentPassword },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}

export async function sendSuperAdminEmailChangeOtp({ currentPassword, newEmail }) {
  const res = await api.post(
    "/profile/two-factor/email/send-otp",
    { currentPassword, newEmail },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}

export async function verifySuperAdminEmailChangeOtp({
  challengeToken,
  otp,
  syncSchoolContactEmail = false,
}) {
  const res = await api.post(
    "/profile/two-factor/email/verify",
    { challengeToken, otp, syncSchoolContactEmail },
    { localErrorUi: true, skipAuthRefresh: true }
  );
  return res.data;
}
