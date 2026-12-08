import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Settings } from 'lucide-react';
import { CanButton, useRoleAccess } from '../../config/access.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import NoticeComposerModal from '../../components/notices/NoticeComposerModal.jsx';
import NoticeBoardTab from '../dashboard/tabs/NoticeBoardTab.jsx';
import { formatRoleLabel } from '../../components/notices/noticeConstants.js';

export default function NoticeBoardPage() {
  const [searchParams] = useSearchParams();
  const focusNoticeId = searchParams.get('noticeId') || '';
  const { policy, can } = useRoleAccess();
  const canCreate = can('CREATE_NOTIFICATION');
  const canManageAll = can('MANAGE_ALL_NOTICES');

  const [composerOpen, setComposerOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const roleLabel = formatRoleLabel(policy?.role || 'member');

  return (
    <section className="space-y-4">
      <PageHeader
        title="Notice Board & Circulars"
        subtitle={`Showing announcements for ${roleLabel} & All Roles`}
        actions={
          <>
            <CanButton id="CREATE_NOTIFICATION">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                <Plus size={14} /> New Notice
              </button>
            </CanButton>
            {(canCreate || canManageAll) && (
              <Link
                to="/settings/notice"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-1)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-orange-400"
              >
                <Settings size={13} /> Manage Console
              </Link>
            )}
          </>
        }
      />

      <NoticeBoardTab key={refreshKey} focusNoticeId={focusNoticeId} embeddedHeader={false} />

      <NoticeComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
    </section>
  );
}
