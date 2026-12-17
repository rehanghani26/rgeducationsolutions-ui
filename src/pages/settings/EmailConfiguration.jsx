import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Bell, BookOpen, CalendarCheck, FileText, GraduationCap, KeyRound, Mail, Megaphone, Monitor, Pencil, Receipt, Save, Send, ShieldCheck, Smartphone, Users, Wallet } from "lucide-react";
import api from "../../services/api.js";
import { Input, SwitchInput, TextareaInput } from "../../components/ui/FormControls.jsx";
import SchoolEmailComposer from "./SchoolEmailComposer.jsx";
import "./emailStudio.css";

const endpoint = "/erp/settings/email";
const button = "mail-button";
const icons = { verification: KeyRound, feeReminder: Wallet, fees: Receipt, notices: Megaphone, exams: BookOpen,
  results: GraduationCap, teachers: Users, custom: Mail, attendance: CalendarCheck, leave: FileText, security: ShieldCheck };
const fields = [["subject", "Subject"], ["heading", "Heading"], ["body", "Message body"], ["button", "Portal button"], ["footer", "Signature"]];
const tabs = [["templates", "Template library"], ["compose", "Compose email"], ["rules", "Sending rules"]];

function EmailEditor({ initial, reload, initialRecipient, storageKey }) {
  const [draft, setDraft] = useState(initial.configuration);
  const [saved, setSaved] = useState(initial.configuration);
  const [tab, setTab] = useState("templates");
  const [typeId, setTypeId] = useState("verification");
  const [edit, setEdit] = useState(false);
  const [device, setDevice] = useState("web");
  const [recipient, setRecipient] = useState(initialRecipient);
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const type = initial.types.find(t => t.id === typeId);
  const Icon = icons[typeId] || Mail;
  const selection = draft.byType[typeId];
  const active = selection?.active || type.presets[0].id;
  const preset = type.presets.find(p => p.id === active);
  const content = selection ? { ...preset, ...selection.edits[active] } : initial.current[typeId];
  const tokens = typeId === "verification" ? [...initial.tokens, "otp", "minutes"] : initial.tokens;
  const groups = [...new Set(initial.events.map(e => e.group))];
  const isDirty = draft !== saved;
  useEffect(() => {
    if (tab !== "templates") return;
    const abort = new AbortController();
    setPreview(null); setPreviewError("");
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post(endpoint + "/preview", { type: typeId, configuration: draft }, { signal: abort.signal });
        if (!abort.signal.aborted) setPreview(data.data);
      } catch (err) {
        if (!abort.signal.aborted) setPreviewError(err.response?.data?.message || err.message);
      }
    }, 240);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [draft, typeId, tab]);

  function choose(activeId, field, value) {
    const edits = { ...selection?.edits };
    if (field) edits[activeId] = Object.fromEntries(fields.map(([key]) => [key, key === field ? value : content[key]]));
    setDraft({ ...draft, byType: { ...draft.byType, [typeId]: { active: activeId, edits } } });
  }
  function selectType(id) {
    setTypeId(id);
    setEdit(false);
    setError("");
  }
  async function submit(action) {
    setBusy(action); setError("");
    try {
      if (action === "save") {
        const { data } = await api.put(endpoint, draft);
        setSaved(data.data.configuration); setDraft(data.data.configuration);
        toast.success("School email settings saved.");
      } else {
        await api.post(endpoint + "/test", { configuration: draft, type: typeId, recipient: recipient.trim() });
        toast.success("Amazon SES accepted the test email.");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message);
      if (action === "save" && err.response?.status === 409) setConflict(true);
    } finally { setBusy(""); }
  }
  return <div className="email-studio">
    <div className="mail-heading"><div className="min-w-0"><div className="flex items-center gap-2"><Mail size={19}/><h2>School email</h2></div>
      <p className="truncate">{initial.sender || "Sender unconfigured"}</p></div>
      {tab !== "compose" && <button className="mail-primary" disabled={!isDirty || !!busy || conflict} onClick={() => submit("save")}><Save size={15}/>{busy === "save" ? "Saving…" : "Save changes"}</button>}</div>
    <nav className="mail-tabs" aria-label="Email workspace">{tabs.map(([id,label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</nav>
    {error && <p role="alert">{error}</p>}
    {conflict && <button className={button} onClick={reload}>Discard draft and reload</button>}
    {tab === "compose" && <SchoolEmailComposer initial={initial} storageKey={storageKey} />}
    {tab === "rules" && <div className="mail-panel"><h3>Automatic emails</h3><p className="mail-muted">Choose which school events may send a notification email. Student verification sends when a code is requested.</p>
      <div className="mail-rules">{groups.map(group => <fieldset key={group}><legend>{group}</legend>{initial.events.filter(e => e.group === group).map(e =>
        <SwitchInput key={e.key} className="w-full justify-between py-1" label={e.label} checked={!draft.disabledEvents.includes(e.key)}
          onChange={ev => setDraft({ ...draft, disabledEvents: ev.target.checked ? draft.disabledEvents.filter(k => k !== e.key) : [...draft.disabledEvents, e.key] })} />)}</fieldset>)}</div></div>}
    {tab === "templates" && <fieldset disabled={!!busy} className="mail-layout">
      <aside className="mail-library"><h3>Message types</h3>
        <select aria-label="Message type" value={typeId} onChange={event => selectType(event.target.value)}>{initial.types.map(item =>
          <option key={item.id} value={item.id}>{item.label}</option>)}</select>
        <div>{initial.types.map(item => {
        const Glyph = icons[item.id] || Bell;
        return <button key={item.id} aria-pressed={typeId === item.id} onClick={() => selectType(item.id)}><Glyph size={16}/>{item.label}</button>;
      })}</div></aside>
      <div className="min-w-0 space-y-4">
        <section className="mail-panel"><div className="mail-section-head"><span className="mail-icon"><Icon size={20}/></span><div><h3>{type.label}</h3><p className="mail-muted">Choose the preset your school will send.</p></div></div>
          <div className="mail-presets">{type.presets.map(p => <button key={p.id} aria-pressed={p.id === active} onClick={() => choose(p.id)}>
            <span className={"mail-swatch swatch-" + p.id} aria-hidden="true"><i/><b/><b/></span><span>{p.name}</span></button>)}</div>
          <div className="mail-section-head justify-between"><strong>{preset.name}</strong><button className={button} aria-expanded={edit} onClick={() => setEdit(!edit)}><Pencil size={14}/>{edit ? "Close editor" : "Edit template"}</button></div>
          {edit && <div className="mt-4 space-y-3"><p className="mail-muted">Available fields: {tokens.map(t => "{{" + t + "}}").join(" · ")}</p>
            {fields.filter(([key]) => type.route || key !== "button").map(([field, label]) => {
              const Field = field === "body" || field === "footer" ? TextareaInput : Input;
              return <Field key={field} label={label} value={content[field]} onChange={e => choose(active, field, e.target.value)} />;
            })}</div>}
        </section>
        <section className="mail-panel"><div className="mail-section-head justify-between"><h3>Email preview</h3><div className="mail-device">{[["web", Monitor], ["phone", Smartphone]].map(([id, Glyph]) =>
          <button key={id} aria-label={id + " preview"} aria-pressed={device === id} onClick={() => setDevice(id)}><Glyph size={16}/>{id}</button>)}</div></div>
          {previewError ? <p role="alert">{previewError}</p> : preview ? <div className="mail-canvas"><div className={"mail-envelope " + device}>
            <div className="mail-subject"><span>Subject</span>{preview.subject}</div><iframe sandbox="" title="Email preview" className="mail-preview" srcDoc={preview.html}/></div></div> : <p role="status">Updating preview…</p>}
          <div className="mail-test"><Input type="email" label="Test recipient" value={recipient} onChange={e => setRecipient(e.target.value)} />
            <button
              className={button}
              disabled={!recipient.trim() || !initial.ready || !preview || !!busy}
              title={!initial.ready
                ? `Server email SMTP is not configured${initial.missingEnv?.length ? `: ${initial.missingEnv.join(", ")}` : "."}`
                : !recipient.trim()
                  ? "Enter a test recipient email address"
                  : !preview
                    ? "Wait for email preview to finish rendering"
                    : "Send test email"}
              onClick={() => submit("test")}
            >
              <Send size={15}/>Send test email
            </button>
          </div>
          {!initial.ready && (
            <p className="mail-muted mt-2" role="status">
              Test sending is disabled because the backend server is missing or has placeholder SMTP configuration
              {initial.missingEnv?.length ? ` (${initial.missingEnv.join(", ")})` : " (SES_SMTP_HOST, SES_SMTP_USER, SES_SMTP_PASS, EMAIL_FROM)"}.
            </p>
          )}
        </section>
      </div>
    </fieldset>}
  </div>;
}

function EmailConfiguration() {
  const user = useSelector(state => state.auth?.user);
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision(value => value + 1);

  useEffect(() => {
    const abort = new AbortController();
    setInitial(null);
    setError("");
    api.get(endpoint, { signal: abort.signal }).then(({ data }) => {
      if (!abort.signal.aborted) setInitial(data.data);
    }).catch(err => {
      if (!abort.signal.aborted) setError(err.response?.data?.message || "Unable to load email settings.");
    });
    return () => abort.abort();
  }, [revision, user?.schoolId]);

  if (error) return <div role="alert">{error} <button className={button} onClick={reload}>Retry</button></div>;
  if (!initial) return <p role="status">Loading email configuration…</p>;
  return <EmailEditor initial={initial} reload={reload} initialRecipient={user?.email || ""} storageKey={"rges-mailing-" + user?.schoolId + "-" + (user?._id || user?.id || user?.email)} />;
}

export default EmailConfiguration;
