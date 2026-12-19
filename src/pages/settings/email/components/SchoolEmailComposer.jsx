import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Activity, ArrowLeft, CheckCircle2, Eye, RefreshCw, Send, Users } from "lucide-react";
import api from "../../../../services/api.js";
import ConfirmationBox from "../../../../components/ui/ConfirmationBox.jsx";
import { Input, SelectInput, TextareaInput } from "../../../../components/ui/FormControls.jsx";

const endpoint = "/erp/settings/email";
const groups = [
  ["selected", "Choose specific people"],
  ["students", "All active students"],
  ["teachers", "All active teachers"],
  ["users", "All user accounts"],
  ["everyone", "Everyone (students, teachers & staff)"],
].map(([value, label]) => ({ value, label }));

function SchoolEmailComposer({
  initial,
  storageKey,
  initialType = "custom",
  onMailingSent,
  onOpenMonitoring,
}) {
  const safeInitialType =
    initialType && initialType !== "verification" ? initialType : "custom";
  const [type, setType] = useState(safeInitialType);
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
    try {
      return JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  const mounted = useRef(true);
  const sending = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (initialType && initialType !== "verification") {
      setType(initialType);
    }
  }, [initialType]);

  useEffect(() => {
    const controller = new AbortController();
    setDirectory([]);
    setIds([]);
    setDirectoryError("");
    if (group === "selected") {
      api
        .get(endpoint + "/recipients", { params: { type }, signal: controller.signal })
        .then(({ data }) => {
          if (!controller.signal.aborted) setDirectory(data.data || []);
        })
        .catch((err) => {
          if (!controller.signal.aborted) setDirectoryError(err.message);
        });
    }
    return () => controller.abort();
  }, [type, group, retry]);

  const types = initial.types
    .filter((item) => item.id !== "verification")
    .map((item) => ({ value: item.id, label: item.label }));
  const people = directory.map((p) => ({
    value: p.id,
    label: `${p.name} · ${p.email} (${p.group})`,
  }));
  const disabledModules = initial?.configuration?.disabledModules || [];
  const isTypeDisabled = disabledModules.includes(type);
  const canReview =
    initial.ready &&
    initial.emailEnabled &&
    !isTypeDisabled &&
    title.trim() &&
    message.trim() &&
    (group !== "selected" || ids.length > 0);

  async function prepare() {
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(endpoint + "/mailings", { type, group, ids, title, message });
      setReview(data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deliver(start) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setConfirm(false);
    setError("");
    setReview(null);
    let progress = {
      id: start.id,
      offset: start.offset,
      total: start.total,
      title: start.title,
      accepted: start.accepted,
      failed: start.failed,
      unknown: start.unknown || 0,
    };
    try {
      setJob(progress);
      sessionStorage.setItem(storageKey, JSON.stringify(progress));
      while (mounted.current && progress.offset < progress.total) {
        const { data } = await api.post(endpoint + "/mailings/" + progress.id + "/send", {
          offset: progress.offset,
        });
        progress = data.data;
        sessionStorage.setItem(storageKey, JSON.stringify(progress));
        if (mounted.current) setJob(progress);
      }
      if (mounted.current && progress.offset >= progress.total) {
        onMailingSent?.();
      }
    } catch (err) {
      if (mounted.current) setError(err.response?.data?.message || err.message);
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  if (job) {
    const isFinished = job.offset >= job.total;
    const pct = job.total > 0 ? Math.round((job.offset / job.total) * 100) : 0;
    return (
      <section className="mail-panel space-y-4" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
              {isFinished ? <CheckCircle2 size={18} /> : <Send size={18} />}
            </span>
            <div>
              <h3 className="text-sm font-extrabold">{job.title}</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                {isFinished ? "Campaign delivery completed" : "Sending batches via AWS SES…"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-bold">
            {pct}% ({job.offset}/{job.total})
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            ["Accepted", job.accepted, "text-emerald-600 dark:text-emerald-400"],
            ["Failed", job.failed, job.failed > 0 ? "text-rose-600 dark:text-rose-400" : "text-[var(--text-primary)]"],
            ["Remaining", job.total - job.offset, "text-orange-600 dark:text-orange-400"],
            ["Unconfirmed", job.offset - job.accepted - job.failed, "text-[var(--text-secondary)]"],
          ].map(([lbl, val, cls]) => (
            <div key={lbl} className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)]/60 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">{lbl}</div>
              <div className={`mt-0.5 text-lg font-extrabold tabular-nums ${cls}`}>{val}</div>
            </div>
          ))}
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        {error && <p role="alert">{error}</p>}

        <div className="flex flex-wrap items-center gap-2">
          {!isFinished && (
            <button className="mail-primary" disabled={busy} onClick={() => deliver(job)}>
              <RefreshCw size={14} className={busy ? "animate-spin" : ""} />
              <span>{busy ? "Sending…" : "Resume sending"}</span>
            </button>
          )}
          <button
            className="mail-button"
            disabled={busy}
            onClick={() => {
              sessionStorage.removeItem(storageKey);
              setJob(null);
              setError("");
            }}
          >
            {!isFinished ? "Stop this mailing" : "Compose another message"}
          </button>
          {onOpenMonitoring && (
            <button type="button" className="mail-button" onClick={onOpenMonitoring}>
              <Activity size={14} className="text-orange-500" />
              <span>View in Monitoring Timeline</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  if (review) {
    return (
      <section className="mail-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold">Review Email &amp; Audience</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>{review.total} unique recipients</strong> Â· Sample preview for{" "}
              <span className="font-mono">{review.sampleRecipient}</span>
            </p>
          </div>
          <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-600 dark:text-orange-400">
            Ready to send
          </span>
        </div>

        <div className="mail-envelope">
          <div className="mail-subject">
            <span>Subject</span>
            {review.subject}
          </div>
          <iframe sandbox="" title="Composed email" srcDoc={review.html} className="mail-preview" />
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="mail-button" onClick={() => setReview(null)}>
            <ArrowLeft size={14} /> Back to draft
          </button>
          <button className="mail-primary" onClick={() => setConfirm(true)}>
            <Send size={15} /> Send to {review.total} recipients
          </button>
        </div>

        {confirm && (
          <ConfirmationBox
            heading="Send this mailing?"
            confirmationMessage={`Send â€œ${review.subject}â€ to ${review.total} unique recipients?`}
            leftButtonName="Cancel"
            rightButtonName="Send now"
            onLeftButtonClick={() => setConfirm(false)}
            onRightButtonClick={() => deliver(review)}
          />
        )}
      </section>
    );
  }

  return (
    <section className="mail-panel space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500/15 text-orange-500">
            <Users size={18} />
          </span>
          <div>
            <h3 className="text-sm font-extrabold">Compose School Mailing</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Send targeted announcements or circulars using your active template layout and school logo.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectInput
          label="Saved message template"
          options={types}
          value={type}
          onValueChange={setType}
          showPlaceholder={false}
        />
        <SelectInput
          label="Audience"
          options={groups}
          value={group}
          onValueChange={setGroup}
          showPlaceholder={false}
        />
      </div>

      {group === "selected" && (
        <SelectInput
          label={`Find students, users or teachers (${directory.length} eligible)`}
          multiple
          value={ids}
          options={people}
          onValueChange={setIds}
        />
      )}

      {directoryError && (
        <p role="alert">
          {directoryError}{" "}
          <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>
            Retry
          </button>
        </p>
      )}

      <Input
        label="Message subject / title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g. Annual Sports Day Invitation"
      />
      <TextareaInput
        rows={6}
        label="Message content"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Write the full announcement or notice for recipients…"
      />

      {(!initial.ready || !initial.emailEnabled || isTypeDisabled) && (
        <p className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
          {!initial.emailEnabled
            ? "School email delivery is disabled on Email Home. Enable Email before composing or sending."
            : isTypeDisabled
              ? "Email delivery is currently disabled for the selected template module. Enable it in Email Studio first."
              : "Configure server SMTP credentials in Notification Settings before sending."}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="mail-primary" disabled={!canReview || busy} onClick={prepare}>
          <Eye size={15} />
          <span>{busy ? "Preparing preview…" : "Review recipients & preview email"}</span>
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
    </section>
  );
}

SchoolEmailComposer.propTypes = {
  initial: PropTypes.object.isRequired,
  storageKey: PropTypes.string.isRequired,
  initialType: PropTypes.string,
  onMailingSent: PropTypes.func,
  onOpenMonitoring: PropTypes.func,
};

export default SchoolEmailComposer;
