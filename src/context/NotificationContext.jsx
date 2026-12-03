import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { API_BASE_URL } from '../services/api.js';
import {
  disableBrowserPushNotifications,
  dismissNotification,
  enableBrowserPushNotifications,
  getCurrentBrowserPushSubscription,
  getNotificationPushConfig,
  getNotifications,
  isBrowserPushSupported,
  isDesktopAlertsEnabled,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';

const NotificationContext = createContext(null);

const resolveSchoolHeader = () =>
  localStorage.getItem('rges_school_id') ||
  localStorage.getItem('rges_school_collection') ||
  sessionStorage.getItem('rges_school_id') ||
  sessionStorage.getItem('rges_school_collection') ||
  '';

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useSelector((state) => state.auth || {});
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setLoading] = useState(false);
  const [pushConfig, setPushConfig] = useState(null);
  const [browserPushState, setBrowserPushState] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    if (window.Notification.permission === 'denied') return 'denied';
    if (isDesktopAlertsEnabled()) return 'desktop_only';
    if (!isBrowserPushSupported()) return 'unsupported';
    return 'unsubscribed';
  });
  const [isPushBusy, setPushBusy] = useState(false);

  const sseAbortRef = useRef(null);
  const seenIdsRef = useRef(new Set());
  const hasLoadedRef = useRef(false);

  const userIdentityKey = user
    ? [user.schoolId, user._id || user.id, user.role].filter(Boolean).join(':')
    : '';

  const refreshNotifications = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token || !userIdentityKey) return;
    if (!hasLoadedRef.current) setLoading(true);
    try {
      const data = await getNotifications({ page: 1, limit: 12 });
      const items = data?.notifications || [];
      items.forEach((n) => {
        const nid = String(n._id || n.id || '');
        if (nid) seenIdsRef.current.add(nid);
      });
      setNotifications(items);
      setUnreadCount(Number(data?.unreadCount || 0));
      hasLoadedRef.current = true;
    } catch {
      // ignore transient poll failures
    } finally {
      setLoading(false);
    }
  }, [userIdentityKey]);

  const refreshPushConfig = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token || !userIdentityKey) return;
    try {
      const cfg = await getNotificationPushConfig();
      setPushConfig(cfg || null);
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setBrowserPushState('unsupported');
      } else if (window.Notification.permission === 'denied') {
        setBrowserPushState('denied');
      } else {
        const sub = await getCurrentBrowserPushSubscription();
        if (sub) {
          setBrowserPushState('subscribed');
        } else if (isDesktopAlertsEnabled()) {
          setBrowserPushState('desktop_only');
        } else if (!isBrowserPushSupported()) {
          setBrowserPushState('unsupported');
        } else {
          setBrowserPushState('unsubscribed');
        }
      }
    } catch {
      // ignore
    }
  }, [userIdentityKey]);

  useEffect(() => {
    hasLoadedRef.current = false;
    seenIdsRef.current.clear();
    if (!isAuthenticated && !userIdentityKey) {
      setNotifications([]);
      setUnreadCount(0);
      setPushConfig(null);
      return;
    }
    refreshNotifications();
    refreshPushConfig();
  }, [isAuthenticated, userIdentityKey, refreshNotifications, refreshPushConfig]);

  // Real-time SSE connection using fetch + Authorization header
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || !userIdentityKey) return undefined;

    let cancelled = false;
    let reconnectTimer = null;
    let retryAttempt = 0;

    const connectSse = async () => {
      if (cancelled) return;
      const controller = new AbortController();
      sseAbortRef.current = controller;

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        };
        const schoolId = resolveSchoolHeader();
        if (schoolId) {
          headers['x-school-id'] = schoolId;
          headers['x-collection-name'] = schoolId;
        }

        const res = await fetch(`${API_BASE_URL}/notifications/stream`, {
          method: 'GET',
          headers,
          credentials: 'include',
          signal: controller.signal,
        });

        if (res.status === 401 || res.status === 403) {
          return;
        }

        if (!res.ok || !res.body) {
          throw new Error(`SSE HTTP ${res.status}`);
        }

        retryAttempt = 0;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() || '';

          for (const frame of frames) {
            if (!frame.trim() || frame.trim().startsWith(':')) continue;
            let eventType = 'message';
            const dataLines = [];

            for (const line of frame.split(/\r?\n/)) {
              if (line.startsWith('event:')) {
                eventType = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }

            if (!dataLines.length) continue;
            let payload = null;
            try {
              payload = JSON.parse(dataLines.join('\n'));
            } catch {
              continue;
            }

            if (eventType === 'notification:new' && payload) {
              const nid = String(payload._id || payload.id || '');
              const isDuplicate = nid && seenIdsRef.current.has(nid);
              if (nid) seenIdsRef.current.add(nid);

              setNotifications((prev) => {
                const filtered = prev.filter((item) => String(item._id || item.id) !== nid);
                return [{ ...payload, isRead: false }, ...filtered].slice(0, 20);
              });
              if (!isDuplicate) {
                setUnreadCount((c) => c + 1);
                toast.info(
                  <div
                    className="cursor-pointer"
                    onClick={() => navigate(payload.actionUrl || '/notifications')}
                  >
                    <p className="text-xs font-bold">{payload.title}</p>
                    <p className="text-[11px] opacity-90 line-clamp-2">{payload.message}</p>
                  </div>,
                  { autoClose: 5000 }
                );

                // Trigger native OS desktop notification via SSE when desktop fallback is active
                if (isDesktopAlertsEnabled() && !(await getCurrentBrowserPushSubscription().catch(() => null))) {
                  try {
                    const desktopNotif = new window.Notification(payload.title || 'RG EduCore', {
                      body: payload.message || '',
                      tag: nid || payload.module || 'rges-notification',
                    });
                    desktopNotif.onclick = () => {
                      window.focus();
                      navigate(payload.actionUrl || '/notifications');
                      desktopNotif.close();
                    };
                  } catch {
                    // ignore desktop notification failure
                  }
                }
              }
            } else if (eventType === 'notification:read' && payload) {
              setNotifications((prev) =>
                prev.map((item) =>
                  String(item._id || item.id) === String(payload.id)
                    ? { ...item, isRead: true }
                    : item
                )
              );
              if (typeof payload.unreadCount === 'number') {
                setUnreadCount(payload.unreadCount);
              }
            } else if (eventType === 'notification:read_all') {
              setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
              setUnreadCount(0);
            }
          }
        }
      } catch (err) {
        if (err?.name === 'AbortError' || cancelled) return;
      }

      if (!cancelled) {
        const delayMs = Math.min(60000, 8000 * 2 ** retryAttempt);
        retryAttempt += 1;
        reconnectTimer = setTimeout(connectSse, delayMs);
      }
    };

    connectSse();

    // Safety-net periodic sync
    const pollId = setInterval(refreshNotifications, 45000);

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pollId);
      sseAbortRef.current?.abort();
    };
  }, [userIdentityKey, navigate, refreshNotifications]);

  const markRead = useCallback(async (id) => {
    if (!id) return null;
    try {
      const res = await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((item) =>
          String(item._id || item.id) === String(id) ? { ...item, isRead: true } : item
        )
      );
      if (typeof res?.unreadCount === 'number') {
        setUnreadCount(res.unreadCount);
      } else {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      return res;
    } catch {
      return null;
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      return true;
    } catch {
      return false;
    }
  }, []);

  const dismiss = useCallback(async (id) => {
    if (!id) return false;
    try {
      const res = await dismissNotification(id);
      setNotifications((prev) => prev.filter((item) => String(item._id || item.id) !== String(id)));
      if (typeof res?.unreadCount === 'number') {
        setUnreadCount(res.unreadCount);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const enableBrowserPush = useCallback(async () => {
    setPushBusy(true);
    try {
      const res = await enableBrowserPushNotifications(pushConfig?.vapidPublicKey);
      if (res?.mode === 'desktop_only') {
        setBrowserPushState('desktop_only');
        toast.info(res.warning || 'Desktop alerts enabled while portal tab is open.', {
          autoClose: 8000,
        });
      } else {
        setBrowserPushState('subscribed');
        toast.success('Browser push notifications enabled for this device.');
      }
      await refreshPushConfig();
      return true;
    } catch (err) {
      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'denied') {
        setBrowserPushState('denied');
      }
      toast.error(err?.message || 'Unable to enable browser push notifications.');
      return false;
    } finally {
      setPushBusy(false);
    }
  }, [pushConfig?.vapidPublicKey, refreshPushConfig]);

  const disableBrowserPush = useCallback(async () => {
    setPushBusy(true);
    try {
      await disableBrowserPushNotifications();
      setBrowserPushState('unsubscribed');
      toast.info('Browser push notifications disabled on this device.');
      await refreshPushConfig();
      return true;
    } catch (err) {
      toast.error(err?.message || 'Unable to disable browser push notifications.');
      return false;
    } finally {
      setPushBusy(false);
    }
  }, [refreshPushConfig]);

  const value = {
    notifications,
    unreadCount,
    loading: isLoading,
    pushConfig,
    browserPushState,
    pushBusy: isPushBusy,
    refreshNotifications,
    refreshPushConfig,
    markRead,
    markAllRead,
    dismiss,
    enableBrowserPush,
    disableBrowserPush,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    return {
      notifications: [],
      unreadCount: 0,
      loading: false,
      pushConfig: null,
      browserPushState: 'unsupported',
      pushBusy: false,
      refreshNotifications: async () => {},
      refreshPushConfig: async () => {},
      markRead: async () => null,
      markAllRead: async () => false,
      dismiss: async () => false,
      enableBrowserPush: async () => false,
      disableBrowserPush: async () => false,
    };
  }
  return ctx;
}
