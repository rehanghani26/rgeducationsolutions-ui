import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * SidebarTabs — Responsive tabbed workspace with a sticky vertical tab sidebar on desktop
 * (defaulting to the right side) and a compact touch-scrollable pill bar on smaller screens.
 */
export function SidebarTabs({
  tabs = [],
  activeTab,
  onChange,
  children,
  title = 'Sections',
  position = 'right',
  collapsible = true,
  defaultCollapsed = false,
  sticky = true,
  sidebarFooter = null,
  contentClassName = 'p-3 sm:p-5 md:p-6',
  className = '',
}) {
  const baseId = useId();
  const [isCollapsed, setCollapsed] = useState(defaultCollapsed);
  const desktopTabRefs = useRef([]);
  const mobileTabRefs = useRef([]);

  const isRight = position !== 'left';
  const hasContent = children !== undefined && children !== null;
  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === activeTab)
  );

  const handleKeyDown = (event, index, orientation) => {
    const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
    const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
    let targetIndex = null;

    if (event.key === nextKey) {
      for (let offset = 1; offset <= tabs.length; offset++) {
        const candidate = (index + offset) % tabs.length;
        if (!tabs[candidate]?.disabled) {
          targetIndex = candidate;
          break;
        }
      }
    } else if (event.key === prevKey) {
      for (let offset = 1; offset <= tabs.length; offset++) {
        const candidate = (index - offset + tabs.length) % tabs.length;
        if (!tabs[candidate]?.disabled) {
          targetIndex = candidate;
          break;
        }
      }
    } else if (event.key === 'Home') {
      targetIndex = tabs.findIndex((t) => !t.disabled);
    } else if (event.key === 'End') {
      for (let i = tabs.length - 1; i >= 0; i--) {
        if (!tabs[i]?.disabled) {
          targetIndex = i;
          break;
        }
      }
    }

    if (targetIndex !== null && targetIndex >= 0 && tabs[targetIndex]) {
      event.preventDefault();
      onChange?.(tabs[targetIndex].id);
      const refList =
        orientation === 'vertical' ? desktopTabRefs.current : mobileTabRefs.current;
      refList[targetIndex]?.focus();
    }
  };

  const renderDesktopSidebar = () => (
    <aside
      aria-label={`${title} sidebar`}
      className={[
        'hidden lg:flex lg:flex-col shrink-0 transition-[width] duration-200',
        isCollapsed ? 'lg:w-[74px]' : 'lg:w-60 xl:w-64',
        hasContent
          ? isRight
            ? 'lg:order-2 lg:border-l border-slate-200/80 dark:border-slate-800 rounded-r-xl sm:rounded-r-2xl'
            : 'lg:order-1 lg:border-r border-slate-200/80 dark:border-slate-800 rounded-l-xl sm:rounded-l-2xl'
          : 'rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-800',
        'bg-slate-50/75 dark:bg-slate-950/55',
      ].join(' ')}
    >
      <div
        className={[
          'flex flex-col',
          sticky ? 'lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Sidebar Header */}
        <div
          className={`flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          } py-3 border-b border-slate-200/80 dark:border-slate-800/90`}
        >
          {!isCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
                {title}
              </span>
              {tabs.length > 0 && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 text-[10px] font-mono font-bold shrink-0">
                  {activeIndex + 1}/{tabs.length}
                </span>
              )}
            </div>
          )}

          {collapsible && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? 'Expand tab sidebar' : 'Collapse tab sidebar'}
              title={isCollapsed ? 'Expand tab sidebar' : 'Collapse tab sidebar'}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700/80 transition cursor-pointer"
            >
              {isRight ? (
                isCollapsed ? (
                  <ChevronLeft size={15} />
                ) : (
                  <ChevronRight size={15} />
                )
              ) : isCollapsed ? (
                <ChevronRight size={15} />
              ) : (
                <ChevronLeft size={15} />
              )}
            </button>
          )}
        </div>

        {/* Vertical Tab Items */}
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={title}
          className="flex-1 overflow-y-auto p-2.5 space-y-1"
        >
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const countValue = tab.count ?? tab.badge;

            return (
              <button
                key={tab.id}
                ref={(el) => {
                  desktopTabRefs.current[index] = el;
                }}
                id={`${baseId}-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={isActive}
                aria-controls={hasContent ? `${baseId}-panel` : undefined}
                tabIndex={isActive ? 0 : -1}
                disabled={tab.disabled}
                onClick={() => !tab.disabled && onChange?.(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, index, 'vertical')}
                title={tab.label}
                className={[
                  'group relative w-full flex items-center rounded-xl text-xs font-bold transition-all cursor-pointer select-none border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500',
                  isCollapsed ? 'justify-center p-2' : 'gap-2.5 px-2.5 py-2 text-left',
                  tab.disabled ? 'opacity-45 cursor-not-allowed' : '',
                  isActive
                    ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white border-orange-400/30 shadow-md shadow-orange-500/20'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800/75 hover:border-slate-200/80 dark:hover:border-slate-700/70',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {Icon && (
                  <span
                    className={[
                      'flex items-center justify-center rounded-lg shrink-0 transition-colors',
                      isCollapsed ? 'w-8 h-8' : 'w-7 h-7',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-orange-500/10 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400 group-hover:bg-orange-500/20',
                    ].join(' ')}
                  >
                    <Icon size={14} aria-hidden="true" />
                  </span>
                )}

                {!isCollapsed && (
                  <>
                    <span className="flex-1 min-w-0 truncate leading-snug">
                      {tab.label}
                    </span>

                    {countValue !== undefined && countValue !== null && (
                      <span
                        className={[
                          'px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0',
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
                        ].join(' ')}
                      >
                        {countValue}
                      </span>
                    )}

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-white shadow-xs shrink-0"
                      />
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>

        {sidebarFooter && !isCollapsed && (
          <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/90">
            {sidebarFooter}
          </div>
        )}
      </div>
    </aside>
  );

  const renderMobileBar = () => (
    <div
      role="tablist"
      aria-orientation="horizontal"
      aria-label={title}
      className={[
        'flex lg:hidden items-center gap-1.5 p-2 bg-slate-50/70 dark:bg-slate-950/40 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x',
        hasContent
          ? 'border-b border-slate-200/80 dark:border-slate-800 rounded-t-xl sm:rounded-t-2xl'
          : 'border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl',
      ].join(' ')}
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      {tabs.map((tab, index) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const countValue = tab.count ?? tab.badge;

        return (
          <button
            key={tab.id}
            ref={(el) => {
              mobileTabRefs.current[index] = el;
            }}
            role="tab"
            type="button"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={tab.disabled}
            onClick={() => !tab.disabled && onChange?.(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index, 'horizontal')}
            title={tab.label}
            className={[
              'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer select-none',
              tab.disabled ? 'opacity-45 cursor-not-allowed' : '',
              isActive
                ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white shadow-xs shadow-orange-500/25'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/60',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {Icon && (
              <Icon
                size={14}
                aria-hidden="true"
                className={`shrink-0 ${
                  isActive ? 'text-white' : 'text-orange-500 dark:text-orange-400'
                }`}
              />
            )}
            <span>{tab.shortLabel || tab.label}</span>
            {countValue !== undefined && countValue !== null && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {countValue}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  if (!hasContent) {
    return (
      <div className={className}>
        {renderMobileBar()}
        {renderDesktopSidebar()}
      </div>
    );
  }

  return (
    <div
      className={[
        'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-xs overflow-x-clip',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-col lg:flex-row items-stretch">
        {/* Mobile & Tablet Horizontal Pill Bar (Top) */}
        {renderMobileBar()}

        {/* Desktop Right/Left Tab Sidebar */}
        {renderDesktopSidebar()}

        {/* Active Tab Content Area */}
        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeTab}`}
          className={[
            'flex-1 min-w-0',
            isRight ? 'lg:order-1' : 'lg:order-2',
            contentClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export default SidebarTabs;
