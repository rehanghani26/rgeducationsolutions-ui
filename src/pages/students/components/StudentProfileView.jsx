import { fileReference, getFileId } from '../../../services/fileService.js';
import FileImage from '../../../components/ui/FileImage.jsx';
import { addressValue, formatStoredAddress } from "../../../utils/addressReference.js";
import { ProfileSkeleton } from "../../../components/ui/Loader.jsx";
/**
 * @file StudentProfileView.jsx
 * @description Dedicated, comprehensive "My Profile" dashboard for logged-in students.
 * Renders all rich student details modeled after StudentForm:
 * - Personal & Demographic details (Full Name, Gender, DOB, Age, Blood Group, Phone, Email)
 * - Academic & Institutional records (Class, Section, Roll No, Admission No, Academic Session, Admission Date)
 * - Parent & Guardian information (Name, Contact, Email)
 * - Address & Contact Details (Residential/Permanent Address)
 * - Identity & KYC Documents (Aadhaar number with mask/unmask toggle, Aadhaar PDF viewer)
 * - Security & Account Status (Username, Status, 2FA, Email Verification)
 * 
 * Includes quick actions to jump to My Student ID Card and My Certificates.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { updateUserProfile } from '../../../store/slices/authSlice.js';
import { differenceInYears, format } from 'date-fns';
import {
  User,
  GraduationCap,
  CreditCard,
  Award,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Copy,
  Check,
  FileText,
  Clock,
  Sparkles,
  Lock,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  Droplet,
  Users,
  BookOpen,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import PageHeader from '../../../components/ui/PageHeader.jsx';
import PdfViewerModal from '../../../components/ui/PdfViewerModal.jsx';
import { getStudentById, getStudents } from '../../../services/studentService.js';
import { getUserFromStorage } from '../../../config/access.jsx';
import { notifyApiError } from '../../../services/apiErrors.js';
import StudentHostelPlacement from '../../hostel/components/HostelPlacement.jsx';
import StudentLibraryPanel from '../../library/components/StudentLibraryPanel.jsx';

const resolveImageUrl = fileReference;

export default function StudentProfileView({ authUser: propAuthUser = null }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const isInsideSettings = location.pathname.toLowerCase().includes('/settings');

  const authUserFromStore = useSelector((state) => state.auth?.user);
  const user = propAuthUser || authUserFromStore || getUserFromStorage() || {};

  const [student, setStudent] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [isRefreshing, setRefreshing] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [shouldShowAadhaarNumber, setShowAadhaarNumber] = useState(false);
  const [activePdfDoc, setActivePdfDoc] = useState(null);

  useEffect(() => {
    fetchStudentProfile();
  }, [user?.profileId, user?._id]);

  const fetchStudentProfile = async () => {
    setLoading(true);
    try {
      let data = null;

      // 1. Try fetching by user.profileId
      if (user?.profileId) {
        try {
          const res = await getStudentById(user.profileId);
          data = res?.student || res?.data || res;
        } catch (e) {
          console.warn('Could not fetch by profileId:', e);
        }
      }

      // 2. Try fetching from student list (backend auto-scopes to logged-in student)
      if (!data) {
        try {
          const res = await getStudents({ limit: 10 });
          const list = Array.isArray(res?.students) && res.students.length > 0
            ? res.students
            : (Array.isArray(res?.data) ? res.data : []);
          if (list.length > 0) {
            data = list.find((s) =>
              (s.email && user?.email && s.email.toLowerCase() === user.email.toLowerCase()) ||
              (s.admissionNumber && user?.admissionNumber && s.admissionNumber === user.admissionNumber)
            ) || list[0];
          }
        } catch (e) {}
      }

      // 3. Fallback to authUser object merged with sensible defaults
      const resolvedPhoto =
        getFileId(data?.imagesRef) || data?.photo ||
        data?.imagesRef?.img ||
        data?.avatar ||
        data?.photoUrl ||
        data?.image ||
        user?.photo ||
        getFileId(user?.imagesRef) || user?.avatar ||
        user?.imagesRef?.img ||
        '';

      const enriched = {
        ...(data || {}),
        _id: data?._id || data?.id || user?.id || user?._id || 'std-self',
        name: data?.name || `${data?.firstName || ''} ${data?.lastName || ''}`.trim() || user?.name || 'Student',
        firstName: data?.firstName || (data?.name ? data.name.split(' ')[0] : (user?.name ? user.name.split(' ')[0] : 'Student')),
        lastName: data?.lastName || (data?.name ? data.name.split(' ').slice(1).join(' ') : (user?.name ? user.name.split(' ').slice(1).join(' ') : '')),
        admissionNumber: data?.admissionNumber || user?.admissionNumber || 'STD-2026-001',
        rollNumber: data?.rollNumber || user?.rollNumber || '01',
        class: data?.class || data?.className || user?.className || user?.class || 'Class 10',
        className: data?.class || data?.className || user?.className || user?.class || 'Class 10',
        section: data?.section || data?.sectionName || user?.sectionName || user?.section || 'Section A',
        sectionName: data?.section || data?.sectionName || user?.sectionName || user?.section || 'Section A',
        gender: data?.gender || user?.gender || 'Male',
        dob: data?.dob || user?.dob || '2010-01-01',
        bloodGroup: data?.bloodGroup || user?.bloodGroup || 'O+',
        contactNumber: data?.contactNumber || user?.phone || user?.contactNumber || '—',
        alternatePhone: data?.alternatePhone || '—',
        email: data?.email || user?.email || user?.username || '—',
        isEmailVerified: data?.isEmailVerified !== undefined ? data.isEmailVerified : Boolean(user?.email),
        address: formatStoredAddress(data?.address) || formatStoredAddress(user?.address) || '—',
        joiningDate: data?.admissionDate || data?.joiningDate || user?.admissionDate || user?.joiningDate || '2025-04-01',
        admissionDate: data?.admissionDate || data?.joiningDate || user?.admissionDate || user?.joiningDate || '2025-04-01',
        admissionType: data?.admissionType || 'New Admission',
        previousSchoolName: data?.previousSchoolName || '',
        previousClass: data?.previousClass || '',
        previousBoard: data?.previousBoard || '',
        transferCertificateNumber: data?.transferCertificateNumber || '',
        transferCertificateDate: data?.transferCertificateDate || '',
        enrollmentStatus: data?.enrollmentStatus || 'Enrolled',
        houseName: data?.houseName || '',
        studentCategory: data?.studentCategory || 'General',
        nationality: data?.nationality || 'Indian',
        motherTongue: data?.motherTongue || 'Hindi',
        mediumOfInstruction: data?.mediumOfInstruction || 'English',
        studentType: data?.studentType || 'Day Scholar',
        specialEducationNeeds: data?.specialEducationNeeds || 'None',
        careerInterest: data?.careerInterest || '',
        fatherOccupation: data?.fatherOccupation || '',
        fatherOrganization: data?.fatherOrganization || '',
        motherName: data?.motherName || '',
        motherContact: data?.motherContact || '',
        motherOccupation: data?.motherOccupation || '',
        guardianRelation: data?.guardianRelation || '',
        guardianAddress: formatStoredAddress(addressValue(data, 'guardianAddress')),
        academicYear: data?.academicYear || '2025-2026',
        parentName: data?.parentName || user?.parentName || 'Authorized Guardian',
        parentContact: data?.parentContact || data?.guardianContact || '—',
        parentEmail: (() => {
          const email = data?.parentEmail || (data?.parentId?.email && !String(data.parentId.email).toLowerCase().endsWith('@parent.school.local') ? data.parentId.email : '');
          return email || '—';
        })(),
        aadhaarNumber: data?.aadhaarNumber || '—',
        photo: resolvedPhoto,
        avatar: resolvedPhoto,
        imagesRef: { id: data?.imagesRef?.id || '', img: resolvedPhoto },
        aadhaarDocument: data?.aadhaarDocument || data?.AdharRef?.pdf || '',
        AdharRef: { id: data?.AdharRef?.id || '', pdf: data?.aadhaarDocument || data?.AdharRef?.pdf || '' },
        status: data?.status || 'active',
        twoFactorEnabled: user?.twoFactorEnabled || false,
      };

      setStudent(enriched);
      if (resolvedPhoto) {
        dispatch(updateUserProfile({ avatar: resolvedPhoto, photo: resolvedPhoto }));
        try {
          const stored = JSON.parse(localStorage.getItem('user') || '{}');
          localStorage.setItem('user', JSON.stringify({ ...stored, avatar: resolvedPhoto, photo: resolvedPhoto }));
        } catch (_) {}
      }
    } catch (err) {
      console.error('Error fetching student profile:', err);
      notifyApiError(err, 'Failed to load full student profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleCopy = (text, label) => {
    if (!text || text === '—') return;
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const studentAge = useMemo(() => {
    if (!student?.dob) return null;
    try {
      return differenceInYears(new Date(), new Date(student.dob));
    } catch {
      return null;
    }
  }, [student?.dob]);

  const formattedDob = useMemo(() => {
    if (!student?.dob) return '—';
    try {
      return format(new Date(student.dob), 'dd MMM yyyy');
    } catch {
      return String(student.dob);
    }
  }, [student?.dob]);

  const formattedJoiningDate = useMemo(() => {
    if (!student?.joiningDate) return '—';
    try {
      return format(new Date(student.joiningDate), 'dd MMM yyyy');
    } catch {
      return String(student.joiningDate);
    }
  }, [student?.joiningDate]);

  const formattedAadhaar = useMemo(() => {
    const raw = String(student?.aadhaarNumber || '').replace(/\s+/g, '');
    if (!raw || raw === '—') return '—';
    if (!shouldShowAadhaarNumber) {
      const last4 = raw.slice(-4);
      return `•••• •••• ${last4}`;
    }
    if (raw.length === 12) {
      return `${raw.slice(0, 4)} ${raw.slice(4, 8)} ${raw.slice(8, 12)}`;
    }
    return raw;
  }, [student?.aadhaarNumber, shouldShowAadhaarNumber]);

  const studentPhoto = student?.photo || user?.photo || user?.avatar || '';

  if (isLoading) {
    return (
      <div>
        <ProfileSkeleton tabs={4} cards={4} label="Loading your student profile details..." />
        <span className="sr-only">

        </span>
      </div>
    );
  }

  const handleRefreshingChange = () => {
    setRefreshing(true);
    fetchStudentProfile();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 pb-20"
    >
      {/* ─── SETTINGS BREADCRUMB / BACK LINK IF RENDERED INSIDE SETTINGS ─── */}
      {isInsideSettings && (
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="flex items-center gap-2 text-slate-400 hover:text-orange-400 font-bold text-xs transition cursor-pointer"
          >
            <ArrowLeft size={16} /> Back to Settings Overview
          </button>
          <span className="text-xs font-bold text-orange-400">Settings &gt; My Profile</span>
        </div>
      )}

      {/* ─── TOP PAGE HEADER ──────────────────────────────────────────────── */}
      <PageHeader
        title="My Academic Profile"
        subtitle="Complete verified enrollment details, personal information, guardian contacts, and identity credentials"
        breadcrumbs={[{ label: 'Student Portal' }, { label: 'My Profile' }]}
      />

      <StudentHostelPlacement />

      <StudentLibraryPanel studentId="me" compact />

      {/* ─── PROFILE HERO BANNER ──────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-orange-200 dark:border-orange-500/20 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-100/70 dark:from-[#181716] dark:via-[#2A180C] dark:to-[#1F140A] p-3.5 sm:p-5 md:p-6 shadow-xs dark:shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
          
          {/* Avatar & Core Identity */}
          <div className="flex items-center gap-3.5 sm:gap-5 flex-wrap sm:flex-nowrap">
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-gradient-to-tr from-orange-500 to-amber-600 flex items-center justify-center text-white text-xl sm:text-2xl font-black shadow-md shadow-orange-500/20 flex-shrink-0 border-2 border-orange-400/40">
              {studentPhoto ? (
                <FileImage
                  src={resolveImageUrl(studentPhoto)}
                  alt={student?.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <span>{student?.name?.charAt(0) || 'S'}</span>
              )}
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-white">
                  {student?.name || 'Student Name'}
                </h2>
                <span className="px-3 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                  <CheckCircle2 size={13} /> Active Enrolled
                </span>
                {student?.isEmailVerified ? (
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/30 flex items-center gap-1.5">
                    <ShieldCheck size={13} /> Verified Email
                  </span>
                ) : (
                  <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
                    <AlertCircle size={13} /> Pending Verification
                  </span>
                )}
              </div>

              {/* All details in one clean line, medium size */}
              <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium flex-wrap">
                <span className="bg-white dark:bg-stone-800/80 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-xl border border-orange-200 dark:border-stone-700 font-bold text-orange-600 dark:text-orange-400 shadow-2xs">
                  {student?.class} · {student?.section}
                </span>
                <span>
                  Roll No: <strong className="text-slate-900 dark:text-white font-extrabold">{student?.rollNumber}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <div className="flex items-center gap-1.5 font-mono">
                  <span className="text-slate-500 dark:text-slate-400">Adm No:</span>
                  <span className="font-bold text-orange-600 dark:text-orange-400">{student?.admissionNumber}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(student?.admissionNumber, 'Admission Number')}
                    className="p-1 text-slate-400 hover:text-orange-500 dark:hover:text-white transition cursor-pointer"
                    title="Copy Admission Number"
                  >
                    {copiedField === 'Admission Number' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                  </button>
                </div>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>Session: <strong className="text-slate-900 dark:text-slate-100">{student?.academicYear}</strong></span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span>Admitted: <strong className="text-slate-900 dark:text-slate-100">{formattedJoiningDate}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Credential Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => navigate('/certificates?tab=id-cards')}
              className="flex items-center justify-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white border-none transition shadow-md sm:shadow-lg shadow-orange-500/20 cursor-pointer"
            >
              <CreditCard size={15} />
              <span>View My ID Card</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/certificates?tab=certificates')}
              className="flex items-center justify-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-amber-500/15 hover:bg-amber-50 dark:hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 transition shadow-2xs sm:shadow-xs cursor-pointer"
            >
              <Award size={15} />
              <span>My Certificates</span>
            </button>

            <button
              type="button"
              onClick={handleRefreshingChange}
              disabled={isRefreshing}
              className="p-2 sm:p-2.5 rounded-xl bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition cursor-pointer flex items-center justify-center shadow-2xs sm:shadow-xs"
              title="Refresh Profile Details"
            >
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin text-orange-500' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* ─── MAIN PROFILE DATA SECTIONS GRID ──────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ─── LEFT COLUMN: PERSONAL & ACADEMIC RECORDS (7 cols) ─── */}
        <div className="lg:col-span-7 space-y-6">

          {/* SECTION 1: Personal & Demographic Details */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl sm:rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 md:p-6 space-y-3.5 sm:space-y-5 shadow-sm dark:shadow-xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/25 flex items-center justify-center shrink-0">
                <User size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Personal & Demographic Information</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Student individual bio-data and contact details</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-4 text-xs">
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">First Name</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.firstName || '—'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Last Name</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.lastName || '—'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Gender</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white capitalize">{student?.gender || '—'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Date of Birth</span>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{formattedDob}</span>
                  {studentAge !== null && (
                    <span className="text-[10px] bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold px-1.5 py-0.2 rounded-full border border-orange-500/20 shrink-0">
                      {studentAge}y
                    </span>
                  )}
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Blood Group</span>
                <span className="font-bold text-xs sm:text-sm text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                  <Droplet size={13} className="fill-rose-500/30 shrink-0" />
                  <span>{student?.bloodGroup || '—'}</span>
                </span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Category</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.studentCategory || 'General'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Nationality</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.nationality || 'Indian'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Mother Tongue</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.motherTongue || 'Hindi'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">House Allocation</span>
                <span className="font-bold text-xs sm:text-sm text-orange-600 dark:text-orange-400 truncate block">{student?.houseName || '—'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Mobile Phone</span>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white font-mono truncate">{student?.contactNumber || '—'}</span>
                  {student?.contactNumber && student?.contactNumber !== '—' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(student.contactNumber, 'Phone Number')}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 shrink-0"
                      title="Copy Mobile"
                    >
                      {copiedField === 'Phone Number' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Alternate Phone</span>
                <span className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-mono truncate block">{student?.alternatePhone || '—'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Student Email</span>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-xs sm:text-sm text-orange-600 dark:text-orange-400 truncate font-mono">{student?.email}</span>
                  {student?.email && student?.email !== '—' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(student.email, 'Email')}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white flex-shrink-0 p-1"
                      title="Copy Email"
                    >
                      {copiedField === 'Email' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Address Row */}
            <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1.5 text-xs">
              <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block flex items-center gap-1.5">
                <MapPin size={13} className="text-orange-500 shrink-0" /> Residential & Permanent Address
              </span>
              <p className="font-medium text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {student?.address && student.address !== '—' ? student.address : 'Address records not specified.'}
              </p>
            </div>
          </div>

          {/* SECTION 2: Academic & Institutional Enrollment */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl sm:rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 md:p-6 space-y-3.5 sm:space-y-5 shadow-sm dark:shadow-xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                <GraduationCap size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Academic & Institutional Enrollment</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Class, roll number, and official school session records</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3.5 text-xs">
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Assigned Class</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.class || 'Class 10'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Section</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.section || 'Section A'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Roll Number</span>
                <span className="font-bold text-amber-600 dark:text-amber-400 font-mono text-sm sm:text-base truncate block">{student?.rollNumber || '01'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Admission Number</span>
                <span className="font-bold text-orange-600 dark:text-orange-400 font-mono text-xs sm:text-sm truncate block">{student?.admissionNumber}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Academic Year</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white font-mono truncate block">{student?.academicYear || '2025-2026'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Admission Date</span>
                <span className="font-bold text-xs sm:text-sm text-slate-700 dark:text-slate-300 truncate block">{formattedJoiningDate}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Admission Type</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.admissionType || 'New Admission'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Enrollment Status</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {student?.enrollmentStatus || 'Enrolled'}
                </span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Student Type</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.studentType || 'Day Scholar'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Medium</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.mediumOfInstruction || 'English'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Special Needs</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.specialEducationNeeds || 'None'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Career Goal</span>
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate block">{student?.careerInterest || '—'}</span>
              </div>
            </div>

            {/* Previous School & TC Tile if exists */}
            {(student?.previousSchoolName || student?.transferCertificateNumber) && (
              <div className="p-3 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1 text-xs">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block">
                  Prior School &amp; Transfer Certificate
                </span>
                <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                  {student?.previousSchoolName} {student?.previousClass ? `(${student.previousClass})` : ''} {student?.previousBoard ? `· ${student.previousBoard}` : ''}
                </p>
                {student?.transferCertificateNumber && (
                  <p className="text-[11px] text-slate-500 font-mono">
                    TC No: <span className="font-bold text-orange-600 dark:text-orange-400">{student.transferCertificateNumber}</span> {student?.transferCertificateDate ? `issued on ${student.transferCertificateDate}` : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ─── RIGHT COLUMN: GUARDIAN, KYC & ACCOUNT STATUS (5 cols) ─── */}
        <div className="lg:col-span-5 space-y-4 sm:space-y-6">

          {/* SECTION 3: Parent & Guardian Information */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl sm:rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 md:p-6 space-y-3 sm:space-y-4 shadow-sm dark:shadow-xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0">
                <Users size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Parent & Guardian Contacts</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Emergency & registered guardian details</p>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3 text-xs">
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Guardian Full Name</span>
                <span className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate block">{student?.parentName || 'Authorized Parent'}</span>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Guardian Phone / Mobile</span>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-slate-900 dark:text-white font-mono text-xs sm:text-sm truncate">{student?.parentContact || '—'}</span>
                  {student?.parentContact && student?.parentContact !== '—' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(student.parentContact, 'Guardian Phone')}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 shrink-0"
                      title="Copy Phone"
                    >
                      {copiedField === 'Guardian Phone' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  )}
                </div>
              </div>

              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1">
                <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold block truncate">Guardian Email Address</span>
                <span className="font-bold text-slate-700 dark:text-slate-300 truncate block font-mono text-xs sm:text-sm">
                  {student?.parentEmail || '—'}
                </span>
              </div>

              {/* Father Background */}
              {(student?.fatherOccupation || student?.fatherOrganization) && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Father Occupation</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block">{student.fatherOccupation || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Organization</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block">{student.fatherOrganization || '—'}</span>
                  </div>
                </div>
              )}

              {/* Mother Background */}
              {(student?.motherName || student?.motherContact || student?.motherOccupation) && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Mother Name</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block">{student.motherName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Mother Contact</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block font-mono">{student.motherContact || '—'}</span>
                  </div>
                </div>
              )}

              {/* Alternate Guardian */}
              {(student?.guardianRelation || student?.guardianAddress) && (
                <div className="grid grid-cols-2 gap-2 p-2.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800/80">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Alt Guardian</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block">{student.guardianRelation || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Alt Address</span>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate block">{student.guardianAddress || '—'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 4: Identity & KYC Documents */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl sm:rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 md:p-6 space-y-3 sm:space-y-4 shadow-sm dark:shadow-xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center shrink-0">
                <ShieldCheck size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Identity & KYC Verification</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Institutional records and verified identity tokens</p>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3 text-xs">
              {/* Aadhaar Number with Toggle */}
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 uppercase font-bold">Government Aadhaar Number</span>
                  {student?.aadhaarNumber && student?.aadhaarNumber !== '—' && (
                    <button
                      type="button"
                      onClick={() => setShowAadhaarNumber(!shouldShowAadhaarNumber)}
                      className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white flex items-center gap-1 text-[11px] sm:text-xs font-semibold transition cursor-pointer"
                    >
                      {shouldShowAadhaarNumber ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{shouldShowAadhaarNumber ? 'Mask' : 'Reveal'}</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-wider truncate">
                    {formattedAadhaar}
                  </span>
                  {student?.aadhaarNumber && student?.aadhaarNumber !== '—' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(student.aadhaarNumber, 'Aadhaar Number')}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 shrink-0"
                      title="Copy Aadhaar"
                    >
                      {copiedField === 'Aadhaar Number' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                  )}
                </div>
              </div>

              {/* Uploaded Aadhaar Document */}
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white block text-xs sm:text-sm truncate">Aadhaar Card Document</span>
                    <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono truncate block">
                      {student?.aadhaarDocument ? 'Verified Document Uploaded' : 'No document on file'}
                    </span>
                  </div>
                </div>

                {student?.aadhaarDocument ? (
                  <button
                    type="button"
                    onClick={() =>
                      setActivePdfDoc({
                        url: student.aadhaarDocument,
                        title: `${student.name} - Aadhaar Document`,
                      })
                    }
                    className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold transition cursor-pointer shrink-0"
                  >
                    <Eye size={12} />
                    <span>View PDF</span>
                  </button>
                ) : (
                  <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 shrink-0">
                    Not Uploaded
                  </span>
                )}
              </div>

              {/* Student Photo ID Document */}
              <div className="p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                    {studentPhoto ? (
                      <FileImage src={studentPhoto} alt="Photo" className="w-full h-full object-cover" />
                    ) : (
                      <User size={15} className="text-slate-500 dark:text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white block text-xs sm:text-sm truncate">Student Profile Photograph</span>
                    <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate block">
                      {studentPhoto ? 'High-Resolution S3 Synced' : 'Default Avatar In Use'}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 sm:px-2.5 py-0.5 rounded-full shrink-0">
                  Verified
                </span>
              </div>
            </div>
          </div>

          {/* SECTION 5: Security & Portal Account */}
          <div className="bg-white dark:bg-slate-900/60 rounded-xl sm:rounded-2xl md:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 md:p-6 space-y-3 sm:space-y-4 shadow-sm dark:shadow-xl">
            <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                <Lock size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">Security & Portal Access</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Account status and authentication records</p>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Portal Login ID</span>
                <span className="font-bold text-slate-900 dark:text-white font-mono text-xs sm:text-sm">{student?.admissionNumber}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Account Access State</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 text-xs">
                  <CheckCircle2 size={13} /> Active & Enabled
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3.5 bg-slate-50 dark:bg-slate-950/60 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Two-Factor Auth (2FA)</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`font-bold text-xs ${
                      student?.twoFactorEnabled
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {student?.twoFactorEnabled ? 'Enabled (Email OTP)' : 'Disabled'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/settings/password-security?tab=two-factor')}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-2 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 transition cursor-pointer"
                  >
                    <ShieldCheck size={12} />
                    <span>{student?.twoFactorEnabled ? 'Manage 2FA' : 'Configure 2FA'}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/settings/password-security')}
                className="w-full flex items-center justify-center gap-2 p-2 sm:p-2.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30 font-bold transition cursor-pointer text-xs mt-2"
              >
                <KeyRound size={13} />
                <span>Request Password Change</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ─── PDF VIEWER MODAL ─────────────────────────────────────────────── */}
      {activePdfDoc && (
        <PdfViewerModal
          isOpen={Boolean(activePdfDoc)}
          onClose={() => setActivePdfDoc(null)}
          pdfUrl={activePdfDoc.url}
          title={activePdfDoc.title}
        />
      )}
    </motion.div>
  );
}
