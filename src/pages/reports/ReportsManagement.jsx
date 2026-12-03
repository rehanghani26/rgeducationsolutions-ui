import { NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { useRoleAccess } from '../../config/access.jsx';
import { ROUTES } from '../../routes/routes.js';
import { academicReport, canViewReport, reportDefinitions } from './reportDefinitions.js';
import { reportCatalog } from './cases/reportCatalog.js';
import { column } from './reportColumns.js';
import { count, register, total } from './cases/reportCase.js';
import { AccessDeniedPage } from '../../components/index.js';
import { CaseCatalog, ModuleCatalog } from './components/ReportCatalog.jsx';
import ReportContent from './components/ReportContent.jsx';
import './reports.css';

const academicCase = {
  ...register('Class-wise academic summary', { metrics: [count('Classes'), total('Students', 'students'), total('Fees paid (INR)', 'amountPaid')] }),
  id: 'class-summary',
  columns: [...academicReport.columns, column('Attendance marks', 'attendanceTotal')],
};

function ReportsManagement() {
  const access = useRoleAccess();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const current = reportDefinitions.find(({ path }) => path === pathname.replace(/\/$/, '').toLowerCase());
  const reports = reportDefinitions.filter((report) => canViewReport(report, access));
  const canViewAcademic = canViewReport(academicReport, access);
  const reportId = params.get('report');
  const session = params.get('session');
  const tabSearch = session ? new URLSearchParams({ session }).toString() : '';
  const tabs = [{ path: ROUTES.REPORTS, title: 'All reports' }, ...reports];
  const catalog = current && reportCatalog[current.module];
  const oldView = params.get('view');
  const reportCase = catalog
    ? catalog.cases.find(({ id }) => id === reportId) || (!reportId && oldView ? catalog.cases.find(({ dataset }) => dataset === oldView) : null)
    : reportId === academicCase.id ? academicCase : null;
  const isDenied = current ? !canViewReport(current, access) : reportCase && !canViewAcademic;
  const selectedReport = current || academicReport;
  const hasMissingReport = Boolean(reportId && !reportCase);
  const backPath = { pathname: current?.path || ROUTES.REPORTS, search: tabSearch };

  if (isDenied) {
    return <AccessDeniedPage title="Access denied" message="Your role does not have access to this report." />;
  }

  return (
    <section className="reports-page space-y-4">
      <header className="reports-header">
        <h1 className="sr-only">Reports</h1>
        <nav aria-label="Report modules" className="reports-tabs">
          {tabs.map(({ path, title }) => (
            <NavLink key={path} to={{ pathname: path, search: tabSearch }} end className="reports-tab">
              {title}
            </NavLink>
          ))}
        </nav>
      </header>
      {hasMissingReport && <p role="status" className="reports-state reports-muted">This report link is unavailable. Choose a report below.</p>}
      {reportCase && <ReportContent key={selectedReport.module + '-' + reportCase.id}
        report={selectedReport} reportCase={reportCase} backPath={backPath} />}
      {!reportCase && current && <CaseCatalog key={current.module} report={current} session={session} />}
      {!reportCase && !current && <ModuleCatalog reports={reports} canViewAcademic={canViewAcademic} session={session} />}
    </section>
  );
}

export default ReportsManagement;
