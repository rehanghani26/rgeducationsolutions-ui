import FileImage from '../../components/ui/FileImage.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Award,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  CreditCard,
  Droplet,
  Edit3,
  Eye,
  GraduationCap,
  Hash,
  KeyRound,
  Mail,
  MoreHorizontal,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { useRoleAccess } from '../../config/access.jsx';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import { useSchoolBranding } from '../../context/SchoolBrandingContext.jsx';
import {
  getTeacherActivity,
  getTeacherById,
  getTeacherCredentials,
  getTeacherFile,
} from '../../services/teacherService.js';
import { notifyApiError } from '../../services/apiErrors.js';
import { ROUTES } from '../../routes/routes.js';
import { TEACHER_ROLE_OPTIONS } from '../../constants/teacherOptions.js';
import { formatDateShort } from '../../utils/formatters.js';
import { downloadSpreadsheetFile } from '../../utils/spreadsheet.js';
import ActivityTimeline from '../../components/ui/ActivityTimeline.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Loader, { ProfileSkeleton } from '../../components/ui/Loader.jsx';
import SidebarTabs from '../../components/ui/SidebarTabs.jsx';
import PdfViewerModal from '../../components/ui/PdfViewerModal.jsx';
import {
  TeacherAvatar,
  TeacherCredentialsDialog,
  getTeacherDisplayName,
  useTeacherFileUrl,
} from './components/TeacherProfileParts.jsx';
import ResetTeacherPasswordModal from './components/ResetTeacherPasswordModal.jsx';
import TeacherOverviewTab from './components/TeacherOverviewTab.jsx';
import EntityEmailSection from '../../components/email/EntityEmailSection.jsx';
import {
  TeacherCertificatesTab,
  TeacherDocumentsTab,
  TeacherIdCardTab,
} from './components/TeacherCredentialsTabs.jsx';
import {
  TeacherAttendanceTab,
  TeacherClassHistoryPanel,
  TeacherPayrollTab,
} from './components/TeacherAttendanceAndPayrollTabs.jsx';
import TeacherLeavePanel from './components/TeacherLeavePanel.jsx';
import TeacherTimetable from './components/TeacherTimetable.jsx';
import './components/teacher.css';

const ROLE_LABELS = Object.fromEntries(
  TEACHER_ROLE_OPTIONS.map(({ value, label }) => [value, label])
);

const teacherIdOf = (teacher) => teacher?._id || teacher?.id;

function TeacherActivityPanel({ id }) {
  const [state, setState] = useState({ loading: true, activity: null, error: null });

  useEffect(() => {
    const request = new AbortController();
    setState({ loading: true, activity: null, error: null });
    getTeacherActivity(id, request.signal)
      .then((response) => {
        if (!request.signal.aborted) {
          setState({
            loading: false,
            activity: response.data || response || { logs: [], loginHistory: [] },
            error: null,
          });
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setState({ loading: false, activity: null, error });
        }
      });
    return () => request.abort();
  }, [id]);

  if (state.loading) {
    return (
      <div className="p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <Loader variant="list" rows={5} text="Loading activity timeline…" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="p-6 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 text-center text-xs font-bold text-rose-600 dark:text-rose-400">
        {state.error?.message || 'Could not load activity timeline.'}
      </div>
    );
  }

  const logs = state.activity?.logs || [];
  const loginHistory = state.activity?.loginHistory || [];

  if (!logs.length && !loginHistory.length) {
    return (
      <div className="py-12 text-center text-xs text-slate-400 space-y-2">
        <Activity size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
        <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
          No Activity Logs
        </p>
        <p>Account changes and login audit entries will be recorded here.</p>
      </div>
    );
  }

  return <ActivityTimeline logs={logs} loginHistory={loginHistory} />;
}

export default function TeacherDetails() {
  const { teacherId } = useParams();
  return <TeacherProfilePage key={teacherId} id={teacherId} />;
}

function TeacherProfilePage({ id }) {
  const authUser = useSelector((state) => state.auth?.user);
  const { sessionId } = useAcademicSession();
  const schoolBranding = useSchoolBranding();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can, hasModule } = useRoleAccess();

  const canManage = can('EDIT_TEACHER');
  const canReview = can('APPROVE_LEAVE');
  const canSeeCredentials = can('VIEW_TEACHER_CREDENTIALS');
  const canResetPassword = can('RESET_TEACHER_PASSWORD');
  const canCertificates = hasModule('certificates');
  const canAttendance = hasModule('attendance');
  const hasPayrollModule = hasModule('payroll');

  const [profile, setProfile] = useState({ loading: true, teacher: null, timetable: null, error: null });
  const [reload, setReload] = useState(0);
  const [copiedField, setCopiedField] = useState('');
  const [isPhotoModalOpen, setPhotoModalOpen] = useState(false);
  const [isPdfModalOpen, setPdfModalOpen] = useState(false);
  const [isDownloadingAadhaar, setDownloadingAadhaar] = useState(false);
  const [account, setAccount] = useState(null);
  const [isOpeningAccount, setOpeningAccount] = useState(false);
  const [resetPasswordTeacher, setResetPasswordTeacher] = useState(null);
  const [isMobileActionsOpen, setMobileActionsOpen] = useState(false);
  const mobileActionsRef = useRef(null);

  useEffect(() => {
    if (!isMobileActionsOpen) return;
    const handleClick = (event) => {
      if (mobileActionsRef.current && !mobileActionsRef.current.contains(event.target)) {
        setMobileActionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isMobileActionsOpen]);

  useEffect(() => {
    const request = new AbortController();
    setProfile({ loading: true, teacher: null, timetable: null, error: null });
    getTeacherById(id, request.signal, sessionId)
      .then((data) => {
        if (request.signal.aborted) return;
        const teacher = data.teacher || data.data?.teacher;
        if (!teacher) throw new Error('Teacher profile could not be loaded.');
        setProfile({
          loading: false,
          teacher,
          timetable: data.timetable || data.data?.timetable,
          error: null,
        });
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setProfile({ loading: false, teacher: null, timetable: null, error });
        }
      });
    return () => request.abort();
  }, [id, sessionId, reload]);

  const { teacher, timetable, loading, error } = profile;
  const resolvedId = teacherIdOf(teacher) || id;

  const { url: photoUrl } = useTeacherFileUrl(
    resolvedId,
    'photo',
    teacher?.photoName || ''
  );
  const { url: aadhaarPdfUrl, isLoading: isAadhaarLoading } = useTeacherFileUrl(
    resolvedId,
    'aadhaar',
    teacher?.aadhaarFileName || ''
  );

  const tabs = useMemo(
    () => [
      { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: User },
      {
        id: 'timetable',
        label: 'Teaching & Timetable',
        shortLabel: 'Timetable',
        icon: GraduationCap,
      },
      ...(canCertificates
        ? [
            {
              id: 'id-card',
              label: 'Faculty ID Card',
              shortLabel: 'ID Card',
              icon: CreditCard,
            },
            {
              id: 'certificates',
              label: 'Certificates',
              shortLabel: 'Certificates',
              icon: Award,
            },
          ]
        : []),
      {
        id: 'documents',
        label: 'Identity & Documents',
        shortLabel: 'Documents',
        icon: ShieldCheck,
      },
      ...(canAttendance
        ? [
            {
              id: 'attendance',
              label: 'Attendance',
              shortLabel: 'Attendance',
              icon: CalendarCheck,
            },
          ]
        : []),
      {
        id: 'leaves',
        label: 'Leave History',
        shortLabel: 'Leaves',
        icon: CalendarDays,
      },
      {
        id: 'payroll',
        label: 'Payroll & Salary',
        shortLabel: 'Payroll',
        icon: Wallet,
      },
      {
        id: 'email',
        label: 'Email & History',
        shortLabel: 'Email',
        icon: Mail,
      },
      {
        id: 'activity',
        label: 'Audit Timeline',
        shortLabel: 'Timeline',
        icon: Activity,
      },
    ],
    [canCertificates, canAttendance]
  );

  const requestedTab = searchParams.get('tab');
  const activeTab = tabs.some(({ id: tabId }) => tabId === requestedTab)
    ? requestedTab
    : 'overview';

  const selectTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    if (tabId === 'overview') next.delete('tab');
    else next.set('tab', tabId);
    setSearchParams(next, { replace: true, preventScrollReset: true });
  };

  const handleCopy = async (text, field) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      toast.success(`${field} copied to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (err) {
      notifyApiError(err, 'Could not copy to clipboard.');
    }
  };

  const handleFetchCredentials = async () => {
    setMobileActionsOpen(false);
    setOpeningAccount(true);
    try {
      const { credentials: details } = await getTeacherCredentials(resolvedId);
      if (details) {
        setAccount({ ...details, _teacherRecord: teacher });
      }
    } catch (err) {
      notifyApiError(err, 'Could not load the teacher login details.');
    } finally {
      setOpeningAccount(false);
    }
  };

  const handleDownloadAadhaar = async () => {
    if (!teacher?.aadhaarFileName) return;
    setDownloadingAadhaar(true);
    try {
      const file = await getTeacherFile(resolvedId, 'aadhaar');
      downloadSpreadsheetFile(file, teacher.aadhaarFileName);
    } catch (err) {
      notifyApiError(err, 'Could not download the Aadhaar PDF.');
    } finally {
      setDownloadingAadhaar(false);
    }
  };

  if (loading) {
    return (
      <ProfileSkeleton
        tabs={6}
        cards={4}
        label="Loading teacher profile…"
      />
    );
  }

  if (error || !teacher) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
          <AlertCircle size={32} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {error ? 'Could Not Load Teacher Profile' : 'Teacher Record Not Found'}
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            {error?.message ||
              'This teacher record could not be located. It may have been archived or removed.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              <RefreshCw size={14} /> Retry
            </button>
          )}
          <Link
            to={ROUTES.TEACHERS.LIST}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-bold hover:from-orange-600 hover:to-amber-600 transition shadow-md shadow-orange-500/20"
          >
            <ArrowLeft size={14} /> Back to Teachers
          </Link>
        </div>
      </div>
    );
  }

  const fullName = getTeacherDisplayName(teacher);
  const phone = teacher.phone || teacher.contactNumber || '';
  const designationDept =
    [teacher.designation, teacher.department].filter(Boolean).join(' · ') ||
    'Faculty';
  const roleLabel = ROLE_LABELS[teacher.role] || teacher.role || 'Teacher';
  const currentUserId = String(authUser?._id || authUser?.id || '');
  const canViewPayroll =
    hasPayrollModule &&
    (can('ASSIGN_SALARY_STRUCTURE') ||
      can('DISBURSE_SALARY') ||
      (currentUserId && String(teacher.user || '') === currentUserId));

  return (
    <div className="space-y-4 pb-8">
      {/* ── Top Navigation Bar ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 min-w-0">
          <Link
            to={ROUTES.TEACHERS.LIST}
            className="hover:text-orange-500 dark:hover:text-orange-400 flex items-center gap-1 transition shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Teachers</span>
          </Link>
          <ChevronRight size={12} className="text-slate-400 shrink-0" />
          <span className="text-slate-900 dark:text-slate-200 font-bold truncate max-w-[140px] sm:max-w-none">
            {fullName}
          </span>
        </div>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-2">
          {canSeeCredentials && (
            <button
              type="button"
              disabled={isOpeningAccount}
              onClick={handleFetchCredentials}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition shadow-sm cursor-pointer disabled:opacity-50"
            >
              <Eye size={13} />
              <span>{isOpeningAccount ? 'Loading…' : 'DB Credentials'}</span>
            </button>
          )}
          {canResetPassword && (
            <button
              type="button"
              onClick={() => setResetPasswordTeacher(teacher)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-orange-700 bg-orange-50 dark:bg-orange-950/50 dark:text-orange-300 border border-orange-200 dark:border-orange-800 hover:bg-orange-100 transition shadow-sm cursor-pointer"
            >
              <KeyRound size={13} />
              <span>Reset Password</span>
            </button>
          )}
          {canCertificates && (
            <button
              type="button"
              onClick={() => selectTab('id-card')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400 transition shadow-sm cursor-pointer"
            >
              <CreditCard size={14} className="text-orange-500" />
              <span>ID Card</span>
            </button>
          )}
          {canManage && (
            <Link
              to={ROUTES.TEACHERS.edit(resolvedId)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 active:from-orange-700 active:to-amber-700 transition shadow-md shadow-orange-500/25"
            >
              <Edit3 size={13} />
              <span>Edit Profile</span>
            </Link>
          )}
        </div>

        {/* Mobile Actions */}
        <div
          className="flex sm:hidden items-center gap-1.5 shrink-0"
          ref={mobileActionsRef}
        >
          {canManage && (
            <Link
              to={ROUTES.TEACHERS.edit(resolvedId)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 transition shadow-sm"
            >
              <Edit3 size={12} />
              <span>Edit</span>
            </Link>
          )}

          {(canSeeCredentials || canResetPassword || canCertificates) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMobileActionsOpen((prev) => !prev)}
                className={`p-1.5 rounded-lg transition border ${
                  isMobileActionsOpen
                    ? 'border-orange-400 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                    : 'text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
                aria-label="More actions"
              >
                <MoreHorizontal size={16} />
              </button>

              {isMobileActionsOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 p-1 space-y-1">
                  {canSeeCredentials && (
                    <button
                      type="button"
                      onClick={handleFetchCredentials}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-left transition"
                    >
                      <Eye size={14} />
                      <span>DB Credentials</span>
                    </button>
                  )}
                  {canResetPassword && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileActionsOpen(false);
                        setResetPasswordTeacher(teacher);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 text-left transition cursor-pointer"
                    >
                      <KeyRound size={14} />
                      <span>Reset Password</span>
                    </button>
                  )}
                  {canCertificates && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileActionsOpen(false);
                        selectTab('id-card');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition"
                    >
                      <CreditCard size={14} className="text-orange-500" />
                      <span>ID Card</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Modern Profile Hero Banner ──────────────────────────────────── */}
      <div className="relative rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        {/* Decorative Header Gradient Banner */}
        <div className="h-16 sm:h-36 md:h-44 w-full bg-gradient-to-r from-[#181716] via-[#2A180C] to-[#1F140A] relative overflow-hidden border-b border-orange-500/20">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(249,115,22,0.25),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(245,158,11,0.18),transparent_50%)]" />
          <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

          <div className="hidden sm:flex absolute top-4 right-4 items-center gap-2">
            <span className="text-[11px] font-mono font-bold px-3 py-1 rounded-full bg-black/40 backdrop-blur-md text-white/90 border border-white/10 flex items-center gap-1.5">
              <Briefcase size={12} className="text-orange-400" />
              <span>
                {teacher.joiningDate
                  ? `Joined ${formatDateShort(teacher.joiningDate)}`
                  : roleLabel}
              </span>
            </span>
          </div>
        </div>

        {/* Profile Details overlapping banner */}
        <div className="px-3 sm:px-6 pb-3 sm:pb-6 pt-0 relative flex flex-col md:flex-row items-start md:items-end justify-between gap-3 sm:gap-4 -mt-8 sm:-mt-16 md:-mt-20">
          <div className="flex items-center sm:items-end gap-3 sm:gap-5 w-full md:w-auto min-w-0">
            <TeacherAvatar
              teacher={teacher}
              src={photoUrl}
              size="hero"
              onClick={photoUrl ? () => setPhotoModalOpen(true) : undefined}
              className="border-2 sm:border-4 border-white dark:border-slate-900 shadow-lg sm:shadow-2xl"
            >
              {photoUrl && (
                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold gap-1">
                  <Eye size={16} />
                  <span>View</span>
                </div>
              )}
              <div
                className={`hidden sm:block absolute bottom-2 right-2 w-4 h-4 rounded-full border-2 border-white dark:border-slate-900 ${
                  (teacher.status || 'active') === 'active'
                    ? 'bg-emerald-500'
                    : 'bg-slate-400'
                }`}
                title={`Status: ${teacher.status || 'Active'}`}
              />
            </TeacherAvatar>

            <div className="space-y-1 sm:space-y-2 mb-0.5 sm:mb-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-base sm:text-xl md:text-2xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  {fullName}
                </h1>
                <div className="hidden sm:inline-flex">
                  <StatusBadge status={teacher.status || 'active'} />
                </div>
                {teacher.aadhaarNumber && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 size={12} />
                    <span>Aadhaar Verified</span>
                  </span>
                )}
              </div>

              {/* Mobile tags */}
              <div className="flex sm:hidden items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[10.5px] font-bold border border-orange-500/20">
                  <Briefcase size={10} className="text-orange-500 shrink-0" />
                  <span className="truncate">{designationDept}</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-500 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">
                  {teacher.employeeId || 'TCH-N/A'}
                </span>
              </div>

              {/* Desktop Badges Row */}
              <div className="hidden sm:flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleCopy(teacher.employeeId, 'Employee ID')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/60 border border-orange-200/70 dark:border-orange-800/40 text-orange-700 dark:text-orange-300 font-mono font-bold cursor-pointer hover:bg-orange-100 dark:hover:bg-orange-900/40 transition"
                  title="Click to copy employee ID"
                >
                  <Hash size={12} className="text-orange-500" />
                  <span>{teacher.employeeId || teacher.teacherId || 'TCH-N/A'}</span>
                  {copiedField === 'Employee ID' ? (
                    <Check size={11} className="text-emerald-500" />
                  ) : (
                    <Copy size={11} className="opacity-60" />
                  )}
                </button>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                  <Briefcase size={13} className="text-orange-500" />
                  <span>{designationDept}</span>
                </span>

                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  {roleLabel}
                </span>

                {teacher.gender && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                    {teacher.gender}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Contact Chips */}
          <div className="hidden sm:flex flex-wrap items-center gap-2 self-stretch md:self-end pt-2 md:pt-0">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/60 text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 text-xs font-bold transition border border-slate-200/80 dark:border-slate-700"
              >
                <Phone size={13} className="text-orange-500" />
                <span>{phone}</span>
              </a>
            )}
            {teacher.email && (
              <a
                href={`mailto:${teacher.email}`}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/60 text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 text-xs font-bold transition border border-slate-200/80 dark:border-slate-700"
              >
                <Mail size={13} className="text-orange-500" />
                <span className="truncate max-w-[160px]">{teacher.email}</span>
              </a>
            )}
          </div>
        </div>

        {/* Key Highlights Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 divide-x divide-slate-200/80 dark:divide-slate-800 text-xs">
          <div className="p-2.5 sm:p-3.5 sm:px-6">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Designation
            </p>
            <p className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 mt-0.5 truncate">
              {teacher.designation || '—'}
            </p>
          </div>
          <div className="p-2.5 sm:p-3.5 sm:px-6">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Class Assignment
            </p>
            <p className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 mt-0.5 truncate">
              {teacher.currentClassRoomName ||
                (teacher.classesAssigned?.length
                  ? `${teacher.classesAssigned.length} ${
                      teacher.classesAssigned.length === 1 ? 'Class' : 'Classes'
                    }`
                  : 'Subject Faculty')}
            </p>
          </div>
          <div className="p-2.5 sm:p-3.5 sm:px-6">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
              UIDAI Aadhaar
            </p>
            <p className="font-extrabold text-xs sm:text-sm text-slate-800 dark:text-slate-100 mt-0.5 truncate">
              {teacher.aadhaarNumber
                ? `•••• ${String(teacher.aadhaarNumber).slice(-4)}`
                : 'Not Attached'}
            </p>
          </div>
          <div className="p-2.5 sm:p-3.5 sm:px-6">
            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
              Blood Group
            </p>
            <div className="flex items-center gap-1 font-extrabold text-xs sm:text-sm text-rose-600 dark:text-rose-400 mt-0.5 truncate">
              <Droplet size={11} className="fill-current shrink-0" />
              <span>{teacher.bloodGroup || '—'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Navigation Tabs (Right Sidebar on Desktop) ──────────────────── */}
      <SidebarTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={selectTab}
        title="Profile Sections"
        position="right"
      >
        {activeTab === 'overview' && (
          <TeacherOverviewTab
            teacher={teacher}
            photoUrl={photoUrl}
            aadhaarPdfUrl={aadhaarPdfUrl}
            isAadhaarLoading={isAadhaarLoading}
            copiedField={copiedField}
            onCopy={handleCopy}
            onOpenPhotoModal={() => setPhotoModalOpen(true)}
            onOpenPdfModal={() => setPdfModalOpen(true)}
            onDownloadAadhaar={handleDownloadAadhaar}
            isDownloadingAadhaar={isDownloadingAadhaar}
          />
        )}

        {activeTab === 'timetable' && (
          <div className="space-y-5">
            <TeacherTimetable
              teacher={teacher}
              timetable={timetable}
              canManage={canManage}
              onRetry={() => setReload((value) => value + 1)}
            />
            <TeacherClassHistoryPanel teacherId={resolvedId} />
          </div>
        )}

        {activeTab === 'id-card' && canCertificates && (
          <TeacherIdCardTab
            teacher={teacher}
            photoUrl={photoUrl}
            schoolBranding={schoolBranding}
            canManage={canManage}
          />
        )}

        {activeTab === 'certificates' && canCertificates && (
          <TeacherCertificatesTab
            teacher={teacher}
            teacherId={resolvedId}
            schoolBranding={schoolBranding}
            canManage={canManage}
          />
        )}

        {activeTab === 'documents' && (
          <TeacherDocumentsTab
            teacher={teacher}
            teacherId={resolvedId}
            photoUrl={photoUrl}
            aadhaarPdfUrl={aadhaarPdfUrl}
            isAadhaarLoading={isAadhaarLoading}
            canManage={canManage}
            onOpenPhotoModal={() => setPhotoModalOpen(true)}
            onOpenPdfModal={() => setPdfModalOpen(true)}
            onDownloadAadhaar={handleDownloadAadhaar}
            isDownloadingAadhaar={isDownloadingAadhaar}
          />
        )}

        {activeTab === 'attendance' && canAttendance && (
          <TeacherAttendanceTab
            teacherId={resolvedId}
            department={teacher.department}
          />
        )}

        {activeTab === 'leaves' && (
          <TeacherLeavePanel teacher={teacher} canReview={canReview} />
        )}

        {activeTab === 'payroll' && (
          <TeacherPayrollTab
            teacher={teacher}
            teacherId={resolvedId}
            canViewPayroll={canViewPayroll}
          />
        )}

        {activeTab === 'email' && (
          <EntityEmailSection
            entityType="teacher"
            entityId={resolvedId}
            entityName={fullName}
            entityEmail={teacher.email || ''}
            isEmailVerified={Boolean(teacher.isEmailVerified)}
            canManage={canManage}
            onServiceChanged={(enabled) =>
              setProfile((prev) => ({
                ...prev,
                teacher: prev.teacher
                  ? { ...prev.teacher, emailServiceEnabled: enabled }
                  : prev.teacher,
              }))
            }
          />
        )}

        {activeTab === 'activity' && <TeacherActivityPanel id={resolvedId} />}
      </SidebarTabs>

      {/* ── Photo Enlarge Modal ─────────────────────────────────────────── */}
      <Modal
        open={Boolean(isPhotoModalOpen && photoUrl)}
        onClose={() => setPhotoModalOpen(false)}
        size="md"
        title={fullName}
        subtitle={`Employee ID: ${teacher.employeeId || '—'}`}
      >
        <div className="space-y-3">
          <div className="w-full max-h-[70vh] rounded-xl overflow-hidden bg-black flex items-center justify-center">
            <FileImage
              src={photoUrl}
              alt={fullName}
              className="max-w-full max-h-[65vh] object-contain"
            />
          </div>
          {teacher.photoName && (
            <p className="text-[11px] font-mono text-slate-400 text-center">
              File: {teacher.photoName}
            </p>
          )}
        </div>
      </Modal>

      {/* ── Aadhaar PDF Viewer Modal ────────────────────────────────────── */}
      <PdfViewerModal
        open={Boolean(isPdfModalOpen && aadhaarPdfUrl)}
        onClose={() => setPdfModalOpen(false)}
        url={aadhaarPdfUrl}
        title={`${fullName} — UIDAI Aadhaar Document`}
        subtitle={
          teacher.aadhaarNumber
            ? `Aadhaar: •••• ${String(teacher.aadhaarNumber).slice(-4)}`
            : ''
        }
      />

      {/* ── Credentials Modal ───────────────────────────────────────────── */}
      <TeacherCredentialsDialog
        account={account}
        onClose={() => setAccount(null)}
        onResetPassword={
          canResetPassword
            ? () => {
                setResetPasswordTeacher(teacher);
                setAccount(null);
              }
            : undefined
        }
      />

      {/* ── Reset Password Modal ────────────────────────────────────────── */}
      <ResetTeacherPasswordModal
        open={Boolean(resetPasswordTeacher)}
        teacher={resetPasswordTeacher}
        onClose={() => setResetPasswordTeacher(null)}
        onSuccess={() => {}}
      />
    </div>
  );
}
