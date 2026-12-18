import { useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  Code2,
  Eye,
  FileCode,
  Layout,
  Maximize2,
  Monitor,
  RotateCcw,
  Smartphone,
  Sparkles,
  Table2,
  Type,
  X,
} from "lucide-react";
import Modal from "../../../../components/ui/Modal.jsx";

const HTML_SNIPPETS = [
  {
    id: "heading",
    label: "Heading",
    icon: Type,
    code: '\n<h2 style="margin:0 0 10px 0;font-size:18px;color:#1c1917;">Section Title</h2>\n',
  },
  {
    id: "callout",
    label: "Callout Box",
    icon: Layout,
    code:
      '\n<div style="background:#fff7ed;border-left:4px solid #ea580c;padding:12px 16px;border-radius:8px;margin:14px 0;">\n' +
      '  <strong style="color:#9a3412;">Important Note:</strong>\n' +
      '  <p style="margin:6px 0 0 0;color:#44403c;">{{message}}</p>\n' +
      "</div>\n",
  },
  {
    id: "table",
    label: "2-Col Table",
    icon: Table2,
    code:
      '\n<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;border:1px solid #e7e0d6;margin:14px 0;">\n' +
      '  <tr><td style="padding:8px 12px;border-bottom:1px solid #e7e0d6;color:#78716c;font-size:12px;">School</td><td style="padding:8px 12px;border-bottom:1px solid #e7e0d6;font-weight:700;">{{school}}</td></tr>\n' +
      '  <tr><td style="padding:8px 12px;color:#78716c;font-size:12px;">Recipient</td><td style="padding:8px 12px;font-weight:700;">{{name}}</td></tr>\n' +
      "</table>\n",
  },
  {
    id: "button",
    label: "CTA Button",
    icon: Sparkles,
    code: '\n<div style="margin:18px 0;">\n  {{button}}\n</div>\n',
  },
  {
    id: "divider",
    label: "Divider",
    icon: FileCode,
    code: '\n<hr style="border:none;border-top:1px solid #e7e0d6;margin:18px 0;" />\n',
  },
];

const STARTER_BODY_HTML = `<p style="margin:0 0 12px 0;">Dear <strong>{{name}}</strong>,</p>
<p style="margin:0 0 14px 0;">{{message}}</p>
<div style="background:#faf7f2;border:1px solid #e7e0d6;border-radius:10px;padding:12px 16px;font-size:13px;color:#57534e;">
  Sent from <strong>{{school}}</strong> Â· {{module}}
</div>`;

const MODE_OPTIONS = [
  {
    id: "structured",
    label: "Standard Fields",
    hint: "Use clean text fields with automatic layout & escaping.",
  },
  {
    id: "body",
    label: "HTML Body Content",
    hint: "Write custom HTML inside the selected layout header, logo & footer.",
  },
  {
    id: "full",
    label: "Full HTML Document",
    hint: "Take full control of the complete HTML email markup & inline CSS.",
  },
];

function EmailHtmlEditor({
  content,
  tokens,
  htmlTokens,
  defaultFullHtml,
  preview,
  previewError,
  isVerification,
  onUpdateField,
  onResetHtml,
}) {
  const textareaRef = useRef(null);
  const modalTextareaRef = useRef(null);
  const [isFullscreen, setFullscreen] = useState(false);
  const [modalDevice, setModalDevice] = useState("web");

  const htmlMode = content.htmlMode || "structured";
  const htmlContent = content.htmlContent || "";
  const activeTokens = htmlMode === "structured" ? tokens : htmlTokens;

  function insertAtCursor(snippet, targetRef = textareaRef) {
    const el = targetRef.current;
    const currentVal = htmlContent;
    if (!el) {
      onUpdateField("htmlContent", currentVal + snippet);
      return;
    }
    const start = el.selectionStart ?? currentVal.length;
    const end = el.selectionEnd ?? currentVal.length;
    const nextVal = currentVal.slice(0, start) + snippet + currentVal.slice(end);
    onUpdateField("htmlContent", nextVal);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  }

  function handleModeSwitch(nextMode) {
    if (nextMode === htmlMode) return;
    if (nextMode === "body" && !htmlContent.trim()) {
      const otpHint = isVerification
        ? '\n<p style="margin:12px 0;">Verification Code: <strong style="letter-spacing:3px;font-size:18px;">{{otp}}</strong></p>'
        : "";
      onUpdateField("htmlMode", nextMode, {
        htmlContent: STARTER_BODY_HTML + otpHint,
      });
      return;
    }
    if (nextMode === "full" && (!htmlContent.trim() || !/<html|<body|<!doctype/i.test(htmlContent))) {
      const baseHtml = defaultFullHtml || `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px;">{{logo}}<h1>{{heading}}</h1><p>Hello {{name}},</p><p>{{message}}</p>${isVerification ? "<p>Code: <strong>{{otp}}</strong></p>" : ""}<p>{{footer}}</p></body></html>`;
      onUpdateField("htmlMode", nextMode, { htmlContent: baseHtml });
      return;
    }
    onUpdateField("htmlMode", nextMode);
  }

  function handleLoadLayoutHtml() {
    if (!defaultFullHtml) return;
    onUpdateField("htmlMode", "full", { htmlContent: defaultFullHtml });
  }

  function renderHtmlToolbar(targetRef) {
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {HTML_SNIPPETS.map(({ id, label, icon: Icon, code }) => (
              <button
                key={id}
                type="button"
                onClick={() => insertAtCursor(code, targetRef)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-2)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400"
              >
                <Icon size={12} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {defaultFullHtml && (
              <button
                type="button"
                onClick={handleLoadLayoutHtml}
                className="inline-flex items-center gap-1 rounded-lg border border-orange-500/35 bg-orange-500/10 px-2.5 py-1 text-[11px] font-bold text-orange-600 transition hover:bg-orange-500/20 dark:text-orange-400"
                title="Copy the active layout's full HTML markup into the editor"
              >
                <Code2 size={12} />
                <span>Load Layout HTML</span>
              </button>
            )}
            <button
              type="button"
              onClick={onResetHtml}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:text-rose-600"
            >
              <RotateCcw size={12} />
              <span>Reset to Standard</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Insert token:
          </span>
          {activeTokens.map((tok) => (
            <button
              key={tok}
              type="button"
              onClick={() => insertAtCursor(`{{${tok}}}`, targetRef)}
              className="rounded-md border border-[var(--border-color)] bg-[var(--surface-1)] px-2 py-0.5 font-mono text-[11px] font-semibold text-orange-600 transition hover:border-orange-500/50 hover:bg-orange-500/10 dark:text-orange-400"
            >
              {`{{${tok}}}`}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
            Editor Mode &amp; HTML Template Tool
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {MODE_OPTIONS.find((m) => m.id === htmlMode)?.hint}
          </p>
        </div>

        {htmlMode !== "structured" && (
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-orange-500/50"
          >
            <Maximize2 size={13} className="text-orange-500" />
            <span>Open Full HTML Studio</span>
          </button>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {MODE_OPTIONS.map((mode) => {
          const active = htmlMode === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => handleModeSwitch(mode.id)}
              className={`rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? "border-orange-500 bg-orange-500/10 text-[var(--text-primary)] shadow-sm"
                  : "border-[var(--border-color)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-orange-400/50"
              }`}
            >
              <div className="text-xs font-bold">{mode.label}</div>
              <div className="mt-0.5 line-clamp-1 text-[10px] opacity-80">{mode.hint}</div>
            </button>
          );
        })}
      </div>

      {htmlMode !== "structured" && (
        <div className="space-y-2.5 pt-1">
          {renderHtmlToolbar(textareaRef)}
          <div className="relative">
            <textarea
              ref={textareaRef}
              rows={htmlMode === "full" ? 14 : 9}
              value={htmlContent}
              onChange={(e) => onUpdateField("htmlContent", e.target.value)}
              spellCheck={false}
              aria-label="HTML template content"
              placeholder={
                htmlMode === "full"
                  ? "<!DOCTYPE html><html><body>{{logo}}<h1>{{heading}}</h1><p>{{message}}</p></body></html>"
                  : "<p>Hello {{name}},</p><p>{{message}}</p>"
              }
              className="w-full rounded-xl border border-[var(--border-color)] bg-[#141312] p-3 font-mono text-xs leading-relaxed text-amber-50 focus:border-orange-500 focus:outline-none"
            />
            <span className="mt-1 block text-right font-mono text-[10px] text-[var(--text-secondary)]">
              {htmlContent.length.toLocaleString("en-IN")} / 60,000 chars Â· Scripts &amp; inline JS handlers are automatically sanitized
            </span>
          </div>
          {isVerification && !htmlContent.includes("{{otp}}") && (
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              Include <code>{"{{otp}}"}</code> inside your verification HTML content before saving.
            </p>
          )}
        </div>
      )}

      {/* Fullscreen Split-View HTML Studio Modal */}
      <Modal
        open={isFullscreen}
        onClose={() => setFullscreen(false)}
        size="2xl"
        noPadding
        showCloseButton={false}
      >
        <div className="flex h-[88vh] w-full flex-col overflow-hidden bg-[var(--surface-1)] text-[var(--text-primary)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--surface-2)] px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
                <Code2 size={18} />
              </span>
              <div>
                <h3 className="text-sm font-extrabold">HTML Template Studio</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Edit HTML content on the left and verify live email rendering on the right.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="mail-device">
                {[
                  ["web", Monitor],
                  ["phone", Smartphone],
                ].map(([id, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={modalDevice === id}
                    onClick={() => setModalDevice(id)}
                  >
                    <Icon size={14} />
                    <span>{id}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 text-xs font-bold hover:border-orange-500/40"
              >
                <X size={14} />
                <span>Done Editing</span>
              </button>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 lg:grid-cols-2">
            <div className="flex min-h-0 flex-col gap-3 border-b border-[var(--border-color)] p-4 lg:border-b-0 lg:border-r">
              {renderHtmlToolbar(modalTextareaRef)}
              <textarea
                ref={modalTextareaRef}
                value={htmlContent}
                onChange={(e) => onUpdateField("htmlContent", e.target.value)}
                spellCheck={false}
                aria-label="Fullscreen HTML code editor"
                className="min-h-0 flex-1 resize-none rounded-xl border border-[var(--border-color)] bg-[#141312] p-3.5 font-mono text-xs leading-relaxed text-amber-50 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex min-h-0 flex-col gap-2.5 bg-[var(--surface-2)]/70 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                  <Eye size={14} className="text-orange-500" />
                  <span>Live Email Preview</span>
                </span>
                {preview?.subject && (
                  <span className="truncate font-semibold text-[var(--text-secondary)]">
                    Subject: {preview.subject}
                  </span>
                )}
              </div>
              {previewError ? (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                  {previewError}
                </p>
              ) : preview ? (
                <div className="flex min-h-0 flex-1 items-stretch justify-center overflow-auto rounded-xl border border-[var(--border-color)] bg-[#faf7f2] p-2">
                  <iframe
                    sandbox=""
                    title="Fullscreen HTML Email Preview"
                    srcDoc={preview.html}
                    className={`h-full rounded-lg border-0 bg-white transition-all ${
                      modalDevice === "phone" ? "w-[375px]" : "w-full"
                    }`}
                  />
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)]">Rendering previewâ€¦</p>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

EmailHtmlEditor.propTypes = {
  content: PropTypes.object.isRequired,
  tokens: PropTypes.arrayOf(PropTypes.string).isRequired,
  htmlTokens: PropTypes.arrayOf(PropTypes.string).isRequired,
  defaultFullHtml: PropTypes.string,
  preview: PropTypes.object,
  previewError: PropTypes.string,
  isVerification: PropTypes.bool,
  onUpdateField: PropTypes.func.isRequired,
  onResetHtml: PropTypes.func.isRequired,
};

export default EmailHtmlEditor;
