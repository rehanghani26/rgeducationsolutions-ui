import { addressValue } from '../../../utils/addressReference.js';
import AddressPicker from '../../../components/ui/AddressPicker.jsx';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../../routes/routes.js';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { notifyApiError } from '../../../services/apiErrors.js';
import { Edit3, Eye, FolderDown, GraduationCap, KeyRound, Plus, Save, Search, Trash2, UserX, Wand2, X } from 'lucide-react';
import {
  fetchStudents,
  removeStudent,
  resetStudentPassword,
  updateStudent,
} from '../../../store/slices/erpSlice.js';
import { formatClassLabel, formatSectionLabel, normalizeSectionEnum, resolveClassSectionSelector } from '../../../constants/academicOptions.js';
import { getSections } from '../../../services/erpService.js';
import Modal from '../../../components/ui/Modal.jsx';
import { CheckboxInput, Input, SelectInput, TextareaInput } from '../../../components/ui/FormControls.jsx';
import { useConfirmation } from '../../../hooks/useConfirmation.jsx';
import { TableSkeleton } from '../../../components/ui/Loader.jsx';

const blankForm = {
  firstName: '',
  lastName: '',
  email: '',
  dob: '',
  gender: 'Male',
  bloodGroup: '',
  class: '',
  section: '',
  contactNumber: '',
  alternatePhone: '',
  address: '',
  parentName: '',
  parentContact: '',
  parentEmail: '',
  aadhaarNumber: '',
  status: 'active',
  accountExpiryDate: '',
  loginRestriction: 'none',
  twoFactorEnabled: false,
  forcePasswordChange: true,
  password: '',
  confirmPassword: '',
};

const inputCls = 'w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none';
const labelCls = 'block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase';
const randomPassword = () => `Std@${Math.random().toString(36).slice(2, 8)}${Math.floor(100 + Math.random() * 900)}`;

const StudentManagement = () => {
  const { classOptions } = useAcademicSession();
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [shouldShowForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [createdSections, setCreatedSections] = useState([]);

  const { students, loading } = useSelector((state) => state.erp);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchStudents());
    let active = true;
    getSections()
      .then((res) => { if (active) setCreatedSections(res?.sections || res?.data?.sections || []); })
      .catch(() => { if (active) setCreatedSections([]); });
    return () => { active = false; };
  }, [dispatch]);
  const sectionSelector = useMemo(
    () => (form.class ? resolveClassSectionSelector(createdSections, form.class) : { options: [], lockedDefault: false, defaultSection: '' }),
    [createdSections, form.class]
  );
  const sectionLocked = Boolean(
    form.class &&
    sectionSelector.lockedDefault &&
    (!editing || !form.section || normalizeSectionEnum(form.section) === 'SECTION_A')
  );

  const filteredStudents = useMemo(() => {
    const term = search.toLowerCase();
    return students.filter((student) =>
      [student.name, student.admissionNumber, student.email, student.rollNumber, student.parentName]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term))
    );
  }, [students, search]);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));


  const openCreate = () => navigate(ROUTES.STUDENTS.CREATE);

  const openEdit = (student) => {
    setEditing(student);
    setForm({
      ...blankForm,
      ...student,
      address: addressValue(student),
      dob: student.dob?.slice?.(0, 10) || '',
      accountExpiryDate: student.accountExpiryDate?.slice?.(0, 10) || '',
      password: '',
      confirmPassword: '',
    });
    setShowForm(true);
  };

  const payloadFromForm = () => ({
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    name: `${form.firstName} ${form.lastName}`.trim(),
    rollNumber: form.rollNumber.trim(),
    admissionNumber: form.admissionNumber.trim(),
    email: form.email.trim(),
    dob: form.dob || undefined,
    gender: form.gender,
    bloodGroup: form.bloodGroup.trim(),
    class: form.class.trim(),
    section: form.section.trim(),
    contactNumber: form.contactNumber.trim(),
    alternatePhone: form.alternatePhone.trim(),
    address: form.address,
    parentName: form.parentName.trim(),
    parentContact: form.parentContact.trim(),
    parentEmail: form.parentEmail.trim(),
    aadhaarNumber: form.aadhaarNumber.trim(),
    status: form.status,
    accountExpiryDate: form.accountExpiryDate || undefined,
    loginRestriction: form.loginRestriction,
    twoFactorEnabled: form.twoFactorEnabled,
    forcePasswordChange: form.forcePasswordChange,
    password: form.password,
    confirmPassword: form.confirmPassword || form.password,
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const payload = payloadFromForm();
    if (!editing) return;
    const action = updateStudent({ id: editing.id || editing._id, data: payload });

    dispatch(action).then((res) => {
      if (res.meta.requestStatus !== 'fulfilled') {
        notifyApiError(res.payload, 'Unable to save student');
        return;
      }

      const account = res.payload?.accountCreated;
      toast.success(account ? `Student saved. Login: ${account.admissionNumber} / ${account.email}` : 'Student updated successfully');
      setShowForm(false);
      dispatch(fetchStudents());
    });
  };

  const handleDelete = async (id) => {
    if ((await requestConfirmation('Delete this student and linked login account?'))) {
      dispatch(removeStudent(id)).then((res) => {
        if (res.meta.requestStatus === 'fulfilled') {
          toast.success('Student record removed');
          if (selectedStudent && (selectedStudent.id === id || selectedStudent._id === id)) setSelectedStudent(null);
        } else {
          notifyApiError(res.payload, 'Failed to remove student');
        }
      });
    }
  };

  const handleDeactivate = (student) => {
    dispatch(updateStudent({ id: student.id || student._id, data: { status: 'inactive' } })).then((res) => {
      if (res.meta.requestStatus === 'fulfilled') toast.success('Student deactivated');
      else notifyApiError(res.payload, 'Unable to deactivate student');
    });
  };

  const handleResetPassword = (student) => {
    const password = randomPassword();
    dispatch(resetStudentPassword({
      id: student.id || student._id,
      data: { password, forcePasswordChange: true },
    })).then((res) => {
      if (res.meta.requestStatus === 'fulfilled') toast.success(`Temporary password: ${res.payload.temporaryPassword}`);
      else notifyApiError(res.payload, 'Password reset failed');
    });
  };

  return (
    <>
      {confirmationDialog}
      <div className="space-y-4 pb-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4">
        <div>
          <h2 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight">Student Management</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-xs sm:text-sm">Manage student records and account status.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => toast.success('Student directory export prepared')} className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold py-1.5 sm:py-2 px-3 sm:px-3.5 rounded-xl shadow-sm">
            <FolderDown size={14} /> Export
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold py-1.5 sm:py-2 px-3 sm:px-3.5 rounded-xl shadow-sm shadow-orange-500/25">
            <Plus size={14} /> Create Student
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm">
          <div className="relative mb-6">
            <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
            <Input
              type="text"
              placeholder="Search students by name, admission number, email, roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-lg py-2.5 pl-10 pr-4 text-xs focus:ring-2 focus:ring-orange-500 focus:outline-none"
            />
          </div>

          {loading ? (
            <TableSkeleton rows={6} cols={6} showHeader={false} label="Loading students..." />
          ) : filteredStudents.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">No student records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 uppercase">
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="pb-3">Student</th>
                    <th className="pb-3">Admission</th>
                    <th className="pb-3">Class/Section</th>
                    <th className="pb-3">Parent</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map((student) => (
                    <tr key={student.id || student._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-4">
                        <p className="font-extrabold">{student.name}</p>
                        <p className="text-slate-400">{student.email || student.contactNumber}</p>
                      </td>
                      <td className="py-4 font-bold text-orange-600 dark:text-orange-400">{student.admissionNumber}</td>
                      <td className="py-4">{formatClassLabel(student.class || student.className) || 'Unassigned'} - {formatSectionLabel(student.section || student.sectionName) || '-'}</td>
                      <td className="py-4">{student.parentName} ({student.parentContact})</td>
                      <td className="py-4">
                        <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${student.status === 'inactive' ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                          {student.status || 'active'}
                        </span>
                      </td>
                      <td className="py-4 text-right space-x-1">
                        <button onClick={() => setSelectedStudent(student)} className="p-1.5 rounded hover:bg-orange-500/10 text-orange-500" title="View"><Eye size={14} /></button>
                        <button onClick={() => openEdit(student)} className="p-1.5 rounded hover:bg-orange-500/10 text-orange-500" title="Edit"><Edit3 size={14} /></button>
                        <button onClick={() => handleResetPassword(student)} className="p-1.5 rounded hover:bg-amber-500/10 text-amber-500" title="Reset password"><KeyRound size={14} /></button>
                        <button onClick={() => handleDeactivate(student)} className="p-1.5 rounded hover:bg-rose-500/10 text-rose-500" title="Deactivate"><UserX size={14} /></button>
                        {['super-admin', 'school-admin'].includes(user?.role) && (
                          <button onClick={() => handleDelete(student.id || student._id)} className="p-1.5 rounded hover:bg-rose-500/10 text-rose-500" title="Delete"><Trash2 size={14} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm">
          {selectedStudent ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-tr from-orange-500 to-amber-500 text-white flex items-center justify-center font-bold text-xl shadow-md">
                  {selectedStudent.name?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-extrabold text-base">{selectedStudent.name}</h3>
                  <p className="text-slate-400">Admission ID: {selectedStudent.admissionNumber}</p>
                </div>
              </div>
              <p><strong>Roll:</strong> {selectedStudent.rollNumber}</p>
              <p><strong>Gender:</strong> {selectedStudent.gender}</p>
              <p><strong>DOB:</strong> {selectedStudent.dob?.slice?.(0, 10) || '-'}</p>
              <p><strong>Phone:</strong> {selectedStudent.contactNumber}</p>
              <p><strong>Address:</strong> {selectedStudent.address}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
              <GraduationCap className="text-slate-400" size={32} />
              <p className="text-xs text-slate-400 font-semibold">Select a student to inspect profile and login settings.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Edit student form */}
      <Modal
        open={shouldShowForm}
        onClose={() => setShowForm(false)}
        size="2xl"
        title="Edit Student"
      >
        <form onSubmit={handleSubmit} className="space-y-6">

            <div className={`grid grid-cols-1 ${editing ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6`}>
              <section className="space-y-3">
                <h4 className="font-bold">Personal Information</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>First Name</label><Input required className={inputCls} value={form.firstName} onChange={(e) => updateField('firstName', e.target.value)} /></div>
                  <div><label className={labelCls}>Last Name</label><Input required className={inputCls} value={form.lastName} onChange={(e) => updateField('lastName', e.target.value)} /></div>
                </div>
                <div><label className={labelCls}>Email</label><Input type="email" className={inputCls} value={form.email} onChange={(e) => updateField('email', e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelCls}>Gender</label><SelectInput className={inputCls} value={form.gender} onChange={(e) => updateField('gender', e.target.value)}><option>Male</option><option>Female</option><option>Other</option></SelectInput></div>
                  <div><label className={labelCls}>Date of Birth</label><Input type="date" className={inputCls} value={form.dob} onChange={(e) => updateField('dob', e.target.value)} /></div>
                </div>
                <div><label className={labelCls}>Phone Number</label><Input required className={inputCls} value={form.contactNumber} onChange={(e) => updateField('contactNumber', e.target.value)} /></div>
                <div><label className={labelCls}>Alternate Phone</label><Input className={inputCls} value={form.alternatePhone} onChange={(e) => updateField('alternatePhone', e.target.value)} /></div>
                <AddressPicker label="Address" name="address" value={form.address} onAddressChange={(address) => updateField('address', address)} />
              </section>

              <section className="space-y-3">
                <h4 className="font-bold">Academic & Guardian</h4>
                <div className="p-2.5 rounded-lg border border-dashed border-slate-600 bg-slate-900/30">
                  <p className="text-[11px] text-slate-400">
                    <span className="text-emerald-400 font-bold">Auto-Assigned: </span>
                    Admission No. (STD-{new Date().getFullYear()}-XXXX) and Roll No. (sequential per class & section) are automatically generated by the server.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Class Assigned</label>
                    <SelectInput
                      className={inputCls}
                      value={form.class}
                      onChange={(e) => {
                        const nextClass = e.target.value;
                        const nextSel = resolveClassSectionSelector(createdSections, nextClass);
                        setForm((current) => ({ ...current, class: nextClass, section: nextSel.defaultSection || '' }));
                      }}
                    >
                      <option value="">Select Class</option>
                      {classOptions.map((c) => (
                        <option key={c.name} value={c.name}>{c.label || c.name}</option>
                      ))}
                    </SelectInput>
                  </div>
                  <div>
                    <label className={labelCls}>Section Assigned</label>
                    <SelectInput
                      className={inputCls}
                      value={form.section}
                      disabled={!form.class || sectionLocked}
                      preserveValue
                      onChange={(e) => updateField('section', e.target.value)}
                    >
                      {!sectionLocked && (
                        <option value="">{!form.class ? 'Select Class First' : 'Select Section'}</option>
                      )}
                      {sectionSelector.options.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </SelectInput>
                  </div>
                </div>
                <div><label className={labelCls}>Blood Group</label><Input className={inputCls} value={form.bloodGroup} onChange={(e) => updateField('bloodGroup', e.target.value)} /></div>
                <div><label className={labelCls}>Parent / Guardian</label><Input required className={inputCls} value={form.parentName} onChange={(e) => updateField('parentName', e.target.value)} /></div>
                <div><label className={labelCls}>Parent Contact</label><Input required className={inputCls} value={form.parentContact} onChange={(e) => updateField('parentContact', e.target.value)} /></div>
                <div><label className={labelCls}>Parent Email</label><Input type="email" className={inputCls} value={form.parentEmail} onChange={(e) => updateField('parentEmail', e.target.value)} /></div>
                <div><label className={labelCls}>Aadhaar Number</label><Input className={inputCls} value={form.aadhaarNumber} onChange={(e) => updateField('aadhaarNumber', e.target.value)} /></div>
              </section>

              {editing && (
                <section className="space-y-3">
                  <h4 className="font-bold">Account settings</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className={labelCls}>Status</label><SelectInput className={inputCls} value={form.status} onChange={(e) => updateField('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></SelectInput></div>
                    <div><label className={labelCls}>Expiry Date</label><Input type="date" className={inputCls} value={form.accountExpiryDate} onChange={(e) => updateField('accountExpiryDate', e.target.value)} /></div>
                  </div>
                  <div><label className={labelCls}>Login Restriction</label><SelectInput className={inputCls} value={form.loginRestriction} onChange={(e) => updateField('loginRestriction', e.target.value)}><option value="none">None</option><option value="school-network">School Network</option><option value="office-hours">Office Hours</option></SelectInput></div>
                  <label className="flex items-center gap-2 text-xs font-bold"><CheckboxInput checked={form.forcePasswordChange} onChange={(e) => updateField('forcePasswordChange', e.target.checked)} /> Force Password Change on First Login</label>
                  <label className="flex items-center gap-2 text-xs font-bold"><CheckboxInput checked={form.twoFactorEnabled} onChange={(e) => updateField('twoFactorEnabled', e.target.checked)} /> Two Factor Authentication</label>
                </section>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-2"><Save size={14} /> Save Student</button>
            </div>
          </form>
      </Modal>
    </div>
    </>
  );
};

export default StudentManagement;
