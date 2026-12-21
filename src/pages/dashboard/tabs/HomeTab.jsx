import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  BookOpen,
  CalendarDays,
  CreditCard,
  GraduationCap,
  School,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import useDashboardOverview from '../../../hooks/useDashboardOverview.js';
import { ROUTES } from '../../../routes/routes.js';
import { formatCurrency } from '../../../utils';
import {
  OverviewChart,
  OverviewDates,
  OverviewMetric,
  OverviewPanel,
  OverviewStatus,
  dashboardNumber,
  dashboardPercent,
  dateLabel,
  monthLabel,
} from '../components/DashboardOverview.jsx';
import { attendanceSeries } from '../components/InsightCharts.jsx';
import BirthdaysWidget from '../components/BirthdaysWidget.jsx';

const compactCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export default function HomeTab() {
  const { data, error, loading, reload } = useDashboardOverview('/dashboard/campus-overview');

  if (loading || error) {
    return (
      <div className="dashboard-overview">
        <OverviewStatus
          error={error}
          loading={loading}
          onRetry={reload}
          label="Loading campus overview…"
        />
      </div>
    );
  }

  const {
    date,
    students = 0,
    teachers = 0,
    classes = 0,
    feesCollected = 0,
    feeTrend = [],
    admissionTrend = [],
    attendance = [],
    exams = [],
    notices = [],
    library,
  } = data;

  const currentMonth = date ? monthLabel(date.slice(0, 7)) : '';
  const hasAttendance = attendance.some((day) => day.total > 0);
  const hasFeeTrend = feeTrend.some((month) => (month.amount || 0) > 0);
  const hasAdmissions = admissionTrend.some((month) => (month.count || 0) > 0);
  const latestAdmissions = admissionTrend.at(-1)?.count;

  const metrics = [
    {
      label: 'Total students',
      value: dashboardNumber(students),
      detail:
        latestAdmissions != null && currentMonth
          ? `${dashboardNumber(latestAdmissions)} admitted in ${currentMonth}`
          : 'Enrolled student records',
      icon: Users,
    },
    {
      label: 'Teachers',
      value: dashboardNumber(teachers),
      detail: 'Active faculty members',
      icon: GraduationCap,
      tone: 'neutral',
    },
    {
      label: 'Classes',
      value: dashboardNumber(classes),
      detail: 'Active classrooms',
      icon: School,
      tone: 'neutral',
    },
    {
      label: currentMonth ? `Fees collected (${currentMonth})` : 'Fees collected',
      value: formatCurrency(feesCollected),
      detail: 'Recorded fee payments',
      icon: CreditCard,
      tone: 'success',
    },
  ];

  return (
    <div className="dashboard-overview">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Campus overview</h2>
          <p className="overview-muted mt-1 text-sm">{dateLabel(date, true)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to={ROUTES.STUDENTS.LIST} className="overview-link">
            Students
          </Link>
          <Link to={ROUTES.ATTENDANCE} className="overview-link">
            Attendance
          </Link>
          <Link to={ROUTES.FEES.LIST} className="overview-link">
            Fees
          </Link>
        </div>
      </header>

      <section
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 sm:gap-3"
        aria-label="Campus overview totals"
      >
        {metrics.map(({ label, ...props }) => (
          <OverviewMetric key={label} label={label} {...props} />
        ))}
      </section>

      <div className="grid gap-3 md:grid-cols-2 sm:gap-4">
        <OverviewPanel
          title="Attendance marks by day"
          description="Last seven calendar days"
          icon={Activity}
          link={{ label: 'Open attendance', to: ROUTES.ATTENDANCE }}
        >
          <OverviewChart
            data={hasAttendance ? attendance : []}
            xKey="date"
            xLabel={dateLabel}
            series={attendanceSeries}
            stacked
            empty="No attendance marks were recorded in the last seven days."
          />
        </OverviewPanel>

        <OverviewPanel
          title="Monthly fee collection"
          description="Recorded transactions in the last six months"
          icon={CreditCard}
          link={{ label: 'View fees', to: ROUTES.FEES.LIST }}
        >
          <OverviewChart
            data={hasFeeTrend ? feeTrend : []}
            xKey="month"
            xLabel={monthLabel}
            type="area"
            axisLabel={(amount) => compactCurrency.format(amount)}
            valueLabel={formatCurrency}
            series={[{ key: 'amount', label: 'Collected', color: 'var(--insight-success)' }]}
            empty="No fee payments were recorded in the last six months."
          />
        </OverviewPanel>

        <OverviewPanel
          title="Admissions by month"
          description="Total admissions in the last six months"
          icon={UserPlus}
          link={{ label: 'Student directory', to: ROUTES.STUDENTS.LIST }}
        >
          <OverviewChart
            data={hasAdmissions ? admissionTrend : []}
            xKey="month"
            xLabel={monthLabel}
            series={[{ key: 'count', label: 'Admissions', color: 'var(--insight-primary)' }]}
            empty="No admissions were recorded in the last six months."
          />
        </OverviewPanel>

        <OverviewPanel
          title="Daily attendance rate"
          description="Last seven calendar days. Approved leave is excluded."
          icon={TrendingUp}
        >
          <OverviewChart
            data={attendance}
            xKey="date"
            xLabel={dateLabel}
            type="line"
            domain={[0, 100]}
            valueLabel={dashboardPercent}
            series={[{ key: 'rate', label: 'Attendance', color: 'var(--insight-success)' }]}
            empty="No eligible attendance records in the last seven days."
          />
        </OverviewPanel>
      </div>

      <div className={`grid gap-3 sm:gap-4 ${library ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <OverviewPanel
          title="Upcoming exams"
          icon={CalendarDays}
          link={{ label: 'Exam schedule', to: ROUTES.EXAMS.LIST }}
        >
          <OverviewDates
            items={exams.map((item) => ({ ...item, detail: item.term }))}
            empty="No upcoming exams scheduled."
          />
        </OverviewPanel>

        <OverviewPanel
          title="Recent notices"
          icon={Bell}
          link={{ label: 'Notice board', to: ROUTES.NOTICES }}
        >
          <OverviewDates
            items={notices.map((item) => ({ ...item, detail: item.type }))}
            empty="No recent notices published."
          />
        </OverviewPanel>

        {library && (
          <OverviewPanel
            title="Library circulation"
            description="Catalog titles and active book loans"
            icon={BookOpen}
            link={{ label: 'Open library', to: ROUTES.LIBRARY }}
          >
            <dl className="overview-list text-sm">
              <div className="flex items-center justify-between py-2.5">
                <dt className="overview-muted">Catalog titles</dt>
                <dd className="font-semibold tabular-nums">{dashboardNumber(library.totalTitles)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="overview-muted">Available copies</dt>
                <dd className="font-semibold tabular-nums">{dashboardNumber(library.availableCopies)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="overview-muted">Active loans</dt>
                <dd className="font-semibold tabular-nums">{dashboardNumber(library.activeLoans)}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="overview-muted">Overdue loans</dt>
                <dd className="font-semibold tabular-nums text-rose-700 dark:text-rose-300">
                  {dashboardNumber(library.overdueCount)}
                </dd>
              </div>
            </dl>
          </OverviewPanel>
        )}
      </div>

      <BirthdaysWidget title="Campus Birthdays" />
    </div>
  );
}
