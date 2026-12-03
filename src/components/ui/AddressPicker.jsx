import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Building2, CheckCircle2, Loader2, MapPin, Navigation, Plus } from 'lucide-react';
import ReactSelect from './ReactSelect.jsx';
import { addressSearch } from '../../services/addressSearch/index.js';
import { addressDetails, formatStoredAddress, validLocation } from '../../utils/addressReference.js';
import {
  normalizeAddressOption,
  setGlobalCampusAddress,
  useGlobalAddress,
} from '../../utils/globalAddress.js';

const optionSources = {
  campus: { icon: Building2, badge: 'School Campus', tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-400' },
  gps: { icon: Navigation, badge: 'Live GPS', tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  saved: { icon: MapPin, badge: 'Saved Stop', tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  manual: { icon: Plus, badge: 'Custom', tone: 'bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
};

function OptionRow({ option, context }) {
  if (context === 'value') {
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5">
        <MapPin size={13} className="shrink-0 text-orange-500" aria-hidden="true" />
        <span className="truncate">{option.label}</span>
      </span>
    );
  }

  const meta = optionSources[option.source] || {
    icon: MapPin,
    badge: option.location ? 'Pinned' : '',
    tone: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  };
  const Icon = meta.icon;

  return (
    <div className="flex items-start gap-2.5 py-0.5">
      <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${meta.tone}`}>
        <Icon size={14} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold text-slate-900 dark:text-slate-100">
            {option.title || option.label}
          </span>
          {meta.badge && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {option.location && <CheckCircle2 size={10} className="text-emerald-500" aria-hidden="true" />}
              {meta.badge}
            </span>
          )}
        </div>
        {option.subtitle && (
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {option.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AddressPicker({
  label,
  name,
  value,
  onChange,
  onSelectAddress,
  onAddressChange,
  required,
  className,
  errorMessage,
  maxLength = 500,
  bias,
  savedOptions = [],
  liveOnly = false,
  placeholder = 'Search area, landmark, or pick global address...',
  showAttribution = true,
}) {
  const id = useId();
  const globalAddress = useGlobalAddress();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setSearching] = useState(false);
  const [isResolving, setResolving] = useState(false);
  const [message, setMessage] = useState('');
  const pending = useRef(null);
  const text = query.trim();

  const effectiveBias = useMemo(
    () => (validLocation(bias) ? bias : globalAddress.campus?.location || null),
    [bias, globalAddress.campus?.location]
  );

  useEffect(() => () => pending.current?.abort(), []);

  useEffect(() => {
    if (addressSearch.configurationError || text.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const rows = await addressSearch.search(text, { signal: controller.signal, bias: effectiveBias });
        if (!controller.signal.aborted) {
          setResults(rows.map((row) => ({ ...row, fromSearch: true })));
          setMessage('');
        }
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error.message || 'Address search unavailable.');
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, effectiveBias]);

  async function resolveGpsOption(signal) {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      throw new Error('Location access is not supported in this browser.');
    }
    const position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
    });
    const location = { lng: position.coords.longitude, lat: position.coords.latitude };
    const reversed = addressSearch.reverseGeocode
      ? await addressSearch.reverseGeocode(location, { signal }).catch(() => null)
      : null;
    if (reversed) return reversed;
    return normalizeAddressOption(
      {
        title: 'Current Location',
        label: `Current Location (${location.lat.toFixed(5)}, ${location.lng.toFixed(5)})`,
        location,
      },
      'gps'
    );
  }

  async function choose(option) {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setMessage('');

    if (!option) {
      setResolving(false);
      onChange?.({ target: { name, value: '', type: 'text' } }, null);
      onSelectAddress?.(null);
      onAddressChange?.('');
      return;
    }

    setResolving(true);
    try {
      let selected = option;
      if (option.source === 'gps') {
        selected = await resolveGpsOption(request.signal);
      } else if (option.fromSearch && addressSearch.resolve) {
        selected = await addressSearch.resolve(option, { signal: request.signal });
      } else if (option.source === 'campus' && !validLocation(option.location) && addressSearch.locate) {
        const located = await addressSearch.locate(option.label, request.signal).catch(() => null);
        selected = located ? setGlobalCampusAddress({ ...option, location: located }) || { ...option, location: located } : option;
      }

      if (request.signal.aborted) return;
      const canonical = normalizeAddressOption(selected, selected?.source || option.source || 'search');
      if (canonical && canonical.label.length > maxLength) {
        setMessage('Choose an address of up to ' + maxLength + ' characters.');
        return;
      }
      onChange?.({ target: { name, value: canonical?.label || '', type: 'text' } }, canonical);
      onSelectAddress?.(canonical);
      onAddressChange?.(addressDetails(canonical) || '');
      setQuery('');
    } catch (error) {
      if (!request.signal.aborted) {
        if (error?.code === 1) setMessage('Allow location permission in your browser to use GPS.');
        else setMessage(error.message || 'Could not select this address.');
      }
    } finally {
      if (!request.signal.aborted) setResolving(false);
    }
  }

  const groupedOptions = useMemo(() => {
    if (liveOnly) return results;
    const { campus } = globalAddress;
    const term = text.toLowerCase();
    const matchesTerm = (item) =>
      !term ||
      [item.title, item.subtitle, item.label, item.city]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(term));

    const quickOptions = [];
    if (campus && matchesTerm(campus)) quickOptions.push(campus);
    if (!term && typeof navigator !== 'undefined' && navigator.geolocation) {
      quickOptions.push({
        value: '__use_gps__',
        label: 'Use current GPS location',
        title: 'Use current GPS location',
        subtitle: 'Auto-detect your current address & pin',
        source: 'gps',
      });
    }

    const dedup = new Set(quickOptions.map((item) => item.label.toLowerCase()));
    const mergedSaved = [];
    for (const raw of savedOptions) {
      const normalized = normalizeAddressOption(raw, 'saved');
      if (normalized && matchesTerm(normalized) && !dedup.has(normalized.label.toLowerCase())) {
        dedup.add(normalized.label.toLowerCase());
        mergedSaved.push(normalized);
      }
    }

    const groups = [];
    if (quickOptions.length) groups.push({ label: 'Global Quick Picks', options: quickOptions });
    if (mergedSaved.length) groups.push({ label: 'Saved Route Stops', options: mergedSaved.slice(0, 6) });
    if (results.length) groups.push({ label: 'Address Suggestions', options: results });
    return groups;
  }, [text, savedOptions, results, globalAddress, liveOnly]);

  const currentOption = useMemo(
    () => {
      const label = formatStoredAddress(value);
      return label ? normalizeAddressOption({ ...(typeof value === 'object' ? value : {}), label, value: label }, 'current') : null;
    },
    [value]
  );

  const status = message || errorMessage || (text.length >= 2 && addressSearch.configurationError);

  return (
    <div className={className || 'space-y-1.5'}>
      {label && (
        <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
          <MapPin size={13} className="shrink-0 text-orange-500" aria-hidden="true" />
          <span>{label}</span>
          {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative">
        <ReactSelect
          id={id}
          name={name}
          openMenuOnFocus
          {...(liveOnly && { menuIsOpen: text.length >= 2 })}
          aria-label={typeof label === 'string' ? label : name || 'Address'}
          required={required}
          isClearable
          creatable
          isLoading={isSearching || isResolving}
          placeholder={placeholder}
          value={currentOption}
          options={groupedOptions}
          filterOption={null}
          formatOptionLabel={(option, meta) => {
            if (option.__isNew__) {
              return (
                <div className="flex items-center gap-2 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  <Plus size={14} aria-hidden="true" />
                  <span>{option.label}</span>
                </div>
              );
            }
            return <OptionRow option={option} context={meta.context} />;
          }}
          noOptionsMessage={() =>
            isSearching
              ? 'Searching locations…'
              : text.length < 2
                ? liveOnly ? 'Type at least 2 characters' : 'Type at least 2 characters or pick a saved address'
                : 'No matching address found — press Enter to use typed address'
          }
          onInputChange={(input, meta) => {
            if (meta.action === 'input-change') {
              pending.current?.abort();
              setResolving(false);
              setResults([]);
              setMessage('');
              setQuery(input);
            } else if (meta.action === 'menu-close' || meta.action === 'set-value') {
              setQuery('');
            }
          }}
          onChange={choose}
          onCreateOption={(input) => choose(normalizeAddressOption({ label: input.trim(), value: input.trim() }, 'manual'))}
          isValidNewOption={(input) => Boolean(input.trim()) && input.trim().length <= maxLength}
          formatCreateLabel={(input) => `Use custom address: "${input}"`}
        />
        {isResolving && (
          <span className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-orange-500">
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          </span>
        )}
      </div>
      {showAttribution && !addressSearch.configurationError && addressSearch.attribution?.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-400 dark:text-slate-500">
          {addressSearch.attribution.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {link.label}
            </a>
          ))}
        </div>
      )}
      {status && (
        <p role={errorMessage || message ? 'alert' : 'status'} className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {status}
        </p>
      )}
    </div>
  );
}
