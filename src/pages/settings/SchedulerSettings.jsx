import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../../services/api.js';
import { Input, SwitchInput } from '../../components/ui/FormControls.jsx';
import { FormSkeleton } from '../../components/ui/Loader.jsx';
import Button from '../../components/ui/Button.jsx';

const jobs = [
  {
    key: 'notice',
    title: 'Notice scheduler',
    description: 'Publish scheduled notices, send their notifications and update expired notices.',
    path: '/settings/notice',
    link: 'Manage notice dates',
  },
  {
    key: 'fees',
    title: 'Fee scheduler',
    description: 'Check overdue fees, apply configured late fines and send fee reminders.',
    path: '/settings/finance',
    link: 'Manage fee rules',
  },
  {
    key: 'rollover',
    title: 'Academic rollover scheduler',
    description: 'Prepare the next session and run eligible student promotions.',
    path: '/settings/session',
    link: 'Manage rollover times',
  },
  {
    key: 'birthday',
    title: 'Birthday wish scheduler',
    description: 'Send automatic birthday wish emails and in-app alerts to students, teachers, and staff.',
    path: '/settings/email/birthday',
    link: 'Customize birthday email',
  },
];
// Describe the school background jobs and link to their existing module settings.

export default function SchedulerSettings() {
  const [form, setForm] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  async function loadSettings() {
    setIsLoading(true);
    try {
      const response = await api.get('/erp/settings/scheduler');
      setForm(response.data.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not load scheduler settings.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);
  // Load the school's saved settings when this page opens.

  function updateJob(key, field, value) {
    setForm((previous) => ({
      ...previous,
      [key]: { ...previous[key], [field]: value },
    }));
  }
  // Update only the selected job's switch or interval.

  async function handleSave(event) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const payload = { enabled: form.enabled };
      for (const { key } of jobs) {
        payload[key] = { ...form[key], intervalMinutes: Number(form[key].intervalMinutes) };
      }
      const response = await api.put('/erp/settings/scheduler', payload);
      setForm(response.data.data);
      toast.success('Scheduler settings saved.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save scheduler settings.');
    } finally {
      setIsSaving(false);
    }
  }
  // Convert interval inputs to numbers and save the complete school configuration.

  if (isLoading) return <FormSkeleton />;
  if (!form) return <Button variant="secondary" onClick={loadSettings}>Retry</Button>;

  const schoolStatus = form.enabled ? 'On' : 'Off';
  const jobRows = jobs.map((job) => ({
    ...job,
    status: form.enabled && form[job.key].enabled ? 'On' : 'Paused',
  }));
  // Show the effective status of every job, including the school-wide switch.

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {/* The main switch starts or pauses all jobs for the school. */}
      <div className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 space-y-2">
        <SwitchInput
          label={`School scheduler · ${schoolStatus}`}
          description="Enable or pause all automatic school jobs. Changes take effect on the next scheduler check after saving."
          checked={form.enabled}
          disabled={isSaving}
          onChange={(event) => setForm({ ...form, enabled: event.target.checked })}
        />
        <p className="text-xs text-[var(--text-secondary)]">
          The server checks for work every 30 seconds. A job already in progress will finish.
        </p>
        <p className="text-xs text-[var(--text-secondary)]">Intervals are in minutes. 0.5 = 30 seconds, 60 = 1 hour, 360 = 6 hours.</p>
      </div>

      {/* Edit the on/off switch and the time between runs independently for each job. */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {jobRows.map(({ key, title, description, path, link, status }) => (
          <section key={key} className="rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 space-y-4">
            <SwitchInput
              label={`${title} · ${status}`}
              description={description}
              checked={form[key].enabled}
              disabled={isSaving}
              onChange={(event) => updateJob(key, 'enabled', event.target.checked)}
            />
            <Input
              type="number"
              label="Run every (minutes)"
              min={0.5}
              step={0.5}
              required
              disabled={isSaving}
              value={form[key].intervalMinutes}
              onChange={(event) => updateJob(key, 'intervalMinutes', event.target.value)}
            />
            <Link to={path} className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline">{link}</Link>
          </section>
        ))}
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={isSaving}>
          {isSaving ? 'Saving...' : 'Save scheduler settings'}
        </Button>
      </div>
    </form>
  );
}
