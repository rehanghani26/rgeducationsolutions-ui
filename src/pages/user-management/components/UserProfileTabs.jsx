import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Edit,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  Power,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { CanButton } from '../../../config/access.jsx';
import { notifyApiError } from '../../../services/apiErrors.js';
import { addressValue, formatStoredAddress } from '../../../utils/addressReference.js';
import { formatCurrency, formatDate, formatDateTime } from '../../../utils/index.js';
import Button from '../../../components/ui/Button.jsx';
import { SelectInput, SwitchInput } from '../../../components/ui/FormControls.jsx';
import {
  AVAILABLE_SECTIONS,
  AVAILABLE_SUBJECTS,
  PROMOTION_ROLES,
  getRoleConfig,
  isTeachingStaff,
  normalizeStaffRole,
} from './userManagementConfig.js';
import { CopyValueButton, UserFactsGrid, UserRoleBadge } from './UserProfileParts.jsx';

export function UserPersonalTab({ user, onOpenEditModal }) {
  const roleCfg = getRoleConfig(user.role);
  const fullAddress = formatStoredAddress(addressValue(user)) || user.address || '—';

  const personalItems = [
    ['Full Name', user.name || '—'],
    ['Username', user.username ? `@${user.username}` : '—'],
    [
      'Email Address',
      user.email ? (
        <a
          href={`mailto:${user.email}`}
          className="text-orange-600 hover:underline dark:text-orange-400 break-all"
        >
          {user.email}
        </a>
      ) : (
        '—'
      ),
    ],
    [
      'Phone Number',
      user.phone ? (
        <a
          href={`tel:${user.phone}`}
          className="text-orange-600 hover:underline dark:text-orange-400"
        >
          {user.phone}
        </a>
      ) : (
        '—'
      ),
    ],
    ['Alternate Phone', user.alternatePhone || '—'],
    ['Gender', user.gender || '—'],
    ['Date of Birth', user.dob ? formatDate(user.dob) : '—'],
    ['Residential Address', fullAddress],
  ];

  const employmentItems = [
    ['Employee ID', user.employeeId || '—'],
    ['System Role', roleCfg.label],
    ['Designation', user.designation || roleCfg.shortLabel],
    ['Department', user.department || '—'],
    ['Qualification', user.qualification || '—'],
    ['Joining Date', user.joiningDate ? formatDate(user.joiningDate) : '—'],
    ['Monthly Salary', user.salary ? formatCurrency(user.salary) : '—'],
    ['Record Created', user.createdAt ? formatDateTime(user.createdAt) : '—'],
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-50/70 via-stone-50 to-amber-50/40 dark:from-stone-800/80 dark:via-stone-900 dark:to-orange-950/30 border border-orange-100 dark:border-orange-900/50 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-orange-100/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25 shrink-0">
              <User className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Personal &amp; Contact Information
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verified identity, communication channels, and home address
              </p>
            </div>
          </div>

          <CanButton id="UPDATE_USER">
            <Button variant="outline" size="xs" icon={Edit} onClick={onOpenEditModal}>
              Edit Dossier
            </Button>
          </CanButton>
        </div>

        <UserFactsGrid items={personalItems} />
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 sm:gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-orange-600 dark:text-orange-400 shrink-0">
            <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Employment &amp; HR Record
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Department placement, joining tenure, qualification, and compensation
            </p>
          </div>
        </div>

        <UserFactsGrid items={employmentItems} />
      </div>
    </div>
  );
}

export function UserAcademicTab({
  user,
  academicState,
  classOptions,
  combinedClassOptions,
  isSaving,
  onToggleClassTeacher,
  onChangeClassTeacherOf,
  onToggleAcademicItem,
  onSaveAcademic,
}) {
  const isAcademicRole = isTeachingStaff(user);

  const mergedClassList = Array.from(
    new Set([
      ...(Array.isArray(classOptions) ? classOptions.map((c) => c.name || c.value || c) : []),
      ...(academicState.classesAssigned || []),
    ])
  ).filter(Boolean);

  const mergedSectionList = Array.from(
    new Set([...AVAILABLE_SECTIONS, ...(academicState.sectionsAssigned || [])])
  ).filter(Boolean);

  const mergedSubjectList = Array.from(
    new Set([...AVAILABLE_SUBJECTS, ...(academicState.subjectsAssigned || [])])
  ).filter(Boolean);

  const classSectionSelectOptions = [
    { value: '', label: 'Select Class & Section' },
    ...(Array.isArray(combinedClassOptions) ? combinedClassOptions : []).map((opt) => ({
      value: opt.value || opt.label,
      label: opt.label || opt.value,
    })),
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {!isAcademicRole && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <Award className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-bold">Non-Teaching Primary Role</p>
            <p className="text-[11px] text-amber-700/90 dark:text-amber-400/90 mt-0.5">
              This staff account holds the <strong>{getRoleConfig(user.role).label}</strong> role. You can still configure optional homeroom or subject duties below if needed.
            </p>
          </div>
        </div>
      )}

      {/* Class Teacher Designation */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-white to-teal-50/40 dark:from-emerald-950/25 dark:via-slate-900 dark:to-teal-950/20 border border-emerald-200/80 dark:border-emerald-900/50 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20 shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Class Teacher Oversight
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Designate homeroom charge for daily attendance &amp; class reporting
              </p>
            </div>
          </div>

          <SwitchInput
            checked={Boolean(academicState.isClassTeacher)}
            onChange={(e) => onToggleClassTeacher(e.target.checked)}
            label="Class Teacher"
          />
        </div>

        {academicState.isClassTeacher && (
          <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-900/40 max-w-md">
            <SelectInput
              label="Assigned Homeroom Class & Section"
              value={academicState.classTeacherOf || ''}
              options={classSectionSelectOptions}
              onValueChange={(val) => onChangeClassTeacherOf(val)}
              preserveValue
              showPlaceholder={false}
            />
          </div>
        )}
      </div>

      {/* Classes Taught */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-orange-500" />
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Classes Taught
            </h4>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {academicState.classesAssigned.length} selected
          </span>
        </div>

        {mergedClassList.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {mergedClassList.map((cls) => {
              const isSelected = academicState.classesAssigned.includes(cls);
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => onToggleAcademicItem('classesAssigned', cls)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                  <span>{cls}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            No classes available in the active academic session yet.
          </p>
        )}
      </div>

      {/* Sections & Subjects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Sections Covered
            </h4>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {academicState.sectionsAssigned.length} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {mergedSectionList.map((sec) => {
              const isSelected = academicState.sectionsAssigned.includes(sec);
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onToggleAcademicItem('sectionsAssigned', sec)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-orange-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                  <span>Section {sec}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-orange-500" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Subjects Assigned
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {academicState.subjectsAssigned.length} selected
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {mergedSubjectList.map((subject) => {
              const isSelected = academicState.subjectsAssigned.includes(subject);
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => onToggleAcademicItem('subjectsAssigned', subject)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                  <span>{subject}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end pt-2">
        <CanButton id="UPDATE_USER">
          <Button
            variant="primary"
            icon={Save}
            loading={isSaving}
            onClick={onSaveAcademic}
          >
            Save Teaching &amp; Class Duties
          </Button>
        </CanButton>
      </div>
    </div>
  );
}

export function UserRoleTab({
  user,
  selectedRole,
  rolesCatalog = [],
  isSavingRole,
  onSelectRole,
  onSaveRole,
  onGoToAcademicTab,
}) {
  const normalizedCurrentRole = normalizeStaffRole(user.role);
  const isSuperAdmin = normalizedCurrentRole === 'super-admin';
  const normalizedSelectedRole = normalizeStaffRole(selectedRole);

  // Merge standard promotion roles with any custom roles loaded from backend
  const availableRoles = [
    ...PROMOTION_ROLES,
    ...rolesCatalog
      .filter(
        (r) =>
          String(r.id || '').startsWith('custom-') &&
          !PROMOTION_ROLES.some((p) => p.id === r.id)
      )
      .map((r) => ({
        id: r.id,
        label: r.name || getRoleConfig(r.id).label,
        desc: r.description || 'Custom institutional role access policy',
      })),
  ];

  const isRoleUnchanged = normalizedSelectedRole === normalizedCurrentRole;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-50/70 via-stone-50 to-amber-50/40 dark:from-stone-800/80 dark:via-stone-900 dark:to-orange-950/30 border border-orange-100 dark:border-orange-900/50 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Current Access Classification
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <UserRoleBadge role={user.role} />
              {user.isClassTeacher && user.classTeacherOf && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                  Class Teacher: {user.classTeacherOf}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToAcademicTab}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-95 cursor-pointer"
          >
            <span>
              {user.isClassTeacher ? 'Edit Class Assignment' : 'Make Class Teacher'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          {getRoleConfig(user.role).description}
        </p>
      </div>

      {isSuperAdmin ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-800/60 flex items-start gap-3">
          <Lock className="h-5 w-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-extrabold text-purple-900 dark:text-purple-200">
              Super Admin (Director) Role is Locked
            </h4>
            <p className="text-xs text-purple-700 dark:text-purple-300 leading-relaxed">
              Per institutional security policy, the primary Super Admin (Director) role is permanent and cannot be demoted, reassigned, or deactivated.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Reassign Role or Promote Staff Member
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select a target institutional role below. Promoting to Principal requires no other active Principal in the school.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {availableRoles.map((roleOpt) => {
              const cfg = getRoleConfig(roleOpt.id, roleOpt.label);
              const RoleIcon = cfg.icon;
              const isSelected = normalizedSelectedRole === normalizeStaffRole(roleOpt.id);
              const isCurrent = normalizedCurrentRole === normalizeStaffRole(roleOpt.id);

              return (
                <button
                  key={roleOpt.id}
                  type="button"
                  onClick={() => onSelectRole(roleOpt.id)}
                  className={`text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                    isSelected
                      ? 'border-orange-500 bg-orange-50/80 ring-2 ring-orange-500/20 dark:bg-orange-950/30 dark:border-orange-500'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`p-2 rounded-xl border ${cfg.badge}`}
                      >
                        <RoleIcon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          {roleOpt.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {roleOpt.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {isCurrent && (
                        <span className="rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-bold">
                          Current
                        </span>
                      )}
                      {roleOpt.id === 'principal' && (
                        <span className="rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold">
                          Max 1
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isRoleUnchanged
                ? 'Choose a different role above to promote or transfer access permissions.'
                : `Ready to reassign from ${getRoleConfig(user.role).label} to ${getRoleConfig(selectedRole).label}.`}
            </p>

            <CanButton id="UPDATE_USER">
              <Button
                variant="primary"
                icon={ShieldCheck}
                loading={isSavingRole}
                disabled={isRoleUnchanged}
                onClick={onSaveRole}
              >
                Update Role Assignment
              </Button>
            </CanButton>
          </div>
        </div>
      )}
    </div>
  );
}

export function UserSecurityTab({
  user,
  latestIssuedPassword,
  onOpenResetPasswordModal,
  onToggleStatus,
  onOpenDeleteDialog,
}) {
  const [shouldRevealPassword, setRevealPassword] = useState(Boolean(latestIssuedPassword));
  const [copiedField, setCopiedField] = useState('');

  const isSuperAdmin = normalizeStaffRole(user.role) === 'super-admin';
  const isActive = user.isActive !== false;
  const visiblePassword = latestIssuedPassword || user.tempPassword || '';

  const handleCopy = async (val, label) => {
    if (!val || val === '—') return;
    try {
      await navigator.clipboard.writeText(String(val));
      setCopiedField(label);
      toast.success(`${label} copied to clipboard!`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch (error) {
      notifyApiError(error, `Failed to copy ${label.toLowerCase()}.`);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Credentials Spotlight */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/30">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-white">
                Portal Login &amp; Password Vault
              </h3>
              <p className="text-[11px] text-slate-400">
                Sign-in identifiers and password recovery controls
              </p>
            </div>
          </div>

          {!isSuperAdmin && (
            <CanButton id="RESET_USER_PASSWORD">
              <Button
                variant="primary"
                size="sm"
                icon={KeyRound}
                onClick={onOpenResetPasswordModal}
              >
                Reset Password
              </Button>
            </CanButton>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Username
              </span>
              <span className="font-mono font-bold text-orange-400 truncate block">
                {user.username || '—'}
              </span>
            </div>
            <CopyValueButton
              value={user.username}
              label="Username"
              copiedKey={copiedField}
              onCopy={handleCopy}
              compact
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase text-slate-400">
                Login Email
              </span>
              <span className="font-mono font-semibold text-slate-200 truncate block">
                {user.email || '—'}
              </span>
            </div>
            <CopyValueButton
              value={user.email}
              label="Email"
              copiedKey={copiedField}
              onCopy={handleCopy}
              compact
            />
          </div>
        </div>

        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              {latestIssuedPassword ? 'Newly Reset Password' : 'Temporary / Active Password'}
            </span>
            {visiblePassword && (
              <button
                type="button"
                onClick={() => setRevealPassword((prev) => !prev)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer"
              >
                {shouldRevealPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>{shouldRevealPassword ? 'Hide' : 'Reveal'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-black text-emerald-300 truncate select-all">
              {visiblePassword
                ? shouldRevealPassword
                  ? visiblePassword
                  : '•••••••••••• (Protected)'
                : 'Encrypted in database — click Reset Password to issue a new password'}
            </span>
            {visiblePassword && (
              <CopyValueButton
                value={visiblePassword}
                label="Password"
                copiedKey={copiedField}
                onCopy={handleCopy}
                tone="emerald"
                compact
              />
            )}
          </div>
        </div>
      </div>

      {/* Account Governance & Status */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Account Governance &amp; Access State
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Session telemetry, password change policy, and account suspension
            </p>
          </div>

          {!isSuperAdmin && (
            <CanButton id="TOGGLE_USER_STATUS">
              <Button
                variant={isActive ? 'outline-danger' : 'secondary'}
                size="sm"
                icon={Power}
                onClick={onToggleStatus}
              >
                {isActive ? 'Deactivate Account' : 'Reactivate Account'}
              </Button>
            </CanButton>
          )}
        </div>

        <UserFactsGrid
          items={[
            ['Account Status', isActive ? 'Active & Permitted' : 'Inactive / Suspended'],
            ['Last Login', user.lastLogin ? formatDateTime(user.lastLogin) : 'Never logged in'],
            [
              'Force Password Change',
              user.forcePasswordChange ? 'Required on next login' : 'Completed / Not pending',
            ],
            [
              'Network Restriction',
              user.loginRestriction === 'school-network'
                ? 'School Network Only'
                : user.loginRestriction === 'office-hours'
                  ? 'Office Hours Only'
                  : 'Unrestricted',
            ],
          ]}
        />
      </div>

      {/* Recent Login History */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-orange-500" />
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Sign-In Activity
          </h4>
        </div>

        {Array.isArray(user.loginHistory) && user.loginHistory.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {user.loginHistory.slice(0, 6).map((entry, idx) => (
              <div
                key={`${entry.timestamp || idx}-${entry.ip || 'ip'}`}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {entry.userAgent || 'Browser / Portal Session'}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">
                    IP: {entry.ip || 'Recorded'}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                  {entry.timestamp ? formatDateTime(entry.timestamp) : 'Recent'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60 p-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-slate-400 shrink-0" />
            <span>No login history entries recorded yet for this account.</span>
          </div>
        )}
      </div>

      {/* Danger Zone */}
      {!isSuperAdmin && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Permanently Delete Staff Account
              </h4>
              <p className="text-xs text-rose-700/90 dark:text-rose-300/80">
                Revokes system credentials and removes this account from staff management.
              </p>
            </div>
          </div>

          <CanButton id="DELETE_USER">
            <Button variant="danger" size="sm" icon={Trash2} onClick={onOpenDeleteDialog}>
              Delete Staff
            </Button>
          </CanButton>
        </div>
      )}
    </div>
  );
}
