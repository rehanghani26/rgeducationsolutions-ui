import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { ROUTES } from '../../routes/routes.js';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import { getPublishedSyllabuses } from '../../services/syllabusService.js';
import Button from '../../components/ui/Button.jsx';
import { SelectInput } from '../../components/ui/FormControls.jsx';
import { formatClassLabel } from '../../constants/academicOptions.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { AcademicLoad, AcademicState, useAcademicData } from '../academics/components/AcademicUI.jsx';
import { BookList } from '../academics/components/AcademicBooks.jsx';

export default function LibraryBookLists() {
  const { sessionId, sessionsLoading, sessionsError } = useAcademicSession();
  const [className, setClassName] = useState('');
  const data = useAcademicData(sessionId && sessionId !== 'legacy' ? sessionId : '', getPublishedSyllabuses);
  const plans = data.data?.syllabuses || [];
  const syllabus = plans.find((row) => row.className === className) || plans[0];

  return (
    <div className="space-y-4 sm:space-y-6 pb-8">
      <PageHeader
        title="Prescribed Book Lists"
        subtitle="Browse, print, and verify live library stock for published class reading lists"
        breadcrumbs={[{ label: 'Library', to: ROUTES.LIBRARY }, { label: 'Prescribed Book Lists' }]}
        actions={
          <Link to={ROUTES.LIBRARY}>
            <Button variant="secondary" size="sm" icon={ArrowLeft}>
              Back to Library
            </Button>
          </Link>
        }
      />

      {(sessionsLoading || sessionsError || data.loading || data.error) && (
        <AcademicLoad state={sessionsError ? { error: sessionsError } : data} />
      )}

      {syllabus && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm max-w-sm">
            <SelectInput
              label="Filter by Class"
              value={syllabus.className}
              onValueChange={setClassName}
              options={plans.map((row) => ({ value: row.className, label: formatClassLabel(row.className) || row.className }))}
              showPlaceholder={false}
            />
          </div>

          <BookList
            subjects={syllabus.subjects}
            context={`${formatClassLabel(syllabus.className) || syllabus.className} · ${syllabus.academicYear}`}
            showAvailability
          />
        </div>
      )}

      {!sessionsLoading && !sessionsError && !data.loading && !data.error && !syllabus && (
        <AcademicState
          icon={BookOpen}
          title="No published book lists for this session"
          description="Class book lists will appear here once published from Class Syllabus."
        />
      )}
    </div>
  );
}
