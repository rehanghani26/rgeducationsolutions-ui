import PropTypes from 'prop-types';
import { useEffect, useRef } from 'react';

const DIGIT_SLOTS = [0, 1, 2, 3, 4, 5];

export default function OtpCodeInput({
  value = '',
  onChange,
  disabled = false,
  autoFocus = false,
  variant = 'surface',
  hasError = false,
  onComplete,
  idPrefix = 'otp-digit',
}) {
  const inputRefs = useRef([]);
  const digits = DIGIT_SLOTS.map((index) => (value && value[index] ? value[index] : ''));

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      const timer = setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoFocus]);

  const emitDigits = (nextDigits, focusIndex = null) => {
    const joined = nextDigits.join('').slice(0, 6);
    onChange(joined);
    if (focusIndex !== null && inputRefs.current[focusIndex]) {
      inputRefs.current[focusIndex].focus();
      inputRefs.current[focusIndex].select?.();
    }
    if (joined.length === 6 && typeof onComplete === 'function') {
      onComplete(joined);
    }
  };

  const handleDigitChange = (index, rawValue) => {
    if (disabled) return;
    const cleaned = String(rawValue || '').replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      emitDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < 6; i += 1) {
        next[index + i] = cleaned[i];
      }
      const nextFocus = Math.min(5, index + cleaned.length);
      emitDigits(next, nextFocus);
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    emitDigits(next, index < 5 ? index + 1 : null);
  };

  const handleKeyDown = (index, e) => {
    if (disabled) return;
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        emitDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        emitDigits(next, index - 1);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
      e.preventDefault();
    }
  };

  const handlePaste = (e) => {
    if (disabled) return;
    const pasted = e.clipboardData?.getData('text') || '';
    const cleaned = pasted.replace(/\D/g, '').slice(0, 6);
    if (!cleaned) return;
    e.preventDefault();
    const next = DIGIT_SLOTS.map((idx) => cleaned[idx] || '');
    const focusIdx = Math.min(5, cleaned.length);
    emitDigits(next, focusIdx);
  };

  const baseThemeClass =
    variant === 'dark'
      ? 'bg-[#121214] text-white border-stone-700/80 focus:border-orange-500 focus:ring-orange-500/25'
      : 'bg-[var(--surface-2)] text-[var(--text-primary)] border-[var(--border-color)] focus:border-orange-500 focus:ring-orange-500/20';

  const errorClass = hasError ? '!border-rose-500 focus:!border-rose-500 focus:!ring-rose-500/20' : '';

  return (
    <div
      className="grid grid-cols-6 gap-1.5 sm:gap-2.5 w-full max-w-[340px] mx-auto"
      role="group"
      aria-label="6-digit verification code"
    >
      {DIGIT_SLOTS.map((slot) => (
        <input
          key={slot}
          ref={(el) => {
            inputRefs.current[slot] = el;
          }}
          id={`${idPrefix}-${slot}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={slot === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={digits[slot]}
          onChange={(e) => handleDigitChange(slot, e.target.value)}
          onKeyDown={(e) => handleKeyDown(slot, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          aria-label={`Digit ${slot + 1} of 6`}
          className={`h-11 sm:h-12 w-full rounded-xl border text-center text-base sm:text-lg font-extrabold tracking-tight tabular-nums focus:outline-none focus:ring-2 transition-all disabled:opacity-50 ${baseThemeClass} ${errorClass}`}
        />
      ))}
    </div>
  );
}

OtpCodeInput.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  autoFocus: PropTypes.bool,
  variant: PropTypes.oneOf(['surface', 'dark']),
  hasError: PropTypes.bool,
  onComplete: PropTypes.func,
  idPrefix: PropTypes.string,
};
