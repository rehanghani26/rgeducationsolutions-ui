import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import api from "../../../services/api.js";
import { EMAIL_API_ENDPOINT, serializeEmailConfig } from "./emailConstants.js";

/**
 * Shared hook managing school email configuration, edit mode gating,
 * save/cancel lifecycle, and lightweight monitoring summary.
 */
export function useEmailStudio() {
  const user = useSelector((state) => state.auth?.user);
  const [initial, setInitial] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [revision, setRevision] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [busy, setBusy] = useState("");
  const [actionError, setActionError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [overviewStats, setOverviewStats] = useState(null);
  const [monitoringRefresh, setMonitoringRefresh] = useState(0);
  const [togglingKey, setTogglingKey] = useState("");

  const reload = useCallback(() => {
    setRevision((v) => v + 1);
  }, []);

  const refreshMonitoring = useCallback(() => {
    setMonitoringRefresh((v) => v + 1);
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    setInitial(null);
    setLoadError("");
    setConflict(false);
    setIsEditing(false);
    api
      .get(EMAIL_API_ENDPOINT, { signal: abort.signal })
      .then(({ data }) => {
        if (abort.signal.aborted) return;
        const payload = data.data;
        setInitial(payload);
        setDraft(payload.configuration);
        setSaved(payload.configuration);
      })
      .catch((err) => {
        if (!abort.signal.aborted) {
          setLoadError(err.response?.data?.message || "Unable to load email configuration.");
        }
      });
    return () => abort.abort();
  }, [revision, user?.schoolId]);

  useEffect(() => {
    if (!initial) return undefined;
    const abort = new AbortController();
    api
      .get(EMAIL_API_ENDPOINT + "/monitoring", {
        params: { page: 1 },
        signal: abort.signal,
        localErrorUi: true,
      })
      .then(({ data }) => {
        if (!abort.signal.aborted) setOverviewStats(data.data || null);
      })
      .catch(() => {});
    return () => abort.abort();
  }, [initial, monitoringRefresh]);

  const hasUnsavedChanges = useMemo(() => {
    if (!draft || !saved) return false;
    return serializeEmailConfig(draft) !== serializeEmailConfig(saved);
  }, [draft, saved]);

  const startEditing = useCallback(() => {
    setActionError("");
    setIsEditing(true);
  }, []);

  const cancelEditing = useCallback(() => {
    setDraft(saved);
    setIsEditing(false);
    setActionError("");
    setConflict(false);
  }, [saved]);

  const saveChanges = useCallback(async () => {
    if (!draft || busy) return false;
    setBusy("save");
    setActionError("");
    try {
      const { data } = await api.put(EMAIL_API_ENDPOINT, draft);
      const next = data.data.configuration;
      setSaved(next);
      setDraft(next);
      setIsEditing(false);
      setConflict(false);
      toast.success("School email configuration saved.");
      return true;
    } catch (err) {
      setActionError(err.response?.data?.message || err.message);
      if (err.response?.status === 409) setConflict(true);
      return false;
    } finally {
      setBusy("");
    }
  }, [busy, draft]);

  const sendTestEmail = useCallback(
    async ({ typeId, recipient, configurationOverride }) => {
      setBusy("test");
      setActionError("");
      try {
        await api.post(EMAIL_API_ENDPOINT + "/test", {
          configuration: configurationOverride || draft,
          type: typeId,
          recipient: String(recipient || "").trim(),
        });
        toast.success("Amazon SES accepted the test email.");
        refreshMonitoring();
        return true;
      } catch (err) {
        setActionError(err.response?.data?.message || err.message);
        return false;
      } finally {
        setBusy("");
      }
    },
    [draft, refreshMonitoring]
  );

  const toggleGlobalEmail = useCallback(
    async (nextEnabled) => {
      if (togglingKey) return false;
      setTogglingKey("global");
      setActionError("");
      try {
        const { data } = await api.patch(EMAIL_API_ENDPOINT + "/toggle", {
          emailEnabled: Boolean(nextEnabled),
        });
        const payload = data.data;
        setInitial((prev) =>
          prev ? { ...prev, emailEnabled: payload.emailEnabled } : prev
        );
        toast.success(
          payload.emailEnabled
            ? "School email delivery enabled."
            : "School email delivery disabled — all outgoing email is paused."
        );
        return true;
      } catch (err) {
        const msg = err.response?.data?.message || err.message;
        setActionError(msg);
        toast.error(msg);
        return false;
      } finally {
        setTogglingKey("");
      }
    },
    [togglingKey]
  );

  const toggleModuleEmail = useCallback(
    async (moduleId, nextEnabled, moduleLabel = "Module") => {
      if (!moduleId || togglingKey) return false;
      setTogglingKey(moduleId);
      setActionError("");
      try {
        const { data } = await api.patch(EMAIL_API_ENDPOINT + "/toggle", {
          moduleId,
          enabled: Boolean(nextEnabled),
        });
        const nextConfig = data.data.configuration;
        const applySync = (prev) =>
          prev
            ? {
                ...prev,
                version: nextConfig.version,
                disabledModules: nextConfig.disabledModules || [],
              }
            : prev;
        setSaved(applySync);
        setDraft(applySync);
        setInitial((prev) =>
          prev
            ? {
                ...prev,
                emailEnabled: data.data.emailEnabled,
                configuration: nextConfig,
              }
            : prev
        );
        toast.success(
          `${moduleLabel} emails ${nextEnabled ? "enabled" : "disabled"}.`
        );
        return true;
      } catch (err) {
        const msg = err.response?.data?.message || err.message;
        setActionError(msg);
        toast.error(msg);
        return false;
      } finally {
        setTogglingKey("");
      }
    },
    [togglingKey]
  );

  return {
    user,
    initial,
    draft,
    setDraft,
    saved,
    loadError,
    reload,
    isEditing,
    startEditing,
    cancelEditing,
    saveChanges,
    hasUnsavedChanges,
    busy,
    togglingKey,
    toggleGlobalEmail,
    toggleModuleEmail,
    actionError,
    setActionError,
    conflict,
    overviewStats,
    monitoringRefresh,
    refreshMonitoring,
    sendTestEmail,
    storageKey:
      "rges-mailing-" + user?.schoolId + "-" + (user?._id || user?.id || user?.email),
  };
}
