import { motion } from 'framer-motion';
import SidebarTabs from './SidebarTabs.jsx';

const Tabs = ({
  tabs,
  activeTab,
  onChange,
  variant = 'horizontal',
  position = 'right',
  children,
  className = '',
  ...rest
}) => {
  if (variant === 'sidebar' || variant === 'right-sidebar') {
    return (
      <SidebarTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={onChange}
        position={variant === 'right-sidebar' ? 'right' : position}
        className={className}
        {...rest}
      >
        {children}
      </SidebarTabs>
    );
  }

  return (
    <div className={`flex flex-wrap gap-1 border-b border-slate-200 dark:border-slate-800 ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative px-4 py-2.5 text-xs font-bold transition-colors ${
              isActive ? 'text-orange-600 dark:text-orange-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.icon && <tab.icon size={14} className="inline mr-1.5 -mt-0.5" />}
            {tab.label}
            {tab.count !== undefined && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px]">{tab.count}</span>
            )}
            {isActive && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full"
              />
            )}
          </button>
        );
      })}
    </div>
  );
};

export { SidebarTabs };
export default Tabs;
