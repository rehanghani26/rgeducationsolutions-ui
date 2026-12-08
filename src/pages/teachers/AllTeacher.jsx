import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  BookOpen,
  Briefcase,
  CreditCard,
  Edit3,
  Eye,
  FileSpreadsheet,
  FolderDown,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  MoreVertical,
  Phone,
  Plus,
  RefreshCw,
  UserCheck,
  UsersRound,
} from 'lucide-react';
import { AccessGuard, useRoleAccess } from '../../config/access.jsx';
import { exportTeachersCsv, getTeacherCredentials, getTeachers } from '../../services/teacherService.js';
import { notifyApiError } from '../../services/apiErrors.js';
import { ROUTES } from '../../routes/routes.js';
import { TEACHER_ROLE_OPTIONS } from '../../constants/teacherOptions.js';
import { downloadSpreadsheetFile } from '../../utils/spreadsheet.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import SearchFilters from '../../components/ui/SearchFilters.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import Button from '../../components/ui/Button.jsx';
import Loader from '../../components/ui/Loader.jsx';
import {
  TeacherAvatar,
  TeacherCredentialsDialog,
  getTeacherDisplayName,
} from './components/TeacherProfileParts.jsx';
import ResetTeacherPasswordModal from './components/ResetTeacherPasswordModal.jsx';

const ROLE_LABELS = Object.fromEntries(
  TEACHER_ROLE_OPTIONS.map(({ value, label }) => [value, label])
);

const TeacherRowActions = ({
  row,
  navigate,
  canManage,
  canSeeCredentials,
  canResetPassword,
  onFetchCredentials,
  onResetPassword,
}) => {
  const [isOpen, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [isOpen]);

  const targetId = row._id || row.id || row.employeeId;

  const handleToggleMenu = (event) => {
    event.stopPropagation();
    setOpen((prev) => !prev);
  };

  const handleViewProfile = () => {
    setOpen(false);
    navigate(ROUTES.TEACHERS.detail(targetId));
  };

  const handleEditTeacher = () => {
    setOpen(false);
    navigate(ROUTES.TEACHERS.edit(targetId));
  };

  const handleViewIdCard = () => {
    setOpen(false);
    navigate(`${ROUTES.TEACHERS.detail(targetId)}?tab=id-card`);
  };

  const handleCredentials = (event) => {
    setOpen(false);
    onFetchCredentials(row, event);
  };

  const handleResetPassword = () => {
    setOpen(false);
    onResetPassword(row);
  };

  return (
    <div
      className="flex items-center justify-end"
      onClick={(event) => event.stopPropagation()}
    >
      {/* Desktop Quick Action Icons */}
      <div className="hidden md:flex items-center gap-1">
        <button
          type="button"
          onClick={handleViewProfile}
          className="p-1.5 rounded-lg text-slate-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800 transition cursor-pointer"
          title="View Profile"
          aria-label={`View ${getTeacherDisplayName(row)} profile`}
        >
          <Eye size={15} />
        </button>

        {canManage && (
          <button
            type="button"
            onClick={handleEditTeacher}
            className="p-1.5 rounded-lg text-slate-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Edit Teacher"
            aria-label={`Edit ${getTeacherDisplayName(row)}`}
          >
            <Edit3 size={15} />
          </button>
        )}

        <AccessGuard module="certificates" fallback={null}>
          <button
            type="button"
            onClick={handleViewIdCard}
            className="p-1.5 rounded-lg text-slate-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Faculty ID Card"
            aria-label={`ID Card for ${getTeacherDisplayName(row)}`}
          >
            <CreditCard size={15} />
          </button>
        </AccessGuard>

        {canSeeCredentials && (
          <button
            type="button"
            onClick={handleCredentials}
            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="View Login Credentials"
            aria-label={`Login details for ${getTeacherDisplayName(row)}`}
          >
            <Lock size={14} />
          </button>
        )}

        {canResetPassword && (
          <button
            type="button"
            onClick={handleResetPassword}
            className="p-1.5 rounded-lg text-slate-400 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title="Reset Teacher Password"
            aria-label={`Reset password for ${getTeacherDisplayName(row)}`}
          >
            <KeyRound size={14} />
          </button>
        )}
      </div>

      {/* Mobile & Tablet Three-Dot Dropdown */}
      <div className="md:hidden relative" ref={menuRef}>
        <button
          type="button"
          onClick={handleToggleMenu}
          className={`p-1.5 rounded-lg border transition shadow-xs flex items-center justify-center focus:outline-none ${
            isOpen
              ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-300 dark:border-orange-800'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
          aria-label="Teacher Actions"
        >
          <MoreVertical size={16} />
        </button>

        {isOpen && (
          <div
            className="absolute right-0 top-full mt-1.5 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-50 py-1 divide-y divide-slate-100 dark:divide-slate-800 text-left"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="py-1">
              <button
                type="button"
                onClick={handleViewProfile}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-400 transition"
              >
                <Eye size={14} className="text-slate-400" />
                <span>View Profile</span>
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={handleEditTeacher}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-400 transition"
                >
                  <Edit3 size={14} className="text-slate-400" />
                  <span>Edit Teacher</span>
                </button>
              )}
              <AccessGuard module="certificates" fallback={null}>
                <button
                  type="button"
                  onClick={handleViewIdCard}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-orange-50 dark:hover:bg-orange-950/40 hover:text-orange-600 dark:hover:text-orange-400 transition"
                >
                  <CreditCard size={14} className="text-slate-400" />
                  <span>ID Card</span>
                </button>
              </AccessGuard>
            </div>

            {(canSeeCredentials || canResetPassword) && (
              <div className="py-1">
                {canSeeCredentials && (
                  <button
                    type="button"
                    onClick={handleCredentials}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition"
                  >
                    <Lock size={14} className="text-emerald-500" />
                    <span>Login Credentials</span>
                  </button>
                )}
                {canResetPassword && (
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 transition"
                  >
                    <KeyRound size={14} className="text-orange-500" />
                    <span>Reset Password</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default function AllTeacher() {
  const navigate = useNavigate();
  const { can } = useRoleAccess();

  const canAdd = can('ADD_TEACHER');
  const canManage = can('EDIT_TEACHER');
  const canExport = can('EXPORT_TEACHERS');
  const canBulkImport = can('BULK_IMPORT_TEACHERS');
  const canSeeCredentials = can('VIEW_TEACHER_CREDENTIALS');
  const canResetPassword = can('RESET_TEACHER_PASSWORD');

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [reload, setReload] = useState(0);
  const [teachers, setTeachers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isExporting, setExporting] = useState(false);

  const [activeCredentials, setActiveCredentials] = useState(null);
  const [resetPasswordTeacher, setResetPasswordTeacher] = useState(null);
  const [isMobileActionMenuOpen, setMobileActionMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  useEffect(() => {
    if (!isMobileActionMenuOpen) return;
    const handleClickOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileActionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileActionMenuOpen]);

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setLoadError(null);

    getTeachers({ page, limit: 20, search, status }, request.signal)
      .then((res) => {
        if (request.signal.aborted) return;
        const result = res?.data?.teachers ? res.data : res;
        const list = result?.teachers || (Array.isArray(result) ? result : []);
        setTeachers(list);
        setPagination({
          total: result?.pagination?.total ?? result?.total ?? list.length,
          page: result?.pagination?.page ?? page,
          pages: result?.pagination?.pages ?? result?.pages ?? 1,
          limit: result?.pagination?.limit ?? result?.limit ?? 20,
        });
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setLoadError(error);
          setTeachers([]);
        }
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });

    return () => request.abort();
  }, [page, search, status, reload]);

  const handleExportCsv = async () => {
    setMobileActionMenuOpen(false);
    setExporting(true);
    try {
      const data = await exportTeachersCsv();
      downloadSpreadsheetFile(
        data,
        `Teachers_${new Date().toISOString().slice(0, 10)}.csv`
      );
      toast.success('Teacher directory exported to CSV');
    } catch (error) {
      notifyApiError(error, 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleFetchCredentials = async (row, event) => {
    if (event) event.stopPropagation();
    try {
      const targetId = row._id || row.id || row.employeeId;
      const data = await getTeacherCredentials(targetId);
      const creds = data?.credentials || data?.data?.credentials;
      if (creds) {
        setActiveCredentials({ ...creds, _teacherRecord: row });
      }
    } catch (error) {
      notifyApiError(error, 'Could not load teacher login details.');
    }
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setStatus('');
    setPage(1);
  };

  const handleResetFromCredentials = () => {
    const matched =
      activeCredentials?._teacherRecord ||
      teachers.find(
        (t) =>
          t.employeeId === activeCredentials?.employeeId ||
          t.email === activeCredentials?.email
      ) ||
      activeCredentials;
    setResetPasswordTeacher(matched);
    setActiveCredentials(null);
  };

  const columns = [
    {
      key: 'name',
      label: 'Teacher',
      showOnMobile: true,
      render: (row) => {
        const fullName = getTeacherDisplayName(row);
        const roleLabel = row.role && row.role !== 'teacher' ? ROLE_LABELS[row.role] || row.role : '';

        return (
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <TeacherAvatar teacher={row} size="sm" />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 transition truncate text-xs leading-snug">
                {fullName}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span className="font-mono text-[10px] sm:text-[11px] font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/60 px-1.5 py-0.2 rounded border border-orange-200/50 dark:border-orange-800/40 truncate max-w-[120px] sm:max-w-none">
                  {row.employeeId || row.teacherId || 'TCH-N/A'}
                </span>
                {roleLabel && (
                  <span className="hidden sm:inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                    {roleLabel}
                  </span>
                )}
                {row.gender && (
                  <span className="hidden sm:inline text-[10px] text-slate-400 font-semibold">
                    · {row.gender}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'employment',
      label: 'Role & Department',
      showOnMobile: true,
      className: 'text-right sm:text-left',
      render: (row) => {
        const designation = row.designation || 'Faculty';
        const department = row.department || '';
        const meta = [row.employmentType, row.qualification].filter(Boolean).join(' · ');

        return (
          <div className="flex flex-col gap-0.5 items-end sm:items-start text-right sm:text-left">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold w-fit max-w-[230px]">
              <Briefcase size={12} className="text-orange-500 shrink-0" />
              <span className="truncate">{designation}</span>
              {department && (
                <>
                  <span className="w-1 h-1 rounded-full bg-slate-400 shrink-0" />
                  <span className="text-orange-600 dark:text-orange-400 truncate">
                    {department}
                  </span>
                </>
              )}
            </span>

            <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[11px] font-bold max-w-[155px]">
              <span className="truncate">{designation}</span>
            </span>

            {meta && (
              <span className="hidden sm:inline text-[10px] text-slate-400 truncate max-w-[220px] pl-0.5">
                {meta}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'teaching',
      label: 'Teaching & Class',
      sortable: false,
      render: (row) => {
        const subjects = row.subjectsAssigned || [];
        const classes = row.classesAssigned || [];
        const hasClassTeacher = Boolean(row.isClassTeacher || row.currentClassRoomName);

        if (!hasClassTeacher && !subjects.length && !classes.length) {
          return <span className="text-[11px] text-slate-400 italic">Not assigned</span>;
        }

        return (
          <div className="space-y-1 max-w-[220px]">
            {hasClassTeacher && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md truncate max-w-full">
                <GraduationCap size={11} className="shrink-0" />
                <span className="truncate">
                  {row.currentClassRoomName || 'Class Teacher'}
                </span>
              </span>
            )}
            {(subjects.length > 0 || classes.length > 0) && (
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold truncate">
                {subjects.length > 0
                  ? subjects.slice(0, 2).join(', ') +
                    (subjects.length > 2 ? ` +${subjects.length - 2}` : '')
                  : `${classes.length} ${classes.length === 1 ? 'class' : 'classes'}`}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'contact',
      label: 'Contact',
      sortable: false,
      render: (row) => {
        const phone = row.phone || row.contactNumber || '';
        const email = row.email || '';

        return (
          <div className="space-y-0.5 max-w-[190px]">
            {email ? (
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1 truncate">
                <Mail size={11} className="text-orange-500 shrink-0" />
                <span className="truncate">{email}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400">—</span>
            )}
            {phone && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                <Phone size={10} className="text-slate-400 shrink-0" />
                <span>{phone}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status || 'active'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      showOnMobile: true,
      sortable: false,
      className: 'text-right w-12 sm:w-auto',
      render: (row) => (
        <TeacherRowActions
          row={row}
          navigate={navigate}
          canManage={canManage}
          canSeeCredentials={canSeeCredentials}
          canResetPassword={canResetPassword}
          onFetchCredentials={handleFetchCredentials}
          onResetPassword={(teacher) => setResetPasswordTeacher(teacher)}
        />
      ),
    },
  ];

  const activeCount = teachers.filter((t) => (t.status || 'active') === 'active').length;
  const classTeacherCount = teachers.filter((t) =>
    Boolean(t.isClassTeacher || t.currentClassRoomId || t.currentClassRoomName)
  ).length;
  const scheduledCount = teachers.filter(
    (t) => (t.classesAssigned?.length || 0) > 0 || (t.subjectsAssigned?.length || 0) > 0
  ).length;

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Teachers Directory"
        subtitle="Manage faculty profiles, teaching assignments, credentials, and leave records."
        breadcrumbs={[{ label: 'Teachers' }]}
        actions={
          <>
            {/* Desktop Actions */}
            <div className="hidden md:flex gap-2 flex-wrap">
              {canBulkImport && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileSpreadsheet size={14} />}
                  onClick={() => navigate(ROUTES.TEACHERS.BULK_IMPORT)}
                  className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100"
                >
                  Bulk import
                </Button>
              )}
              {canExport && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={isExporting}
                  icon={<FolderDown size={14} />}
                  onClick={handleExportCsv}
                >
                  Export CSV
                </Button>
              )}
              {canAdd && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => navigate(ROUTES.TEACHERS.CREATE)}
                >
                  Register Teacher
                </Button>
              )}
            </div>

            {/* Mobile Primary Actions */}
            <div className="flex flex-wrap gap-2 md:hidden">
              {canAdd && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => navigate(ROUTES.TEACHERS.CREATE)}
                >
                  Register Teacher
                </Button>
              )}
              {canBulkImport && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileSpreadsheet size={14} />}
                  onClick={() => navigate(ROUTES.TEACHERS.BULK_IMPORT)}
                >
                  Bulk import
                </Button>
              )}
            </div>

            {/* Mobile Secondary Actions Dropdown */}
            {canExport && (
              <div className="md:hidden absolute top-0 right-0" ref={mobileMenuRef}>
                <button
                  type="button"
                  onClick={() => setMobileActionMenuOpen((prev) => !prev)}
                  className={`p-2.5 rounded-xl border transition-all shadow-sm flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                    isMobileActionMenuOpen
                      ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400 border-orange-300 dark:border-orange-800'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  aria-label="More options"
                  aria-expanded={isMobileActionMenuOpen}
                >
                  <MoreVertical size={18} />
                </button>

                {isMobileActionMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl z-50 py-1.5">
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-left"
                    >
                      <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                        <FolderDown size={16} />
                      </div>
                      <div>
                        <div className="leading-tight font-bold">Export CSV</div>
                        <div className="text-[10px] font-normal text-slate-400 mt-0.5">
                          Download directory
                        </div>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        }
      />

      {/* ── Summary Metric Strip ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5 md:gap-4">
        <div className="p-2.5 sm:p-3.5 md:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs sm:shadow-sm flex items-center justify-between gap-1.5 min-w-0">
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
              Total Faculty
            </p>
            <p className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-tight truncate">
              {isLoading && !teachers.length ? (
                <Loader variant="skeleton" className="h-6 w-14 mt-1" accent />
              ) : (
                pagination.total || teachers.length
              )}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-lg sm:rounded-xl md:rounded-2xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-500 flex items-center justify-center shrink-0">
            <UsersRound size={16} className="sm:hidden" />
            <UsersRound size={22} className="hidden sm:block" />
          </div>
        </div>

        <div className="p-2.5 sm:p-3.5 md:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs sm:shadow-sm flex items-center justify-between gap-1.5 min-w-0">
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
              Active Faculty
            </p>
            <p className="text-lg sm:text-xl md:text-2xl font-black text-emerald-600 dark:text-emerald-400 leading-tight truncate">
              {isLoading && !teachers.length ? (
                <Loader variant="skeleton" className="h-6 w-14 mt-1" accent />
              ) : (
                activeCount
              )}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-lg sm:rounded-xl md:rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <UserCheck size={16} className="sm:hidden" />
            <UserCheck size={22} className="hidden sm:block" />
          </div>
        </div>

        <div className="p-2.5 sm:p-3.5 md:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs sm:shadow-sm flex items-center justify-between gap-1.5 min-w-0">
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
              Class Teachers
            </p>
            <p className="text-lg sm:text-xl md:text-2xl font-black text-orange-600 dark:text-orange-500 leading-tight truncate">
              {isLoading && !teachers.length ? (
                <Loader variant="skeleton" className="h-6 w-14 mt-1" accent />
              ) : (
                classTeacherCount
              )}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-lg sm:rounded-xl md:rounded-2xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-500 flex items-center justify-center shrink-0">
            <GraduationCap size={16} className="sm:hidden" />
            <GraduationCap size={22} className="hidden sm:block" />
          </div>
        </div>

        <div className="p-2.5 sm:p-3.5 md:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs sm:shadow-sm flex items-center justify-between gap-1.5 min-w-0">
          <div className="space-y-0.5 min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
              Timetable Linked
            </p>
            <p className="text-lg sm:text-xl md:text-2xl font-black text-slate-700 dark:text-slate-300 leading-tight truncate">
              {isLoading && !teachers.length ? (
                <Loader variant="skeleton" className="h-6 w-14 mt-1" accent />
              ) : (
                scheduledCount
              )}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-lg sm:rounded-xl md:rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 flex items-center justify-center shrink-0">
            <BookOpen size={16} className="sm:hidden" />
            <BookOpen size={22} className="hidden sm:block" />
          </div>
        </div>
      </div>

      {/* ── Directory Search & Table ──────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 md:p-6 shadow-sm space-y-3 sm:space-y-4">
        <SearchFilters
          search={search}
          onSearchChange={handleSearchChange}
          placeholder="Search by name, employee ID, email, designation, department..."
          filters={[
            {
              key: 'status',
              label: 'Filter by status',
              value: status,
              onChange: (value) => {
                setStatus(value);
                setPage(1);
              },
              options: [
                { value: '', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ],
            },
          ]}
          onClear={handleClearFilters}
        />

        {loadError ? (
          <div className="py-12 px-4 text-center space-y-3 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20">
            <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
              {loadError?.message || 'Could not load the teacher directory.'}
            </p>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={() => setReload((value) => value + 1)}
            >
              Retry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={teachers}
            mobileColumns={['name', 'employment', 'actions']}
            loading={isLoading}
            pagination={pagination}
            pageSize={20}
            onPageChange={setPage}
            onRowClick={(row) =>
              navigate(ROUTES.TEACHERS.detail(row._id || row.id || row.employeeId))
            }
            emptyIcon={<UsersRound size={24} />}
            emptyTitle={search || status ? 'No matching teachers' : 'No teachers registered'}
            emptyDescription={
              search || status
                ? 'Try adjusting your search query or status filter.'
                : 'Register your first faculty member or import from a spreadsheet.'
            }
            emptyAction={
              search || status ? (
                <Button variant="secondary" size="sm" onClick={handleClearFilters}>
                  Clear Filters
                </Button>
              ) : canAdd ? (
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  onClick={() => navigate(ROUTES.TEACHERS.CREATE)}
                >
                  Register Teacher
                </Button>
              ) : null
            }
          />
        )}
      </div>

      <TeacherCredentialsDialog
        account={activeCredentials}
        onClose={() => setActiveCredentials(null)}
        onResetPassword={canResetPassword ? handleResetFromCredentials : undefined}
      />

      <ResetTeacherPasswordModal
        open={Boolean(resetPasswordTeacher)}
        teacher={resetPasswordTeacher}
        onClose={() => setResetPasswordTeacher(null)}
        onSuccess={() => {}}
      />
    </div>
  );
}
