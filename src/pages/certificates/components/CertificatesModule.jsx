import { useRoleAccess } from '../../../config/access.jsx';
/**
 * @file CertificatesModule.jsx
 * @description Official Certificate Management & Registry Module.
 * Displays issued records, filter by type/status, revoke with reason,
 * issue modal trigger, and real-time live preview & printing.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  Printer,
  Ban,
  ExternalLink,
  ShieldCheck,
  Calendar,
  User,
  Loader2,
  X,
} from 'lucide-react';
import IssueModal from './IssueModal.jsx';
import CertificatePreview from './CertificatePreview.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { getIssuedCertificates, revokeCertificate } from '../services/documentService.js';
import { getTemplateById } from '../templates/registry.js';
import { formatDate } from '../../../utils';
import { CERTIFICATE_TYPES } from '../constants/documentConstants.js';
import { getVerificationUrl } from '../utils/qrUtils.js';
import { renderTemplate, prepareTemplateData } from '../utils/templateRenderer.js';
import { openDocumentInNewTab } from '../utils/printUtils.js';
import { SelectInput } from '../../../components/ui/FormControls.jsx';
import { bg, border, shadow, text, input } from '@/theme/color';

export default function CertificatesModule({ schoolSettings = {}, userRole = '', authUser = null }) {
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Modals & Preview State
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [activePreviewCert, setActivePreviewCert] = useState(null);
  const [revokingCert, setRevokingCert] = useState(null);
  const [revocationReason, setRevocationReason] = useState('');
  const [isSubmittingRevocation, setSubmittingRevocation] = useState(false);

  const normalizedRole = String(userRole || authUser?.role || 'student').toLowerCase();
  const isStudent = normalizedRole === 'student';
  const isParent = normalizedRole === 'parent';
  const isTeacher = ['teacher', 'faculty', 'instructor', 'head-teacher', 'hod', 'coordinator'].includes(normalizedRole);
  const isAdmin = ['super-admin', 'school-admin', 'principal', 'director', 'admin', 'superadmin'].includes(normalizedRole);

  const { can } = useRoleAccess();
  const canIssue = can('CREATE_CERTIFICATE');
  const canRevoke = can('REVOKE_CERTIFICATE');

  useEffect(() => {
    loadCertificates();
  }, [selectedType, selectedStatus]);

  const loadCertificates = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedType !== 'ALL') params.certificateType = selectedType;
      if (selectedStatus !== 'ALL') params.status = selectedStatus;
      const res = await getIssuedCertificates(params);
      const list = res?.certificates || res?.data?.certificates || [];
      setCertificates(list);
      if (list.length > 0 && !activePreviewCert) {
        setActivePreviewCert(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeConfirm = async (e) => {
    e.preventDefault();
    if (!revokingCert) return;

    setSubmittingRevocation(true);
    try {
      await revokeCertificate(revokingCert._id, revocationReason);
      setRevokingCert(null);
      setRevocationReason('');
      loadCertificates();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingRevocation(false);
    }
  };

  const handleOpenCertInNewTab = (cert) => {
    const tmpl = getTemplateById(cert.templateId || 'certificate-classic');
    const data = prepareTemplateData(cert, cert.recipientType || 'student', schoolSettings, cert);
    const html = renderTemplate(tmpl, data);
    openDocumentInNewTab(html, {
      orientation: tmpl.orientation || 'landscape',
      title: `${data.name || 'Recipient'}_${data.certificateType || 'Certificate'}_${cert.certificateNumber || ''}`,
      pageSize: 'a4',
    });
  };

  const filteredCertificates = useMemo(() => {
    return certificates.filter((c) => {
      const q = searchQuery.toLowerCase();
      const num = (c.certificateNumber || '').toLowerCase();
      const name = (c.recipientNameSnapshot || '').toLowerCase();
      const recId = (c.recipientIdSnapshot || '').toLowerCase();
      return num.includes(q) || name.includes(q) || recId.includes(q);
    });
  }, [certificates, searchQuery]);

  // Count stats
  const stats = useMemo(() => {
    const total = certificates.length;
    const valid = certificates.filter((c) => c.status === 'VALID').length;
    const revoked = certificates.filter((c) => c.status === 'REVOKED').length;
    return { total, valid, revoked };
  }, [certificates]);

  const handleActivePreviewCertChange = (newCert) => {
    loadCertificates();
    if (newCert && (newCert.certificateNumber || newCert._id)) {
      setActivePreviewCert(newCert);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className={`sm:col-span-1 ${bg.card} p-4 rounded-2xl border ${border.default} ${shadow.sm} flex items-center justify-between`}>
          <div>
            <div className={`text-[11px] ${text.secondary} font-semibold uppercase tracking-wider`}>
              {isStudent ? 'My Certificates' : isParent ? 'Child Certificates' : 'Total Issued'}
            </div>
            <div className={`text-2xl font-bold ${text.primary} mt-1`}>{stats.total}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center">
            <Award size={20} />
          </div>
        </div>

        <div className={`sm:col-span-1 ${bg.card} p-4 rounded-2xl border ${border.default} ${shadow.sm} flex items-center justify-between`}>
          <div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">
              Active Valid
            </div>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{stats.valid}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className={`sm:col-span-1 ${bg.card} p-4 rounded-2xl border ${border.default} ${shadow.sm} flex items-center justify-between`}>
          <div>
            <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold uppercase tracking-wider">
              Revoked
            </div>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1">{stats.revoked}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center">
            <XCircle size={20} />
          </div>
        </div>

        <div className={`sm:col-span-1 ${bg.card} p-3 rounded-2xl border ${border.default} ${shadow.sm} flex items-center justify-center`}>
          {canIssue ? (
            <button
              type="button"
              onClick={() => setIsIssueModalOpen(true)}
              className="w-full h-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold rounded-xl shadow-md hover:shadow-orange-500/25 transition cursor-pointer"
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Issue New Certificate</span>
            </button>
          ) : isStudent ? (
            <div className="flex items-center gap-2.5 text-xs text-orange-600 dark:text-sky-400 p-2">
              <ShieldCheck size={20} className="flex-shrink-0" />
              <div>
                <span className={`font-bold ${text.primary} block text-xs`}>Official Credentials</span>
                <span className={`text-[10px] ${text.secondary}`}>Verifiable via Smart QR</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-xs text-amber-600 dark:text-amber-400 p-2">
              <Award size={20} className="flex-shrink-0" />
              <div>
                <span className={`font-bold ${text.primary} block text-xs`}>Parent Registry</span>
                <span className={`text-[10px] ${text.secondary}`}>Authorized Records</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 ${bg.card} p-3 rounded-2xl border ${border.default} ${shadow.sm}`}>
        <div className="flex-1 w-full relative">
          <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${text.muted}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isStudent
                ? 'Search my certificates by number or type...'
                : isParent
                ? 'Search child certificates by number or type...'
                : 'Search by Certificate #, Student Name, or Admission ID...'
            }
            className={`${input.base} pl-9 pr-3 py-2 text-xs`}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <SelectInput
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-[#f7f4ee] dark:bg-[#242220] border border-[#ebe3d7] dark:border-[#33302d] rounded-xl px-3 py-2 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-orange-500 min-w-[140px]"
          >
            <option value="ALL">All Types</option>
            {Object.entries(CERTIFICATE_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </SelectInput>

          <SelectInput
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#f7f4ee] dark:bg-[#242220] border border-[#ebe3d7] dark:border-[#33302d] rounded-xl px-3 py-2 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-orange-500 min-w-[130px]"
          >
            <option value="ALL">All Statuses</option>
            <option value="VALID">Valid</option>
            <option value="REVOKED">Revoked</option>
          </SelectInput>
        </div>
      </div>

      {/* Table & Live Preview Split (or Table view) */}
      <div className={`${bg.card} rounded-2xl border ${border.default} overflow-hidden ${shadow.sm} dark:shadow-xl`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={`${bg.surface} border-b ${border.default} ${text.secondary} font-semibold uppercase tracking-wider text-[10px]`}>
              <tr>
                <th className="px-4 py-3">Certificate Number</th>
                <th className="px-4 py-3">Recipient Details</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Academic Session</th>
                <th className="px-4 py-3">Date Issued</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${border.divider}`}>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className={`p-8 text-center ${text.secondary}`}>
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 size={16} className="animate-spin text-amber-500 dark:text-amber-400" />
                      Loading certificate registry...
                    </div>
                  </td>
                </tr>
              ) : filteredCertificates.length === 0 ? (
                <tr>
                  <td colSpan={7} className={`p-8 text-center ${text.secondary}`}>
                    {isStudent
                      ? 'No certificates have been issued to your student profile yet. When an official credential (such as Bonafide, Character, or Transfer Certificate) is issued by the school administration, it will appear here with instant preview and verification.'
                      : isParent
                      ? 'No certificates found for your registered child at this time. Official certificates will be visible here once granted by the school administration.'
                      : 'No certificate records found matching the criteria. Click "Issue New Certificate" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredCertificates.map((cert) => {
                  const isValid = cert.status === 'VALID';
                  const formattedIssuedAt = formatDate(cert.issuedAt);

                  return (
                    <tr
                      key={cert._id}
                      className={`${bg.hover} transition group cursor-pointer`}
                      onClick={() => setActivePreviewCert(cert)}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                        {cert.certificateNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className={`font-semibold ${text.primary}`}>
                          {cert.recipientNameSnapshot}
                        </div>
                        <div className={`text-[10px] ${text.secondary} font-mono`}>
                          {cert.recipientIdSnapshot}
                          {cert.additionalSnapshot?.class ? ` • ${cert.additionalSnapshot.class}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`${bg.surface} ${text.primary} px-2 py-0.5 rounded-full text-[10px] font-medium border ${border.default}`}>
                          {cert.certificateType}
                        </span>
                      </td>
                      <td className={`px-4 py-3 ${text.secondary}`}>
                        {cert.academicSession || '—'}
                      </td>
                      <td className={`px-4 py-3 ${text.secondary}`}>
                        {formattedIssuedAt}
                      </td>
                      <td className="px-4 py-3">
                        {isValid ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"></span>
                            VALID
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/25">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400"></span>
                            REVOKED
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div
                          className="flex items-center justify-end gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Preview / Print */}
                          <button
                            type="button"
                            onClick={() => setActivePreviewCert(cert)}
                            className={`p-1.5 ${text.secondary} hover:text-amber-600 dark:hover:text-amber-400 hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition cursor-pointer`}
                            title="Preview Modal"
                          >
                            <Eye size={15} />
                          </button>

                          {/* Open in Standalone Tab */}
                          <button
                            type="button"
                            onClick={() => handleOpenCertInNewTab(cert)}
                            className={`p-1.5 ${text.secondary} hover:text-amber-600 dark:hover:text-amber-400 hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition cursor-pointer`}
                            title="Open Standalone in New Tab"
                          >
                            <Printer size={15} />
                          </button>

                          {/* Public Verify URL */}
                          {cert.verificationToken && (
                            <a
                              href={getVerificationUrl(cert.verificationToken)}
                              target="_blank"
                              rel="noreferrer"
                              className={`p-1.5 ${text.secondary} hover:text-orange-600 dark:hover:text-sky-400 hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition`}
                              title="Public Verification Link"
                            >
                              <ExternalLink size={15} />
                            </a>
                          )}

                          {/* Revoke (admin only) */}
                          {canIssue && isValid && (
                            <button
                              type="button"
                              onClick={() => setRevokingCert(cert)}
                              className={`p-1.5 ${text.secondary} hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer`}
                              title="Revoke Certificate"
                            >
                              <Ban size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Preview Modal */}
      <Modal
        open={Boolean(activePreviewCert)}
        onClose={() => setActivePreviewCert(null)}
        size="2xl"
        title={
          activePreviewCert ? (
            <div className={`flex items-center gap-2 text-xs font-semibold ${text.primary}`}>
              <ShieldCheck size={16} className="text-amber-500 dark:text-amber-400" />
              <span>Certificate Live Render — {activePreviewCert.certificateNumber}</span>
            </div>
          ) : null
        }
        contentClassName="overflow-hidden p-4"
      >
        {activePreviewCert && (
          <CertificatePreview
            template={getTemplateById(activePreviewCert.templateId || 'certificate-classic')}
            certificateData={activePreviewCert}
            schoolSettings={schoolSettings}
            title={activePreviewCert.certificateNumber}
          />
        )}
      </Modal>

      {/* Revocation Reason Prompt Modal */}
      <Modal
        open={Boolean(revokingCert)}
        onClose={() => setRevokingCert(null)}
        size="sm"
        title={
          revokingCert ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <Ban size={20} />
              </div>
              <div>
                <h3 className={`text-sm font-bold ${text.primary}`}>Revoke Certificate</h3>
                <p className={`text-xs ${text.secondary} font-mono font-normal`}>
                  {revokingCert.certificateNumber}
                </p>
              </div>
            </div>
          ) : null
        }
      >
        {revokingCert && (
          <div className="space-y-4">
            <p className={`text-xs ${text.secondary}`}>
              Are you sure you want to revoke this certificate for{' '}
              <strong className={text.primary}>{revokingCert.recipientNameSnapshot}</strong>? Once revoked, the
              public verification page will immediately show <strong>REVOKED</strong>. This action cannot be undone.
            </p>

            <form onSubmit={handleRevokeConfirm} className="space-y-4">
              <div>
                <label className={`block text-xs font-medium ${text.primary} mb-1`}>
                  Revocation Reason (Audit Log)
                </label>
                <input
                  type="text"
                  value={revocationReason}
                  onChange={(e) => setRevocationReason(e.target.value)}
                  placeholder="e.g. Disciplinary action / Error in issuance / Expired"
                  className={`${input.base} px-3 py-2 text-xs focus:border-rose-500`}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRevokingCert(null)}
                  className={`px-4 py-2 text-xs ${text.secondary} hover:text-stone-900 dark:hover:text-white transition cursor-pointer`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRevocation}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingRevocation ? 'Revoking...' : 'Confirm Revocation'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* Issue Modal */}
      <IssueModal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        onSuccess={handleActivePreviewCertChange}
      />
    </div>
  );
}
