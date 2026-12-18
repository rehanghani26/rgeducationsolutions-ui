import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { Check, Image as ImageIcon, Palette, Sparkles } from "lucide-react";
import { Input, SwitchInput, TextareaInput } from "../../../../components/ui/FormControls.jsx";
import { ACCENT_PRESETS, DEFAULT_BRANDING } from "../emailConstants.js";
import EmailEditControls from "./EmailEditBar.jsx";

function EmailBrandingPanel({
  initial,
  draft,
  preview,
  typeLabel,
  isEditing,
  hasUnsavedChanges,
  busy,
  conflict,
  onStartEdit,
  onCancelEdit,
  onSave,
  onUpdateBranding,
}) {
  const navigate = useNavigate();
  const branding = { ...DEFAULT_BRANDING, ...(draft?.branding || {}) };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="mail-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="mail-icon">
              <Palette size={20} />
            </span>
            <div>
              <h3>Logo &amp; Sender Settings</h3>
              <p className="mail-muted">
                Applies across all school emails while previewing {typeLabel}.
              </p>
            </div>
          </div>

          <EmailEditControls
            isEditing={isEditing}
            hasUnsavedChanges={hasUnsavedChanges}
            busy={busy}
            conflict={conflict}
            onStartEdit={onStartEdit}
            onCancelEdit={onCancelEdit}
            onSave={onSave}
            editLabel="Edit Branding"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/70 p-3.5">
          <div className="flex items-center gap-3">
            {initial.hasSchoolLogo && initial.schoolLogoUrl ? (
              <img
                src={initial.schoolLogoUrl}
                alt={initial.schoolName || "School logo"}
                className="h-14 w-14 rounded-xl border border-[var(--border-color)] bg-white object-contain p-1.5"
              />
            ) : (
              <div className="grid h-14 w-14 place-items-center rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)]">
                <ImageIcon size={22} />
              </div>
            )}
            <div>
              <div className="text-xs font-extrabold text-[var(--text-primary)]">
                {initial.hasSchoolLogo ? "Official School Logo Linked" : "No School Logo Uploaded"}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {initial.hasSchoolLogo
                  ? "Embedded inline in outgoing emails so Gmail and Outlook render it securely."
                  : "Upload your school logo in School Profile to replace the monogram badge."}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="mail-button"
            onClick={() => navigate("/settings/profile")}
          >
            {initial.hasSchoolLogo ? "Change Logo" : "Upload Logo"}
          </button>
        </div>

        <fieldset disabled={!isEditing} className="space-y-4">
          <SwitchInput
            label="Include School Logo in Emails"
            description="Displays your uploaded school logo (or stylized monogram fallback) in email headers."
            checked={branding.showLogo !== false}
            disabled={!isEditing}
            onChange={(e) => onUpdateBranding({ showLogo: e.target.checked })}
            className="w-full justify-between rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/40 p-3"
          />

          <div className="space-y-2 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/40 p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-[var(--text-primary)]">
                Email Brand Accent Color
              </span>
              <span className="font-mono text-xs font-bold text-[var(--text-secondary)]">
                {branding.accentColor}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((swatch) => {
                const selected =
                  branding.accentColor.toLowerCase() === swatch.color.toLowerCase();
                return (
                  <button
                    key={swatch.color}
                    type="button"
                    disabled={!isEditing}
                    title={swatch.name}
                    onClick={() => onUpdateBranding({ accentColor: swatch.color })}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                      selected ? "scale-110 border-[var(--text-primary)]" : "border-transparent"
                    }`}
                    style={{ backgroundColor: swatch.color }}
                  >
                    {selected && <Check size={14} className="text-white" />}
                  </button>
                );
              })}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1 text-xs font-semibold">
                <Sparkles size={13} className="text-orange-500" />
                <span>Custom</span>
                <input
                  type="color"
                  disabled={!isEditing}
                  value={/^#[0-9a-fA-F]{6}$/.test(branding.accentColor) ? branding.accentColor : "#ea580c"}
                  onChange={(e) => onUpdateBranding({ accentColor: e.target.value })}
                  className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          </div>

          <Input
            label="Sender Display Name"
            value={branding.senderName}
            disabled={!isEditing}
            onChange={(e) => onUpdateBranding({ senderName: e.target.value })}
            placeholder={initial.schoolName || "e.g. Greenwood Public School"}
            hint="Shown as the sender name in parent and student inboxes."
          />

          <Input
            type="email"
            label="Reply-To Email Address"
            value={branding.replyTo}
            disabled={!isEditing}
            onChange={(e) => onUpdateBranding({ replyTo: e.target.value })}
            placeholder="e.g. office@yourschool.edu"
            hint="Replies from families go straight to this inbox."
          />

          <TextareaInput
            rows={3}
            label="Default School Email Signature / Footer"
            value={branding.globalFooter}
            disabled={!isEditing}
            onChange={(e) => onUpdateBranding({ globalFooter: e.target.value })}
            placeholder="Optional fallback signature used when a template footer is blank."
          />
        </fieldset>
      </section>

      <section className="mail-panel space-y-3">
        <div className="flex items-center justify-between">
          <h3>Live Preview ({typeLabel})</h3>
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            {isEditing ? "Live draft preview" : "Saved configuration"}
          </span>
        </div>
        {preview ? (
          <div className="mail-envelope">
            <div className="mail-subject">
              <span>From</span>
              {branding.senderName || initial.schoolName || "RGES"} &lt;
              {initial.sender || "noreply@rgeducationsolutions.in"}&gt;
            </div>
            <iframe
              sandbox=""
              title="Branding email preview"
              srcDoc={preview.html}
              className="mail-preview"
            />
          </div>
        ) : (
          <p className="text-xs text-[var(--text-secondary)]">Rendering preview…</p>
        )}
      </section>
    </div>
  );
}

EmailBrandingPanel.propTypes = {
  initial: PropTypes.object.isRequired,
  draft: PropTypes.object.isRequired,
  preview: PropTypes.object,
  typeLabel: PropTypes.string.isRequired,
  isEditing: PropTypes.bool.isRequired,
  hasUnsavedChanges: PropTypes.bool.isRequired,
  busy: PropTypes.string,
  conflict: PropTypes.bool,
  onStartEdit: PropTypes.func.isRequired,
  onCancelEdit: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onUpdateBranding: PropTypes.func.isRequired,
};

export default EmailBrandingPanel;
