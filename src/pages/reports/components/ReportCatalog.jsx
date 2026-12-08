import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, BookOpen, Briefcase, Bus, CalendarCheck, ClipboardList, GraduationCap,
  Home, ListFilter, Presentation, Search, Users, WalletCards,
} from 'lucide-react';
import { ROUTES } from '../../../routes/routes.js';
import { reportCatalog } from '../cases/reportCatalog.js';
import { Input } from '../../../components/ui/FormControls.jsx';

const moduleIcons = {
  students: GraduationCap, teachers: Users, attendance: CalendarCheck, exams: ClipboardList,
  results: BarChart3, 'online-classes': Presentation, homework: BookOpen, leave: Briefcase, payroll: WalletCards,
  transport: Bus, hostel: Home, library: BookOpen,
};

const moduleDescriptions = {
  students: 'Admissions and enrollment',
  teachers: 'Staffing and assignments',
  attendance: 'Registers and absences',
  exams: 'Schedules and venues',
  results: 'Grades and performance',
  'online-classes': 'Sessions and participation',
  homework: 'Submissions and grading',
  leave: 'Requests and approvals',
  payroll: 'Salaries and disbursements',
  transport: 'Fleet, routes and seat usage',
  hostel: 'Rooms, beds and allocations',
  library: 'Catalog, loans and overdue fines',
};

function getReportLink(pathname, session, report) {
  const params = new URLSearchParams();
  if (session) params.set('session', session);
  if (report) params.set('report', report);
  return { pathname, search: params.toString() };
}

function CatalogCard({ to, title, meta, icon: Icon }) {
  return (
    <Link to={to} className="reports-catalog-card">
      <span className="reports-icon"><Icon size={18} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-snug">{title}</span>
        {meta && <span className="reports-muted mt-0.5 block text-xs leading-snug">{meta}</span>}
      </span>
      <ArrowRight size={16} aria-hidden="true" className="reports-card-arrow shrink-0" />
    </Link>
  );
}

export function ModuleCatalog({ reports, canViewAcademic, session }) {
  const [search, setSearch] = useState('');
  const groups = new Map();
  const term = search.trim().toLowerCase();
  const matches = [];
  let reportCount = 0;

  for (const report of reports) {
    const { module, title, path } = report;
    const { group, cases } = reportCatalog[module];
    reportCount += cases.length;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(report);

    if (term && title.toLowerCase().includes(term)) {
      matches.push({ key: module, title, meta: moduleDescriptions[module], path, icon: moduleIcons[module] });
    }
    if (!term) continue;
    for (const item of cases) {
      if (item.title.toLowerCase().includes(term)) {
        matches.push({ key: module + '/' + item.id, title: item.title, meta: title, path, id: item.id, icon: BarChart3 });
      }
    }
  }

  const academicTitle = 'Class-wise academic summary';
  if (canViewAcademic && term && academicTitle.toLowerCase().includes(term)) {
    matches.push({ key: 'academic', title: academicTitle, meta: 'Academics', path: ROUTES.REPORTS, id: 'class-summary', icon: BarChart3 });
  }

  if (!reports.length && !canViewAcademic) {
    return <p className="reports-state reports-muted">Your role has no available reports.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="reports-discovery">
        <div className="reports-panel reports-discovery-search">
          <div>
            <h2 className="text-base font-semibold">Find a report</h2>
            {reportCount > 0 && (
              <p className="reports-muted mt-1 text-sm">
                {reportCount.toLocaleString()} report types across {reports.length} {reports.length === 1 ? 'module' : 'modules'}
              </p>
            )}
          </div>
          <Input type="search" aria-label="Search modules and reports" placeholder="Search modules and reports"
            icon={<Search size={16} />} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {canViewAcademic && (
          <Link to={getReportLink(ROUTES.REPORTS, session, 'class-summary')} className="reports-feature">
            <span className="reports-icon"><BarChart3 size={20} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block text-base font-semibold leading-snug">{academicTitle}</span>
              <span className="reports-muted mt-1 block text-sm leading-snug">Enrollment, attendance, fees and published results</span>
            </span>
            <ArrowRight size={20} aria-hidden="true" className="reports-card-arrow shrink-0" />
          </Link>
        )}
      </div>
      {term ? (
        <section className="reports-panel reports-section">
          <h2 className="text-base font-semibold" aria-live="polite">Search results ({matches.length})</h2>
          {matches.length > 0 ? (
            <div className="reports-case-grid">
              {matches.map(({ key, path, id, title, meta, icon }) => (
                <CatalogCard key={key} to={getReportLink(path, session, id)} title={title} meta={meta} icon={icon} />
              ))}
            </div>
          ) : <p className="reports-muted text-sm">No modules or reports match your search.</p>}
        </section>
      ) : (
        <div className="reports-category-grid">
          {[...groups].map(([group, items]) => (
            <section key={group} className="reports-panel reports-section">
              <h2 className="reports-section-heading text-base font-semibold">{group}</h2>
              <div className="reports-module-list">
                {items.map(({ module, path, title }) => (
                  <CatalogCard key={module} to={getReportLink(path, session)} title={title}
                    meta={moduleDescriptions[module]} icon={moduleIcons[module]} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export function CaseCatalog({ report, session }) {
  const [search, setSearch] = useState('');
  const { cases } = reportCatalog[report.module];
  const groups = new Map();
  const term = search.trim().toLowerCase();
  const matching = cases.filter(({ title, type }) => (title + ' ' + type).toLowerCase().includes(term));
  const countLabel = term ? matching.length + ' of ' + cases.length + ' report types' : cases.length + ' report types';
  const Icon = moduleIcons[report.module];

  for (const item of matching) {
    if (!groups.has(item.type)) groups.set(item.type, []);
    groups.get(item.type).push(item);
  }

  return (
    <div className="space-y-4">
      <div className="reports-panel reports-case-header">
        <div className="reports-title-group">
          <span className="reports-icon"><Icon size={20} aria-hidden="true" /></span>
          <div>
            <h2 className="text-base font-semibold">{report.title} reports</h2>
            <p className="reports-muted text-sm" aria-live="polite">{countLabel}</p>
          </div>
        </div>
        <div className="reports-case-search">
          <Input type="search" aria-label="Find a report" placeholder="Find a report" icon={<Search size={16} />}
            value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>
      {[...groups].map(([group, items]) => (
        <section key={group} className="reports-panel reports-section">
          <h3 className="text-base font-semibold">{group}</h3>
          <div className="reports-case-grid">
            {items.map(({ id, title, group: hasGroup }) => (
              <CatalogCard key={id} to={getReportLink(report.path, session, id)} title={title}
                icon={hasGroup ? BarChart3 : ListFilter} />
            ))}
          </div>
        </section>
      ))}
      {!matching.length && <p className="reports-state reports-muted" role="status">No reports match your search.</p>}
    </div>
  );
}
