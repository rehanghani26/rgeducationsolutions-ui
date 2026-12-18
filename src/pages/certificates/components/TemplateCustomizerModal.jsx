/**
 * @file TemplateCustomizerModal.jsx
 * @description Visual template customization studio. Allows customizing colors, fonts,
 * and toggling QR/photo components on built-in templates, with instant live preview.
 */

import React, { useState, useMemo } from 'react';
import { X, Palette, Save, Check, Sliders, Eye } from 'lucide-react';
import { ALL_TEMPLATES, getTemplateById } from '../templates/registry.js';
import { createCustomTemplate, updateCustomTemplate } from '../services/documentService.js';
import { renderTemplate, prepareTemplateData, useTemplateFiles } from '../utils/templateRenderer.js';
import { MOCK_STUDENT_DATA, MOCK_CERTIFICATE_DATA } from '../constants/documentConstants.js';
import Modal from '../../../components/ui/Modal.jsx';
import { SelectInput } from '../../../components/ui/FormControls.jsx';
import { bg, border, text, input, shadow } from '@/theme/color';
import { toast } from 'react-toastify';

export default function TemplateCustomizerModal({
  isOpen,
  onClose,
  onSuccess,
  editingTemplate = null,
  schoolSettings = {},
}) {
  const initialBase = editingTemplate ? editingTemplate.baseTemplateId : 'student-id-classic';
  const initialConfig = editingTemplate?.configuration || {
    primaryColor: '#ea580c',
    secondaryColor: '#f59e0b',
    fontFamily: 'Inter',
    showQRCode: true,
    showPhoto: true,
    showSignature: true,
  };

  const [name, setName] = useState(editingTemplate ? editingTemplate.name : 'Custom Template');
  const [baseTemplateId, setBaseTemplateId] = useState(initialBase);
  const [primaryColor, setPrimaryColor] = useState(initialConfig.primaryColor || '#ea580c');
  const [secondaryColor, setSecondaryColor] = useState(initialConfig.secondaryColor || '#f59e0b');
  const [fontFamily, setFontFamily] = useState(initialConfig.fontFamily || 'Inter');
  const [showQRCode, setShowQRCode] = useState(initialConfig.showQRCode !== false);
  const [showPhoto, setShowPhoto] = useState(initialConfig.showPhoto !== false);
  const [showSignature, setShowSignature] = useState(initialConfig.showSignature !== false);
  const [isSaving, setSaving] = useState(false);

  const selectedBaseTemplate = useMemo(() => {
    return getTemplateById(baseTemplateId);
  }, [baseTemplateId]);

  const sampleData = selectedBaseTemplate?.category === 'certificate' ? MOCK_CERTIFICATE_DATA : MOCK_STUDENT_DATA;
  const prepared = useTemplateFiles(prepareTemplateData(sampleData, 'student', schoolSettings));

  // Real-time live preview HTML
  const previewHtml = useMemo(() => {
    if (!selectedBaseTemplate) return '';
    return renderTemplate(selectedBaseTemplate, prepared, {
      primaryColor,
      secondaryColor,
      fontFamily,
      showQRCode,
      showPhoto,
      showSignature,
    });
  }, [selectedBaseTemplate, primaryColor, secondaryColor, fontFamily, showQRCode, showPhoto, showSignature, prepared]);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter a template name');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        baseTemplateId,
        category: selectedBaseTemplate?.category || 'student-id-card',
        configuration: {
          primaryColor,
          secondaryColor,
          fontFamily,
          showQRCode,
          showPhoto,
          showSignature,
        },
      };

      if (editingTemplate && editingTemplate._id) {
        await updateCustomTemplate(editingTemplate._id, payload);
      } else {
        await createCustomTemplate(payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="2xl"
      noPadding
      showCloseButton={false}
      className={`${bg.card} ${border.default} ${text.primary}`}
    >
      <div className={`w-full h-[88vh] flex flex-col overflow-hidden ${text.primary}`}>
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 border-b ${border.default} ${bg.surfaceSubtle}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 flex items-center justify-center">
              <Palette size={20} />
            </div>
            <div>
              <h2 className={`text-base font-bold ${text.primary}`}>
                {editingTemplate ? 'Edit Custom Template' : 'Visual Template Studio'}
              </h2>
              <p className={`text-xs ${text.secondary}`}>Customize styling and components with live preview</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 ${text.secondary} hover:text-stone-900 dark:hover:text-white hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition cursor-pointer`}
          >
            <X size={18} />
          </button>
        </div>

        {/* Content: 2-column layout (Controls on Left, Live Preview on Right) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Controls Form */}
          <div className={`w-full lg:w-96 border-b lg:border-b-0 lg:border-r ${border.default} p-6 overflow-y-auto space-y-5 ${bg.card}`}>
            {/* Template Name */}
            <div>
              <label className={`block text-xs font-semibold ${text.primary} mb-1.5`}>Custom Template Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sunset Amber 2026"
                className={`${input.base} px-3 py-2 text-xs`}
                required
              />
            </div>

            {/* Base Template */}
            <div>
              <label className={`block text-xs font-semibold ${text.primary} mb-1.5`}>Base Template Layout</label>
              <SelectInput
                value={baseTemplateId}
                onChange={(e) => setBaseTemplateId(e.target.value)}
                className={`${input.select} px-3 py-2 text-xs`}
              >
                {ALL_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.category}] {t.name}
                  </option>
                ))}
              </SelectInput>
            </div>

            {/* Colors */}
            <div className={`space-y-3 pt-2 border-t ${border.default}`}>
              <span className={`text-xs font-semibold ${text.primary} flex items-center gap-1.5`}>
                <Sliders size={14} className="text-orange-500 dark:text-orange-400" />
                Color Theme
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] ${text.secondary} mb-1`}>Primary Color</label>
                  <div className={`flex items-center gap-2 ${bg.input} p-1.5 rounded-xl border ${border.default}`}>
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-7 h-7 rounded-lg border-0 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className={`w-16 bg-transparent text-[11px] font-mono ${text.primary} focus:outline-none`}
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[11px] ${text.secondary} mb-1`}>Secondary Accent</label>
                  <div className={`flex items-center gap-2 ${bg.input} p-1.5 rounded-xl border ${border.default}`}>
                    <input
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="w-7 h-7 rounded-lg border-0 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className={`w-16 bg-transparent text-[11px] font-mono ${text.primary} focus:outline-none`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Typography */}
            <div className={`pt-2 border-t ${border.default}`}>
              <label className={`block text-xs font-semibold ${text.primary} mb-1.5`}>Typography Family</label>
              <SelectInput
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value)}
                className={`${input.select} px-3 py-2 text-xs`}
              >
                <option value="Inter">Inter (Clean Modern Sans)</option>
                <option value="'Cinzel', serif">Cinzel (Royal & Formal)</option>
                <option value="'Georgia', serif">Georgia (Classic Academic)</option>
                <option value="'Playfair Display', serif">Playfair Display (Editorial)</option>
                <option value="system-ui">System UI</option>
              </SelectInput>
            </div>

            {/* Component Toggles */}
            <div className={`space-y-2.5 pt-2 border-t ${border.default}`}>
              <span className={`text-xs font-semibold ${text.primary}`}>Elements & Badges</span>

              <label className={`flex items-center justify-between p-2.5 ${bg.surfaceSubtle} rounded-xl border ${border.default} cursor-pointer ${bg.hover} transition`}>
                <span className={`text-xs ${text.primary}`}>Verification QR Code</span>
                <input
                  type="checkbox"
                  checked={showQRCode}
                  onChange={(e) => setShowQRCode(e.target.checked)}
                  className="w-4 h-4 rounded accent-violet-600 cursor-pointer"
                />
              </label>

              <label className={`flex items-center justify-between p-2.5 ${bg.surfaceSubtle} rounded-xl border ${border.default} cursor-pointer ${bg.hover} transition`}>
                <span className={`text-xs ${text.primary}`}>Photo / Avatar Section</span>
                <input
                  type="checkbox"
                  checked={showPhoto}
                  onChange={(e) => setShowPhoto(e.target.checked)}
                  className="w-4 h-4 rounded accent-violet-600 cursor-pointer"
                />
              </label>

              <label className={`flex items-center justify-between p-2.5 ${bg.surfaceSubtle} rounded-xl border ${border.default} cursor-pointer ${bg.hover} transition`}>
                <span className={`text-xs ${text.primary}`}>Principal Signature Line</span>
                <input
                  type="checkbox"
                  checked={showSignature}
                  onChange={(e) => setShowSignature(e.target.checked)}
                  className="w-4 h-4 rounded accent-violet-600 cursor-pointer"
                />
              </label>
            </div>

            {/* Save Button */}
            <div className={`pt-4 border-t ${border.default}`}>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold rounded-xl shadow-md hover:shadow-orange-500/20 transition cursor-pointer disabled:opacity-50"
              >
                <Save size={15} />
                <span>{isSaving ? 'Saving...' : 'Save Custom Template'}</span>
              </button>
            </div>
          </div>

          {/* Real-time Preview Area */}
          <div className={`flex-1 ${bg.page} p-6 flex flex-col justify-between overflow-auto`}>
            <div className={`flex items-center justify-between pb-3 border-b ${border.default} mb-4`}>
              <div className={`flex items-center gap-2 text-xs ${text.secondary}`}>
                <Eye size={14} className="text-violet-600 dark:text-violet-400" />
                <span>Real-time Studio Preview</span>
              </div>
              <span className={`text-[10px] font-mono ${text.muted}`}>Live Render</span>
            </div>

            <div className="flex-1 flex items-center justify-center p-4">
              <div
                style={{
                  transform: selectedBaseTemplate?.category === 'certificate' ? 'scale(0.55)' : 'scale(1)',
                  transformOrigin: 'center center',
                  transition: 'all 0.15s ease',
                }}
                className={`${shadow.xl} rounded-xl overflow-hidden`}
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>

            <div className={`text-[11px] ${text.secondary} text-center pt-3 border-t ${border.default}`}>
              Note: Base built-in templates remain untouched. A new reusable template definition is registered.
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
