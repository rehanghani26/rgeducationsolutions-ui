import { awsLocation } from '../awsLocation.js';
import { geoapifyProvider } from './geoapify.js';
import { mapboxProvider } from './mapbox.js';

// Each adapter searches for canonical { value, label, title, subtitle, streetAddress, city, state, country, postalCode, location } options.
export function configureAddressSearch(env = {}) {
  const providers = {
    aws: () => awsLocation(env),
    geoapify: () => geoapifyProvider(env.VITE_GEOAPIFY_API_KEY),
    mapbox: () => mapboxProvider(env.VITE_MAPBOX_ACCESS_TOKEN),
  };
  const requested = env.VITE_ADDRESS_PROVIDER?.trim().toLowerCase() || 'geoapify';
  if (!Object.hasOwn(providers, requested)) {
    return {
      configurationError: 'Unknown address provider. Check VITE_ADDRESS_PROVIDER.',
      attribution: [],
    };
  }
  const primary = providers[requested]();
  if (!primary.configurationError) return primary;

  // Automatically fall back to another configured provider if the default key is unset.
  for (const fallbackName of ['aws', 'geoapify', 'mapbox']) {
    if (fallbackName === requested) continue;
    const candidate = providers[fallbackName]();
    if (!candidate.configurationError) return candidate;
  }
  return primary;
}

export const addressSearch = configureAddressSearch(import.meta.env || {});
