import { HostelPlacement } from '../../hostel/components/HostelPlacement.jsx';

export default function AiStudentHostelCard({ student, hostel }) {
  return <HostelPlacement allocation={hostel.allocation} subtitle={student?.name} />;
}
