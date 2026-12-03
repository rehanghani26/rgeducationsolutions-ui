/**
 * @file VerifyCertificatePage.jsx
 * @description Public, unauthenticated verification landing page.
 * When anyone scans the QR code on a physical certificate or opens the verification link,
 * this page displays official institutional verification without exposing sensitive personal info.
 */

import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Award,
  Calendar,
  Building2,
  ArrowLeft,
} from 'lucide-react';
import { verifyCertificate } from './services/documentService.js';
import { formatDateLong } from '../../utils';
import ThemeToggle from '../../components/ui/ThemeToggle.jsx';
import { ProgressBarLoader, SpinnerLoader } from '../../components/ui/Loader.jsx';
import { bg, border, shadow, text } from '@/theme/color';

export default function VerifyCertificatePage() {
  const { token } = useParams();
  const [isLoading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function doVerify() {
      if (!token) {
        setError('No verification token provided');
        setLoading(false);
        return;
      }

      try {
        const res = await verifyCertificate(token);
        setData(res);
      } catch (err) {
        setError(err.response?.data?.message || 'Certificate not found or verification failed');
      } finally {
        setLoading(false);
      }
    }

    doVerify();
  }, [token]);

  return (
    <div className={`min-h-screen ${bg.page} ${text.primary} flex flex-col justify-between py-6 sm:py-10 px-3.5 sm:px-6`}>
      <div className="max-w-xl mx-auto w-full relative">
        <div className="absolute right-0 top-0">
          <ThemeToggle />
        </div>

        {/* Top Institutional Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-orange-500/15 to-amber-500/15 border border-orange-500/30 mb-2.5 sm:mb-3 shadow-lg shadow-orange-500/10">
            <ShieldCheck size={26} className="text-orange-600 dark:text-sky-400" />
          </div>
          <h1 className={`text-lg sm:text-xl md:text-2xl ${text.heading}`}>
            Institutional Verification
          </h1>
          <p className={`text-xs ${text.secondary} mt-1`}>
            Official Credential Authentication System
          </p>
        </div>

        {/* Status Card */}
        <div className={`${bg.card} border ${border.default} rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 ${shadow.xl} backdrop-blur-xl`}>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <SpinnerLoader
                size="lg"
                text="Validating cryptographic token…"
                subtext="Checking authenticity in the institution's registry"
              />
              <div className="w-44">
                <ProgressBarLoader compact />
              </div>
            </div>
          ) : error ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 rounded-2xl flex items-center justify-center mx-auto">
                <XCircle size={30} />
              </div>
              <div>
                <h3 className={`text-base font-bold ${text.primary}`}>Unverified Document</h3>
                <p className={`text-xs ${text.secondary} mt-1 max-w-sm mx-auto`}>{error}</p>
              </div>
              <div className="p-3.5 bg-rose-500/10 rounded-xl border border-rose-500/25 text-[11px] text-rose-700 dark:text-rose-300">
                This certificate token could not be verified in the institution's official database.
                It may be counterfeit or expired.
              </div>
            </div>
          ) : data && data.certificate ? (
            <div className="space-y-6">
              {/* Status Header */}
              {data.certificate.status === 'VALID' ? (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 size={26} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-emerald-700 dark:text-emerald-400 uppercase">
                      Status Verified
                    </span>
                    <h3 className={`text-sm font-extrabold ${text.primary}`}>
                      Officially Valid & Recognized
                    </h3>
                  </div>
                </div>
              ) : (
                <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle size={26} />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-rose-700 dark:text-rose-400 uppercase">
                      Notice: Revoked
                    </span>
                    <h3 className={`text-sm font-extrabold ${text.primary}`}>
                      This Credential Has Been Revoked
                    </h3>
                  </div>
                </div>
              )}

              {/* Revocation notice details if revoked */}
              {data.certificate.status === 'REVOKED' && (
                <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-800 dark:text-rose-200">
                  <p>
                    <strong>Reason for Revocation:</strong>{' '}
                    {data.certificate.revocationReason || 'Administrative revocation.'}
                  </p>
                  {data.certificate.revokedAt && (
                    <p className={`text-[10px] ${text.secondary} mt-1`}>
                      Revoked date:{' '}
                      {formatDateLong(data.certificate.revokedAt)}
                    </p>
                  )}
                </div>
              )}

              {/* Safe Credential Summary */}
              <div className={`divide-y ${border.divider} text-xs`}>
                <div className="py-3 flex justify-between items-center">
                  <span className={text.secondary}>Certificate Number</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">
                    {data.certificate.certificateNumber}
                  </span>
                </div>

                <div className="py-3 flex justify-between items-center">
                  <span className={text.secondary}>Recipient Name</span>
                  <span className={`font-bold ${text.primary} text-sm`}>
                    {data.certificate.recipientName}
                  </span>
                </div>

                <div className="py-3 flex justify-between items-center">
                  <span className={text.secondary}>Credential Type</span>
                  <span className={`${bg.surface} ${text.primary} px-2.5 py-0.5 rounded-full font-medium border ${border.default}`}>
                    {data.certificate.certificateType}
                  </span>
                </div>

                <div className="py-3 flex justify-between items-center">
                  <span className={text.secondary}>Academic Session</span>
                  <span className={`${text.primary} font-medium`}>
                    {data.certificate.academicSession || '—'}
                  </span>
                </div>

                <div className="py-3 flex justify-between items-center">
                  <span className={text.secondary}>Date of Issue</span>
                  <span className={`${text.primary} font-medium`}>
                    {formatDateLong(data.certificate.issuedAt)}
                  </span>
                </div>
              </div>

              {/* Institutional Note */}
              <div className={`text-center pt-4 border-t ${border.default} text-[11px] ${text.muted}`}>
                This verification check was performed in real-time against the institution's official
                audit registry. No personally sensitive contact information is disclosed on public verification.
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Footer */}
      <div className={`text-center mt-8 text-xs ${text.muted}`}>
        &copy; {new Date().getFullYear()} RGES School ERP &bull; Secure Institutional Verification
      </div>
    </div>
  );
}
