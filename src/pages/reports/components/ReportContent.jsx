import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Download, FileSpreadsheet, FileText, Loader2, Search, SlidersHorizontal } from 'lucide-react';
import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import { buildReport } from '../cases/reportCase.js';
import { getCurrentPayPeriod, readReport, reportPageSize } from '../readReport.js';
import { downloadReportCsv, downloadReportPdf } from '../reportDownloads.js';
import Button from '../../../components/ui/Button.jsx';
import { SelectInput } from '../../../components/ui/FormControls.jsx';
import ReportFilters from './ReportFilters.jsx';
import ReportTable from './ReportTable.jsx';

const localSearchField = { name: 'search', label: 'Search records', type: 'search' };
const idOf = (session) => session?._id || session?.id;

function getInitialFilters(report) {
  return report.filters?.some(({ name }) => name === 'period') ? { period: getCurrentPayPeriod() } : {};
}

function readOutput(report, reportCase, result, search) {
  if (!result?.response) return {};
  try {
    return { output: buildReport(report, reportCase, result.response, search) };
  } catch {
    return { dataError: 'The source sent an unexpected response for this report.' };
  }
}

function ReportContent({ report, reportCase, backPath }) {
  const { sessionId: activeSessionId, sessions, sessionsLoading, classOptions } = useAcademicSession();
  const [searchParams, setSearchParams] = useSearchParams();
  const [values, setValues] = useState(() => getInitialFilters(report));
  const [query, setQuery] = useState(() => getInitialFilters(report));
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [dateError, setDateError] = useState('');
  const [result, setResult] = useState(null);
  const [exportType, setExportType] = useState('');
  const [exportError, setExportError] = useState('');
  const selectedSessionId = searchParams.get('session');
  const sessionId = sessions.some((session) => idOf(session) === selectedSessionId) ? selectedSessionId : activeSessionId;

  useEffect(() => {
    if (sessionsLoading) return;
    const controller = new AbortController();
    readReport(report, { filters: query, sessionId, signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setResult({ query, sessionId, response });
      }).catch((cause) => {
        if (!controller.signal.aborted) setResult({
          query, sessionId, error: cause.response?.data?.message || cause.message || 'Unable to load this report.',
        });
      });
    return () => controller.abort();
  }, [report, query, sessionId, sessionsLoading]);

  const currentResult = result?.query === query && result.sessionId === sessionId ? result : null;
  const { output, dataError } = useMemo(() => readOutput(report, reportCase, currentResult, appliedSearch),
    [report, reportCase, currentResult, appliedSearch]);

  function handleApply(event) {
    event.preventDefault();
    if (values.startDate && values.endDate && values.startDate > values.endDate) {
      setDateError('The end date must be on or after the start date.');
      return;
    }
    const { search = '', ...nextQuery } = values;
    const filters = Object.fromEntries(Object.entries(nextQuery).filter(([, value]) => value.trim()));
    setDateError('');
    setExportError('');
    setAppliedSearch(search.trim());
    setPage(1);
    if (JSON.stringify(filters) !== JSON.stringify(query)) setQuery(filters);
  }

  function handleClear() {
    const initial = getInitialFilters(report);
    setValues(initial);
    setDateError('');
    setExportError('');
    setAppliedSearch('');
    setPage(1);
    if (JSON.stringify(initial) !== JSON.stringify(query)) setQuery(initial);
  }

  function handleSessionChange(event) {
    const value = event.target.value;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set('session', value);
      else next.delete('session');
      return next;
    });
    setExportError('');
    setPage(1);
  }

  async function handleDownload(type) {
    if (!output || exportType) return;
    setExportType(type);
    setExportError('');
    const filename = reportCase.id + (type === 'summary' ? '-summary' : '');
    try {
      if (type === 'csv') downloadReportCsv({ filename, columns: output.columns, rows: output.rows });
      else await downloadReportPdf({
        ...output, filename, title: reportCase.title, scope, summaryOnly: type === 'summary',
      });
    } catch {
      setExportError('The download could not be generated. Try again.');
    } finally {
      setExportType('');
    }
  }

  const moduleFilters = (report.filters || []).filter(({ name }) => name !== 'search');
  const filters = [localSearchField, ...moduleFilters];
  const session = sessions.find((entry) => idOf(entry) === sessionId);
  const hasSessionOptions = sessions.length > 0 && report.module !== 'teachers';
  const filteredLabels = moduleFilters.flatMap(({ name, label }) => {
    const value = query[name];
    if (!value) return [];
    const formatted = name === 'className'
      ? classOptions.find(({ name: optName }) => optName === value)?.label || value
      : value;
    return [label + ' ' + formatted];
  });
  const scope = [hasSessionOptions && session?.sessionName, ...filteredLabels, appliedSearch && 'Search ' + appliedSearch.slice(0, 100)]
    .filter(Boolean).join('  |  ');
  const tableError = currentResult?.error || dataError;
  const total = output?.rows.length ?? 0;
  const pages = Math.max(1, Math.ceil(total / reportPageSize));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * reportPageSize;
  const pageRows = output?.rows.slice(offset, offset + reportPageSize) || [];
  const hasRows = total > 0;
  const isExporting = Boolean(exportType);
  const canExport = hasRows && !isExporting;

  return (
    <section className="space-y-4" aria-label={reportCase.title}>
      <div className="reports-panel reports-detail-header">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Link to={backPath} className="reports-back text-sm font-medium">
              <ArrowLeft size={15} aria-hidden="true" /> Back to report types
            </Link>
            <h2 className="text-lg font-semibold">{reportCase.title}</h2>
          </div>
          <div className="reports-downloads" role="group" aria-label="Report downloads">
            <Button variant="outline" className="reports-secondary-action" icon={Download} title="Download summary PDF" disabled={!output || isExporting} loading={exportType === 'summary'}
              onClick={() => handleDownload('summary')}>Summary</Button>
            <Button variant="outline" className="reports-secondary-action" icon={FileSpreadsheet} disabled={!canExport} loading={exportType === 'csv'}
              onClick={() => handleDownload('csv')}>CSV</Button>
            <Button variant="outline" className="reports-primary-action" icon={FileText} disabled={!canExport} loading={exportType === 'pdf'}
              onClick={() => handleDownload('pdf')}>PDF</Button>
          </div>
        </div>
        {exportError && <p role="alert" className="reports-error mt-3 text-sm">{exportError}</p>}
      </div>
      <div className="reports-panel reports-filter-panel">
        <h3 className="reports-filter-heading text-base font-semibold"><SlidersHorizontal size={16} aria-hidden="true" /> Filters</h3>
        <div className="flex flex-wrap items-end gap-4">
          {hasSessionOptions && (
            <div className="w-full sm:w-52">
              <SelectInput label="Academic session" value={sessionId || ''} onChange={handleSessionChange}>
                {!sessionId && <option value="">Select a session</option>}
                {sessions.map((entry) => <option key={idOf(entry)} value={idOf(entry)}>{entry.sessionName}</option>)}
              </SelectInput>
            </div>
          )}
          <ReportFilters filters={filters} classOptions={classOptions} values={values} dateError={dateError}
            onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))}
            onApply={handleApply} onClear={handleClear} />
        </div>
      </div>
      {tableError && (
        <div role="alert" className="reports-state flex flex-wrap items-center gap-4">
          <span className="reports-error">{tableError}</span>
          <Button size="sm" variant="outline" className="reports-secondary-action" onClick={() => setQuery((current) => ({ ...current }))}>Retry</Button>
        </div>
      )}
      {!currentResult && (
        <div role="status" className="reports-state reports-muted flex items-center gap-2">
          <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" /> Loading report records…
        </div>
      )}
      {output && (
        <>
          <dl className="reports-metrics">
            {output.summary.map(({ label, value }) => (
              <div key={label} className="reports-panel reports-metric">
                <dt className="reports-muted text-xs font-medium">{label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {!hasRows && (
            <p className="reports-state reports-muted flex items-center gap-2">
              <Search size={16} aria-hidden="true" /> No records match this report.
            </p>
          )}
          {hasRows && (
            <div className="reports-table-panel">
              <p className="reports-table-bar reports-muted text-sm" aria-live="polite">
                Showing {offset + 1}–{offset + pageRows.length} of {total} report rows
              </p>
              <ReportTable title={reportCase.title} rows={pageRows} columns={output.columns} recordLink={output.recordLink} />
              {pages > 1 && (
                <div className="reports-table-bar reports-pagination text-sm" role="group" aria-label="Report pagination">
                  <Button size="sm" variant="outline" className="reports-secondary-action" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button>
                  <span>Page {currentPage} of {pages}</span>
                  <Button size="sm" variant="outline" className="reports-secondary-action" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</Button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default ReportContent;
