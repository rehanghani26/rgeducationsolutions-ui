/**
 * @file TemplatesModule.jsx
 * @description Document Template Manager tab.
 * Browses all 20 built-in templates and admin custom templates,
 * preview them with sample data, and open the visual customizer studio.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Layout,
  Plus,
  Palette,
  Eye,
  Trash2,
  Edit,
  GraduationCap,
  Users,
  Briefcase,
  Award,
  Sparkles,
  X,
} from 'lucide-react';
import { ALL_TEMPLATES, getTemplateById, applyTemplateOverrides } from '../templates/registry.js';
import { getCustomTemplates, deleteCustomTemplate } from '../services/documentService.js';
import TemplateCustomizerModal from './TemplateCustomizerModal.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import IdCardPreview from './IdCardPreview.jsx';
import CertificatePreview from './CertificatePreview.jsx';
import { MOCK_STUDENT_DATA, MOCK_CERTIFICATE_DATA } from '../constants/documentConstants.js';
import { bg, border, shadow, text, button } from '@/theme/color';
import { useConfirmation } from '../../../hooks/useConfirmation.jsx';
import { DotsLoader } from '../../../components/ui/Loader.jsx';

export default function TemplatesModule({ schoolSettings = {}, userRole = '' }) {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [customTemplates, setCustomTemplates] = useState([]);
  const [isLoading, setLoading] = useState(false);

  // Modals & Preview
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [editingCustomTemplate, setEditingCustomTemplate] = useState(null);
  const [previewingTemplate, setPreviewingTemplate] = useState(null);

  const canManage = ['super-admin', 'school-admin', 'principal', 'director'].includes(userRole);

  useEffect(() => {
    loadCustomTemplates();
  }, []);

  const loadCustomTemplates = async () => {
    setLoading(true);
    try {
      const res = await getCustomTemplates();
      if (res?.templates) setCustomTemplates(res.templates);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCustom = async (id, name) => {
    if ((await requestConfirmation(`Are you sure you want to delete custom template "${name}"?`))) {
      try {
        await deleteCustomTemplate(id);
        loadCustomTemplates();
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Combine built-in + custom
  const allDisplayTemplates = useMemo(() => {
    const builtInFormatted = ALL_TEMPLATES.map((t) => ({
      ...t,
      isCustom: false,
    }));

    const customFormatted = customTemplates.map((ct) => {
      const base = ALL_TEMPLATES.find((b) => b.id === ct.baseTemplateId) || ALL_TEMPLATES[0];
      return {
        ...applyTemplateOverrides(base, ct.configuration),
        id: ct._id,
        rawCustomId: ct._id,
        name: ct.name,
        category: ct.category,
        orientation: base.orientation || 'portrait',
        isCustom: true,
        configuration: ct.configuration,
        baseTemplateId: ct.baseTemplateId,
      };
    });

    const combined = [...builtInFormatted, ...customFormatted];

    if (selectedCategory === 'ALL') return combined;
    return combined.filter((t) => t.category === selectedCategory);
  }, [customTemplates, selectedCategory]);

  const handleEditingCustomTemplateChange = () => {
    setEditingCustomTemplate(null);
    setIsCustomizerOpen(true);
  };

  return (
    <>
      {confirmationDialog}
      <div className="space-y-6">
      {/* Top Banner */}
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${bg.card} p-4 rounded-2xl border ${border.default} ${shadow.sm}`}>
        <div>
          <h3 className={`text-base font-bold ${text.primary} flex items-center gap-2`}>
            <Layout size={18} className="text-violet-600 dark:text-violet-400" />
            Template Gallery & Studio
          </h3>
          <p className={`text-xs ${text.secondary} mt-0.5`}>
            20 professional built-in templates + unlimited custom branded variations
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={handleEditingCustomTemplateChange}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg hover:shadow-violet-500/20 transition cursor-pointer"
          >
            <Sparkles size={15} />
            <span>Open Customizer Studio</span>
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'ALL', label: 'All Templates', icon: Layout },
          { id: 'student-id-card', label: 'Student ID Cards', icon: GraduationCap },
          { id: 'teacher-id-card', label: 'Teacher ID Cards', icon: Users },
          { id: 'staff-id-card', label: 'Staff ID Cards', icon: Briefcase },
          { id: 'certificate', label: 'Certificates', icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border cursor-pointer ${
                isActive
                  ? 'bg-violet-600 text-white border-violet-500 shadow-md shadow-violet-500/20'
                  : `${bg.card} ${text.secondary} ${border.default} hover:text-stone-900 dark:hover:text-white ${border.hover}`
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Template Cards Grid */}
      {isLoading && <DotsLoader size="sm" text="Syncing custom document templates..." className="py-1" />}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {allDisplayTemplates.map((template) => {
          const isCert = template.category === 'certificate';
          const handleCustomizeClone = () => {
            if (template.isCustom) {
              setEditingCustomTemplate(template);
            } else {
              setEditingCustomTemplate({
                name: `${template.name} Branded`,
                baseTemplateId: template.id,
                category: template.category,
                configuration: {
                  primaryColor: '#1e3a8a',
                  secondaryColor: '#3b82f6',
                  fontFamily: 'Inter',
                  showQRCode: true,
                  showPhoto: true,
                  showSignature: true,
                },
              });
            }
            setIsCustomizerOpen(true);
          };

          return (
            <div
              key={template.id}
              className={`${bg.card} border ${border.default} rounded-2xl p-4 flex flex-col justify-between hover:border-violet-400 dark:hover:border-slate-700 transition ${shadow.sm} dark:shadow-lg group`}
            >
              <div>
                {/* Badges row */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${bg.surface} ${text.secondary} border ${border.default}`}>
                    {template.category.replace(/-/g, ' ')}
                  </span>
                  {template.isCustom ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30 flex items-center gap-1">
                      <Sparkles size={10} />
                      Custom
                    </span>
                  ) : (
                    <span className={`text-[10px] ${text.muted} font-medium`}>Built-in</span>
                  )}
                </div>

                <h4 className={`text-sm font-bold ${text.primary} group-hover:text-violet-600 dark:group-hover:text-violet-400 transition`}>
                  {template.name}
                </h4>
                <div className={`text-[11px] ${text.secondary} mt-1 capitalize`}>
                  Layout: {template.orientation || 'Standard'}
                </div>
              </div>

              {/* Actions Footer */}
              <div className={`pt-4 mt-4 border-t ${border.default} flex items-center justify-between gap-2`}>
                <button
                  type="button"
                  onClick={() => setPreviewingTemplate(template)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${button.secondary} rounded-lg`}
                >
                  <Eye size={13} />
                  Preview
                </button>

                <div className="flex items-center gap-1">
                  {canManage && (
                    <button
                      type="button"
                      onClick={handleCustomizeClone}
                      className={`p-1.5 ${text.secondary} hover:text-violet-600 dark:hover:text-violet-400 hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition cursor-pointer`}
                      title="Customize / Clone"
                    >
                      <Palette size={15} />
                    </button>
                  )}

                  {template.isCustom && canManage && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(template.rawCustomId, template.name)}
                      className={`p-1.5 ${text.secondary} hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[#f5efeb] dark:hover:bg-slate-800 rounded-lg transition cursor-pointer`}
                      title="Delete Custom Template"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewingTemplate)}
        onClose={() => setPreviewingTemplate(null)}
        size="2xl"
        title={previewingTemplate ? `Template Preview: ${previewingTemplate.name}` : ''}
        contentClassName="overflow-hidden p-4"
      >
        {previewingTemplate && (
          previewingTemplate.category === 'certificate' ? (
            <CertificatePreview
              template={previewingTemplate}
              certificateData={MOCK_CERTIFICATE_DATA}
              schoolSettings={schoolSettings}
              title={previewingTemplate.name}
            />
          ) : (
            <IdCardPreview
              template={previewingTemplate}
              recipient={MOCK_STUDENT_DATA}
              recipientType="student"
              schoolSettings={schoolSettings}
              title={previewingTemplate.name}
            />
          )
        )}
      </Modal>

      {/* Visual Customizer Studio Modal */}
      <TemplateCustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        onSuccess={loadCustomTemplates}
        editingTemplate={editingCustomTemplate}
        schoolSettings={schoolSettings}
      />
    </div>
    </>
  );
}
