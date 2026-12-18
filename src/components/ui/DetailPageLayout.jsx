import { getFileId } from '../../services/fileService.js';
import FileImage from './FileImage.jsx';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Edit3 } from 'lucide-react';
import Tabs from './Tabs.jsx';
import SidebarTabs from './SidebarTabs.jsx';
import StatusBadge from './StatusBadge.jsx';
import { ProfileSkeleton } from './Loader.jsx';

const DetailPageLayout = ({
  backTo,
  backLabel = 'Back',
  title,
  subtitle,
  status,
  avatar,
  actions,
  tabs,
  activeTab,
  onTabChange,
  tabVariant = 'horizontal',
  sidebarTitle = 'Sections',
  sidebarPosition = 'right',
  children,
  loading = false,
}) => {
  if (loading) {
    return <ProfileSkeleton tabs={4} cards={3} label="Loading record details…" />;
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 pb-8">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 sm:gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          {backTo && (
            <Link to={backTo} className="mt-1 p-1.5 sm:p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
              <ArrowLeft size={18} />
            </Link>
          )}
          <div className="flex items-center gap-3 sm:gap-4">
            {avatar && (
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center font-bold text-base sm:text-xl shadow-md shadow-orange-500/20 overflow-hidden flex-shrink-0">
                {typeof avatar === 'string' &&
                (getFileId(avatar) || avatar.startsWith('blob:') || avatar.startsWith('http://') ||
                  avatar.startsWith('https://') ||
                  avatar.startsWith('/') ||
                  avatar.startsWith('data:image')) ? (
                  <FileImage src={avatar} alt={title || 'Avatar'} className="w-full h-full object-cover" />
                ) : (
                  avatar
                )}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight">{title}</h1>
                {status && <StatusBadge status={status} />}
              </div>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      </div>

      {tabs && (
        tabVariant === 'sidebar' || tabVariant === 'right-sidebar' ? (
          <SidebarTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={onTabChange}
            title={sidebarTitle}
            position={tabVariant === 'right-sidebar' ? 'right' : sidebarPosition}
          >
            {children}
          </SidebarTabs>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm">
            <div className="px-4 pt-2">
              <Tabs tabs={tabs} activeTab={activeTab} onChange={onTabChange} />
            </div>
            <div className="p-6">{children}</div>
          </div>
        )
      )}

      {!tabs && children}
    </motion.div>
  );
};

export const EditButton = ({ to }) => (
  <Link
    to={to}
    className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold py-2.5 px-4 rounded-lg shadow-sm shadow-orange-500/25 transition-all"
  >
    <Edit3 size={14} /> Edit
  </Link>
);

export default DetailPageLayout;
