import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, Pin } from 'lucide-react';
import { useRoleAccess } from '../../config/access.jsx';
import { ROUTES } from '../../routes/routes.js';
import noticeService from '../../services/noticeService.js';
import { formatDate } from '../../utils/formatters.js';
import { Skeleton } from '../ui/Loader.jsx';
import { PriorityBadge, TargetRolesBadges } from './NoticeBadges.jsx';
import NoticeDetailModal from './NoticeDetailModal.jsx';

export default function LatestNoticesWidget({ title = 'Latest Official Notices', limit = 4 }) {
  const { hasModule } = useRoleAccess();
  const canViewNotices = hasModule('notifications');

  const [notices, setNotices] = useState([]);
  const [rolesCatalog, setRolesCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedNotice, setSelectedNotice] = useState(null);

  useEffect(() => {
    if (!canViewNotices) {
      setLoading(false);
      return;
    }
    let active = true;
    Promise.all([
      noticeService.getNotices({ view: 'board', status: 'active', limit }).catch(() => null),
      noticeService.getNoticeRoles().catch(() => null),
    ])
      .then(([res, rolesRes]) => {
        if (!active) return;
        setNotices(res?.notices || []);
        if (rolesRes?.roles) setRolesCatalog(rolesRes);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewNotices, limit]);

  if (!canViewNotices) return null;

  return (
    <>
      <section className="rounded-2xl border border-[var(--border-color)] bg-[var(--surface-1)] p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] pb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-orange-600 dark:text-orange-400">
              <Megaphone size={16} />
            </span>
            <div>
              <h4 className="text-sm font-extrabold text-[var(--text-primary)]">{title}</h4>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Role-targeted circulars &amp; campus alerts
              </p>
            </div>
          </div>

          <Link
            to={ROUTES.NOTICES}
            className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline shrink-0"
          >
            Notice Board <ArrowRight size={13} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" rounded="xl" accent />
            <Skeleton className="h-14 w-full" rounded="xl" />
          </div>
        ) : notices.length === 0 ? (
          <p className="py-5 text-center text-xs font-semibold text-[var(--text-secondary)]">
            No active notices for your role right now.
          </p>
        ) : (
          <ul className="space-y-2">
            {notices.map((n) => {
              const nid = n._id || n.id;
              return (
                <li key={nid}>
                  <button
                    type="button"
                    onClick={() => setSelectedNotice(n)}
                    className="w-full text-left rounded-xl border border-[var(--border-color)] bg-[var(--surface-2)] p-3 transition hover:border-orange-400/70 cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{n.icon || '📢'}</span>
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-orange-500 shrink-0" title="Unread" />
                        )}
                        <span className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                          {n.title}
                        </span>
                        {n.pinned && <Pin size={11} className="text-orange-500 shrink-0" />}
                      </div>
                      <PriorityBadge priority={n.priority} />
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">
                      {n.content}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <TargetRolesBadges targetRoles={n.targetRoles} catalogRoles={rolesCatalog?.roles} max={2} />
                      <span className="text-[10px] font-semibold text-[var(--text-secondary)]">
                        {formatDate(n.publishedAt || n.publishAt || n.createdAt)}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          rolesCatalog={rolesCatalog}
          onClose={() => setSelectedNotice(null)}
          onUpdated={(updated) => {
            setNotices((prev) =>
              prev.map((item) =>
                String(item._id || item.id) === String(updated._id || updated.id) ? updated : item
              )
            );
          }}
        />
      )}
    </>
  );
}
