import { recordLocationUsage } from '../services/locationUsage.js';

export const mapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
export const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';
let sdk;

export function loadGoogleMaps() {
  if (!mapsKey) return Promise.reject(new Error('Set VITE_GOOGLE_MAPS_API_KEY to enable Google Maps and address suggestions.'));
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  sdk ||= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const url = new URL('https://maps.googleapis.com/maps/api/js');
    url.search = new URLSearchParams({ key: mapsKey, v: 'weekly', loading: 'async', callback: 'rgesTransportMapsReady' });
    let timeout;
    function finish(error) {
      recordLocationUsage('Google', 'Maps SDK', error ? 502 : 200);
      window.clearTimeout(timeout);
      delete window.rgesTransportMapsReady;
      if (error) {
        script.remove();
        sdk = undefined;
        reject(error);
      } else {
        script.onerror = null;
        resolve(window.google.maps);
      }
    }
    window.rgesTransportMapsReady = () => finish();
    script.onerror = () => finish(new Error('Google Maps could not load. Check the browser key and connection.'));
    timeout = window.setTimeout(() => finish(new Error('Google Maps took too long to load.')), 15000);
    script.src = url.href;
    script.async = true;
    document.head.append(script);
  });
  return sdk;
}
