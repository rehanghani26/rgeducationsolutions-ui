import { useState } from "react";
import PropTypes from "prop-types";
import { Search } from "lucide-react";
import { Input, SwitchInput } from "../../../../components/ui/FormControls.jsx";
import { getEventsForModule } from "../emailConstants.js";
import EmailEditControls from "./EmailEditBar.jsx";

function EmailRulesPanel({
  events,
  disabledEvents,
  moduleId,
  moduleLabel,
  isEditing,
  hasUnsavedChanges,
  busy,
  conflict,
  onStartEdit,
  onCancelEdit,
  onSave,
  onToggleEvent,
  onToggleGroup,
}) {
  const [ruleSearch, setRuleSearch] = useState("");
  const [showAllModules, setShowAllModules] = useState(false);

  const isOverview = !moduleId || moduleId === "overview";
  const showingAll = isOverview || showAllModules;
  const scopedEvents = getEventsForModule(events, moduleId);
  const scopedEnabledCount = scopedEvents.filter(
    (e) => !disabledEvents.includes(e.key)
  ).length;
  const groups = [...new Set(events.map((e) => e.group))];
  const normalizedQuery = ruleSearch.trim().toLowerCase();

  return (
    <div className="mail-panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3>
            {showingAll
              ? "All Automatic Notification Email Rules"
              : `${moduleLabel} — Automatic Sending Rules`}
          </h3>
          <p className="mail-muted">
            {isEditing
              ? "Toggle automated email triggers below and click Save changes when finished."
              : "Click Edit Rules to enable or pause automatic email triggers."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isOverview && (
            <button
              type="button"
              className="mail-button"
              onClick={() => setShowAllModules((v) => !v)}
            >
              {showAllModules ? `Focus on ${moduleLabel}` : "Show all modules"}
            </button>
          )}
          {showingAll && (
            <div className="w-full sm:w-56">
              <Input
                type="search"
                placeholder="Filter event rules…"
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                icon={<Search size={14} />}
              />
            </div>
          )}
          <EmailEditControls
            isEditing={isEditing}
            hasUnsavedChanges={hasUnsavedChanges}
            busy={busy}
            conflict={conflict}
            onStartEdit={onStartEdit}
            onCancelEdit={onCancelEdit}
            onSave={onSave}
            editLabel="Edit Rules"
          />
        </div>
      </div>

      {!showingAll ? (
        scopedEvents.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-5 text-sm">
            <p className="font-bold text-[var(--text-primary)]">
              {moduleId === "verification"
                ? "Verification OTP emails send automatically whenever a student requests verification."
                : `${moduleLabel} sends on-demand from Compose & Send using your selected template.`}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              No background rule toggle is needed for this category.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-secondary)]">
                {scopedEnabledCount} of {scopedEvents.length} trigger(s) enabled
              </span>
              {isEditing && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleGroup(scopedEvents, scopedEnabledCount < scopedEvents.length)
                  }
                  className="text-xs font-bold text-orange-600 hover:underline dark:text-orange-400"
                >
                  {scopedEnabledCount === scopedEvents.length ? "Mute all" : "Enable all"}
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {scopedEvents.map((e) => (
                <SwitchInput
                  key={e.key}
                  disabled={!isEditing}
                  className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/50 p-3"
                  label={e.label}
                  checked={!disabledEvents.includes(e.key)}
                  onChange={(ev) => onToggleEvent(e.key, ev.target.checked)}
                />
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="mail-rules">
          {groups.map((group) => {
            const groupEvents = events.filter(
              (e) =>
                e.group === group &&
                (!normalizedQuery ||
                  e.label.toLowerCase().includes(normalizedQuery) ||
                  group.toLowerCase().includes(normalizedQuery))
            );
            if (!groupEvents.length) return null;
            const enabledCount = groupEvents.filter(
              (e) => !disabledEvents.includes(e.key)
            ).length;
            const allEnabled = enabledCount === groupEvents.length;

            return (
              <fieldset key={group}>
                <legend className="flex items-center gap-2">
                  <span>{group}</span>
                  <span className="rounded-full bg-[var(--surface-1)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                    {enabledCount}/{groupEvents.length}
                  </span>
                </legend>
                {isEditing && (
                  <div className="mb-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onToggleGroup(groupEvents, !allEnabled)}
                      className="text-[11px] font-bold text-orange-600 hover:underline dark:text-orange-400"
                    >
                      {allEnabled ? "Mute group" : "Enable all"}
                    </button>
                  </div>
                )}
                <div className="space-y-1">
                  {groupEvents.map((e) => (
                    <SwitchInput
                      key={e.key}
                      disabled={!isEditing}
                      className="w-full justify-between py-1"
                      label={e.label}
                      checked={!disabledEvents.includes(e.key)}
                      onChange={(ev) => onToggleEvent(e.key, ev.target.checked)}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
        </div>
      )}
    </div>
  );
}

EmailRulesPanel.propTypes = {
  events: PropTypes.array.isRequired,
  disabledEvents: PropTypes.array.isRequired,
  moduleId: PropTypes.string,
  moduleLabel: PropTypes.string,
  isEditing: PropTypes.bool.isRequired,
  hasUnsavedChanges: PropTypes.bool.isRequired,
  busy: PropTypes.string,
  conflict: PropTypes.bool,
  onStartEdit: PropTypes.func.isRequired,
  onCancelEdit: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onToggleEvent: PropTypes.func.isRequired,
  onToggleGroup: PropTypes.func.isRequired,
};

export default EmailRulesPanel;
