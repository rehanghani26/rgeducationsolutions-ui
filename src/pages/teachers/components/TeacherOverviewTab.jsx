import { useState } from 'react';
import { differenceInYears, format } from 'date-fns';
import {
  Briefcase,
  Cake,
  Check,
  CheckCircle2,
  Copy,
  Droplet,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { TEACHER_ROLE_OPTIONS } from '../../../constants/teacherOptions.js';
import { LOGIN_RESTRICTION_OPTIONS } from '../../../constants/commonOptions.js';
import { addressValue, formatStoredAddress } from '../../../utils/addressReference.js';
import { formatDateShort } from '../../../utils/formatters.js';

const ROLE_LABELS = Object.fromEntries(
  TEACHER_ROLE_OPTIONS.map(({ value, label }) => [value, label])
);

const RESTRICTION_LABELS = Object.fromEntries(
  LOGIN_RESTRICTION_OPTIONS.map(({ value, label }) => [value, label])
);

const formatAadhaar = (val, reveal = true) => {
  if (!val) return '—';
  const clean = String(val).replace(/\s+/g, '');
  if (!reveal) {
    return `•••• •••• ${clean.slice(-4)}`;
  }
  if (clean.length === 12) {
    return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
  }
  return val;
};

export default function TeacherOverviewTab({
  teacher,
  photoUrl,
  aadhaarPdfUrl,
  isAadhaarLoading,
  copiedField,
  onCopy,
  onOpenPhotoModal,
  onOpenPdfModal,
  onDownloadAadhaar,
  isDownloadingAadhaar,
}) {
  const [shouldRevealAadhaar, setRevealAadhaar] = useState(false);

  const firstName =
    teacher.firstName || teacher.name?.split(' ')[0] || '—';
  const lastName =
    teacher.lastName || teacher.name?.split(' ').slice(1).join(' ') || '—';
  const phone = teacher.phone || teacher.contactNumber || '';
  const addressText = formatStoredAddress(addressValue(teacher));
  const teacherAge = teacher.dob
    ? (() => {
        try {
          return differenceInYears(new Date(), new Date(teacher.dob));
        } catch {
          return null;
        }
      })()
    : null;
  const formattedDob = teacher.dob
    ? (() => {
        try {
          return format(new Date(teacher.dob), 'dd MMM yyyy');
        } catch {
          return formatDateShort(teacher.dob);
        }
      })()
    : '—';

  const roleLabel = ROLE_LABELS[teacher.role] || teacher.role || 'Teacher';
  const restrictionLabel =
    RESTRICTION_LABELS[teacher.loginRestriction] ||
    teacher.loginRestriction ||
    'No restrictions';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Government & Identity Proof Card */}
      <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-gradient-to-br from-orange-50/70 via-stone-50 to-amber-50/40 dark:from-stone-800/80 dark:via-stone-900 dark:to-orange-950/40 border border-orange-100 dark:border-orange-900/50 shadow-sm space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-orange-100/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 sm:p-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 shrink-0">
              <ShieldCheck size={18} className="sm:w-5 sm:h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span>Government Identity Verification (UIDAI)</span>
                {teacher.aadhaarNumber && (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    Verified
                  </span>
                )}
              </h4>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                Official faculty identity credentials stored securely.
              </p>
            </div>
          </div>

          {teacher.aadhaarFileName && (
            <div className="flex items-center gap-2">
              {aadhaarPdfUrl && (
                <button
                  type="button"
                  onClick={onOpenPdfModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold shadow-md shadow-orange-500/25 transition cursor-pointer"
                >
                  <Eye size={13} />
                  <span>Preview PDF</span>
                </button>
              )}
              <button
                type="button"
                disabled={isDownloadingAadhaar}
                onClick={onDownloadAadhaar}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                <FileText size={12} />
                <span>{isDownloadingAadhaar ? 'Downloading…' : 'Download PDF'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
          <div className="p-2.5 sm:p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/80 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                12-Digit Aadhaar Number
              </p>
              {teacher.aadhaarNumber && (
                <button
                  type="button"
                  onClick={() => setRevealAadhaar((prev) => !prev)}
                  className="text-[10px] font-bold text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {shouldRevealAadhaar ? <EyeOff size={11} /> : <Eye size={11} />}
                  <span>{shouldRevealAadhaar ? 'Mask' : 'Reveal'}</span>
                </button>
              )}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm font-mono font-extrabold text-slate-800 dark:text-slate-100">
                {formatAadhaar(teacher.aadhaarNumber, shouldRevealAadhaar)}
              </p>
              {teacher.aadhaarNumber && (
                <button
                  type="button"
                  onClick={() => onCopy(teacher.aadhaarNumber, 'Aadhaar Number')}
                  className="p-1 text-slate-400 hover:text-orange-500 transition cursor-pointer"
                  title="Copy Aadhaar Number"
                >
                  {copiedField === 'Aadhaar Number' ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              )}
            </div>
          </div>

          <div className="p-2.5 sm:p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/80 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Profile Photo
            </p>
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 truncate max-w-[160px]"
                title={teacher.photoName || ''}
              >
                {teacher.photoName || (photoUrl ? 'Linked' : 'Not uploaded')}
              </p>
              {photoUrl && (
                <button
                  type="button"
                  onClick={onOpenPhotoModal}
                  className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer shrink-0"
                >
                  Preview
                </button>
              )}
            </div>
          </div>

          <div className="p-2.5 sm:p-3.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/80 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Aadhaar PDF Asset
            </p>
            <div className="flex items-center justify-between gap-2">
              <p
                className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 truncate max-w-[160px]"
                title={teacher.aadhaarFileName || ''}
              >
                {teacher.aadhaarFileName || 'Not uploaded'}
              </p>
              {teacher.aadhaarFileName && (
                <button
                  type="button"
                  disabled={isAadhaarLoading && !aadhaarPdfUrl}
                  onClick={aadhaarPdfUrl ? onOpenPdfModal : onDownloadAadhaar}
                  className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                >
                  <span>{aadhaarPdfUrl ? 'Preview' : 'Download'}</span>
                  <Eye size={11} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Personal & Employment Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-6">
        {/* Personal & Contact Card */}
        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3 sm:space-y-4">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <User size={15} className="text-orange-500" />
            <span>Personal &amp; Contact Information</span>
          </h4>

          <div className="grid grid-cols-2 gap-2 sm:gap-3 text-xs">
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                First Name
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {firstName}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Last Name
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {lastName}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Date of Birth
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 truncate">
                <Cake size={13} className="text-orange-500 shrink-0" />
                <span className="truncate">
                  {formattedDob}
                  {teacherAge != null && ` (${teacherAge}y)`}
                </span>
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Gender
              </span>
              <p className="font-bold text-slate-800 dark:text-slate-100">
                {teacher.gender || '—'}
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Blood Group
              </span>
              <p className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <Droplet size={13} className="fill-current shrink-0" />
                <span>{teacher.bloodGroup || '—'}</span>
              </p>
            </div>
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">
                Alternate Phone
              </span>
              <p className="font-bold font-mono text-slate-800 dark:text-slate-100 truncate">
                {teacher.alternatePhone || '—'}
              </p>
            </div>
          </div>

          {/* Primary Phone & Email */}
          <div className="space-y-2.5 text-xs">
            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Primary Phone
                </span>
                <p className="font-bold font-mono text-slate-900 dark:text-white truncate">
                  {phone || '—'}
                </p>
              </div>
              {phone && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCopy(phone, 'Phone')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-orange-500 transition cursor-pointer"
                    title="Copy Phone"
                  >
                    {copiedField === 'Phone' ? (
                      <Check size={13} className="text-emerald-500" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                  <a
                    href={`tel:${phone}`}
                    className="px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 hover:bg-orange-100 text-xs font-bold inline-flex items-center gap-1 transition"
                  >
                    <Phone size={12} />
                    <span>Call</span>
                  </a>
                </div>
              )}
            </div>

            <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Login Email
                </span>
                <p className="font-bold font-mono text-orange-600 dark:text-orange-400 truncate">
                  {teacher.email || '—'}
                </p>
              </div>
              {teacher.email && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCopy(teacher.email, 'Email')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-orange-500 transition cursor-pointer"
                    title="Copy Email"
                  >
                    {copiedField === 'Email' ? (
                      <Check size={13} className="text-emerald-500" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                  <a
                    href={`mailto:${teacher.email}`}
                    className="px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 hover:bg-orange-100 text-xs font-bold inline-flex items-center gap-1 transition"
                  >
                    <Mail size={12} />
                    <span>Email</span>
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Residential Address */}
          <div className="p-2.5 sm:p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1 text-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
              <MapPin size={12} className="text-orange-500 shrink-0" />
              <span>Residential Address</span>
            </span>
            <p className="font-semibold text-slate-700 dark:text-slate-200 leading-relaxed">
              {addressText || 'No address specified'}
            </p>
          </div>
        </div>

        {/* Employment, Qualifications & Emergency Contact */}
        <div className="space-y-4">
          <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3 sm:space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Briefcase size={15} className="text-orange-500" />
              <span>Employment &amp; Qualifications</span>
            </h4>

            <div className="grid grid-cols-2 gap-2 sm:gap-3 text-xs">
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Employee ID
                </span>
                <p className="font-mono font-extrabold text-orange-600 dark:text-orange-400 truncate">
                  {teacher.employeeId || teacher.teacherId || '—'}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Faculty Role
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {roleLabel}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Designation
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.designation || '—'}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Department
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.department || '—'}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Employment Type
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.employmentType || '—'}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Joining Date
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {formatDateShort(teacher.joiningDate)}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Qualification
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.qualification || '—'}
                </p>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Specialization
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.specialization || '—'}
                </p>
              </div>
              <div className="col-span-2 p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Teaching Experience
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100">
                  {teacher.experience || '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Users size={15} className="text-orange-500" />
              <span>Emergency Contact</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Contact Name
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.emergencyContactName || '—'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Phone
                </span>
                <p className="font-bold font-mono text-slate-800 dark:text-slate-100 truncate">
                  {teacher.emergencyContactPhone || '—'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase">
                  Relationship
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
                  {teacher.emergencyContactRelation || '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Portal Security Summary */}
          <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2.5 text-xs">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <Lock size={15} className="text-orange-500" />
              <span>Account Security &amp; Access</span>
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                  Login Scope
                </span>
                <span className="font-bold text-slate-900 dark:text-white truncate">
                  {restrictionLabel}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
                <span className="text-slate-500 dark:text-slate-400 font-semibold">
                  2FA Status
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>{teacher.twoFactorEnabled ? 'Enabled' : 'Disabled'}</span>
                </span>
              </div>
              {teacher.accountExpiryDate && (
                <div className="col-span-2 p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700 flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400 font-semibold">
                    Account Expiry
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatDateShort(teacher.accountExpiryDate)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
