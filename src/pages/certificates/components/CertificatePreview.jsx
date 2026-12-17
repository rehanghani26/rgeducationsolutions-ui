/**
 * @file CertificatePreview.jsx
 * @description Interactive live preview component for Certificates.
 * Provides scaled-down responsive viewport, zoom controls, and instant A4 printing.
 */

import React, { useState } from 'react';
import { Printer, ZoomIn, ZoomOut, RotateCcw, ShieldCheck, ExternalLink } from 'lucide-react';
import { renderTemplate, prepareTemplateData, useTemplateFiles } from '../utils/templateRenderer.js';
import { printDocument, openDocumentInNewTab } from '../utils/printUtils.js';
import { bg, border, shadow, text, button, badge } from '@/theme/color';

export default function CertificatePreview({
  template,
  certificateData = {},
  schoolSettings = {},
  customConfig = null,
  title = 'Certificate Preview',
}) {
  // Default scale is 0.55 to fit a 280mm A4 landscape into normal viewport
  const [zoom, setZoom] = useState(0.55);



  const data = prepareTemplateData(
    certificateData,
    certificateData.recipientType || 'student',
    schoolSettings,
    certificateData
  );

  const resolvedData = useTemplateFiles(data);
  if (!template) {
    return (
      <div className={`p-8 text-center ${text.muted} ${bg.surface} rounded-xl border ${border.default}`}>
        No certificate template selected
      </div>
    );
  }
  const html = renderTemplate(template, resolvedData, customConfig);

  const handlePrint = () => {
    printDocument(html, {
      orientation: template.orientation || 'landscape',
      title: `${data.name || 'Student'}_${data.certificateType || 'Certificate'}`,
      pageSize: 'a4',
    });
  };

  return (
    <div className={`flex flex-col h-full ${bg.card} rounded-2xl border ${border.default} overflow-hidden ${shadow.lg} backdrop-blur-sm`}>
      {/* Action Header */}
      <div className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${bg.surface} border-b ${border.default}`}>
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-amber-600 dark:text-amber-400" />
          <span className={`text-xs font-semibold ${text.secondary} uppercase tracking-wider`}>{title}</span>
          <span className={`text-[10px] ${badge.warning} px-2 py-0.5`}>
            {template.name} ({template.orientation})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.3, z - 0.05))}
            className={`p-1.5 ${button.ghost}`}
            title="Zoom Out"
          >
            <ZoomOut size={16} />
          </button>
          <span className={`text-[11px] font-mono ${text.muted} min-w-[40px] text-center`}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.2, z + 0.05))}
            className={`p-1.5 ${button.ghost}`}
            title="Zoom In"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(0.55)}
            className={`p-1.5 ${button.ghost} mr-1`}
            title="Fit to Screen"
          >
            <RotateCcw size={15} />
          </button>

          <button
            type="button"
            onClick={() => {
              openDocumentInNewTab(html, {
                orientation: template.orientation || 'landscape',
                title: `${data.name || 'Student'}_${data.certificateType || 'Certificate'}`,
                pageSize: 'a4',
              });
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 ${button.secondary} text-xs rounded-lg`}
            title="Open standalone document in new browser tab"
          >
            <ExternalLink size={13} />
            <span>New Tab</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className={`flex items-center gap-1.5 px-3 py-1.5 ${button.primary} text-xs rounded-lg`}
          >
            <Printer size={14} />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Scaled Preview Viewport */}
      <div className={`flex-1 p-6 overflow-auto flex items-center justify-center ${bg.page} min-h-[380px]`}>
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            transition: 'transform 0.15s ease-out',
            flexShrink: 0,
          }}
          className={`${shadow.xl} rounded-sm overflow-hidden`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>

      {/* Footer Info */}
      <div className={`px-4 py-2 ${bg.surface} border-t ${border.default} text-[11px] ${text.muted} flex justify-between items-center`}>
        <span>Standard ISO 216 A4 Landscape (297mm × 210mm)</span>
        <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400"></span>
          Verification QR Enabled
        </span>
      </div>
    </div>
  );
}
