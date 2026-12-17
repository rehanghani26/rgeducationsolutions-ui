import { uploadStudentFile } from '../../../services/studentService.js';
import { getFileId } from '../../../services/fileService.js';
import FileImage from '../../../components/ui/FileImage.jsx';
import { addressValue } from "../../../utils/addressReference.js";
import AddressPicker from "../../../components/ui/AddressPicker.jsx";
import { notifyApiError } from "../../../services/apiErrors.js";
import React, { useState } from "react";
import {
  X,
  Save,
  Loader2,
  Check,
  User,
  GraduationCap,
  Droplet,
  Phone,
  Mail,
  MapPin,
  Calendar,
} from "lucide-react";
import { bg, border, text, badge, button, shadow } from "@/theme/color";
import api from "../../../services/api.js";
import { SelectInput } from '../../../components/ui/FormControls.jsx';
import { SpinnerLoader } from '../../../components/ui/Loader.jsx';

export default function AiStudentEditModal({
  student,
  isOpen,
  onClose,
  onStudentUpdated,
}) {
  if (!isOpen || !student) return null;

  const [formData, setFormData] = useState({
    name: student.name || "",
    rollNumber: student.rollNumber !== "—" ? student.rollNumber : "",
    class: student.class || student.className || "",
    section: student.section || student.sectionName || "A",
    gender: student.gender || "Male",
    dob: student.dob && student.dob !== "—" ? String(student.dob).split("T")[0] : "",
    bloodGroup: student.bloodGroup && student.bloodGroup !== "—" ? student.bloodGroup : "O+",
    contactNumber: student.contactNumber && student.contactNumber !== "—" ? student.contactNumber : "",
    alternatePhone: student.alternatePhone && student.alternatePhone !== "—" ? student.alternatePhone : "",
    parentName: student.parentName && student.parentName !== "—" ? student.parentName : "",
    parentContact: student.parentContact && student.parentContact !== "—" ? student.parentContact : "",
    parentEmail: student.parentEmail && student.parentEmail !== "—" ? student.parentEmail : "",
    email: student.email && student.email !== "—" ? student.email : "",
    address: student.address && student.address !== "—" ? addressValue(student) : "",
    status: student.status || "active",
    photo: getFileId(student.imagesRef) || getFileId(student.photo) || student.photo || "",
  });

  const [isSaving, setSaving] = useState(false);
  const [isUploading, setUploading] = useState(false);
  const [hasSucceeded, setSuccess] = useState(false);

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadStudentFile(file, 'photo');
      if (!result.id) throw new Error('The upload did not return a file ID.');
      setFormData((current) => ({ ...current, photo: result.id, imagesRef: { id: result.id, originalName: result.originalName } }));
    } catch (error) {
      notifyApiError(error, 'Could not upload the photo.');
    } finally {
      setUploading(false);
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    const studentId = student.id || student._id;
    try {
      if (!studentId) throw new Error("Student record is missing.");
      const { data } = await api.put(`/students/${studentId}`, formData);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onStudentUpdated?.(data.student);
        onClose();
      }, 1000);
    } catch (err) {
      notifyApiError(err, "Could not save the student record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div
        className={`w-full max-w-2xl overflow-hidden rounded-2xl border ${border.default} ${bg.card} ${shadow.xl} animate-scaleUp`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b ${border.default} px-5 py-4 ${bg.surface}`}
        >
          <div>
            <h3 className={`text-sm font-bold ${text.primary} flex items-center gap-2`}>
              <User className="h-4 w-4 text-orange-500" />
              Edit Student Record
            </h3>
            <p className={`text-xs ${text.muted}`}>
              Updating {student.name} ({student.admissionNumber || student.id})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1.5 ${button.ghost}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Full Name */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Roll Number */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Roll Number
              </label>
              <input
                type="number"
                value={formData.rollNumber}
                onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Class */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Class *
              </label>
              <input
                type="text"
                required
                value={formData.class}
                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Section */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Section
              </label>
              <input
                type="text"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Gender */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Gender
              </label>
              <SelectInput
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </SelectInput>
            </div>

            {/* Blood Group */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Blood Group
              </label>
              <SelectInput
                value={formData.bloodGroup}
                onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </SelectInput>
            </div>

            {/* Date of Birth */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Date of Birth
              </label>
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Status */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Enrollment Status
              </label>
              <SelectInput
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="Passout">Passout</option>
              </SelectInput>
            </div>

            {/* Contact Number */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Contact Number
              </label>
              <input
                type="tel"
                value={formData.contactNumber}
                onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Parent Name */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Parent / Guardian Name
              </label>
              <input
                type="text"
                value={formData.parentName}
                onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Parent Contact */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Parent Emergency Phone
              </label>
              <input
                type="tel"
                value={formData.parentContact}
                onChange={(e) => setFormData({ ...formData, parentContact: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Student Email */}
            <div>
              <label className={`block text-[11px] font-bold uppercase ${text.muted} mb-1`}>
                Student Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-1.5 text-xs ${text.primary} focus:ring-1 focus:ring-orange-500`}
              />
            </div>

            {/* Residential Address */}
            <div className="sm:col-span-2">
              <AddressPicker
                label="Residential Address"
                name="address"
                value={formData.address}
                onAddressChange={(address) => setFormData((current) => ({ ...current, address }))}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={`block text-[10px] font-bold uppercase ${text.muted} mb-1`}>Student photo</label>
              <div className="flex items-center gap-3">
                {formData.photo && <FileImage src={formData.photo} alt="Student photo" className="size-12 rounded-lg object-cover" />}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={isSaving || isUploading}
                  className="w-full text-xs" onChange={uploadPhoto} />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-stone-200 dark:border-stone-800">
            <div>
              {hasSucceeded && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="h-4 w-4" /> Student saved successfully!
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className={`rounded-xl border ${border.default} px-4 py-2 text-xs font-semibold ${text.secondary}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || isUploading}
                className={`flex items-center gap-1.5 rounded-xl ${bg.brandGradient} px-5 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50`}
              >
                {isSaving ? (
                  <>
                    <SpinnerLoader size="xs" tone="white" /> Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save Record
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

