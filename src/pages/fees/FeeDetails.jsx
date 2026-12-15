import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft, UserCheck } from 'lucide-react';
import { useAcademicSession } from '../../context/AcademicSessionContext.jsx';
import { normalizeRole } from '../../config/access.jsx';
import { ROUTES } from '../../routes/routes.js';
import Button from '../../components/ui/Button.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StudentFeeLedgerPanel from './components/StudentFeeLedgerPanel.jsx';
import StudentFeesView from './components/StudentFeesView.jsx';

export default function FeeDetails() {
  const { id } = useParams();
  const { activeSession, isReadOnly } = useAcademicSession() || {};
  const userRole = useSelector((state) => state.auth?.user?.role || '');
  const isPortalRole = ['student', 'parent'].includes(normalizeRole(userRole));
  const [ledgerMeta, setLedgerMeta] = useState(null);

  if (isPortalRole) {
    return <StudentFeesView readOnly={Boolean(isReadOnly)} />;
  }

  const studentName = ledgerMeta?.student?.name || 'Student Fee Account';
  const studentMeta = ledgerMeta?.student
    ? `${ledgerMeta.student.className || ''}${ledgerMeta.student.sectionName ? ` (${ledgerMeta.student.sectionName})` : ''} · Adm #${ledgerMeta.student.admissionNumber || '—'}`
    : 'Itemized invoices, Payment Configuration sync, Cashfree online checkout & receipts';

  return (
    <div className="space-y-4">
      <PageHeader
        title={studentName}
        subtitle={studentMeta}
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.DASHBOARD },
          { label: 'Fees & Finance', to: ROUTES.FEES.LIST },
          { label: studentName },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {ledgerMeta?.student?._id && (
              <Link to={ROUTES.STUDENTS.detail(ledgerMeta.student._id)}>
                <Button variant="secondary" size="sm" icon={UserCheck}>
                  Student Profile
                </Button>
              </Link>
            )}
            <Link to={ROUTES.FEES.LIST}>
              <Button variant="outline" size="sm" icon={ArrowLeft}>
                Back to Finance Hub
              </Button>
            </Link>
          </div>
        }
      />

      <StudentFeeLedgerPanel
        studentId={id}
        readOnly={Boolean(isReadOnly)}
        sessionId={activeSession?._id || ''}
        onLedgerUpdated={setLedgerMeta}
      />
    </div>
  );
}
