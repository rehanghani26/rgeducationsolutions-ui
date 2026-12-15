import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CalendarCheck,
  Clock,
  IndianRupee,
  Filter,
  GraduationCap,
  RefreshCw,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { format } from 'date-fns';
import api from '../../../services/api.js';
import { getStudentAttendance } from '../../../services/attendanceService.js';
import { getTeacherClassHistory } from '../../../services/classService.js';
import { ROUTES } from '../../../routes/routes.js';
import { MONTH_OPTIONS as MONTH_NAMES, YEAR_OPTIONS } from '../../../constants';
import { formatCurrency, formatDateShort } from '../../../utils/formatters.js';
import { Input, SelectInput } from '../../../components/ui/FormControls.jsx';
import StatusBadge from '../../../components/ui/StatusBadge.jsx';
import Loader, { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import { ErrorMessage } from '../../../components/ui/ProcurementUI.jsx';

export function TeacherClassHistoryPanel({ teacherId }) {
  const [state, setState] = useState({ loading: true, records: [], error: null });

  useEffect(() => {
    const request = new AbortController();
    setState({ loading: true, records: [], error: null });
    getTeacherClassHistory(teacherId, request.signal)
      .then((response) => {
        if (!request.signal.aborted) {
          setState({
            loading: false,
            records: response.data?.history || response.history || [],
            error: null,
          });
        }
      })
      .catch((error) => {
        if (!request.signal.aborted) {
          setState({ loading: false, records: [], error });
        }
      });
    return () => request.abort();
  }, [teacherId]);

  return (
    <section className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4 shadow-sm">
      <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700">
        <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/25 flex items-center justify-center shrink-0">
          <GraduationCap size={18} />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            Class Teacher History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current and historical homeroom appointments across sessions
          </p>
        </div>
      </div>

      {state.loading ? (
        <Loader
          variant="table"
          rows={3}
          cols={4}
          showHeader={false}
          text="Loading class teacher history…"
        />
      ) : state.error ? (
        <ErrorMessage error={state.error} />
      ) : state.records.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400 space-y-2 bg-slate-50/60 dark:bg-slate-900/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
          <GraduationCap
            size={28}
            className="mx-auto text-slate-300 dark:text-slate-600"
          />
          <p className="font-semibold text-slate-600 dark:text-slate-300">
            No class teacher appointments recorded.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Classroom</th>
                  <th className="py-3 px-4">Academic Session</th>
                  <th className="py-3 px-4">Assigned</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {state.records.map((row, index) => {
                  const classroom = row.classRoomId;
                  const label =
                    classroom?.displayName ||
                    row.classRoomName ||
                    row.className ||
                    'Classroom';
                  return (
                    <tr
                      key={row._id || row.id || index}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {classroom?._id ? (
                          <Link
                            className="text-orange-600 dark:text-orange-400 hover:underline"
                            to={ROUTES.ACADEMICS.classDetail(classroom._id)}
                          >
                            {label}
                          </Link>
                        ) : (
                          label
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 font-medium">
                        {row.sessionId?.sessionName || row.sessionName || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {formatDateShort(row.assignedAt)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          status={row.isCurrent ? 'active' : 'completed'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export function TeacherAttendanceTab({ teacherId, department }) {
  const [attendanceData, setAttendanceData] = useState({
    summary: {
      totalDays: 0,
      presentCount: 0,
      absentCount: 0,
      lateCount: 0,
      halfDayCount: 0,
      leaveCount: 0,
      percentage: '0%',
    },
    logs: [],
  });
  const [isLoading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');
  const [specificDate, setSpecificDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString());
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchAttendance = useCallback(async () => {
    if (!teacherId) return;
    setLoading(true);
    try {
      const params = {};
      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }
      if (filterType === 'date' && specificDate) {
        params.date = specificDate;
      } else if (filterType === 'range') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      } else if (filterType === 'month_year') {
        if (year) params.year = year;
        if (month) params.month = month;
      }

      const res = await getStudentAttendance(teacherId, params);
      const summary = res?.summary || res?.data?.summary;
      setAttendanceData({
        summary: summary || {
          totalDays: 0,
          presentCount: 0,
          absentCount: 0,
          lateCount: 0,
          halfDayCount: 0,
          leaveCount: 0,
          percentage: '0%',
        },
        logs: res?.logs || res?.data?.logs || [],
      });
    } catch (error) {
      console.error('Error loading teacher attendance:', error);
    } finally {
      setLoading(false);
    }
  }, [teacherId, filterType, specificDate, startDate, endDate, year, month, statusFilter]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const handleResetFilters = () => {
    setFilterType('all');
    setSpecificDate('');
    setStartDate('');
    setEndDate('');
    setYear(new Date().getFullYear().toString());
    setMonth((new Date().getMonth() + 1).toString());
    setStatusFilter('all');
  };

  const { summary, logs } = attendanceData;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header & Filter Controls */}
      <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/25 flex items-center justify-center shrink-0">
              <CalendarCheck size={18} />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Faculty Attendance Register
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily attendance logs and compliance rate across sessions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchAttendance}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              {isLoading ? <SpinnerLoader size="xs" /> : <RefreshCw size={13} />}
              <span>Refresh</span>
            </button>
            {(filterType !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/40 text-xs font-bold hover:bg-orange-100 transition cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5 sm:space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 inline-flex items-center gap-1">
              <Filter size={11} /> Filter Mode:
            </span>
            {[
              { id: 'all', label: 'All Sessions' },
              { id: 'date', label: 'Specific Date' },
              { id: 'range', label: 'Date Range' },
              { id: 'month_year', label: 'Month & Year' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setFilterType(mode.id)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-xs font-bold transition cursor-pointer ${
                  filterType === mode.id
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm shadow-orange-500/25'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            {filterType === 'date' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                  Select Date
                </label>
                <Input
                  type="date"
                  value={specificDate}
                  onChange={(e) => setSpecificDate(e.target.value)}
                />
              </div>
            )}

            {filterType === 'range' && (
              <>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Start Date
                  </label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    End Date
                  </label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {filterType === 'month_year' && (
              <>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Month
                  </label>
                  <SelectInput
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    showPlaceholder={false}
                    options={[
                      { value: '', label: 'All Months' },
                      ...MONTH_NAMES.map((m) => ({
                        value: String(m.value),
                        label: m.label,
                      })),
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                    Year
                  </label>
                  <SelectInput
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    showPlaceholder={false}
                    options={YEAR_OPTIONS.map((y) => ({
                      value: String(y),
                      label: String(y),
                    }))}
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Attendance Status
              </label>
              <SelectInput
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                showPlaceholder={false}
                options={[
                  { value: 'all', label: 'All Statuses' },
                  { value: 'present', label: 'Present Only' },
                  { value: 'absent', label: 'Absent Only' },
                  { value: 'late', label: 'Late Only' },
                  { value: 'half day', label: 'Half Day Only' },
                ]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300 truncate">
            Attendance Rate
          </p>
          <p className="text-lg sm:text-2xl font-black text-orange-600 dark:text-orange-400 mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-12 mx-auto mt-1" accent />
            ) : (
              summary?.percentage || '0%'
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Total Sessions
          </p>
          <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary?.totalDays || 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 truncate">
            Present Days
          </p>
          <p className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary?.presentCount || 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 truncate">
            Absent Days
          </p>
          <p className="text-lg sm:text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary?.absentCount || 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 truncate">
            Late / Half Day
          </p>
          <p className="text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-400 mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              (summary?.lateCount || 0) + (summary?.halfDayCount || 0)
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 truncate">
            Approved Leave
          </p>
          <p className="text-lg sm:text-2xl font-black text-purple-700 dark:text-purple-400 mt-0.5 sm:mt-1 truncate">
            {isLoading && !logs.length && !summary?.totalDays ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary?.leaveCount || 0
            )}
          </p>
        </div>
      </div>

      {/* Attendance Table */}
      {isLoading ? (
        <div className="p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Loader
            variant="table"
            rows={6}
            cols={5}
            showHeader={false}
            text="Loading faculty attendance…"
          />
        </div>
      ) : logs.length === 0 ? (
        <div className="py-16 text-center text-xs text-slate-400 space-y-3 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <CalendarCheck
            size={36}
            className="mx-auto text-slate-300 dark:text-slate-600"
          />
          <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
            No Attendance Records Found
          </p>
          <p className="max-w-xs mx-auto text-slate-500">
            No attendance logs match your selected filter criteria.
          </p>
          {(filterType !== 'all' || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400 font-bold text-xs hover:bg-orange-100 transition cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-400">
              Showing {logs.length} session{logs.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Session Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Recorded / Taken At</th>
                  <th className="py-3 px-4">Department / Register</th>
                  <th className="py-3 px-4">Remarks / Notes</th>
                  <th className="py-3 px-4">Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {logs.map((log, idx) => (
                  <tr
                    key={log.id || idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                        <Calendar size={13} className="text-orange-500" />
                        <span>
                          {log.date ? format(new Date(log.date), 'dd MMM yyyy') : '—'}
                        </span>
                        <span className="text-[11px] font-normal text-slate-400">
                          ({log.dayName || 'Working Day'})
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded text-[10px] font-extrabold uppercase ${
                          log.status === 'Present'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                            : log.status === 'Absent'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
                              : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <Clock size={12} className="text-slate-400" />
                        <span>
                          {log.attendanceTakenDate
                            ? format(
                                new Date(log.attendanceTakenDate),
                                'dd MMM yyyy, hh:mm a'
                              )
                            : '—'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                      {log.classSection || department || 'Teaching Staff'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400 italic">
                      {log.remarks && log.remarks !== '—' ? log.remarks : 'No notes'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 font-medium">
                      {log.markedBy || 'Administration'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function TeacherPayrollTab({ teacher, teacherId, canViewPayroll }) {
  const payrollTargetId = teacher.user || teacherId;
  const [payrollData, setPayrollData] = useState(null);
  const [isLoading, setLoading] = useState(Boolean(canViewPayroll));

  useEffect(() => {
    if (!canViewPayroll || !payrollTargetId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api
      .get(`/payroll/staff/${payrollTargetId}/details`)
      .then((res) => {
        if (active && res.data?.success) {
          setPayrollData(res.data.data || res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [canViewPayroll, payrollTargetId]);

  const structure = payrollData?.salaryStructure;
  const metrics = payrollData?.lifetimeMetrics;
  const recentMonths = (payrollData?.monthWiseLedger || []).slice(0, 6);
  const grossMonthly =
    (Number(structure?.basicPay) || 0) +
    (Number(structure?.hra) || 0) +
    (Number(structure?.da) || 0) +
    (Number(structure?.specialAllowance) || 0);
  const netMonthlyPay = structure?.netPay ?? (grossMonthly > 0 ? grossMonthly : null);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Card */}
      <div className="p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-50/70 via-slate-50 to-orange-50/30 dark:from-slate-800/80 dark:via-slate-900 dark:to-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20 shrink-0">
            <Wallet size={20} />
          </div>
          <div>
            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
              Payroll &amp; Compensation
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Base salary configuration, monthly structure, and disbursement ledger
            </p>
          </div>
        </div>

        {canViewPayroll && payrollTargetId && (
          <Link
            to={ROUTES.payrollDetail(payrollTargetId)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-orange-400 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-orange-600 dark:hover:text-orange-400 transition shadow-sm shrink-0"
          >
            <span>Open Full Payroll Profile</span>
            <ArrowUpRight size={14} />
          </Link>
        )}
      </div>

      {/* Core Compensation Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Monthly Base Salary
          </span>
          <p className="text-base sm:text-xl font-black text-slate-900 dark:text-white font-mono">
            {teacher.salary != null ? formatCurrency(teacher.salary) : '—'}
          </p>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Employment Type
          </span>
          <p className="text-sm sm:text-base font-extrabold text-slate-800 dark:text-slate-100 truncate">
            {teacher.employmentType || '—'}
          </p>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
            Structured Net Pay
          </span>
          <p className="text-base sm:text-xl font-black text-emerald-700 dark:text-emerald-400 font-mono">
            {isLoading ? (
              <Loader variant="skeleton" className="h-6 w-20 mt-0.5" accent />
            ) : netMonthlyPay != null ? (
              formatCurrency(netMonthlyPay)
            ) : (
              '—'
            )}
          </p>
        </div>

        <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/80 dark:border-orange-800/40 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300 block">
            Total Disbursed
          </span>
          <p className="text-base sm:text-xl font-black text-orange-600 dark:text-orange-400 font-mono">
            {isLoading ? (
              <Loader variant="skeleton" className="h-6 w-20 mt-0.5" accent />
            ) : metrics?.totalLifetimePaid != null ? (
              formatCurrency(metrics.totalLifetimePaid)
            ) : (
              '—'
            )}
          </p>
        </div>
      </div>

      {/* Detailed Structure & Recent Ledger */}
      {isLoading ? (
        <div className="p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Loader
            variant="table"
            rows={4}
            cols={4}
            showHeader={false}
            text="Loading payroll breakdown…"
          />
        </div>
      ) : recentMonths.length > 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <IndianRupee size={14} className="text-orange-500" />
              Recent Monthly Disbursements
            </span>
          </div>
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Net Payable</th>
                  <th className="py-3 px-4">Paid Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {recentMonths.map((entry, idx) => {
                  const disb = entry.disbursement;
                  return (
                    <tr
                      key={entry.monthKey || entry._id || idx}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {entry.monthKey || `${entry.monthName || ''} ${entry.year || ''}`.trim() || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {formatCurrency(disb ? disb.netPay : entry.expectedNet ?? 0)}
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {disb?.disbursedAt ? formatDateShort(disb.disbursedAt) : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          status={entry.status || (entry.isPaid ? 'paid' : 'pending')}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-center space-y-2 text-xs text-slate-400">
          <Wallet size={30} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
            {canViewPayroll
              ? 'No Monthly Payroll Disbursements Recorded Yet'
              : 'Detailed Payroll Records Restricted'}
          </p>
          <p className="max-w-md mx-auto">
            {canViewPayroll
              ? 'Assign a salary structure or process monthly payouts from the Payroll module to view monthly slips here.'
              : 'Your role shows base employment salary only. Contact an administrator or accountant for full disbursement slips.'}
          </p>
        </div>
      )}
    </div>
  );
}
