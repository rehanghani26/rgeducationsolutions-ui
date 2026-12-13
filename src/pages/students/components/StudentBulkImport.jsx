import { useAcademicSession } from '../../../context/AcademicSessionContext.jsx';
import { useRef, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import { getUserRole } from '../../../config/access.jsx';
import { ROUTES } from '../../../routes/routes.js';
import { bulkImportStudents, cleanCorruptedStudents } from '../../../services/studentService.js';
import { downloadStudentTemplate, readStudentImport, studentTemplateHeaders } from '../../../utils/studentImport.js';
import './studentRegistration.css';
import { Input } from '../../../components/ui/FormControls.jsx';
import { ErrorMessage } from '../../../components/ui/ProcurementUI.jsx';
import { notifyApiError } from '../../../services/apiErrors.js';
import { formatClassLabel, formatSectionLabel } from '../../../constants/academicOptions.js';
import { useConfirmation } from '../../../hooks/useConfirmation.jsx';
import { formatStoredAddress } from '../../../utils/addressReference.js';
import { ProgressBarLoader, SpinnerLoader } from '../../../components/ui/Loader.jsx';

const panel = 'min-w-0 rounded-lg border border-[var(--border-color)] bg-[var(--surface-1)] p-3 sm:p-5';
const muted = 'text-sm text-[var(--text-secondary)]';
const secondary = 'student-button student-secondary';
const fieldGuide = [
  ['Student name', 'Use firstName and lastName, or a single Name column.'],
  ['Class and section', 'Use the enum values or names listed in the workbook (e.g. CLASS_5 or Class 5, SECTION_A or Section A). Blank class uses Class 1 if offered, otherwise the first configured class. Blank section uses Section A.'],
  ['Legacy and dates', 'Use true or false for isLegacyStudent. Blank means false. Use YYYY-MM-DD or an Excel date. Admission and joining dates can differ.'],
  ['Student login password', 'Use the password column to enter at least 6 characters. Format it as Text in Excel. A blank cell gets a generated password.'],
  ['Addresses', 'Use address for full text, or fill in the separate address columns (addressLine1, addressLine2, city, state, postalCode). Format postalCode as Text in Excel.'],
  ['Documents and history', 'Optional documents and academicHistory cells accept JSON arrays. Documents use name and url. History entries use school, class, year, and percentage.'],
  ['Identifiers', 'Admission and roll numbers are assigned on import. In Excel, format phone and Aadhaar columns as Text to preserve leading zeroes.'],
];

function RowIssues({ issues }) {
  if (issues.length === 0) return null;
  return (
    <details className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100" open>
      <summary className="cursor-pointer font-semibold">{issues.length} {issues.length === 1 ? 'row needs' : 'rows need'} attention</summary>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
        {issues.map(({ number, message }, index) => (
          <li key={`${number}-${index}`} className="break-words"><strong>{number ? `Row ${number}` : 'Import'}</strong> · {message}</li>
        ))}
      </ul>
    </details>
  );
}

function ImportPreview({ students, issues, importing, canImport, onSubmit }) {
  const rows = students.slice(0, 8).map(({ number, student }) => {
    const details = typeof student.address === 'object' && student.address ? student.address : null;
    return {
      number,
      student,
      address: formatStoredAddress(student.address),
      addressLine1: details?.addressLine1 || '',
      addressLine2: details?.addressLine2 || '',
      city: details?.city || '',
      state: details?.state || '',
      postalCode: details?.postalCode || '',
    };
  });
  const previewColumns = ['Row', 'Student', 'Class and section', 'Parent email', 'Admission', 'Joining', 'Address', 'Address line 1', 'Address line 2', 'City', 'State', 'Postal code'];
  return (
    <section className={`${panel} space-y-3`} aria-labelledby="student-import-preview">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-base font-bold" id="student-import-preview">Review spreadsheet</h2>
        <p className={muted}>{students.length} ready to import</p>
      </div>
      <RowIssues issues={issues} />
      {students.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700" role="region" aria-label="Student spreadsheet preview" tabIndex={0}>
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">First {rows.length} of {students.length} valid students</caption>
              <thead className="bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <tr>
                  {previewColumns.map((label, index) => (
                    <th scope="col" key={label} className={`whitespace-nowrap px-2.5 py-2 sm:px-3.5 ${index === 4 || index === 5 ? 'hidden md:table-cell' : ''}`}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {rows.map(({ number, student, address, addressLine1, addressLine2, city, state, postalCode }) => (
                  <tr key={number}>
                    <td className="px-2.5 py-2 text-slate-600 sm:px-3.5 dark:text-slate-300">{number}</td>
                    <th scope="row" className="break-words px-2.5 py-2 font-semibold sm:px-3.5">{student.firstName} {student.lastName}</th>
                    <td className="px-2.5 py-2 sm:px-3.5">{formatClassLabel(student.class)} · {formatSectionLabel(student.section)}</td>
                    <td className="break-words px-2.5 py-2 sm:px-3.5">{student.parentEmail || '—'}</td>
                    <td className="hidden px-3.5 py-2 tabular-nums md:table-cell">{student.admissionDate || '—'}</td>
                    <td className="hidden px-3.5 py-2 tabular-nums md:table-cell">{student.joiningDate || '—'}</td>
                    <td className="min-w-40 break-words px-2.5 py-2 sm:px-3.5">{address || '—'}</td>
                    <td className="min-w-32 break-words px-2.5 py-2 sm:px-3.5">{addressLine1 || '—'}</td>
                    <td className="min-w-28 break-words px-2.5 py-2 sm:px-3.5">{addressLine2 || '—'}</td>
                    <td className="px-2.5 py-2 sm:px-3.5">{city || '—'}</td>
                    <td className="px-2.5 py-2 sm:px-3.5">{state || '—'}</td>
                    <td className="px-2.5 py-2 tabular-nums sm:px-3.5">{postalCode || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={muted}>Showing {rows.length} of {students.length} valid rows.</p>
            <button type="button" className="student-button student-primary inline-flex items-center gap-2" disabled={importing || !canImport} onClick={onSubmit}>
              {importing && <SpinnerLoader size="xs" tone="white" />}{importing ? 'Importing…' : `Import ${students.length} ${students.length === 1 ? 'student' : 'students'}`}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default function StudentBulkImport() {
  const scope = useAcademicSession();
  return <StudentImportPage key={scope.sessionId} scope={scope} />;
}

function StudentImportPage({ scope }) {
  const {
    selected, sessionId, readOnly, sessionsLoading, sessionsError, refresh,
    classOptions, schoolClasses, refreshSchoolClasses,
  } = scope;
  const role = useSelector((state) => getUserRole(state.auth?.user));
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isReading, setReading] = useState(false);
  const [isImporting, setImporting] = useState(false);
  const [isDragging, setDragging] = useState(false);
  const [isCleaning, setCleaning] = useState(false);
  const [isTemplateBusy, setTemplateBusy] = useState(false);
  const busy = isReading || isImporting;
  const processing = useRef(false);
  const loadingOptions = schoolClasses.loading || (sessionsLoading && !sessionId);
  const optionsError = schoolClasses.error || (!sessionId && sessionsError);
  const canImport = !loadingOptions && !optionsError && !readOnly && classOptions.length > 0;

  async function chooseFile(file) {
    if (!file || processing.current || !canImport) return;
    processing.current = true;
    setDragging(false);
    setReading(true);
    setFileName(file.name);
    setPreview(null);
    setResult(null);
    setFileError('');
    try {
      setPreview(await readStudentImport(file, classOptions));
    } catch (error) {
      setFileError(error.message || 'Could not read this spreadsheet.');
    } finally {
      setReading(false);
      processing.current = false;
    }
  }

  async function importStudents() {
    if (!canImport || !preview?.students.length || processing.current) return;
    processing.current = true;
    setImporting(true);
    setFileError('');
    try {
      const { data } = await bulkImportStudents(preview.students.map(({ student }) => student), sessionId);
      const report = data?.data ?? data;
      if (!data?.success || !Number.isInteger(report?.count)) {
        throw new Error(data?.message || 'The server could not complete the import.');
      }
      const issues = [...preview.issues, ...(report.errors || []).map(({ index, error }) => ({
        number: preview.students[index]?.number, message: error,
      }))];
      setResult({ count: report.count, issues });
      setPreview(null);
    } catch (error) {
      setFileError(error.message || 'Could not import the students.');
    } finally {
      setImporting(false);
      processing.current = false;
    }
  }

  async function template(format) {
    setTemplateBusy(true);
    try {
      await downloadStudentTemplate(format, classOptions, selected);
    } catch (error) {
      notifyApiError(error);
    } finally {
      setTemplateBusy(false);
    }
  }

  async function cleanRecords() {
    if (!(await requestConfirmation('Purge student records containing corrupted binary text?'))) return;
    setCleaning(true);
    try {
      await cleanCorruptedStudents();
      toast.success('Corrupted records cleaned.');
    } catch (error) {
      notifyApiError(error, 'Could not clean corrupted records.');
    } finally {
      setCleaning(false);
    }
  }

  const handleRefreshSchoolClasses = () => {
    if (schoolClasses.error) refreshSchoolClasses();
    if (!sessionId && sessionsError) refresh().catch(() => {});
  };

  const handleDraggingChange = (event) => { event.preventDefault(); if (!busy && canImport) setDragging(true); };

  const handleDraggingChange2 = (event) => { event.preventDefault(); setDragging(false); chooseFile(event.dataTransfer.files[0]); };

  const handleStudentImportFileChange = (event) => {
    chooseFile(event.target.files[0]);
    event.target.value = '';
  };

  return (
    <>
      {confirmationDialog}
      <div className="student-registration">
      <header className="student-page-heading">
        <nav className="student-breadcrumb" aria-label="Breadcrumb">
          <Link to={ROUTES.STUDENTS.LIST}>Students</Link><span aria-hidden="true">/</span><span aria-current="page">Bulk import</span>
        </nav>
        <div className="student-page-title">
          <div className="student-page-icon"><FileSpreadsheet size={24} aria-hidden="true" /></div>
          <div>
            <h1>Bulk import students</h1>
            <p>{selected?.sessionName ? 'Academic session ' + selected.sessionName : 'Register students from a spreadsheet.'}</p>
          </div>
        </div>
      </header>

      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(18rem,0.75fr)_minmax(0,1fr)] lg:items-start lg:gap-4">
        <section className={`${panel} space-y-3`} aria-labelledby="student-import-template">
          <div>
            <h2 className="text-base font-bold" id="student-import-template">Spreadsheet template</h2>
            <p className={`mt-1 ${muted}`}>Fill the Students sheet in Excel. The workbook includes an example and your school's class options.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="student-button student-primary !ml-0" disabled={isTemplateBusy || schoolClasses.loading} onClick={() => template('xlsx')}>
              <Download size={15} aria-hidden="true" /> {isTemplateBusy ? 'Preparing template…' : 'Excel template'}
            </button>
            <button type="button" className={secondary} onClick={() => template('csv')}><Download size={15} aria-hidden="true" /> CSV template</button>
          </div>
          <details className="border-t border-[var(--border-color)] pt-3 text-sm">
            <summary className="cursor-pointer font-semibold">Column formatting</summary>
            <dl className={`mt-2 space-y-2 ${muted}`}>
              {fieldGuide.map(([label, description]) => (
                <div key={label}><dt className="font-semibold text-slate-900 dark:text-slate-100">{label}</dt><dd>{description}</dd></div>
              ))}
            </dl>
            <button type="button" className="student-link mt-2" onClick={async () => {
              try {
                await navigator.clipboard.writeText(studentTemplateHeaders.join(','));
                toast.success('CSV header copied.');
              } catch {
                toast.error('Could not copy the header. It is included in the CSV template.');
              }
            }}>Copy CSV header</button>
          </details>
        </section>

        <section className={`${panel} space-y-3`} aria-labelledby="student-import-upload">
          <h2 className="text-base font-bold" id="student-import-upload">Upload spreadsheet</h2>
          {optionsError && <ErrorMessage error={optionsError} onRetry={handleRefreshSchoolClasses} />}
          {!loadingOptions && !optionsError && readOnly && <p className={muted} role="status">Select the active academic session to import students.</p>}
          {!loadingOptions && !optionsError && !readOnly && classOptions.length === 0 &&
            <p className={muted} role="status">Set the school class range before importing students.</p>}
          <div className={`rounded-lg border border-dashed p-3 sm:p-4 ${isDragging
            ? 'border-orange-600 bg-orange-50 dark:border-orange-400 dark:bg-orange-950'
            : 'border-[var(--border-color)] bg-[var(--surface-2)]'}`}
            onDragOver={handleDraggingChange}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
            onDrop={handleDraggingChange2}>
            <Input className="sr-only student-file-input" id="student-import-file" aria-describedby="student-import-file-hint"
              type="file" accept=".csv,.xlsx,.xls,.txt" disabled={busy || !canImport} onChange={handleStudentImportFileChange} />
            <label htmlFor="student-import-file" className={secondary + (busy || !canImport ? ' !cursor-default opacity-60' : '')}>
              {isReading ? <SpinnerLoader size="xs" /> : <Upload size={16} aria-hidden="true" />} {isReading ? 'Reading spreadsheet…' : fileName ? 'Choose another file' : 'Choose file'}
            </label>
            <p className={`mt-2 ${muted}`} id="student-import-file-hint" role={loadingOptions ? 'status' : undefined}>
              {loadingOptions ? <span className="inline-flex items-center gap-2"><SpinnerLoader size="xs" /><span>Loading academic session and class options…</span></span> : 'Choose or drop a CSV or Excel file.'}
            </p>
            {fileName && <p className="mt-2 break-words text-sm font-semibold" role="status">{fileName}</p>}
          </div>
          {fileError && <p className="student-error" role="alert">{fileError}</p>}
        </section>
      </div>

      {preview && <ImportPreview {...preview} importing={isImporting} canImport={canImport} onSubmit={importStudents} />}
      {isImporting && <ProgressBarLoader compact text="Importing student records…" className="max-w-md" />}
      {result && (
        <section className={`${panel} space-y-3`} aria-labelledby="student-import-results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="student-import-results" className="text-base font-bold">Import results</h2>
              <p className={`mt-1 flex items-center gap-1.5 ${muted}`} role="status">
                {result.count > 0 && <CheckCircle2 size={16} className="text-emerald-700 dark:text-emerald-400" aria-hidden="true" />}
                {result.count} {result.count === 1 ? 'student' : 'students'} imported
              </p>
            </div>
            <Link to={ROUTES.STUDENTS.LIST} className={secondary}>Student directory</Link>
          </div>
          {result.count > 0 && <p className={muted}>A super-admin can view the login password under <strong>DB Credentials</strong> on the student profile.</p>}
          <RowIssues issues={result.issues} />
          {result.issues.length > 0 && <p className={muted}>To retry, upload a spreadsheet with only the corrected rows.</p>}
        </section>
      )}
      {['super-admin', 'school-admin', 'admin', 'director'].includes(role) && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-slate-700 dark:text-slate-200">Data maintenance</summary>
          <button type="button" className="student-link student-remove mt-1 inline-flex items-center gap-1.5" disabled={isCleaning || busy} onClick={cleanRecords}>
            {isCleaning && <SpinnerLoader size="xs" />}{isCleaning ? 'Cleaning…' : 'Purge corrupted records'}
          </button>
        </details>
      )}
    </div>
    </>
  );
}
