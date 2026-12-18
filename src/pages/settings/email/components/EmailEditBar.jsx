import PropTypes from "prop-types";
import { Edit3, RotateCcw, Save, X } from "lucide-react";

/**
 * Shared Edit-mode gate + contextual Save bar.
 * Save changes never appears unless Editing Mode is active AND changes differ from saved state.
 */
function EmailEditControls({
  isEditing,
  hasUnsavedChanges,
  busy,
  conflict,
  onStartEdit,
  onCancelEdit,
  onSave,
  editLabel = "Edit",
}) {
  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={onStartEdit}
        className="mail-primary"
      >
        <Edit3 size={14} />
        <span>{editLabel}</span>
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-600 dark:text-orange-300">
        Editing Mode
      </span>
      <button
        type="button"
        disabled={!!busy}
        onClick={onCancelEdit}
        className="mail-button"
      >
        <X size={14} />
        <span>Cancel</span>
      </button>
      {hasUnsavedChanges && (
        <button
          type="button"
          disabled={!!busy || conflict}
          onClick={onSave}
          className="mail-primary"
        >
          <Save size={14} />
          <span>{busy === "save" ? "Saving…" : "Save changes"}</span>
        </button>
      )}
    </div>
  );
}

EmailEditControls.propTypes = {
  isEditing: PropTypes.bool.isRequired,
  hasUnsavedChanges: PropTypes.bool.isRequired,
  busy: PropTypes.string,
  conflict: PropTypes.bool,
  onStartEdit: PropTypes.func.isRequired,
  onCancelEdit: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  editLabel: PropTypes.string,
};

export function EmailStickySaveBar({
  isEditing,
  hasUnsavedChanges,
  scopeLabel,
  busy,
  conflict,
  onCancel,
  onSave,
}) {
  if (!isEditing || !hasUnsavedChanges) return null;

  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-500/40 bg-[var(--surface-1)]/95 px-4 py-3 shadow-lg backdrop-blur">
      <p className="text-xs font-bold text-[var(--text-primary)]">
        Unsaved changes in {scopeLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="mail-button"
          disabled={!!busy}
          onClick={onCancel}
        >
          <RotateCcw size={14} />
          <span>Discard</span>
        </button>
        <button
          type="button"
          className="mail-primary"
          disabled={!!busy || conflict}
          onClick={onSave}
        >
          <Save size={14} />
          <span>{busy === "save" ? "Saving…" : "Save changes"}</span>
        </button>
      </div>
    </div>
  );
}

EmailStickySaveBar.propTypes = {
  isEditing: PropTypes.bool.isRequired,
  hasUnsavedChanges: PropTypes.bool.isRequired,
  scopeLabel: PropTypes.string.isRequired,
  busy: PropTypes.string,
  conflict: PropTypes.bool,
  onCancel: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default EmailEditControls;
