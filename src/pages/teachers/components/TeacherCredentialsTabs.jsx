import FileImage from '../../../components/ui/FileImage.jsx';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  Award,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  User,
} from 'lucide-react';
import { ROUTES } from '../../../routes/routes.js';
import { formatDate } from '../../../utils/formatters.js';
import {
  getDefaultTemplate,
  getIssuedCertificates,
} from '../../certificates/services/documentService.js';
import { getTemplateById } from '../../certificates/templates/registry.js';
import { getVerificationUrl } from '../../certificates/utils/qrUtils.js';
import IdCardPreview from '../../certificates/components/IdCardPreview.jsx';
import CertificatePreview from '../../certificates/components/CertificatePreview.jsx';
import IssueModal from '../../certificates/components/IssueModal.jsx';
import EmbeddedPdfViewer from '../../../components/ui/EmbeddedPdfViewer.jsx';
import Loader, { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import { getTeacherDisplayName } from './TeacherProfileParts.jsx';

export function TeacherIdCardTab({
  teacher,
  photoUrl,
  schoolBranding,
  canManage,
}) {
  const [defaultTemplate, setDefaultTemplate] = useState(null);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getDefaultTemplate('teacher-id-card')
      .then((res) => {
        if (active && res?.defaultTemplate) {
          setDefaultTemplate(res.defaultTemplate);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resolvedTemplate = useMemo(() => {
    const rawId = defaultTemplate?.templateId;
    const templateId =
      rawId && rawId !== 'certificate-classic'
        ? rawId
        : 'teacher-id-professional';
    return getTemplateById(templateId);
  }, [defaultTemplate]);

  const fullName = getTeacherDisplayName(teacher);

  return (
    <div className="space-y-6">
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-orange-50/70 via-stone-50 to-amber-50/40 dark:from-stone-800/80 dark:via-stone-900 dark:to-orange-950/40 border border-orange-100 dark:border-orange-900/50 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20 shrink-0">
            <CreditCard size={20} className="sm:w-[22px] sm:h-[22px]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white leading-tight">
                Faculty Identity Card
              </h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap shrink-0">
                <Star size={10} className="fill-emerald-500 shrink-0" />
                <span>Finalized Layout</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal">
              Active layout:{' '}
              <strong className="text-slate-700 dark:text-slate-200 font-semibold">
                {defaultTemplate?.name ||
                  resolvedTemplate?.name ||
                  'Professional Faculty Card'}
              </strong>{' '}
              <span className="text-slate-400">
                ({resolvedTemplate?.orientation || 'portrait'})
              </span>
            </p>
          </div>
        </div>

        {canManage && (
          <Link
            to="/certificates?tab=id-cards"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 dark:bg-orange-950/60 hover:bg-orange-100 dark:hover:bg-orange-900/60 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/40 text-xs font-bold transition shadow-sm shrink-0"
          >
            <Sparkles size={14} />
            <span>Edit School Layout in Studio</span>
          </Link>
        )}
      </div>

      <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 shadow-sm space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-3 border-b border-slate-100 dark:border-slate-700/80">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
            <span className="truncate">
              Live ID Card for {fullName} ({teacher.employeeId || 'N/A'})
            </span>
          </div>
          <span className="text-[10px] sm:text-[11px] font-mono text-slate-400">
            Format: {resolvedTemplate?.id || 'teacher-id-professional'}
          </span>
        </div>

        <div className="flex justify-center p-2.5 sm:p-4 bg-slate-950/10 dark:bg-slate-950/50 rounded-xl sm:rounded-2xl border border-slate-100 dark:border-slate-800 min-h-[380px] sm:min-h-[480px] overflow-x-auto">
          {isLoading ? (
            <div className="w-full max-w-md self-center">
              <Loader
                variant="cards"
                cards={1}
                cols={1}
                metricsPerCard={3}
                label="Loading finalized ID card layout…"
              />
            </div>
          ) : (
            <IdCardPreview
              template={resolvedTemplate}
              recipient={{
                ...teacher,
                id:
                  teacher._id ||
                  teacher.id ||
                  teacher.employeeId ||
                  'N/A',
                employeeId: teacher.employeeId || 'N/A',
                name: fullName,
                designation: teacher.designation || 'Faculty Member',
                department: teacher.department || '',
                bloodGroup: teacher.bloodGroup || 'N/A',
                dob: teacher.dob || '',
                joiningDate: teacher.joiningDate || '',
                photo: photoUrl || '',
                contactNumber: teacher.phone || teacher.contactNumber || 'N/A',
              }}
              recipientType="teacher"
              schoolSettings={schoolBranding}
              customConfig={defaultTemplate?.configuration || null}
              title={`${fullName} — Faculty ID Card`}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function TeacherCertificatesTab({
  teacher,
  teacherId,
  schoolBranding,
  canManage,
}) {
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [activePreview, setActivePreview] = useState(null);
  const [isIssueModalOpen, setIssueModalOpen] = useState(false);

  const fullName = getTeacherDisplayName(teacher);

  const fetchCertificates = useCallback(async () => {
    const targetId = teacher?._id || teacher?.id || teacherId;
    if (!targetId) return;
    setLoading(true);
    try {
      const res = await getIssuedCertificates({
        recipientType: 'teacher',
        search: teacher?.employeeId || fullName || '',
      });
      const list = res?.certificates || res?.data?.certificates || [];
      const matched = list.filter(
        (c) =>
          c.recipientId === String(teacher?._id) ||
          c.recipientId === String(teacher?.id) ||
          c.recipientId === String(teacherId) ||
          (teacher?.employeeId && c.recipientIdSnapshot === teacher.employeeId)
      );
      setCertificates(matched);
      if (matched.length > 0) {
        setActivePreview((prev) => {
          if (!prev) return matched[0];
          return matched.find((c) => c._id === prev._id) || matched[0];
        });
      }
    } catch (error) {
      console.error('Error loading teacher certificates:', error);
    } finally {
      setLoading(false);
    }
  }, [teacher, teacherId, fullName]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const handleCertIssued = (newCert) => {
    fetchCertificates();
    if (newCert && (newCert.certificateNumber || newCert._id)) {
      setActivePreview(newCert);
      toast.success(
        `Certificate ${newCert.certificateNumber || ''} issued and ready in profile!`
      );
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-50/70 via-slate-50 to-orange-50/40 dark:from-slate-800/80 dark:via-slate-900 dark:to-amber-950/40 border border-amber-100 dark:border-amber-900/50 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20 shrink-0">
            <Award size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                Institutional Certificates
              </h4>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap shrink-0">
                {certificates.length} Issued
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cryptographically verifiable institutional credentials issued to {fullName}.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchCertificates}
            disabled={isLoading}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
            title="Refresh Certificates"
          >
            {isLoading ? <SpinnerLoader size="xs" /> : <RefreshCw size={15} />}
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setIssueModalOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20 transition cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>Issue Certificate for this Teacher</span>
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Loader
            variant="list"
            rows={4}
            text="Loading issued certificate credentials..."
          />
        </div>
      ) : certificates.length === 0 ? (
        <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <Award size={42} className="mx-auto text-amber-400/50" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No Certificates Issued Yet
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Official experience, appreciation, or service credentials will appear here once issued.
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setIssueModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition cursor-pointer shadow-md"
            >
              <Plus size={14} />
              <span>Issue First Certificate</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Issued Records ({certificates.length})
            </div>
            {certificates.map((cert) => {
              const isSelected = activePreview?._id === cert._id;
              const isValid = cert.status === 'VALID';
              return (
                <div
                  key={cert._id}
                  onClick={() => setActivePreview(cert)}
                  className={`p-4 rounded-2xl border transition cursor-pointer space-y-2.5 ${
                    isSelected
                      ? 'bg-amber-500/10 border-amber-500/50 shadow-md ring-1 ring-amber-500/30'
                      : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold text-amber-500">
                      {cert.certificateNumber}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                        isValid
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {cert.status}
                    </span>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {cert.certificateType} Certificate
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Session: {cert.academicSession || 'N/A'} • Issued on{' '}
                      {formatDate(cert.issuedAt)}
                    </p>
                    {cert.purposeNote && (
                      <p className="text-[11px] text-slate-400 italic mt-1 line-clamp-1">
                        &ldquo;{cert.purposeNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                    <span className="text-[10px] text-slate-400 font-medium">
                      Issued by: {cert.issuedBy?.name || 'School Authority'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {cert.verificationToken && (
                        <a
                          href={getVerificationUrl(cert.verificationToken)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1 rounded-lg text-slate-400 hover:text-orange-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                          title="Public Verification QR Link"
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <span
                        className={`text-[11px] font-bold ${
                          isSelected ? 'text-amber-500' : 'text-slate-400'
                        }`}
                      >
                        {isSelected ? 'Viewing' : 'Click to View'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {activePreview ? (
              <div className="sticky top-6">
                <CertificatePreview
                  template={getTemplateById(
                    activePreview.templateId || 'certificate-classic'
                  )}
                  certificateData={activePreview}
                  schoolSettings={schoolBranding}
                  title={`${activePreview.certificateNumber} — ${activePreview.certificateType}`}
                />
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                Select a certificate from the left to view and print.
              </div>
            )}
          </div>
        </div>
      )}

      {isIssueModalOpen && (
        <IssueModal
          isOpen={isIssueModalOpen}
          onClose={() => setIssueModalOpen(false)}
          onSuccess={handleCertIssued}
          initialRecipientType="teacher"
          initialRecipientId={String(teacher._id || teacher.id || teacherId)}
        />
      )}
    </div>
  );
}

export function TeacherDocumentsTab({
  teacher,
  teacherId,
  photoUrl,
  aadhaarPdfUrl,
  isAadhaarLoading,
  canManage,
  onOpenPhotoModal,
  onOpenPdfModal,
  onDownloadAadhaar,
  isDownloadingAadhaar,
}) {
  const fullName = getTeacherDisplayName(teacher);
  const maskedAadhaar = teacher.aadhaarNumber
    ? `•••• •••• ${String(teacher.aadhaarNumber).slice(-4)}`
    : 'Not recorded';

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-6">
        {/* Photograph Card */}
        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-3 sm:space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
                <User size={18} />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Faculty Photograph
                </h4>
                <p className="text-[11px] text-slate-400">
                  Used for ID cards and staff directory
                </p>
              </div>
            </div>
            {canManage && (
              <Link
                to={`${ROUTES.TEACHERS.edit(teacherId)}?step=documents`}
                className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline"
              >
                Update
              </Link>
            )}
          </div>

          {photoUrl ? (
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div
                onClick={onOpenPhotoModal}
                className="w-28 h-28 rounded-xl overflow-hidden border-2 border-orange-500/30 shadow-md cursor-pointer group relative shrink-0"
              >
                <FileImage
                  src={photoUrl}
                  alt={fullName}
                  className="w-full h-full object-cover group-hover:scale-105 transition"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold">
                  <Eye size={16} />
                </div>
              </div>
              <div className="space-y-2 flex-1 text-xs min-w-0">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                  <CheckCircle2 size={14} />
                  <span>Verified Profile Image</span>
                </div>
                <p className="text-slate-500 dark:text-slate-400 text-[11px] truncate">
                  {teacher.photoName || 'Uploaded faculty image'}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onOpenPhotoModal}
                    className="px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 hover:bg-orange-100 text-xs font-bold transition cursor-pointer"
                  >
                    Enlarge View
                  </button>
                  <a
                    href={photoUrl}
                    download={teacher.photoName || `${fullName}-photo`}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition inline-flex items-center gap-1"
                  >
                    <Download size={12} />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              <User
                size={36}
                className="mx-auto mb-2 text-slate-300 dark:text-slate-600"
              />
              <p>No faculty photograph uploaded yet.</p>
              {canManage && (
                <Link
                  to={`${ROUTES.TEACHERS.edit(teacherId)}?step=documents`}
                  className="text-orange-600 dark:text-orange-400 font-bold hover:underline mt-1 inline-block"
                >
                  Upload in Teacher Edit
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Aadhaar PDF Card */}
        <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-3 sm:space-y-4 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                <FileText size={18} />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  UIDAI Aadhaar Document (PDF)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Government identity verification file
                </p>
              </div>
            </div>
            {canManage && (
              <Link
                to={`${ROUTES.TEACHERS.edit(teacherId)}?step=documents`}
                className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline"
              >
                Update
              </Link>
            )}
          </div>

          {teacher.aadhaarFileName ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center font-black shrink-0">
                  <FileText size={22} />
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <p className="font-extrabold text-slate-900 dark:text-white truncate">
                    {teacher.aadhaarFileName}
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={12} />
                    <span>Secure PDF File</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  {aadhaarPdfUrl && (
                    <button
                      type="button"
                      onClick={onOpenPdfModal}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold transition shadow-sm shadow-orange-500/25 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>Preview</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isDownloadingAadhaar}
                    onClick={onDownloadAadhaar}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Download size={13} />
                    <span>{isDownloadingAadhaar ? 'Downloading…' : 'Download'}</span>
                  </button>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Aadhaar: {maskedAadhaar}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              <ShieldCheck
                size={36}
                className="mx-auto mb-2 text-slate-300 dark:text-slate-600"
              />
              <p>No Aadhaar PDF document uploaded.</p>
              {canManage && (
                <Link
                  to={`${ROUTES.TEACHERS.edit(teacherId)}?step=documents`}
                  className="text-orange-600 dark:text-orange-400 font-bold hover:underline mt-1 inline-block"
                >
                  Upload in Teacher Edit
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Embedded PDF Viewer */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400">
              <FileText size={16} />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Embedded Aadhaar Document Viewer
              </h4>
              <p className="text-[11px] text-slate-400">
                Interactive PDF rendering directly inside the faculty profile
              </p>
            </div>
          </div>
          {aadhaarPdfUrl && (
            <button
              type="button"
              onClick={onOpenPdfModal}
              className="px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/40 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Eye size={13} />
              <span>Full Window View</span>
            </button>
          )}
        </div>

        {isAadhaarLoading ? (
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <Loader variant="list" rows={3} text="Loading Aadhaar PDF preview…" />
          </div>
        ) : aadhaarPdfUrl ? (
          <EmbeddedPdfViewer
            url={aadhaarPdfUrl}
            title={`${fullName} — Aadhaar Identity Card (PDF)`}
            subtitle={`UIDAI: ${maskedAadhaar}`}
            height="600px"
          />
        ) : (
          <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <FileText size={24} />
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              No PDF Document Available
            </p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              {teacher.aadhaarFileName
                ? 'Could not load PDF preview. You can still download the document above.'
                : 'An Aadhaar PDF document has not been uploaded for this teacher yet.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
