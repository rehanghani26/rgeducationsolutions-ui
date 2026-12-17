import FileImage from '../../../components/ui/FileImage.jsx';
import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { getTeacherFile } from '../../../services/teacherService.js';
import { notifyApiError } from '../../../services/apiErrors.js';
import Modal from '../../../components/ui/Modal.jsx';

const AVATAR_SIZE_CLASSES = {
  sm: 'w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl text-[10px] sm:text-xs',
  md: 'w-11 h-11 rounded-xl text-xs',
  lg: 'w-14 h-14 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl text-base sm:text-xl',
  hero: 'w-14 h-14 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-xl sm:rounded-2xl text-sm sm:text-xl',
};

export function useTeacherFileUrl(teacherId, kind, fileName, selectedFile = null) {
  const [url, setUrl] = useState('');
  const [isLoading, setLoading] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    let objectUrl = '';
    setUrl('');

    if (selectedFile) {
      objectUrl = URL.createObjectURL(selectedFile);
      setUrl(objectUrl);
      setLoading(false);
    } else if (teacherId && fileName) {
      setLoading(true);
      getTeacherFile(teacherId, kind, request.signal)
        .then((blob) => {
          if (request.signal.aborted || !blob) return;
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        })
        .catch(() => {})
        .finally(() => {
          if (!request.signal.aborted) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [teacherId, kind, fileName, selectedFile]);

  return { url, isLoading };
}

export function getTeacherDisplayName(teacher) {
  if (!teacher) return 'Teacher';
  return (
    teacher.name ||
    [teacher.firstName, teacher.lastName].filter(Boolean).join(' ').trim() ||
    'Teacher'
  );
}

export function getTeacherInitials(teacher) {
  const fullName = getTeacherDisplayName(teacher);
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return ((parts[0]?.[0] || '') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();
}

export function TeacherAvatar({
  teacher,
  file = null,
  src = '',
  size = 'sm',
  className = '',
  onClick,
  children,
}) {
  const id = teacher?._id || teacher?.id;
  const photoName = teacher?.photoName;
  const shouldFetch = !src;
  const { url: fetchedUrl } = useTeacherFileUrl(
    shouldFetch && !file?.id ? id : '',
    'photo',
    shouldFetch ? photoName : '',
    shouldFetch && file instanceof Blob ? file : null
  );
  const [hasImageError, setImgError] = useState(false);

  const imageUrl = src || file?.id || fetchedUrl;
  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const fullName = getTeacherDisplayName(teacher);
  const initials = useMemo(() => getTeacherInitials(teacher), [fullName]);
  const sizeClass = AVATAR_SIZE_CLASSES[size] || AVATAR_SIZE_CLASSES.sm;
  const showImage = Boolean(imageUrl && !hasImageError);

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden bg-gradient-to-br from-orange-500 to-amber-600 text-white flex-shrink-0 flex items-center justify-center font-bold shadow-sm border border-orange-200/50 dark:border-orange-800/40 select-none ${sizeClass} ${
        onClick ? 'cursor-pointer group' : ''
      } ${className}`}
    >
      {showImage ? (
        <FileImage
          src={imageUrl}
          alt={fullName ? `${fullName} profile photo` : 'Teacher photo'}
          className={`w-full h-full object-cover ${
            onClick ? 'group-hover:scale-105 transition duration-300' : ''
          }`}
          onError={() => setImgError(true)}
          loading="lazy"
        />
      ) : (
        <span className="uppercase tracking-wider font-extrabold text-white">
          {initials}
        </span>
      )}
      {children}
    </div>
  );
}

export function TeacherFacts({ items }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 text-xs">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/80 space-y-1 min-w-0"
        >
          <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            {label}
          </dt>
          <dd className="font-bold text-slate-800 dark:text-slate-100 break-words">
            {value == null || value === '' ? '—' : value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function TeacherCredentialsDialog({
  account,
  onClose,
  created = false,
  onResetPassword,
}) {
  const [shouldShowPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  if (!account) return null;

  const username = account.username || account.employeeId || '—';
  const email = account.email || '—';
  const password = account.temporaryPassword || account.password || '';
  const displayName = account.name || username;

  const handleCopyText = async (value, label) => {
    if (!value || value === '—') return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, 'Could not copy login details.');
    }
  };

  const handleCopyAll = async () => {
    const lines = [
      `Teacher: ${displayName}`,
      `Username: ${username}`,
      `Email: ${email}`,
      password ? `Password: ${password}` : null,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedField('all');
      toast.success('Full account credentials copied to clipboard!');
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, 'Could not copy login details.');
    }
  };

  return (
    <Modal
      open={Boolean(account)}
      onClose={onClose}
      title={created ? 'Teacher Account Created' : 'Teacher DB Account Credentials'}
      subtitle={
        created
          ? 'Share these initial portal credentials securely with the faculty member'
          : 'Institutional portal login & authentication details'
      }
      size="md"
    >
      <div className="space-y-4 text-xs font-sans">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Teacher Name
              </p>
              <p className="text-sm font-extrabold text-white">{displayName}</p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck size={11} /> Active Account
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Login Username / Employee ID
              </p>
              <p className="text-sm font-mono font-bold text-orange-400 truncate">
                {username}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(username, 'Username')}
              className="flex items-center gap-1 text-[11px] font-semibold text-orange-400 hover:text-orange-300 bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded-md shrink-0 cursor-pointer"
            >
              {copiedField === 'Username' ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedField === 'Username' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase">
                Login Email Address
              </p>
              <p className="text-sm font-mono text-slate-200 truncate">{email}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(email, 'Email')}
              className="flex items-center gap-1 text-[11px] font-semibold text-orange-400 hover:text-orange-300 bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded-md shrink-0 cursor-pointer"
            >
              {copiedField === 'Email' ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedField === 'Email' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] font-bold text-emerald-400 uppercase">
                {created ? 'Generated Initial Password' : 'Portal Password'}
              </p>
              {password && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="flex items-center gap-1 text-[11px] font-bold text-slate-400 hover:text-white cursor-pointer"
                >
                  {shouldShowPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{shouldShowPassword ? 'Hide Password' : 'Reveal Password'}</span>
                </button>
              )}
            </div>

            <div className="text-sm sm:text-base font-mono font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg select-all flex items-center justify-between gap-2">
              <span className="truncate">
                {password
                  ? shouldShowPassword
                    ? password
                    : '•••••••••••• (Protected)'
                  : 'Encrypted in database (use Reset Password)'}
              </span>
              {password && (
                <button
                  type="button"
                  onClick={() => handleCopyText(password, 'Password')}
                  className="flex items-center gap-1 text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/20 px-2.5 py-1 rounded shrink-0 cursor-pointer"
                >
                  {copiedField === 'Password' ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedField === 'Password' ? 'Copied!' : 'Copy Pass'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={handleCopyAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs shadow-md shadow-orange-500/25 cursor-pointer"
          >
            {copiedField === 'all' ? <Check size={14} /> : <Copy size={14} />}
            <span>
              {copiedField === 'all' ? 'All Credentials Copied!' : 'Copy All Credentials'}
            </span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            {onResetPassword && (
              <button
                type="button"
                onClick={onResetPassword}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400 hover:bg-orange-500/25 border border-orange-500/30 font-bold text-xs transition cursor-pointer"
              >
                <KeyRound size={14} />
                <span>Reset Password</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs hover:bg-slate-700 cursor-pointer"
            >
              {created ? 'Open Profile' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
