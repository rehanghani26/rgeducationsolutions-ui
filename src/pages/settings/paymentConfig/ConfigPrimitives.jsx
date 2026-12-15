import PropTypes from 'prop-types';
import { CheckCircle2, Eye, Lock, Pencil, Settings2, Sparkles } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';

/**
 * Compact segmented control switching between read-only View and Edit modes.
 */
export const ViewEditSwitch = ({ isEditing, isReadOnly, onView, onEdit }) => {
  if (isReadOnly) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
        <Lock size={12} className="text-amber-500" />
        View Only
      </span>
    );
  }

  return (
    <div
      role="group"
      aria-label="Configuration view mode"
      className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-800/90 p-0.5 shadow-inner"
    >
      <button
        type="button"
        onClick={onView}
        aria-pressed={!isEditing}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
          !isEditing
            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <Eye size={13} className={!isEditing ? 'text-orange-500' : ''} />
        View
      </button>
      <button
        type="button"
        onClick={onEdit}
        aria-pressed={isEditing}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
          isEditing
            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
        }`}
      >
        <Pencil size={12} />
        Edit
      </button>
    </div>
  );
};

ViewEditSwitch.propTypes = {
  isEditing: PropTypes.bool.isRequired,
  isReadOnly: PropTypes.bool,
  onView: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
};

/**
 * Status badge shown beside configured vs draft titles.
 */
export const ConfigStatusBadge = ({ isConfigured, isEditing }) => {
  if (isEditing) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30">
        <Pencil size={10} />
        Editing
      </span>
    );
  }
  if (isConfigured) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
        <CheckCircle2 size={11} />
        Configured
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
      <Sparkles size={10} />
      Not Configured
    </span>
  );
};

ConfigStatusBadge.propTypes = {
  isConfigured: PropTypes.bool,
  isEditing: PropTypes.bool,
};

/**
 * Setup empty-state card displayed when a class, hostel, or transport policy has not been configured yet.
 */
export const NotConfiguredCard = ({
  icon: Icon,
  title,
  description,
  highlights = [],
  actionLabel = 'Configure Now',
  isReadOnly = false,
  onConfigure,
  secondaryActions = null,
}) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10">
    <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-gradient-to-br from-orange-500/10 to-amber-500/5 blur-2xl" />
    <div className="relative max-w-xl mx-auto text-center space-y-5">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500/15 via-amber-500/10 to-orange-500/5 border border-orange-500/25 flex items-center justify-center text-orange-500 shadow-sm">
        {Icon && <Icon size={26} />}
      </div>

      <div className="space-y-2">
        <ConfigStatusBadge isConfigured={false} isEditing={false} />
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
      </div>

      {highlights.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {highlights.map((item, idx) => (
            <span
              key={`${item.label}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
            >
              {item.icon && <item.icon size={12} className="text-orange-500" />}
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      )}

      {!isReadOnly ? (
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            icon={<Settings2 size={15} />}
            onClick={onConfigure}
          >
            {actionLabel}
          </Button>
          {secondaryActions}
        </div>
      ) : (
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Lock size={13} />
          No configuration was saved for this item in read-only / historical view.
        </div>
      )}
    </div>
  </div>
);

NotConfiguredCard.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  highlights: PropTypes.arrayOf(
    PropTypes.shape({
      icon: PropTypes.elementType,
      label: PropTypes.string.isRequired,
    })
  ),
  actionLabel: PropTypes.string,
  isReadOnly: PropTypes.bool,
  onConfigure: PropTypes.func.isRequired,
  secondaryActions: PropTypes.node,
};

/**
 * Clean key-value summary tile for read-only View mode strips.
 */
export const ViewInfoTile = ({ icon: Icon, label, value, hint, tone = 'slate' }) => {
  const toneClasses = {
    slate: 'text-slate-900 dark:text-white',
    orange: 'text-orange-600 dark:text-orange-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    indigo: 'text-indigo-600 dark:text-indigo-400',
    sky: 'text-sky-600 dark:text-sky-400',
    violet: 'text-violet-600 dark:text-violet-400',
    amber: 'text-amber-600 dark:text-amber-400',
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {Icon && <Icon size={12} className="text-orange-500 shrink-0" />}
        <span className="truncate">{label}</span>
      </div>
      <p className={`text-sm font-black mt-1 ${toneClasses[tone] || toneClasses.slate}`}>
        {value}
      </p>
      {hint && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{hint}</p>}
    </div>
  );
};

ViewInfoTile.propTypes = {
  icon: PropTypes.elementType,
  label: PropTypes.string.isRequired,
  value: PropTypes.node.isRequired,
  hint: PropTypes.node,
  tone: PropTypes.oneOf(['slate', 'orange', 'emerald', 'indigo', 'sky', 'violet', 'amber']),
};
