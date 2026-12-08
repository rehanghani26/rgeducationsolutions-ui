import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { resetTeacherPassword } from '../../../services/teacherService.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import { CheckboxInput, Input } from '../../../components/ui/FormControls.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import Button from '../../../components/ui/Button.jsx';
import { getTeacherDisplayName } from './TeacherProfileParts.jsx';

const generateTeacherPassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  const digits = Math.floor(100 + Math.random() * 900);
  return `Tch@${rand}${digits}`;
};

export default function ResetTeacherPasswordModal({
  open,
  teacher,
  onClose,
  onSuccess,
}) {
  const [password, setPassword] = useState('');
  const [shouldShowPassword, setShowPassword] = useState(true);
  const [shouldForcePasswordChange, setForcePasswordChange] = useState(false);
  const [isLoading, setLoading] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [resetResult, setResetResult] = useState(null);

  useEffect(() => {
    if (open) {
      setPassword(generateTeacherPassword());
      setShowPassword(true);
      setForcePasswordChange(false);
      setResetResult(null);
      setCopiedField('');
    }
  }, [open, teacher]);

  if (!teacher) return null;

  const targetId = teacher._id || teacher.id || teacher.employeeId;
  const fullName = getTeacherDisplayName(teacher);

  const handleGenerateRandom = () => {
    setPassword(generateTeacherPassword());
    setShowPassword(true);
  };

  const handleCopy = async (text, fieldName) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      toast.success(`Copied ${fieldName} to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, 'Could not copy to clipboard.');
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!password || password.trim().length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    try {
      const res = await resetTeacherPassword(targetId, {
        password,
        forcePasswordChange: shouldForcePasswordChange,
      });

      const account = res?.account || res?.data?.account || {};
      setResetResult({
        employeeId: account.employeeId || teacher.employeeId || '—',
        email: account.email || teacher.email || '',
        password: account.temporaryPassword || password,
      });

      if (onSuccess) onSuccess(res);
    } catch (err) {
      notifyApiError(err, 'Failed to reset teacher password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Reset Teacher Password"
      subtitle={`Configure new portal credentials for ${fullName}`}
      size="md"
    >
      <div className="space-y-5">
        {/* Teacher Context Card */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-sm shrink-0 border border-orange-200 dark:border-orange-800/60">
              {fullName.charAt(0).toUpperCase() || 'T'}
            </div>
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {fullName}
              </h4>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                ID:{' '}
                <span className="font-mono text-orange-600 dark:text-orange-400">
                  {teacher.employeeId || '—'}
                </span>
                {teacher.designation && ` • ${teacher.designation}`}
                {teacher.department && ` (${teacher.department})`}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
              <ShieldCheck size={11} /> {teacher.status === 'inactive' ? 'Inactive' : 'Active'}
            </span>
          </div>
        </div>

        {resetResult ? (
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200 font-extrabold text-xs">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>Password Reset Successfully!</span>
              </div>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                Provide the teacher with these updated portal login credentials:
              </p>

              <div className="space-y-2 pt-1 font-mono text-xs">
                <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-sans">
                      Employee ID / Username
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white select-all">
                      {resetResult.employeeId}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(resetResult.employeeId, 'Employee ID')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition cursor-pointer"
                    title="Copy Employee ID"
                  >
                    {copiedField === 'Employee ID' ? (
                      <Check size={14} className="text-emerald-500" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>

                {resetResult.email && (
                  <div className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block font-sans">
                        Teacher Email
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white select-all truncate block">
                        {resetResult.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(resetResult.email, 'Email')}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition cursor-pointer"
                      title="Copy Email"
                    >
                      {copiedField === 'Email' ? (
                        <Check size={14} className="text-emerald-500" />
                      ) : (
                        <Copy size={14} />
                      )}
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between p-2.5 bg-emerald-100/60 dark:bg-emerald-900/30 rounded-xl border border-emerald-300 dark:border-emerald-700/80">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block font-sans">
                      New Password
                    </span>
                    <span className="font-extrabold text-emerald-950 dark:text-emerald-200 select-all tracking-wider text-sm">
                      {resetResult.password}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(resetResult.password, 'Password')}
                    className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-800/50 transition cursor-pointer"
                    title="Copy Password"
                  >
                    {copiedField === 'Password' ? (
                      <Check size={14} className="text-emerald-600" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={onClose} variant="primary">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleGenerateRandom}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 transition cursor-pointer"
                >
                  <Wand2 size={12} />
                  <span>Auto-generate</span>
                </button>
              </div>

              <div className="relative">
                <Input
                  type={shouldShowPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter min. 6 characters"
                  required
                  minLength={6}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-3.5 pr-20 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                    title={shouldShowPassword ? 'Hide password' : 'Show password'}
                  >
                    {shouldShowPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(password, 'Password')}
                    className="p-1 rounded-lg text-slate-400 hover:text-orange-600 transition"
                    title="Copy to clipboard"
                  >
                    {copiedField === 'Password' ? (
                      <Check size={14} className="text-emerald-500" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700/80">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300 select-none">
                <CheckboxInput
                  checked={shouldForcePasswordChange}
                  onChange={(e) => setForcePasswordChange(e.target.checked)}
                  className="rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                <span className="font-semibold">
                  Prompt teacher to change password upon next login
                </span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={isLoading}
                icon={<KeyRound size={14} />}
              >
                Reset Password
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
