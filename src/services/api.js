import axios from "axios";
import {
  normalizeApiError,
  notifyAfterRedirect,
  notifyApiError,
} from "./apiErrors.js";

// ─── 1. API URLs ────────────────────────────────────────────────────────────
const localUrl = "http://localhost:5000/api/v1";
const devUrl = "https://api.rgeducationsolutions.in/api/v1";
const prodUrl = "https://api.rgeducationsolutions.in/api/v1"; // put your prod URL here

// 👇 Current URL: change this to localUrl / devUrl / prodUrl
const url = localUrl;

export const API_BASE_URL = url;
export const API_HEALTH_URL =
  API_BASE_URL.replace(/\/api(?:\/v\d+)?$/, "") + "/api/health";

// ─── 2. Axios instance ──────────────────────────────────────────────────────
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

// ─── 3. Public routes (no login needed) ─────────────────────────────────────
const publicApiPaths = [
  "/auth/login",
  "/auth/signup",
  "/auth/school-check",
  "/auth/setup-status",
  "/auth/has-users",
  "/auth/send-otp",
  "/auth/verify-otp",
  "/auth/forgot",
  "/auth/reset",
  "/certificates/verify",
];

function isPublicRoute(path = "") {
  return publicApiPaths.some((p) => path.includes(p));
}

function getToken() {
  const token = localStorage.getItem("token");
  return token && token !== "undefined" && token !== "null" ? token : null;
}

// ─── 4. Request interceptor ─────────────────────────────────────────────────
api.interceptors.request.use((config) => {
  // Multi-tenant school id
  const schoolId =
    localStorage.getItem("rges_school_id") ||
    localStorage.getItem("rges_school_collection") ||
    sessionStorage.getItem("rges_school_id") ||
    sessionStorage.getItem("rges_school_collection");

  if (schoolId) {
    config.headers["x-school-id"] = schoolId;
    config.headers["x-collection-name"] = schoolId;
  }

  // Auth token
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (!isPublicRoute(config.url)) {
    // Not logged in and route is protected -> cancel request
    return Promise.reject(
      new axios.Cancel("User is not logged in. Request cancelled.")
    );
  }

  return config;
});

// ─── 5. Refresh token (only one refresh call at a time) ─────────────────────
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        const token = data.accessToken || data.data?.accessToken;
        if (!token) {
          throw new Error(
            "Unable to renew your session. Please sign in again."
          );
        }
        localStorage.setItem("token", token);
        return token;
      })
      .catch(async (error) => {
        await normalizeApiError(error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        if (window.location.pathname.includes("/login")) {
          notifyApiError(error);
        } else {
          notifyAfterRedirect(error, "/login");
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// ─── 6. Response interceptor ────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => {
    if (response.data?.success === false) notifyApiError(response.data);
    return response;
  },
  async (error) => {
    // Cancelled request -> just pass it on
    if (axios.isCancel(error)) throw error;

    const originalRequest = error.config;
    const status = error.response?.status;
    const data = error.response?.data;
    const requestUrl = originalRequest?.url || "";

    // Subscription required
    if (status === 402 && data?.code === "SUBSCRIPTION_REQUIRED") {
      if (requestUrl !== "/role-access/my") {
        window.dispatchEvent(new Event("school:access-changed"));
      }
      throw error;
    }

    // Module disabled for school
    if (data?.code === "SCHOOL_MODULE_DISABLED") {
      window.dispatchEvent(new Event("school:access-changed"));
    }

    await normalizeApiError(error);

    // ── Server offline check (AI endpoints are ignored) ──
    const isAiEndpoint =
      requestUrl.includes("/ai/") || requestUrl.endsWith("/ai");

    const isServerDown =
      !isAiEndpoint &&
      (!error.response ||
        error.code === "ERR_NETWORK" ||
        [502, 503, 504].includes(status));

    if (isServerDown && !originalRequest?.localErrorUi) {
      window.dispatchEvent(
        new CustomEvent("server:offline", {
          detail: {
            url: requestUrl,
            status: status || 0,
            message: error.message,
            timestamp: new Date().toISOString(),
          },
        })
      );
    }

    // ── School suspended check ──
    const isSuspended =
      data?.status === "suspended" ||
      data?.schoolStatus === "suspended" ||
      (typeof data?.message === "string" &&
        data.message.toLowerCase().includes("suspended"));

    if (isSuspended) {
      sessionStorage.setItem(
        "rges_suspended_info",
        JSON.stringify({
          schoolId:
            data?.schoolId || localStorage.getItem("rges_school_id") || "",
          schoolName: data?.schoolName || "Your School",
          message:
            data?.message ||
            "Access to your school has been suspended. Please contact RGES Support.",
        })
      );

      if (!window.location.pathname.includes("/suspended")) {
        notifyAfterRedirect(error, "/suspended");
      } else {
        notifyApiError(error);
      }
      throw error;
    }

    // ── Token expired (401) -> try refresh once ──
    const canRefresh =
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      getToken() &&
      !requestUrl.includes("/auth/login") &&
      !requestUrl.includes("/auth/refresh");

    if (!canRefresh) {
      if (!originalRequest?.localErrorUi) notifyApiError(error);
      throw error;
    }

    originalRequest._retry = true;
    await refreshAccessToken();
    return api(originalRequest);
  }
);

export default api;
