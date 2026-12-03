import { Bus } from 'lucide-react';
import { StudentTransportAssignments } from '../../transport/components/StudentTransport.jsx';
import { bg, border, text } from '@/theme/color';

export default function AiStudentTransportCard({ student, transport }) {
  return (
    <section className={'space-y-3 rounded-2xl border p-4 ' + border.default + ' ' + bg.card}>
      <h3 className={'flex items-center gap-2 text-sm font-semibold ' + text.heading}>
        <Bus size={16} aria-hidden="true" />
        {student?.name ? student.name + ' · Transport' : 'School transport'}
      </h3>
      <StudentTransportAssignments data={transport} />
    </section>
  );
}
