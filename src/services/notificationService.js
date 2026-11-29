import api from './api.js';
import { NOTIFICATION_URLS } from '../constants/urls.js';

const DESKTOP_NOTIFY_KEY = 'rges_desktop_notifications';

export function isDesktopAlertsEnabled() {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'granted' &&
    localStorage.getItem(DESKTOP_NOTIFY_KEY) === '1'
  );
}

export function isBrowserPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function uint8ArraysEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getNotifications(params = {}) {
  const { data } = await api.get(NOTIFICATION_URLS.BASE, { params });
  return data?.data && !data?.notifications ? data.data : data;
}

export async function getUnreadNotificationCount() {
  const { data } = await api.get(NOTIFICATION_URLS.UNREAD_COUNT);
  return data?.data?.unreadCount ?? data?.unreadCount ?? 0;
}

export async function markNotificationAsRead(id) {
  const { data } = await api.patch(NOTIFICATION_URLS.READ(id));
  return data?.data || data;
}

export async function markAllNotificationsAsRead() {
  const { data } = await api.patch(NOTIFICATION_URLS.READ_ALL);
  return data?.data || data;
}

export async function dismissNotification(id) {
  const { data } = await api.delete(NOTIFICATION_URLS.BY_ID(id));
  return data?.data || data;
}

export async function getNotificationPushConfig() {
  const { data } = await api.get(NOTIFICATION_URLS.PUSH_CONFIG);
  return data?.data || data;
}

export async function getNotificationPreferences() {
  const { data } = await api.get(NOTIFICATION_URLS.PREFERENCES);
  return data?.data || data;
}

export async function updateNotificationPreferences(payload) {
  const { data } = await api.put(NOTIFICATION_URLS.PREFERENCES, payload);
  return data?.data || data;
}

export async function sendTestNotification(payload) {
  const { data } = await api.post(NOTIFICATION_URLS.TEST, payload);
  return data?.data || data;
}

export async function registerSnsMobileDevice({
  deviceToken,
  platform = 'android',
  platformApplicationArn = '',
  deviceLabel = '',
}) {
  const { data } = await api.post(NOTIFICATION_URLS.PUSH_SUBSCRIBE, {
    channel: 'sns_mobile',
    platform,
    deviceToken,
    platformApplicationArn,
    deviceLabel,
  });
  return data?.data || data;
}

export async function getCurrentBrowserPushSubscription() {
  if (!isBrowserPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js').catch(() => null);
  if (!registration) return null;
  return registration.pushManager.getSubscription();
}

export async function enableBrowserPushNotifications(vapidPublicKey) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    throw new Error('Browser notifications are not supported in this browser.');
  }

  let permission = window.Notification.permission;
  if (permission === 'default') {
    permission = await window.Notification.requestPermission();
  }
  if (permission !== 'granted') {
    throw new Error('Browser notification permission was denied.');
  }

  // Always allow live SSE desktop alerts once browser Notification permission is granted
  localStorage.setItem(DESKTOP_NOTIFY_KEY, '1');

  if (!isBrowserPushSupported()) {
    return {
      mode: 'desktop_only',
      warning: 'Desktop alerts enabled while the tab is open (PushManager unavailable in this browser).',
    };
  }

  let publicKey = vapidPublicKey;
  if (!publicKey) {
    const cfg = await getNotificationPushConfig();
    publicKey = cfg?.vapidPublicKey;
  }
  if (!publicKey) {
    return {
      mode: 'desktop_only',
      warning: 'Desktop alerts enabled while the tab is open (VAPID public key unavailable).',
    };
  }

  const applicationServerKey = urlBase64ToUint8Array(publicKey);
  if (applicationServerKey.length !== 65 || applicationServerKey[0] !== 0x04) {
    return {
      mode: 'desktop_only',
      warning: 'Desktop alerts enabled while the tab is open (invalid VAPID public key format).',
    };
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (subscription?.options?.applicationServerKey) {
      const existingKey = new Uint8Array(subscription.options.applicationServerKey);
      if (!uint8ArraysEqual(existingKey, applicationServerKey)) {
        await subscription.unsubscribe().catch(() => null);
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const subJson = subscription.toJSON();
    const { data } = await api.post(NOTIFICATION_URLS.PUSH_SUBSCRIBE, {
      channel: 'web_push',
      platform: 'web',
      subscription: subJson,
      deviceLabel: navigator.platform || 'Web Browser',
    });

    return {
      mode: 'subscribed',
      subscription: subJson,
      response: data?.data || data,
    };
  } catch (err) {
    const msg = String(err?.message || '');
    const isPushServiceBlocked =
      err?.name === 'AbortError' ||
      /push service error|registration failed|not allowed|incognito/i.test(msg);

    if (isPushServiceBlocked) {
      const isBrave =
        typeof navigator.brave?.isBrave === 'function'
          ? await navigator.brave.isBrave().catch(() => false)
          : false;

      const hint = isBrave
        ? 'Desktop alerts enabled while portal is open. For background Web Push in Brave, turn on "Use Google services for push messaging" in brave://settings/privacy.'
        : 'Desktop alerts enabled while portal is open. Background Push Service was blocked (avoid Incognito, VPN/ad-blockers, or allow fcm.googleapis.com).';

      return {
        mode: 'desktop_only',
        warning: hint,
      };
    }
    throw err;
  }
}

export async function disableBrowserPushNotifications() {
  localStorage.removeItem(DESKTOP_NOTIFY_KEY);
  const subscription = await getCurrentBrowserPushSubscription();
  const endpoint = subscription?.endpoint || '';
  if (subscription) {
    await subscription.unsubscribe().catch(() => null);
  }
  if (endpoint) {
    await api.post(NOTIFICATION_URLS.PUSH_UNSUBSCRIBE, { endpoint }).catch(() => null);
  }
  return { unsubscribed: true };
}

const notificationService = {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  dismissNotification,
  getNotificationPushConfig,
  getNotificationPreferences,
  updateNotificationPreferences,
  sendTestNotification,
  registerSnsMobileDevice,
  getCurrentBrowserPushSubscription,
  enableBrowserPushNotifications,
  disableBrowserPushNotifications,
  isBrowserPushSupported,
  isDesktopAlertsEnabled,
};

export default notificationService;
