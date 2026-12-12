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
  const res = await api.patch("/profile/change-password", {
    currentPassword,
    newPassword,
  });
  return res.data;
}
