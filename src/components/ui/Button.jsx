import React from 'react';
import { SpinnerLoader } from './Loader.jsx';

/**
 * Reusable Button component — use this everywhere instead of a bare <button>.
 *
 * Props:
 *   variant   : 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline'  (default: 'primary')
 *   size      : 'sm' | 'md' | 'lg'                                          (default: 'md')
 *   icon      : ReactNode | Component — rendered to the left of children
 *   iconRight : ReactNode | Component — rendered to the right of children
 *   loading   : boolean — shows spinner + disables the button
 *   disabled  : boolean
 *   type      : 'button' | 'submit' | 'reset'                               (default: 'button')
 *   fullWidth : boolean — makes the button block-level
 *   onClick   : fn
 *   className : string — appended extra classes
 */

const variantMap = {
  primary:
    'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 active:from-orange-700 active:to-amber-700 text-white shadow-sm shadow-orange-500/25',
  secondary:
    'bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200',
  danger:
    'bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white shadow-sm shadow-rose-600/20',
  ghost:
    'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300',
  outline:
    'bg-transparent border border-orange-500/40 hover:border-orange-500 text-orange-600 dark:text-orange-400 hover:bg-orange-500/5',
  'outline-danger':
    'bg-transparent border border-rose-500/40 hover:border-rose-500 text-rose-500 hover:bg-rose-500/5',
};

const sizeMap = {
  xs: 'h-7 px-2.5 py-1 text-[10px] gap-1',
  sm: 'h-8 sm:h-9 px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-8 px-4 py-1 text-sm gap-2',
  lg: 'h-10 sm:h-11 px-4 sm:px-5 py-2.5 text-xs sm:text-sm gap-2',
};

const iconSizeMap = {
  xs: 12,
  sm: 13,
  md: 20,
  lg: 16,
};

const Button = ({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  type = 'button',
  fullWidth = false,
  onClick,
  className = '',
  children,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const renderIcon = (i) => {
    if (!i) return null;
    if (React.isValidElement(i)) return i;
    if (typeof i === 'function' || (typeof i === 'object' && i.$$typeof)) {
      const IconComponent = i;
      return <IconComponent size={iconSizeMap[size] || 14} />;
    }
    return i;
  };

  const buttonClassName = [
    'inline-flex items-center justify-center rounded-lg font-bold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-1 select-none',
    variantMap[variant] || variantMap.primary,
    sizeMap[size] || sizeMap.md,
    isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
    fullWidth ? 'w-full' : '',
    className,
  ].filter(Boolean).join(' ');

  const spinnerSize = size === 'lg' ? 'sm' : 'xs';
  const spinnerTone = variant === 'primary' || variant === 'danger' ? 'white' : 'brand';
  const leadingIcon = loading
    ? <SpinnerLoader size={spinnerSize} tone={spinnerTone} className="shrink-0" />
    : icon && <span className="shrink-0">{renderIcon(icon)}</span>;
  const trailingIcon = iconRight && !loading && <span className="shrink-0">{renderIcon(iconRight)}</span>;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={buttonClassName}
      {...rest}
    >
      {leadingIcon}
      {children && <span>{children}</span>}
      {trailingIcon}
    </button>
  );
};

export default Button;
