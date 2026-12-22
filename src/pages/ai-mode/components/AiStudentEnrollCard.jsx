import { addressValue } from "../../../utils/addressReference.js";
import AddressPicker from "../../../components/ui/AddressPicker.jsx";
import React, { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  ArrowRight,
  User,
  GraduationCap,
  Phone,
  Calendar,
  Droplet,
  Sparkles,
} from "lucide-react";
import { bg, border, text, shadow } from "@/theme/color";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "../../../routes/routes.js";
import { getSections } from "../../../services/erpService.js";
import {
  CLASS_OPTIONS,
  formatClassLabel,
  normalizeClassEnum,
  normalizeSectionEnum,
  resolveClassSectionSelector,
} from "../../../constants/academicOptions.js";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export default function AiStudentEnrollCard({
  defaultValues = {},
  availableClasses = CLASS_OPTIONS,
}) {
  const navigate = useNavigate();
  const [createdSections, setCreatedSections] = useState([]);
  const [formData, setFormData] = useState({
    name: defaultValues.name || "",
    class: normalizeClassEnum(defaultValues.class || defaultValues.className) || "CLASS_10",
    section: normalizeSectionEnum(defaultValues.section || defaultValues.sectionName) || "SECTION_A",
    rollNumber: defaultValues.rollNumber || "",
    gender: defaultValues.gender || "Male",
    dob: defaultValues.dob || "",
    bloodGroup: defaultValues.bloodGroup || "O+",
    contactNumber: defaultValues.contactNumber || "",
    email: defaultValues.email || "",
    parentName: defaultValues.parentName || "",
    parentContact: defaultValues.parentContact || "",
    parentEmail: defaultValues.parentEmail || "",
    address: addressValue(defaultValues),
    academicYear: defaultValues.academicYear || "2026-27",
  });

  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    getSections()
      .then((res) => {
        if (active) setCreatedSections(res?.sections || res?.data?.sections || []);
      })
      .catch(() => {
        if (active) setCreatedSections([]);
      });
    return () => { active = false; };
  }, []);

  const sectionSelector = useMemo(
    () => resolveClassSectionSelector(createdSections, formData.class),
    [createdSections, formData.class]
  );

  useEffect(() => {
    if (!formData.class) return;
    if (sectionSelector.lockedDefault && formData.section !== "SECTION_A") {
      setFormData((prev) => ({ ...prev, section: "SECTION_A" }));
    }
  }, [formData.class, formData.section, sectionSelector.lockedDefault]);

  const handleChange = (field, val) => {
    if (field === "class") {
      const next = resolveClassSectionSelector(createdSections, val);
      setFormData((prev) => ({ ...prev, class: val, section: next.defaultSection || "" }));
    } else {
      setFormData((prev) => ({ ...prev, [field]: val }));
    }
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg("Student full name is required.");
      return;
    }
    if (!formData.class) {
      setErrorMsg("Please select a class.");
      return;
    }

    navigate(ROUTES.STUDENTS.CREATE, { state: { studentIntake: formData } });
  };

  return (
    <div
      className={`my-3 overflow-hidden rounded-2xl border ${border.default} ${bg.card} ${shadow.lg} transition-all`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between border-b ${border.default} px-5 py-3.5 bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent`}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 text-white shadow-sm">
            <UserPlus className="h-4 w-4" />
          </div>
          <div>
            <h3 className={`text-sm font-bold ${text.primary} flex items-center gap-1.5`}>
              Interactive Student Admission & Enrollment
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            </h3>
            <p className={`text-[11px] ${text.muted}`}>
              Enter student details, then continue to registration to upload documents.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-bold text-orange-400 border border-orange-500/20">
          Session {formData.academicYear}
        </span>
      </div>

      {/* Form Content */}
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {errorMsg && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {/* Full Name */}
          <div className="sm:col-span-2">
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Student Full Name *
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className={`w-full rounded-xl border ${border.default} ${bg.input} pl-9 pr-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
              />
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Gender
            </label>
            <select
              value={formData.gender}
              onChange={(e) => handleChange("gender", e.target.value)}
              className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Class */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Class / Grade *
            </label>
            <div className="relative">
              <GraduationCap className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <select
                value={formData.class}
                onChange={(e) => handleChange("class", e.target.value)}
                className={`w-full rounded-xl border ${border.default} ${bg.input} pl-9 pr-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
              >
                {availableClasses.map((cls) => {
                  const val = typeof cls === "string" ? cls : cls.name;
                  const lbl = typeof cls === "string" ? (formatClassLabel(cls) || cls) : (cls.label || cls.name);
                  return (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Section */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Section
            </label>
            <select
              value={formData.section}
              disabled={!formData.class || sectionSelector.lockedDefault}
              onChange={(e) => handleChange("section", e.target.value)}
              className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden disabled:opacity-65 disabled:cursor-not-allowed`}
            >
              {!sectionSelector.lockedDefault && (
                <option value="">Choose a section</option>
              )}
              {sectionSelector.options.map((sec) => (
                <option key={sec.value} value={sec.value}>
                  {sec.label}
                </option>
              ))}
            </select>
          </div>

          {/* Roll Number */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Roll Number (Optional)
            </label>
            <input
              type="number"
              value={formData.rollNumber}
              onChange={(e) => handleChange("rollNumber", e.target.value)}
              placeholder="Auto-assigned if blank"
              className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
            />
          </div>

          {/* Date of Birth */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Date of Birth
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="date"
                value={formData.dob}
                onChange={(e) => handleChange("dob", e.target.value)}
                className={`w-full rounded-xl border ${border.default} ${bg.input} pl-9 pr-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
              />
            </div>
          </div>

          {/* Blood Group */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Blood Group
            </label>
            <div className="relative">
              <Droplet className="absolute left-3 top-2.5 h-4 w-4 text-rose-400" />
              <select
                value={formData.bloodGroup}
                onChange={(e) => handleChange("bloodGroup", e.target.value)}
                className={`w-full rounded-xl border ${border.default} ${bg.input} pl-9 pr-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Contact Phone */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Student / Contact Phone
            </label>
            <div className="relative">
              <Phone className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
              <input
                type="tel"
                value={formData.contactNumber}
                onChange={(e) => handleChange("contactNumber", e.target.value)}
                placeholder="10-digit phone"
                className={`w-full rounded-xl border ${border.default} ${bg.input} pl-9 pr-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
              />
            </div>
          </div>

          {/* Parent Name */}
          <div className="sm:col-span-2">
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Father / Mother / Guardian Name
            </label>
            <input
              type="text"
              value={formData.parentName}
              onChange={(e) => handleChange("parentName", e.target.value)}
              placeholder="e.g. Mr. Rajesh Sharma"
              className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
            />
          </div>

          {/* Parent Phone */}
          <div>
            <label className={`block text-xs font-semibold ${text.primary} mb-1`}>
              Parent Contact Phone
            </label>
            <input
              type="tel"
              value={formData.parentContact}
              onChange={(e) => handleChange("parentContact", e.target.value)}
              placeholder="Emergency phone"
              className={`w-full rounded-xl border ${border.default} ${bg.input} px-3 py-2 text-xs ${text.primary} focus:border-orange-500 focus:outline-hidden`}
            />
          </div>

          {/* Residential Address */}
          <div className="sm:col-span-3">
            <AddressPicker
              label="Residential Address"
              name="address"
              value={formData.address}
              onAddressChange={(address) => handleChange("address", address)}
            />
          </div>
        </div>

        {/* Action Button */}
        <div className={`flex items-center justify-end gap-3 pt-3 border-t ${border.default}`}>
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/20 hover:from-orange-600 hover:to-amber-600 transition-all disabled:opacity-50"
          >
            Continue to registration <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
