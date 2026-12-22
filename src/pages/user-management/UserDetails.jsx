import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Edit,
  GraduationCap,
  KeyRound,
  Mail,
  MoreVertical,
  Phone,
  Power,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CanButton, useRoleAccess } from '../../config/access.jsx';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import { userService } from '../../services/userService.js';
import { notifyApiError } from '../../services/apiErrors.js';
import { ROUTES } from '../../routes/routes.js';
import { addressValue, formatStoredAddress } from '../../utils/addressReference.js';
import { formatCurrency, formatDate } from '../../utils/index.js';
import AddressPicker from '../../components/ui/AddressPicker.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { CurrencyInput } from '../../components/ui/CurrencyInput.jsx';
import { Input, SelectInput } from '../../components/ui/FormControls.jsx';
import { ProfileSkeleton } from '../../components/ui/Loader.jsx';
import Modal from '../../components/ui/Modal.jsx';
import SidebarTabs from '../../components/ui/SidebarTabs.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import {
  GENDER_OPTIONS,
  getRoleConfig,
  getUserId,
  normalizeStaffRole,
  normalizeUserFromResponse,
} from './components/userManagementConfig.js';
import {
  ResetUserPasswordModal,
  UserAvatar,
  UserRoleBadge,
} from './components/UserProfileParts.jsx';
import {
  UserAcademicTab,
  UserPersonalTab,
  UserRoleTab,
  UserSecurityTab,
} from './components/UserProfileTabs.jsx';
import EntityEmailSection from '../../components/email/EntityEmailSection.jsx';

const VALID_TABS = new Set(['personal', 'academic', 'role', 'security', 'email']);

const formatInputDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

const createInitialEditForm = (targetUser) => ({
  name: targetUser?.name || '',
  email: targetUser?.email || '',
  employeeId: targetUser?.employeeId || '',
  phone: targetUser?.phone || '',
  alternatePhone: targetUser?.alternatePhone || '',
  gender: targetUser?.gender || '',
  dob: formatInputDate(targetUser?.dob),
  designation: targetUser?.designation || '',
  department: targetUser?.department || '',
  qualification: targetUser?.qualification || '',
  joiningDate: formatInputDate(targetUser?.joiningDate),
  salary: targetUser?.salary ?? '',
  addressDetails: addressValue(targetUser) || '',
  address: targetUser?.address || '',
});

const createInitialAcademicState = (targetUser) => ({
  isClassTeacher: Boolean(targetUser?.isClassTeacher),
  classTeacherOf: targetUser?.classTeacherOf || '',
  classesAssigned: Array.isArray(targetUser?.classesAssigned)
    ? targetUser.classesAssigned
    : [],
  sectionsAssigned: Array.isArray(targetUser?.sectionsAssigned)
    ? targetUser.sectionsAssigned
    : [],
  subjectsAssigned: Array.isArray(targetUser?.subjectsAssigned)
    ? targetUser.subjectsAssigned
    : [],
});

export default function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { can } = useRoleAccess();
  const canManageEmail = can('UPDATE_USER');
  const { classOptions = [], combinedClassOptions = [] } = useAcademicSession() || {};
  const currentAuthUser = useSelector((state) => state.auth?.user);
  const currentUserId = getUserId(currentAuthUser);

  const requestedTab = searchParams.get('tab');
  const activeTab = VALID_TABS.has(requestedTab) ? requestedTab : 'personal';

  const [user, setUser] = useState(null);
  const [rolesCatalog, setRolesCatalog] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedRole, setSelectedRole] = useState('');
  const [academicState, setAcademicState] = useState(() =>
    createInitialAcademicState(null)
  );

  const [isEditOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(() => createInitialEditForm(null));
  const [isSavingPersonal, setSavingPersonal] = useState(false);

  const [isSavingAcademic, setSavingAcademic] = useState(false);
  const [isSavingRole, setSavingRole] = useState(false);

  const [isResetModalOpen, setResetModalOpen] = useState(false);
  const [latestIssuedPassword, setLatestIssuedPassword] = useState('');

  const [isStatusConfirmOpen, setStatusConfirmOpen] = useState(false);
  const [isTogglingStatus, setTogglingStatus] = useState(false);

  const [isDeleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setDeleting] = useState(false);

  const [copiedHeroKey, setCopiedHeroKey] = useState('');
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  const fetchUserDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError('');
    try {
      const [userRes, rolesRes] = await Promise.all([
        userService.getUserById(id),
        userService.getRoles().catch(() => ({ roles: [] })),
      ]);

      const targetUser = normalizeUserFromResponse(userRes);
      if (userRes?.success && targetUser) {
        setUser(targetUser);
        setSelectedRole(normalizeStaffRole(targetUser.role));
        setEditForm(createInitialEditForm(targetUser));
        setAcademicState(createInitialAcademicState(targetUser));
      } else {
        setUser(null);
        setLoadError(userRes?.message || 'Staff profile could not be loaded.');
      }

      if (Array.isArray(rolesRes?.roles)) {
        setRolesCatalog(rolesRes.roles);
      }
    } catch (error) {
      setUser(null);
      setLoadError(error?.message || 'Failed to load staff profile.');
      notifyApiError(error, 'Failed to fetch staff details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchUserDetails();
  }, [fetchUserDetails]);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isMobileMenuOpen]);

  const handleTabChange = (nextTab) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const handleCopyHeroValue = async (val, keyName) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(String(val));
      setCopiedHeroKey(keyName);
      toast.success(`${keyName} copied to clipboard!`);
      setTimeout(() => setCopiedHeroKey(''), 1800);
    } catch (error) {
      notifyApiError(error, `Could not copy ${keyName.toLowerCase()}`);
    }
  };

  const handleOpenEditModal = () => {
    setEditForm(createInitialEditForm(user));
    setEditOpen(true);
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim() || !editForm.email.trim()) {
      toast.error('Full name and email address are required.');
      return;
    }

    setSavingPersonal(true);
    try {
      const payload = {
        ...editForm,
        salary: editForm.salary === '' ? 0 : Number(editForm.salary) || 0,
      };
      const res = await userService.updateUser(getUserId(user) || id, payload);
      const updated = normalizeUserFromResponse(res);
      if (res?.success && updated) {
        setUser((prev) => ({ ...prev, ...updated }));
        toast.success('Staff dossier updated successfully!');
        setEditOpen(false);
      } else {
        toast.error(res?.message || 'Could not update staff details.');
      }
    } catch (error) {
      notifyApiError(error, 'Failed to save staff details');
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleToggleAcademicItem = (field, item) => {
    setAcademicState((prev) => {
      const currentList = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = currentList.includes(item);
      return {
        ...prev,
        [field]: exists
          ? currentList.filter((entry) => entry !== item)
          : [...currentList, item],
      };
    });
  };

  const handleSaveAcademic = async () => {
    if (academicState.isClassTeacher && !academicState.classTeacherOf) {
      toast.error('Please select the homeroom class & section for this Class Teacher.');
      return;
    }

    setSavingAcademic(true);
    try {
      const payload = {
        isClassTeacher: Boolean(academicState.isClassTeacher),
        classTeacherOf: academicState.isClassTeacher
          ? academicState.classTeacherOf
          : '',
        classesAssigned: academicState.classesAssigned,
        sectionsAssigned: academicState.sectionsAssigned,
        subjectsAssigned: academicState.subjectsAssigned,
      };
      const res = await userService.updateUser(getUserId(user) || id, payload);
      const updated = normalizeUserFromResponse(res);
      if (res?.success && updated) {
        setUser((prev) => ({ ...prev, ...updated }));
        setAcademicState(createInitialAcademicState(updated));
        toast.success('Teaching & class duties updated!');
      } else {
        toast.error(res?.message || 'Failed to save academic duties.');
      }
    } catch (error) {
      notifyApiError(error, 'Could not update class duties');
    } finally {
      setSavingAcademic(false);
    }
  };

  const handleSaveRole = async () => {
    if (!selectedRole || selectedRole === normalizeStaffRole(user?.role)) return;
    setSavingRole(true);
    try {
      const res = await userService.updateUser(getUserId(user) || id, {
        role: selectedRole,
      });
      const updated = normalizeUserFromResponse(res);
      if (res?.success && updated) {
        setUser((prev) => ({ ...prev, ...updated }));
        setSelectedRole(normalizeStaffRole(updated.role));
        toast.success(`Role updated to ${getRoleConfig(updated.role).label}!`);
      } else {
        toast.error(res?.message || 'Failed to update role assignment.');
      }
    } catch (error) {
      notifyApiError(error, 'Could not update user role');
    } finally {
      setSavingRole(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!user) return;
    setTogglingStatus(true);
    try {
      const res = await userService.toggleStatus(getUserId(user) || id);
      if (res?.success) {
        const nextActive = res.data?.isActive ?? !(user.isActive !== false);
        setUser((prev) => (prev ? { ...prev, isActive: nextActive } : prev));
        toast.success(
          `${user.name} account ${nextActive ? 'reactivated' : 'deactivated'}.`
        );
        setStatusConfirmOpen(false);
      } else {
        toast.error(res?.message || 'Could not update account status.');
      }
    } catch (error) {
      notifyApiError(error, 'Failed to change account status');
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      const res = await userService.deleteUser(getUserId(user) || id);
      if (res?.success) {
        toast.success(`Staff account ${user.name} deleted.`);
        navigate(ROUTES.USER_MANAGEMENT);
      } else {
        toast.error(res?.message || 'Could not delete staff account.');
      }
    } catch (error) {
      notifyApiError(error, 'Failed to delete user account');
    } finally {
      setDeleting(false);
    }
  };

  const roleCfg = getRoleConfig(user?.role);
  const isSuperAdmin = normalizeStaffRole(user?.role) === 'super-admin';
  const userId = getUserId(user);
  const isSelf = Boolean(currentUserId && userId && String(currentUserId) === userId);
  const isActive = user?.isActive !== false;

  const academicBadgeCount = useMemo(() => {
    const classCount = academicState.classesAssigned?.length || 0;
    return academicState.isClassTeacher ? classCount + 1 : classCount;
  }, [academicState.classesAssigned, academicState.isClassTeacher]);

  const profileTabs = useMemo(
    () => [
      {
        id: 'personal',
        label: 'Personal & HR Dossier',
        shortLabel: 'Personal',
        icon: User,
      },
      {
        id: 'academic',
        label: 'Teaching & Class Duties',
        shortLabel: 'Classes',
        icon: GraduationCap,
        count: academicBadgeCount > 0 ? academicBadgeCount : undefined,
      },
      {
        id: 'role',
        label: 'Role & Promotion',
        shortLabel: 'Role',
        icon: ShieldCheck,
      },
      {
        id: 'email',
        label: 'Email & History',
        shortLabel: 'Email',
        icon: Mail,
      },
      {
        id: 'security',
        label: 'Credentials & Security',
        shortLabel: 'Security',
        icon: KeyRound,
      },
    ],
    [academicBadgeCount]
  );

  if (isLoading) {
    return (
      <div className="space-y-4 sm:space-y-6 pb-8">
        <ProfileSkeleton />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 max-w-lg mx-auto my-10 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Staff Account Not Found
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loadError || 'This user record may have been removed or is unavailable.'}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={ArrowLeft}
          onClick={() => navigate(ROUTES.USER_MANAGEMENT)}
        >
          Back to Staff Directory
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 pb-10">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(ROUTES.USER_MANAGEMENT)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-orange-300 dark:hover:border-orange-700 transition cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-orange-500" />
          <span>Staff Directory</span>
        </button>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-2">
          <CanButton id="UPDATE_USER">
            <Button
              variant="outline"
              size="sm"
              icon={Edit}
              onClick={handleOpenEditModal}
            >
              Edit Details
            </Button>
          </CanButton>

          {!isSuperAdmin && (
            <CanButton id="RESET_USER_PASSWORD">
              <Button
                variant="secondary"
                size="sm"
                icon={KeyRound}
                onClick={() => setResetModalOpen(true)}
              >
                Reset Password
              </Button>
            </CanButton>
          )}

          {!isSuperAdmin && !isSelf && (
            <CanButton id="TOGGLE_USER_STATUS">
              <Button
                variant={isActive ? 'outline-danger' : 'secondary'}
                size="sm"
                icon={Power}
                onClick={() => setStatusConfirmOpen(true)}
              >
                {isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </CanButton>
          )}

          {!isSuperAdmin && !isSelf && (
            <CanButton id="DELETE_USER">
              <Button
                variant="danger"
                size="sm"
                icon={Trash2}
                onClick={() => setDeleteConfirmOpen(true)}
              >
                Delete
              </Button>
            </CanButton>
          )}
        </div>

        {/* Mobile Quick Action Menu */}
        <div className="sm:hidden relative" ref={mobileMenuRef}>
          <Button
            variant="secondary"
            size="sm"
            icon={MoreVertical}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            Actions
          </Button>

          {isMobileMenuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 z-30 text-xs font-semibold">
              <CanButton id="UPDATE_USER">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenEditModal();
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Edit className="h-3.5 w-3.5 text-orange-500" />
                  <span>Edit Details</span>
                </button>
              </CanButton>

              {!isSuperAdmin && (
                <CanButton id="RESET_USER_PASSWORD">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setResetModalOpen(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                    <span>Reset Password</span>
                  </button>
                </CanButton>
              )}

              {!isSuperAdmin && !isSelf && (
                <CanButton id="TOGGLE_USER_STATUS">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setStatusConfirmOpen(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Power className="h-3.5 w-3.5 text-slate-500" />
                    <span>{isActive ? 'Deactivate Account' : 'Activate Account'}</span>
                  </button>
                </CanButton>
              )}

              {!isSuperAdmin && !isSelf && (
                <CanButton id="DELETE_USER">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setDeleteConfirmOpen(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Staff</span>
                  </button>
                </CanButton>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Warm Gradient Profile Hero Banner (matches StudentDetails / TeacherDetails) */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#181716] via-[#2A180C] to-[#1F140A] text-white border border-orange-500/20 shadow-lg p-4 sm:p-6">
        <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          <UserAvatar user={user} size="hero" showStatusDot />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white truncate">
                {user.name || 'Unnamed Staff'}
              </h1>
              <StatusBadge status={isActive ? 'active' : 'inactive'} />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <UserRoleBadge role={user.role} onHero />

              {user.isClassTeacher && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  <GraduationCap className="h-3 w-3" />
                  <span>
                    Class Teacher{user.classTeacherOf ? `: ${user.classTeacherOf}` : ''}
                  </span>
                </span>
              )}

              <button
                type="button"
                onClick={() => handleCopyHeroValue(user.username, 'Username')}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-orange-200 transition cursor-pointer"
                title="Copy username"
              >
                <span>@{user.username}</span>
                {copiedHeroKey === 'Username' ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 text-orange-300" />
                )}
              </button>

              {user.employeeId && (
                <button
                  type="button"
                  onClick={() => handleCopyHeroValue(user.employeeId, 'Employee ID')}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 px-2.5 py-0.5 text-[11px] font-mono font-bold text-amber-200 transition cursor-pointer"
                  title="Copy Employee ID"
                >
                  <span>ID: {user.employeeId}</span>
                  {copiedHeroKey === 'Employee ID' ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3 text-amber-300" />
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-300">
              {user.email && (
                <a
                  href={`mailto:${user.email}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition"
                >
                  <Mail className="h-3 w-3 text-orange-400 shrink-0" />
                  <span className="truncate max-w-[220px]">{user.email}</span>
                </a>
              )}
              {user.phone && (
                <a
                  href={`tel:${user.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition"
                >
                  <Phone className="h-3 w-3 text-emerald-400 shrink-0" />
                  <span>{user.phone}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* 4-Column Highlights Strip */}
        <div className="relative mt-5 pt-4 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-200/70">
              Designation
            </p>
            <p className="mt-0.5 font-bold text-white truncate">
              {user.designation || roleCfg.shortLabel}
            </p>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-200/70">
              Department
            </p>
            <p className="mt-0.5 font-bold text-white truncate">
              {user.department || 'General Administration'}
            </p>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-200/70">
              Teaching Coverage
            </p>
            <p className="mt-0.5 font-bold text-white truncate">
              {academicState.classesAssigned.length > 0 ||
              academicState.subjectsAssigned.length > 0
                ? `${academicState.classesAssigned.length} Classes • ${academicState.subjectsAssigned.length} Subjects`
                : user.qualification || 'Not specified'}
            </p>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-orange-200/70">
              Joining &amp; Monthly Pay
            </p>
            <p className="mt-0.5 font-bold text-white truncate">
              {user.joiningDate ? formatDate(user.joiningDate) : '—'}
              {user.salary ? ` • ${formatCurrency(user.salary)}` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Right-Sidebar Tabbed Dossier Workspace */}
      <SidebarTabs
        position="right"
        title="Profile Sections"
        tabs={profileTabs}
        activeTab={activeTab}
        onChange={handleTabChange}
      >
        {activeTab === 'personal' && (
          <UserPersonalTab user={user} onOpenEditModal={handleOpenEditModal} />
        )}

        {activeTab === 'academic' && (
          <UserAcademicTab
            user={user}
            academicState={academicState}
            classOptions={classOptions}
            combinedClassOptions={combinedClassOptions}
            isSaving={isSavingAcademic}
            onToggleClassTeacher={(isChecked) =>
              setAcademicState((prev) => ({ ...prev, isClassTeacher: isChecked }))
            }
            onChangeClassTeacherOf={(val) =>
              setAcademicState((prev) => ({ ...prev, classTeacherOf: val }))
            }
            onToggleAcademicItem={handleToggleAcademicItem}
            onSaveAcademic={handleSaveAcademic}
          />
        )}

        {activeTab === 'role' && (
          <UserRoleTab
            user={user}
            selectedRole={selectedRole}
            rolesCatalog={rolesCatalog}
            isSavingRole={isSavingRole}
            onSelectRole={setSelectedRole}
            onSaveRole={handleSaveRole}
            onGoToAcademicTab={() => handleTabChange('academic')}
          />
        )}

        {activeTab === 'email' && (
          <EntityEmailSection
            entityType="user"
            entityId={userId}
            entityName={user.name || user.username || ''}
            entityEmail={user.email || ''}
            isEmailVerified={Boolean(user.isEmailVerified)}
            canManage={canManageEmail}
            onServiceChanged={(enabled) =>
              setUser((prev) =>
                prev ? { ...prev, emailServiceEnabled: enabled } : prev
              )
            }
          />
        )}

        {activeTab === 'security' && (
          <UserSecurityTab
            user={user}
            latestIssuedPassword={latestIssuedPassword}
            onOpenResetPasswordModal={() => setResetModalOpen(true)}
            onToggleStatus={() => setStatusConfirmOpen(true)}
            onOpenDeleteDialog={() => setDeleteConfirmOpen(true)}
          />
        )}
      </SidebarTabs>

      {/* Edit Personal & Employment Dossier Modal */}
      <Modal
        open={isEditOpen}
        onClose={() => !isSavingPersonal && setEditOpen(false)}
        title="Edit Personal & Employment Dossier"
        subtitle={`Updating institutional record for ${user.name}`}
        size="lg"
      >
        <form onSubmit={handleSavePersonal} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Full Name"
              required
              value={editForm.name}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, name: e.target.value }))
              }
            />

            <Input
              label="Email Address"
              type="email"
              required
              value={editForm.email}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, email: e.target.value }))
              }
            />

            <Input
              label="Employee ID"
              value={editForm.employeeId}
              onChange={(e) =>
                setEditForm((prev) => ({
                  ...prev,
                  employeeId: e.target.value.toUpperCase(),
                }))
              }
              inputClassName="font-mono uppercase"
            />

            <Input
              label="Phone Number"
              value={editForm.phone}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, phone: e.target.value }))
              }
            />

            <Input
              label="Alternate Phone"
              value={editForm.alternatePhone}
              onChange={(e) =>
                setEditForm((prev) => ({
                  ...prev,
                  alternatePhone: e.target.value,
                }))
              }
            />

            <SelectInput
              label="Gender"
              value={editForm.gender}
              options={GENDER_OPTIONS}
              onValueChange={(val) =>
                setEditForm((prev) => ({ ...prev, gender: val }))
              }
              showPlaceholder={false}
            />

            <Input
              label="Date of Birth"
              type="date"
              value={editForm.dob}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, dob: e.target.value }))
              }
            />

            <Input
              label="Joining Date"
              type="date"
              value={editForm.joiningDate}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, joiningDate: e.target.value }))
              }
            />

            <Input
              label="Designation"
              value={editForm.designation}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, designation: e.target.value }))
              }
            />

            <Input
              label="Department"
              value={editForm.department}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, department: e.target.value }))
              }
            />

            <Input
              label="Qualification"
              value={editForm.qualification}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, qualification: e.target.value }))
              }
            />

            <CurrencyInput
              label="Monthly Salary"
              value={editForm.salary}
              onChange={(e) =>
                setEditForm((prev) => ({
                  ...prev,
                  salary: e && typeof e === 'object' && 'target' in e ? e.target.value : e,
                }))
              }
              showWords={false}
            />
          </div>

          <AddressPicker
            label="Residential Address"
            name="addressDetails"
            value={addressValue(editForm)}
            onAddressChange={(details) =>
              setEditForm((prev) => ({
                ...prev,
                addressDetails: details || null,
                address:
                  formatStoredAddress(details) ||
                  (typeof details === 'string' ? details : ''),
              }))
            }
          />

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Button
              variant="secondary"
              onClick={() => setEditOpen(false)}
              disabled={isSavingPersonal}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={Save}
              loading={isSavingPersonal}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <ResetUserPasswordModal
        open={isResetModalOpen}
        user={user}
        onClose={() => setResetModalOpen(false)}
        onSuccess={({ password, forcePasswordChange }) => {
          setLatestIssuedPassword(password);
          setUser((prev) =>
            prev
              ? {
                  ...prev,
                  tempPassword: password,
                  forcePasswordChange,
                }
              : prev
          );
        }}
      />

      {/* Toggle Status Confirm Dialog */}
      <ConfirmDialog
        isOpen={isStatusConfirmOpen}
        title={isActive ? 'Deactivate Staff Account?' : 'Reactivate Staff Account?'}
        message={
          isActive
            ? `${user.name} will lose access to the portal immediately until reactivated.`
            : `${user.name} will regain portal login access with their assigned role.`
        }
        confirmText={isActive ? 'Deactivate Account' : 'Reactivate Account'}
        type={isActive ? 'danger' : 'primary'}
        loading={isTogglingStatus}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusConfirmOpen(false)}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={isDeleteConfirmOpen}
        title="Delete Staff Account?"
        message={`Are you sure you want to permanently delete ${user.name} (@${user.username})? This action cannot be undone.`}
        confirmText="Delete Staff Account"
        type="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </div>
  );
}
