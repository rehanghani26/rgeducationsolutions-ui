/**
 * @file index.js
 * @description Central barrel export for all UI primitives and shared components.
 * Mirrors the EODSrc/components/index.js pattern.
 */

export { default as ActivityTimeline }  from './ui/ActivityTimeline.jsx';
export { default as AddressPicker }     from './ui/AddressPicker.jsx';
export { default as Button }            from './ui/Button.jsx';
export { default as ConfirmDialog }     from './ui/ConfirmDialog.jsx';
export { default as DataTable }         from './ui/DataTable.jsx';
export { default as DetailPageLayout }  from './ui/DetailPageLayout.jsx';
export { default as EmptyState }        from './ui/EmptyState.jsx';
export { default as FilterBar }         from './ui/FilterBar.jsx';
export { default as FormInput }         from './ui/FormInput.jsx';
export { default as FormSelect }        from './ui/FormSelect.jsx';
export { default as ReactSelect }        from './ui/ReactSelect.jsx';
export { default as FormTextarea }      from './ui/FormTextarea.jsx';
export { CheckboxInput, Input, SelectInput, SwitchInput, TextareaInput } from './ui/FormControls.jsx';
export { default as MultiSelect }       from './ui/MultiSelect.jsx';
export {
  default as Loader,
  AppGateLoader,
  SpinnerLoader,
  DotsLoader,
  WaveLoader,
  ProgressBarLoader,
  OverlayLoader,
  Skeleton,
  DashboardSkeleton,
  TableSkeleton,
  CardGridSkeleton,
  ProfileSkeleton,
  DetailSplitSkeleton,
  ListFeedSkeleton,
  FormSkeleton,
  ChartSkeleton,
} from './ui/Loader.jsx';
export { default as Modal }             from './ui/Modal.jsx';
export { default as PageHeader }        from './ui/PageHeader.jsx';
export { default as SearchFilters }     from './ui/SearchFilters.jsx';
export { default as StatsCard }         from './ui/StatsCard.jsx';
export { default as StatusBadge }       from './ui/StatusBadge.jsx';
export { default as Tabs }              from './ui/Tabs.jsx';
export { default as SidebarTabs }       from './ui/SidebarTabs.jsx';
export { default as ThemeToggle }       from './ui/ThemeToggle.jsx';
export { default as Toggle }            from './ui/Toggle.jsx';
export { default as SessionBootstrap }  from './SessionBootstrap.jsx';
export { default as FallbackUI }        from './ui/FallbackUI.jsx';
export { default as ErrorBoundary }     from './ui/ErrorBoundary.jsx';
export { default as ServerMaintenance } from './ui/ServerMaintenance.jsx';
export { default as Breadcrumb }        from './ui/Breadcrumb.jsx';
export { default as AccessDeniedPage }    from './ui/AccessDeniedPage.jsx';
export { CurrencyInput, RupeesInput }   from './ui/CurrencyInput.jsx';
