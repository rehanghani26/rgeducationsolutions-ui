import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function RoleAccessDropdown({ label, trigger, disabled, children, className = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleOutsideClick(event) {
      if (!root.current?.contains(event.target)) setIsOpen(false);
    }

    function handleEscape(event) {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      button.current?.focus();
    }

    document.addEventListener('pointerdown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  function closeDropdown() {
    setIsOpen(false);
    button.current?.focus();
  }

  return (
    <div ref={root} className={`relative min-w-0 ${className}`}>
      <button ref={button} type="button" aria-label={label} aria-expanded={isOpen} aria-controls={menuId}
        disabled={disabled} onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm font-bold hover:border-orange-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900">
        {trigger}
        <ChevronDown size={16} aria-hidden="true" className={isOpen ? 'shrink-0 rotate-180 text-orange-500' : 'shrink-0 text-slate-400'} />
      </button>
      {isOpen && (
        <div id={menuId} className="absolute left-0 top-full z-40 mt-2 max-h-80 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          {children(closeDropdown)}
        </div>
      )}
    </div>
  );
}
