import axios from "axios";
import {
  normalizeApiError,
  notifyAfterRedirect,
  notifyApiError,
} from "./apiErrors.js";

// ─── API URL Configuration (Local / Dev / Staging / Production) ──────────────
const localUrl = "http://localhost:5000/api/v1";
const devUrl =
  import.meta.env.VITE_DEV_API_BASE_URL?.trim() ||
  "https://api.rgeducationsolutions.in/api/v1";
const stagingUrl =
  import.meta.env.VITE_STAGING_API_BASE_URL?.trim() || devUrl;
const prodUrl =
  import.meta.env.VITE_PROD_API_BASE_URL?.trim() || devUrl;

const configuredEnv = String(
  import.meta.env.VITE_API_ENV || import.meta.env.VITE_APP_ENV || ""
)
  .trim()
  .toLowerCase();

const envUrlMap = {
  local: localUrl,
  dev: devUrl,
  development: devUrl,
  staging: stagingUrl,
  prod: prodUrl,
  production: prodUrl,
};

const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const selectedEnvUrl = configuredApiUrl || envUrlMap[configuredEnv] || "";
const isLocalhostBrowser =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);
const isConfiguredLocal =
  Boolean(selectedEnvUrl) &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(selectedEnvUrl);

// Prefer VITE_API_BASE_URL / VITE_API_ENV when set (without baking localhost into non-localhost prod builds),
// otherwise fall back to localUrl in Vite dev or prodUrl in production builds.
const apiBaseUrl = (
  import.meta.env.DEV
    ? selectedEnvUrl || localUrl
    : selectedEnvUrl && (!isConfiguredLocal || isLocalhostBrowser)
      ? selectedEnvUrl
      : prodUrl
).replace(/\/+$/, "");

export const ACTIVE_API_ENV =
  configuredEnv || (import.meta.env.DEV ? "local" : "production");
export const API_BASE_URL = apiBaseUrl;
export const API_HEALTH_URL =
  API_BASE_URL.replace(/\/api(?:\/v\d+)?$/, "") + "/api/health";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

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

function isPublicApiRoute(url) {
  return publicApiPaths.some((path) => url.includes(path));
}

function getStoredAccessToken() {
  const token = localStorage.getItem("token");
  return token && token !== "undefined" && token !== "null" ? token : null;
}

api.interceptors.request.use(
  (config) => {
    // 1. Attach Multi-Tenant Identifiers Header (both x-school-id and x-collection-name)
    const schoolIdentifier =
      localStorage.getItem("rges_school_id") ||
      localStorage.getItem("rges_school_collection") ||
      sessionStorage.getItem("rges_school_id") ||
      sessionStorage.getItem("rges_school_collection");

    if (schoolIdentifier) {
      config.headers["x-school-id"] = schoolIdentifier;
      config.headers["x-collection-name"] = schoolIdentifier;
    }
    const token = getStoredAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // When not logged in, only allow public auth endpoints
      const isPublicRoute = isPublicApiRoute(config.url || "");

      if (!isPublicRoute) {
        // Reject immediately so unauthenticated users do not hit any protected API
        return Promise.reject(
          new axios.Cancel("User is not logged in. Request cancelled.")
        );
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise;

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        const token = data.accessToken || data.data?.accessToken;
        if (!token)
          throw new Error(
            "Unable to renew your session. Please sign in again."
          );
        localStorage.setItem("token", token);
        return token;
      })
      .catch(async (error) => {
        await normalizeApiError(error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        if (window.location.pathname.includes("/login")) notifyApiError(error);
        else notifyAfterRedirect(error, "/login");
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => {
    if (response.data?.success === false) notifyApiError(response.data);
    return response;
  },
  async (error) => {
    if (axios.isCancel(error)) throw error;

    const originalRequest = error.config;
    const status = error.response?.status;
    if (status === 402 && error.response?.data?.code === "SUBSCRIPTION_REQUIRED") {
      if (originalRequest?.url !== "/role-access/my") window.dispatchEvent(new Event("school:access-changed"));
      throw error;
    }
    if (
      typeof window !== "undefined" &&
      error.response?.data?.code === "SCHOOL_MODULE_DISABLED"
    ) {
      window.dispatchEvent(new Event("school:access-changed"));
    }
    await normalizeApiError(error);

    // AI endpoints (/ai/chat, /ai/health) are sub-services and must NEVER take down the ERP with maintenance page!
    const isAiEndpoint = Boolean(
      originalRequest?.url &&
      (originalRequest.url.includes("/ai/") ||
        originalRequest.url.endsWith("/ai"))
    );

    // Detect if server is offline or unreachable (no response, ERR_NETWORK, connection refused, 502/503/504)
    const isServerDown =
      !isAiEndpoint &&
      (!error.response ||
        error.code === "ERR_NETWORK" ||
        [502, 503, 504].includes(status));

    if (
      isServerDown &&
      !originalRequest?.localErrorUi &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(
        new CustomEvent("server:offline", {
          detail: {
            url: originalRequest?.url,
            status: status || 0,
            message: error.message,
            timestamp: new Date().toISOString(),
          },
        })
      );
    }

    // Check if institution access has been suspended (403 with status: "suspended")
    const isSuspendedResponse =
      error.response?.data?.status === "suspended" ||
      error.response?.data?.schoolStatus === "suspended" ||
      (error.response?.data?.message &&
        typeof error.response.data.message === "string" &&
        error.response.data.message.toLowerCase().includes("suspended"));

    if (isSuspendedResponse) {
      const suspensionInfo = {
        schoolId:
          error.response?.data?.schoolId ||
          localStorage.getItem("rges_school_id") ||
          "",
        schoolName: error.response?.data?.schoolName || "Your School",
        message:
          error.response?.data?.message ||
          "Access to your school has been suspended. Please contact RGES Support.",
      };
      sessionStorage.setItem(
        "rges_suspended_info",
        JSON.stringify(suspensionInfo)
      );
      if (
        typeof window !== "undefined" &&
        !window.location.pathname.includes("/suspended")
      ) {
        notifyAfterRedirect(error, "/suspended");
      } else notifyApiError(error);
      throw error;
    }

    const rawToken = localStorage.getItem("token");
    const canRefresh =
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      rawToken &&
      rawToken !== "undefined" &&
      rawToken !== "null" &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh");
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
