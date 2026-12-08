import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BookOpen,
  Building2,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  MoreVertical,
  Plus,
  Power,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Wand2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CanButton } from '../../config/access.jsx';
import { userService } from '../../services/userService.js';
import { notifyApiError } from '../../services/apiErrors.js';
import { ROUTES } from '../../routes/routes.js';
import { addressValue, formatStoredAddress } from '../../utils/addressReference.js';
import { formatDate } from '../../utils/index.js';
import AddressPicker from '../../components/ui/AddressPicker.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { CurrencyInput } from '../../components/ui/CurrencyInput.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import { Input, SelectInput, SwitchInput } from '../../components/ui/FormControls.jsx';
import Modal from '../../components/ui/Modal.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SearchFilters from '../../components/ui/SearchFilters.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import {
  GENDER_OPTIONS,
  ROLE_CONFIG,
  STAFF_FILTER_ROLE_ORDER,
  generateSecurePassword,
  getRoleConfig,
  getUserId,
  isStaffRoleExcluded,
  isTeachingStaff,
  normalizeStaffRole,
  normalizeUserFromResponse,
} from './components/userManagementConfig.js';
import {
  ResetUserPasswordModal,
  UserAvatar,
  UserCredentialsModal,
  UserRoleBadge,
} from './components/UserProfileParts.jsx';

const INITIAL_CREATE_FORM = {
  name: '',
  username: '',
  email: '',
  employeeId: '',
  role: 'teacher',
  password: '',
  phone: '',
  gender: '',
  designation: '',
  department: '',
  salary: '',
  addressDetails: '',
  address: '',
  isActive: true,
  forcePasswordChange: true,
};

function UserRowActions({
  user,
  currentUserId,
  onView,
  onCredentials,
  onToggleStatus,
  onDelete,
}) {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const userId = getUserId(user);
  const isSuperAdmin = normalizeStaffRole(user.role) === 'super-admin';
  const isSelf = Boolean(currentUserId && userId && String(currentUserId) === userId);
  const isActive = user.isActive !== false;

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isMenuOpen]);

  return (
    <div
      className="flex items-center justify-end gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Desktop actions */}
      <div className="hidden sm:flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onView(user)}
          title="View Full Dossier"
          className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 dark:text-slate-400 dark:hover:text-orange-400 dark:hover:bg-orange-950/30 transition cursor-pointer"
        >
          <Eye className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onCredentials(user)}
          title="View Credentials & Security"
          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:text-slate-400 dark:hover:text-amber-400 dark:hover:bg-amber-950/30 transition cursor-pointer"
        >
          <KeyRound className="h-4 w-4" />
        </button>

        {!isSuperAdmin && !isSelf && (
          <CanButton id="TOGGLE_USER_STATUS">
            <button
              type="button"
              onClick={() => onToggleStatus(user)}
              title={isActive ? 'Deactivate Account' : 'Activate Account'}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                isActive
                  ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/30'
                  : 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30'
              }`}
            >
              <Power className="h-4 w-4" />
            </button>
          </CanButton>
        )}

        {!isSuperAdmin && !isSelf && (
          <CanButton id="DELETE_USER">
            <button
              type="button"
              onClick={() => onDelete(user)}
              title="Delete Staff Account"
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-rose-950/30 transition cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </CanButton>
        )}
      </div>

      {/* Mobile compact menu */}
      <div className="sm:hidden relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Open row actions"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {isMenuOpen && (
          <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 z-30 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onView(user);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Eye className="h-3.5 w-3.5 text-orange-500" />
              <span>View Dossier</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onCredentials(user);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-500" />
              <span>Credentials &amp; Key</span>
            </button>

            {!isSuperAdmin && !isSelf && (
              <CanButton id="TOGGLE_USER_STATUS">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleStatus(user);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Power className="h-3.5 w-3.5 text-slate-500" />
                  <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                </button>
              </CanButton>
            )}

            {!isSuperAdmin && !isSelf && (
              <CanButton id="DELETE_USER">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(user);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Account</span>
                </button>
              </CanButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AllUsers() {
  const navigate = useNavigate();
  const currentAuthUser = useSelector((state) => state.auth?.user);
  const currentUserId = getUserId(currentAuthUser);

  const [users, setUsers] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [isLoading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedRoleTab, setSelectedRoleTab] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [copiedEmailId, setCopiedEmailId] = useState('');

  // Modal states
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(INITIAL_CREATE_FORM);
  const [hasEditedUsername, setEditedUsername] = useState(false);
  const [shouldShowCreatePassword, setShowCreatePassword] = useState(true);
  const [isCreating, setCreating] = useState(false);

  const [isRolesModalOpen, setRolesModalOpen] = useState(false);
  const [credentialsModalState, setCredentialsModalState] = useState({
    user: null,
    isJustCreated: false,
  });
  const [resetPasswordUser, setResetPasswordUser] = useState(null);

  const [statusToggleTarget, setStatusToggleTarget] = useState(null);
  const [isTogglingStatus, setTogglingStatus] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setDeleting] = useState(false);

  const loadDirectory = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([
        userService.getUsers({ limit: 100 }),
        userService.getRoles().catch(() => ({ roles: [] })),
      ]);

      const rawUsers = Array.isArray(usersRes?.users) ? usersRes.users : [];
      const staffOnly = rawUsers.filter((u) => !isStaffRoleExcluded(u.role));
      setUsers(staffOnly);

      if (Array.isArray(rolesRes?.roles)) {
        setRolesList(rolesRes.roles);
      }
    } catch (error) {
      notifyApiError(error, 'Failed to load staff directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const roleCounts = useMemo(() => {
    const counts = { all: users.length };
    users.forEach((u) => {
      const normalized = normalizeStaffRole(u.role);
      counts[normalized] = (counts[normalized] || 0) + 1;
      if (u.isClassTeacher && normalized !== 'class-teacher') {
        counts['class-teacher'] = (counts['class-teacher'] || 0) + 1;
      }
    });
    return counts;
  }, [users]);

  const metrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.isActive !== false).length;
    const teaching = users.filter((u) => isTeachingStaff(u)).length;
    const operations = Math.max(0, total - teaching);
    return { total, active, teaching, operations };
  }, [users]);

  const activePrincipal = useMemo(
    () =>
      users.find(
        (u) => normalizeStaffRole(u.role) === 'principal' && u.isActive !== false
      ) || null,
    [users]
  );

  const roleFilterTabs = useMemo(() => {
    const customSlugs = rolesList
      .filter((r) => String(r.id || '').startsWith('custom-'))
      .map((r) => ({ id: r.id, label: r.name || getRoleConfig(r.id).label }));

    const baseTabs = [
      { id: 'all', label: 'All Staff', count: roleCounts.all || 0 },
      ...STAFF_FILTER_ROLE_ORDER.map((roleId) => ({
        id: roleId,
        label: getRoleConfig(roleId).shortLabel,
        count: roleCounts[roleId] || 0,
      })),
      ...(roleCounts['class-teacher']
        ? [
            {
              id: 'class-teacher',
              label: 'Class Teachers',
              count: roleCounts['class-teacher'],
            },
          ]
        : []),
      ...customSlugs.map((custom) => ({
        id: custom.id,
        label: custom.label,
        count: roleCounts[normalizeStaffRole(custom.id)] || 0,
      })),
    ];

    return baseTabs;
  }, [roleCounts, rolesList]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      const normalizedRole = normalizeStaffRole(user.role);

      if (selectedRoleTab !== 'all') {
        if (selectedRoleTab === 'class-teacher') {
          if (!user.isClassTeacher && normalizedRole !== 'class-teacher') {
            return false;
          }
        } else if (normalizedRole !== normalizeStaffRole(selectedRoleTab)) {
          return false;
        }
      }

      const isUserActive = user.isActive !== false;
      if (statusFilter === 'active' && !isUserActive) return false;
      if (statusFilter === 'inactive' && isUserActive) return false;

      if (!query) return true;
      return (
        String(user.name || '').toLowerCase().includes(query) ||
        String(user.username || '').toLowerCase().includes(query) ||
        String(user.email || '').toLowerCase().includes(query) ||
        String(user.phone || '').toLowerCase().includes(query) ||
        String(user.employeeId || '').toLowerCase().includes(query) ||
        String(user.designation || '').toLowerCase().includes(query) ||
        String(user.department || '').toLowerCase().includes(query)
      );
    });
  }, [users, search, selectedRoleTab, statusFilter]);

  const handleCopyEmail = async (e, user) => {
    e.stopPropagation();
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      const id = getUserId(user);
      setCopiedEmailId(id);
      toast.success('Email copied to clipboard!');
      setTimeout(() => setCopiedEmailId(''), 1800);
    } catch (error) {
      notifyApiError(error, 'Could not copy email');
    }
  };

  const handleOpenCreateModal = () => {
    setCreateForm({
      ...INITIAL_CREATE_FORM,
      role: selectedRoleTab !== 'all' && selectedRoleTab !== 'super-admin' && selectedRoleTab !== 'class-teacher'
        ? selectedRoleTab
        : 'teacher',
      password: generateSecurePassword(),
    });
    setEditedUsername(false);
    setShowCreatePassword(true);
    setCreateOpen(true);
  };

  const handleCreateNameChange = (value) => {
    setCreateForm((prev) => {
      if (hasEditedUsername) {
        return { ...prev, name: value };
      }
      const suggested = value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/^\.+|\.+$/g, '');
      return { ...prev, name: value, username: suggested };
    });
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (
      !createForm.name.trim() ||
      !createForm.username.trim() ||
      !createForm.email.trim() ||
      !createForm.password.trim()
    ) {
      toast.error('Full name, username, email, and initial password are required.');
      return;
    }

    setCreating(true);
    try {
      const payload = {
        ...createForm,
        salary: createForm.salary ? Number(createForm.salary) : 0,
      };
      const res = await userService.createUser(payload);
      const createdUser = normalizeUserFromResponse(res);

      if (res?.success && createdUser) {
        toast.success(`Staff account created for ${createdUser.name}!`);
        setCreateOpen(false);
        await loadDirectory();
        setCredentialsModalState({
          user: {
            ...createdUser,
            tempPassword: createForm.password,
          },
          isJustCreated: true,
        });
      } else {
        toast.error(res?.message || 'Failed to create staff account.');
      }
    } catch (error) {
      notifyApiError(error, 'Could not create staff user');
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusToggleTarget) return;
    const id = getUserId(statusToggleTarget);
    setTogglingStatus(true);
    try {
      const res = await userService.toggleStatus(id);
      if (res?.success) {
        const nextActive = res.data?.isActive ?? !(statusToggleTarget.isActive !== false);
        toast.success(
          `${statusToggleTarget.name} is now ${nextActive ? 'active' : 'inactive'}.`
        );
        setStatusToggleTarget(null);
        await loadDirectory();
      } else {
        toast.error(res?.message || 'Failed to update status');
      }
    } catch (error) {
      notifyApiError(error, 'Could not change user status');
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = getUserId(deleteTarget);
    setDeleting(true);
    try {
      const res = await userService.deleteUser(id);
      if (res?.success) {
        toast.success(`Deleted staff account ${deleteTarget.name}.`);
        setDeleteTarget(null);
        await loadDirectory();
      } else {
        toast.error(res?.message || 'Failed to delete account');
      }
    } catch (error) {
      notifyApiError(error, 'Could not delete staff account');
    } finally {
      setDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedRoleTab('all');
    setStatusFilter('all');
  };

  const createRoleOptions = useMemo(() => {
    const base = [
      { value: 'teacher', label: 'Teacher (Faculty)' },
      { value: 'school-admin', label: 'Admin (Operations)' },
      {
        value: 'principal',
        label: activePrincipal
          ? `Principal (Assigned to ${activePrincipal.name})`
          : 'Principal (Institutional Head - Max 1)',
        disabled: Boolean(activePrincipal),
      },
      { value: 'accountant', label: 'Accountant (Finance)' },
      { value: 'librarian', label: 'Librarian (Library)' },
      { value: 'peon', label: 'Peon / Support Staff' },
    ];

    const custom = rolesList
      .filter(
        (r) =>
          String(r.id || '').startsWith('custom-') &&
          !base.some((opt) => opt.value === r.id)
      )
      .map((r) => ({ value: r.id, label: r.name || getRoleConfig(r.id).label }));

    return [...base, ...custom];
  }, [activePrincipal, rolesList]);

  const directoryColumns = useMemo(
    () => [
      {
        key: 'user',
        label: 'Staff Member',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => String(row.name || '').toLowerCase(),
        render: (row) => (
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar user={row} size="sm" showStatusDot />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                  {row.name || 'Unnamed Staff'}
                </span>
                {row.employeeId && (
                  <span className="rounded-md bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200/70 dark:border-orange-800/40 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                    {row.employeeId}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                @{row.username || '—'}
                {row.designation ? ` • ${row.designation}` : ''}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: 'role',
        label: 'Role & Duties',
        sortable: true,
        showOnMobile: true,
        sortValue: (row) => normalizeStaffRole(row.role),
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <UserRoleBadge role={row.role} />
            {row.isClassTeacher && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/40 px-1.5 py-0.5 text-[10px] font-bold">
                Class Teacher{row.classTeacherOf ? `: ${row.classTeacherOf}` : ''}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'contact',
        label: 'Contact & Department',
        hideOnMobile: true,
        render: (row) => {
          const rowId = getUserId(row);
          const isCopied = copiedEmailId === rowId;
          return (
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate max-w-[190px]">
                  {row.email || '—'}
                </span>
                {row.email && (
                  <button
                    type="button"
                    onClick={(e) => handleCopyEmail(e, row)}
                    title="Copy email"
                    className="p-0.5 text-slate-400 hover:text-orange-500 transition cursor-pointer shrink-0"
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {row.phone || 'No phone'}
                {row.department ? ` • ${row.department}` : ''}
              </p>
            </div>
          );
        },
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        hideOnMobile: true,
        sortValue: (row) => (row.isActive !== false ? 1 : 0),
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge status={row.isActive !== false ? 'active' : 'inactive'} />
            <span className="text-[10px] text-slate-400">
              {row.lastLogin ? `Seen ${formatDate(row.lastLogin)}` : 'Never signed in'}
            </span>
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        align: 'right',
        showOnMobile: true,
        render: (row) => (
          <UserRowActions
            user={row}
            currentUserId={currentUserId}
            onView={(u) => navigate(ROUTES.userDetail(getUserId(u)))}
            onCredentials={(u) =>
              setCredentialsModalState({ user: u, isJustCreated: false })
            }
            onToggleStatus={(u) => setStatusToggleTarget(u)}
            onDelete={(u) => setDeleteTarget(u)}
          />
        ),
      },
    ],
    [copiedEmailId, currentUserId, navigate]
  );

  const directoryRoles = useMemo(() => {
    if (rolesList.length > 0) return rolesList;
    return STAFF_FILTER_ROLE_ORDER.map((id) => ({
      id,
      name: ROLE_CONFIG[id]?.label || id,
      description: ROLE_CONFIG[id]?.description || '',
      category: ROLE_CONFIG[id]?.category || 'Staff',
      maxCount: ROLE_CONFIG[id]?.maxCount || 'multiple',
      userCount: roleCounts[id] || 0,
    }));
  }, [rolesList, roleCounts]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-8">
      <PageHeader
        title="User Management"
        subtitle="Administer leadership, teaching faculty, support accounts, roles, and access security"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CanButton id="VIEW_STAFF_ROLES">
              <Button
                variant="secondary"
                size="sm"
                icon={Shield}
                onClick={() => setRolesModalOpen(true)}
              >
                Roles Directory
              </Button>
            </CanButton>

            <CanButton id="CREATE_USER">
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={handleOpenCreateModal}
              >
                Add Staff User
              </Button>
            </CanButton>
          </div>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Staff
              </p>
              <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {metrics.total}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Accounts
              </p>
              <p className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                {metrics.active}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Teaching Faculty
              </p>
              <p className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">
                {metrics.teaching}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <BookOpen className="h-5 w-5" />
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Leadership &amp; Ops
              </p>
              <p className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {metrics.operations}
              </p>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Role Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {roleFilterTabs.map((tab) => {
          const isActive = selectedRoleTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedRoleTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 shadow-sm shadow-orange-500/25'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-orange-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold tabular-nums ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Directory Table Card */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800">
          <SearchFilters
            search={search}
            onSearchChange={setSearch}
            placeholder="Search by staff name, @username, email, employee ID, phone, or department..."
            filters={[
              {
                key: 'status',
                label: 'Account Status',
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: 'all', label: 'All Statuses' },
                  { value: 'active', label: 'Active Only' },
                  { value: 'inactive', label: 'Inactive Only' },
                ],
              },
            ]}
            onClear={handleClearFilters}
          />
        </div>

        <DataTable
          columns={directoryColumns}
          data={filteredUsers}
          keyField="_id"
          loading={isLoading}
          pagination
          pageSize={20}
          pageSizeOptions={[10, 20, 50]}
          mobileColumns={['user', 'role', 'actions']}
          onRowClick={(row) => navigate(ROUTES.userDetail(getUserId(row)))}
          emptyIcon={<Users size={24} />}
          emptyTitle="No Matching Staff Accounts"
          emptyDescription={
            search || selectedRoleTab !== 'all' || statusFilter !== 'all'
              ? 'No staff members match your current filters.'
              : 'Get started by adding your first institutional staff account.'
          }
          emptyAction={
            search || selectedRoleTab !== 'all' || statusFilter !== 'all' ? (
              <Button variant="secondary" size="sm" onClick={handleClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <CanButton id="CREATE_USER">
                <Button
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  onClick={handleOpenCreateModal}
                >
                  Add Staff User
                </Button>
              </CanButton>
            )
          }
        />
      </div>

      {/* Create Staff Modal */}
      <Modal
        open={isCreateOpen}
        onClose={() => !isCreating && setCreateOpen(false)}
        title="Add Institutional Staff Account"
        subtitle="Create login credentials and role classification for a staff member"
        size="lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Full Name"
              required
              value={createForm.name}
              onChange={(e) => handleCreateNameChange(e.target.value)}
              placeholder="e.g. Rajesh Kumar Sharma"
            />

            <SelectInput
              label="Staff Role"
              required
              value={createForm.role}
              options={createRoleOptions}
              onValueChange={(val) =>
                setCreateForm((prev) => ({ ...prev, role: val }))
              }
              showPlaceholder={false}
            />

            <Input
              label="Login Username"
              required
              value={createForm.username}
              onChange={(e) => {
                setEditedUsername(true);
                setCreateForm((prev) => ({
                  ...prev,
                  username: e.target.value.toLowerCase().replace(/\s+/g, ''),
                }));
              }}
              placeholder="e.g. rajesh.sharma"
              inputClassName="font-mono"
            />

            <Input
              label="Official Email"
              type="email"
              required
              value={createForm.email}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="rajesh@rges.edu.in"
            />

            <Input
              label="Employee ID"
              value={createForm.employeeId}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  employeeId: e.target.value.toUpperCase(),
                }))
              }
              placeholder="e.g. EMP-104 (Optional)"
              inputClassName="font-mono uppercase"
            />

            <Input
              label="Phone Number"
              value={createForm.phone}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder="+91 9876543210"
            />
          </div>

          {/* Initial Password Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Initial Login Password <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setCreateForm((prev) => ({
                    ...prev,
                    password: generateSecurePassword(),
                  }));
                  setShowCreatePassword(true);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:text-orange-700 dark:text-orange-400 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Generate Password</span>
              </button>
            </div>

            <div className="relative">
              <Input
                type={shouldShowCreatePassword ? 'text' : 'password'}
                required
                value={createForm.password}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, password: e.target.value }))
                }
                placeholder="Min 6 characters"
                inputClassName="font-mono font-bold pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCreatePassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title={shouldShowCreatePassword ? 'Hide' : 'Reveal'}
              >
                {shouldShowCreatePassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Require password reset on first sign-in
              </span>
              <SwitchInput
                checked={Boolean(createForm.forcePasswordChange)}
                onChange={(e) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    forcePasswordChange: e.target.checked,
                  }))
                }
                aria-label="Force password change on first login"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <SelectInput
              label="Gender"
              value={createForm.gender}
              options={GENDER_OPTIONS}
              onValueChange={(val) =>
                setCreateForm((prev) => ({ ...prev, gender: val }))
              }
              showPlaceholder={false}
            />

            <Input
              label="Designation"
              value={createForm.designation}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, designation: e.target.value }))
              }
              placeholder="e.g. Senior PGT"
            />

            <Input
              label="Department"
              value={createForm.department}
              onChange={(e) =>
                setCreateForm((prev) => ({ ...prev, department: e.target.value }))
              }
              placeholder="e.g. Science"
            />

            <CurrencyInput
              label="Monthly Salary"
              value={createForm.salary}
              onChange={(e) =>
                setCreateForm((prev) => ({
                  ...prev,
                  salary: e && typeof e === 'object' && 'target' in e ? e.target.value : e,
                }))
              }
              placeholder="0"
              showWords={false}
            />
          </div>

          <AddressPicker
            label="Residential Address"
            name="addressDetails"
            value={addressValue(createForm)}
            onAddressChange={(details) =>
              setCreateForm((prev) => ({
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
              onClick={() => setCreateOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              icon={ShieldCheck}
              loading={isCreating}
            >
              Create Staff Account
            </Button>
          </div>
        </form>
      </Modal>

      {/* Roles Directory Modal */}
      <Modal
        open={isRolesModalOpen}
        onClose={() => setRolesModalOpen(false)}
        title="Institutional Role Hierarchy"
        subtitle="System roles, member capacities, and permission boundaries"
        size="lg"
      >
        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {directoryRoles.map((roleItem) => {
            const cfg = getRoleConfig(roleItem.id, roleItem.name);
            const RoleIcon = cfg.icon;
            const normalizedId = normalizeStaffRole(roleItem.id);
            const count =
              roleItem.userCount ?? roleCounts[normalizedId] ?? 0;

            return (
              <div
                key={roleItem.id}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={`p-2.5 rounded-xl border shrink-0 ${cfg.badge}`}>
                    <RoleIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {roleItem.name || cfg.label}
                      </p>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                        {roleItem.category || cfg.category}
                      </span>
                      {roleItem.maxCount === 1 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                          Max 1 Account
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {roleItem.description || cfg.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                    {count} {count === 1 ? 'member' : 'members'}
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setSelectedRoleTab(normalizedId);
                      setRolesModalOpen(false);
                    }}
                  >
                    Filter
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Credentials Summary Modal */}
      <UserCredentialsModal
        user={credentialsModalState.user}
        isJustCreated={credentialsModalState.isJustCreated}
        onClose={() => setCredentialsModalState({ user: null, isJustCreated: false })}
        onOpenResetPassword={(u) => setResetPasswordUser(u)}
      />

      {/* Reset Password Modal */}
      <ResetUserPasswordModal
        open={Boolean(resetPasswordUser)}
        user={resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
        onSuccess={() => {
          loadDirectory();
        }}
      />

      {/* Status Toggle Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(statusToggleTarget)}
        title={
          statusToggleTarget?.isActive !== false
            ? 'Deactivate Staff Account?'
            : 'Reactivate Staff Account?'
        }
        message={
          statusToggleTarget?.isActive !== false
            ? `${statusToggleTarget?.name} will immediately lose portal login access until reactivated.`
            : `${statusToggleTarget?.name} will regain portal login access with their assigned role permissions.`
        }
        confirmText={
          statusToggleTarget?.isActive !== false ? 'Deactivate Account' : 'Activate Account'
        }
        type={statusToggleTarget?.isActive !== false ? 'danger' : 'primary'}
        loading={isTogglingStatus}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusToggleTarget(null)}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Staff Account?"
        message={`Are you sure you want to permanently remove ${deleteTarget?.name || 'this user'} (@${deleteTarget?.username || ''})? This action cannot be undone.`}
        confirmText="Delete Staff Account"
        type="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
