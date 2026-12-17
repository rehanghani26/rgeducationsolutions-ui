import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import api from "../../services/api.js";
import ConfirmationBox from "../../components/ui/ConfirmationBox.jsx";
import { Input, SelectInput, TextareaInput } from "../../components/ui/FormControls.jsx";

const endpoint = "/erp/settings/email";
const groups = [
  ["selected", "Choose people"], ["students", "All students"], ["teachers", "All teachers"],
  ["users", "All user accounts"], ["everyone", "All students, teachers and users"],
].map(([value, label]) => ({ value, label }));

export default function SchoolEmailComposer({ initial, storageKey }) {
  const [type, setType] = useState("custom");
  const [group, setGroup] = useState("selected");
  const [directory, setDirectory] = useState([]);
  const [ids, setIds] = useState([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [review, setReview] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [directoryError, setDirectoryError] = useState("");
  const [job, setJob] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey)); } catch { return null; }
  });
  const mounted = useRef(true);
  const sending = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController();
    setDirectory([]); setIds([]); setDirectoryError("");
    if (group === "selected") api.get(endpoint + "/recipients", { params: { type }, signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setDirectory(data.data); })
      .catch(err => { if (!controller.signal.aborted) setDirectoryError(err.message); });
    return () => controller.abort();
  }, [type, group, retry]);
  const types = initial.types.filter(item => item.id !== "verification").map(item => ({ value: item.id, label: item.label }));
  const people = directory.map(p => ({ value: p.id, label: p.name + " · " + p.email + " (" + p.group + ")" }));
  const canReview = initial.ready && initial.emailEnabled && title.trim() && message.trim() && (group !== "selected" || ids.length > 0);

  async function prepare() {
    setError(""); setBusy(true);
    try {
      const { data } = await api.post(endpoint + "/mailings", { type, group, ids, title, message });
      setReview(data.data);
    } catch (err) { setError(err.response?.data?.message || err.message); }
    finally { setBusy(false); }
  }

  async function deliver(start) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true); setConfirm(false); setError(""); setReview(null);
    let progress = { id: start.id, offset: start.offset, total: start.total, title: start.title,
      accepted: start.accepted, failed: start.failed, unknown: start.unknown || 0 };
    try {
      setJob(progress);
      sessionStorage.setItem(storageKey, JSON.stringify(progress));
      while (mounted.current && progress.offset < progress.total) {
        const { data } = await api.post(endpoint + "/mailings/" + progress.id + "/send", { offset: progress.offset });
        progress = data.data;
        sessionStorage.setItem(storageKey, JSON.stringify(progress));
        if (mounted.current) setJob(progress);
      }
    } catch (err) { if (mounted.current) setError(err.response?.data?.message || err.message); }
    finally { sending.current = false; if (mounted.current) setBusy(false); }
  }
  if (job) return <section className="mail-panel space-y-4" aria-live="polite">
    <h3>{job.title}</h3><p>{job.accepted} accepted · {job.failed} failed · {job.total - job.offset} remaining · {job.offset - job.accepted - job.failed} unconfirmed</p>
    <progress value={job.offset} max={job.total} className="w-full accent-orange-500" />
    {error && <p role="alert">{error}</p>}
    {job.offset < job.total && <button className="mail-primary" disabled={busy} onClick={() => deliver(job)}>{busy ? "Sending…" : "Resume sending"}</button>}
    <button className="mail-button" disabled={busy} onClick={() => { sessionStorage.removeItem(storageKey); setJob(null); setError(""); }}>{job.offset < job.total ? "Stop this mailing" : "New message"}</button>
  </section>;
  if (review) return <section className="mail-panel space-y-4">
    <h3>Review mailing</h3><p><strong>{review.total} unique recipients</strong> · Preview for {review.sampleRecipient}</p>
    <strong>{review.subject}</strong><iframe sandbox="" title="Composed email" srcDoc={review.html} className="mail-preview" />
    <div className="flex flex-wrap gap-2"><button className="mail-button" onClick={() => setReview(null)}>Back to draft</button>
      <button className="mail-primary" onClick={() => setConfirm(true)}><Send size={16} />Send mailing</button></div>
    {confirm && <ConfirmationBox heading="Send this mailing?" confirmationMessage={"Send “" + review.subject + "” to " + review.total + " unique recipients?"}
      leftButtonName="Cancel" rightButtonName="Send now" onLeftButtonClick={() => setConfirm(false)} onRightButtonClick={() => deliver(review)} />}
  </section>;
  return <section className="mail-panel space-y-4">
    <h3>Compose a school email</h3>
    <div className="grid gap-4 sm:grid-cols-2"><SelectInput label="Saved message template" options={types} value={type} onValueChange={setType} showPlaceholder={false} />
      <SelectInput label="Audience" options={groups} value={group} onValueChange={setGroup} showPlaceholder={false} /></div>
    {group === "selected" && <SelectInput label="Find students, users or teachers" multiple value={ids} options={people} onValueChange={setIds} />}
    {directoryError && <p role="alert">{directoryError} <button onClick={() => setRetry(n => n + 1)}>Retry</button></p>}
    <Input label="Message title" value={title} onChange={e => setTitle(e.target.value)} />
    <TextareaInput rows={5} label="Message" value={message} onChange={e => setMessage(e.target.value)} />
    {(!initial.ready || !initial.emailEnabled) && <p>Enable school email alerts and configure the server connection to send.</p>}
    <button className="mail-primary" disabled={!canReview || busy} onClick={prepare}>{busy ? "Preparing…" : "Review recipients and email"}</button>
    {error && <p role="alert">{error}</p>}
  </section>;
}
