import { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CheckCircle2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { CanButton } from '../../../config/access.jsx';
import { notifyApiError } from '../../../services/apiErrors.js';
import {
  getApplicantLeaveProfile,
  requestLeave,
  reviewLeave,
} from '../../../services/leaveService.js';
import { formatDateShort } from '../../../utils/formatters.js';
import ConfirmationBox from '../../../components/ui/ConfirmationBox.jsx';
import {
  CheckboxInput,
  Input,
  SelectInput,
  TextareaInput,
} from '../../../components/ui/FormControls.jsx';
import { ErrorMessage } from '../../../components/ui/ProcurementUI.jsx';
import Loader, { SpinnerLoader } from '../../../components/ui/Loader.jsx';
import Button from '../../../components/ui/Button.jsx';

const CATEGORIES = [
  'Casual Leave',
  'Medical Leave',
  'Emergency Leave',
  'Academic Duty / Olympiad',
  'Family / Personal Event',
  'Maternity / Paternity',
  'Other',
];

const BLANK_LEAVE = {
  category: CATEGORIES[0],
  startDate: '',
  endDate: '',
  reason: '',
  isHalfDay: false,
  halfDaySession: 'first-half',
};

const formatDateRange = (start, end) => {
  const s = formatDateShort(start);
  const e = formatDateShort(end);
  if (!end || s === e) return s;
  return `${s} – ${e}`;
};

export default function TeacherLeavePanel({ teacher, canReview }) {
  const id = teacher._id || teacher.id;
  const [data, setData] = useState({ loading: true, records: [], summary: null, active: null });
  const [reload, setReload] = useState(0);
  const [isApplying, setApplying] = useState(false);
  const [leave, setLeave] = useState(BLANK_LEAVE);
  const [review, setReview] = useState(null);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    let current = true;
    setData((prev) => ({ ...prev, loading: true, error: null }));
    getApplicantLeaveProfile(id)
      .then((response) => {
        if (!current) return;
        if (response.success === false) {
          throw new Error(response.message || 'Could not load leave records.');
        }
        const payload = response.data || response;
        setData({
          loading: false,
          records:
            payload.requests ||
            payload.records || [
              ...(payload.pendingRequests || []),
              ...(payload.history || []),
            ],
          summary: payload.summary || {
            totalApplications: 0,
            approvedDays: 0,
            pendingCount: 0,
            rejectedCount: 0,
          },
          active: payload.activeLeave || payload.activeLeaveNow || null,
        });
      })
      .catch((error) => {
        if (current) setData({ loading: false, records: [], error });
      });
    return () => {
      current = false;
    };
  }, [id, reload]);

  async function handleSubmitLeave(event) {
    event.preventDefault();
    if (isSaving) return;
    if (!leave.reason.trim()) {
      setSaveError('Enter a reason for the leave request.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const response = await requestLeave({
        ...leave,
        applicantId: id,
        endDate: leave.isHalfDay ? leave.startDate : leave.endDate,
      });
      if (!response.success) {
        throw new Error(response.message || 'Could not submit the request.');
      }
      setApplying(false);
      setLeave(BLANK_LEAVE);
      setReload((value) => value + 1);
    } catch (error) {
      setSaveError(error);
      notifyApiError(error);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveReview() {
    if (!review) return;
    try {
      const result = await reviewLeave(review.entry._id || review.entry.id, {
        status: review.status,
        reviewRemarks: review.remarks,
      });
      if (!result.success) {
        throw new Error(result.message || 'Could not review this request.');
      }
      setReview(null);
      setReload((value) => value + 1);
    } catch (error) {
      setReview((current) => ({ ...current, error }));
    }
  }

  const handleFieldChange = (key) => (event) =>
    setLeave((current) => ({ ...current, [key]: event.target.value }));

  const handleStartDateChange = (event) => {
    const startDate = event.target.value;
    setLeave((current) => ({
      ...current,
      startDate,
      endDate: current.endDate < startDate ? startDate : current.endDate,
    }));
  };

  const handleCancelApply = () => {
    setApplying(false);
    setSaveError(null);
  };

  const isApproval = review?.status === 'approved';
  const records = data.records || [];
  const summary = data.summary || {
    totalApplications: records.length,
    approvedDays: 0,
    pendingCount: 0,
    rejectedCount: 0,
  };

  return (
    <div className="space-y-5">
      {/* Active Leave Banner */}
      {data.active && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/15 via-indigo-500/10 to-amber-500/10 border border-purple-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold shadow-md shrink-0">
              <Calendar size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-300">
                Currently On Approved Leave
              </p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                {data.active.category} &bull;{' '}
                {formatDateRange(data.active.startDate, data.active.endDate)}
                {data.active.totalDays != null
                  ? ` (${data.active.totalDays} ${data.active.totalDays === 1 ? 'day' : 'days'})`
                  : ''}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-black bg-purple-600 text-white shadow-sm shrink-0">
            Active
          </span>
        </div>
      )}

      {/* Header Card */}
      <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
            <CalendarDays size={20} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              Leave History &amp; Applications
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Leave requests, approval workflow, and institutional attendance sync.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            disabled={data.loading}
            icon={data.loading ? <SpinnerLoader size="xs" /> : <RefreshCw size={13} />}
            onClick={() => setReload((value) => value + 1)}
          >
            Refresh
          </Button>
          {!isApplying && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setApplying(true)}
            >
              Apply for leave
            </Button>
          )}
        </div>
      </div>

      {/* Inline New Leave Request Form */}
      {isApplying && (
        <form
          onSubmit={handleSubmitLeave}
          className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-orange-200/80 dark:border-orange-900/40 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-700 pb-2.5">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
              New Leave Request
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <SelectInput
              label="Leave category"
              value={leave.category}
              showPlaceholder={false}
              options={CATEGORIES.map((value) => ({ value, label: value }))}
              onChange={handleFieldChange('category')}
            />
            <Input
              label="Start date"
              type="date"
              required
              value={leave.startDate}
              onChange={handleStartDateChange}
            />
            {leave.isHalfDay ? (
              <SelectInput
                label="Half day"
                value={leave.halfDaySession}
                showPlaceholder={false}
                options={[
                  { value: 'first-half', label: 'First half' },
                  { value: 'second-half', label: 'Second half' },
                ]}
                onChange={handleFieldChange('halfDaySession')}
              />
            ) : (
              <Input
                label="End date"
                type="date"
                required
                min={leave.startDate}
                value={leave.endDate}
                onChange={handleFieldChange('endDate')}
              />
            )}
          </div>

          <CheckboxInput
            label="Half-day leave"
            checked={leave.isHalfDay}
            onChange={(event) =>
              setLeave({ ...leave, isHalfDay: event.target.checked })
            }
          />

          <TextareaInput
            label="Reason"
            required
            rows={3}
            value={leave.reason}
            onChange={handleFieldChange('reason')}
          />

          <ErrorMessage error={saveError} />

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSaving}
              onClick={handleCancelApply}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={isSaving}
            >
              Submit leave request
            </Button>
          </div>
        </form>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">
            Total Applications
          </p>
          <p className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5 sm:mt-1 truncate">
            {data.loading && !records.length ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary.totalApplications ?? 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 truncate">
            Approved Days
          </p>
          <p className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5 sm:mt-1 truncate">
            {data.loading && !records.length ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary.approvedDays ?? 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 truncate">
            Pending Requests
          </p>
          <p className="text-lg sm:text-2xl font-black text-amber-700 dark:text-amber-400 mt-0.5 sm:mt-1 truncate">
            {data.loading && !records.length ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary.pendingCount ?? 0
            )}
          </p>
        </div>

        <div className="p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/40 text-center shadow-2xs">
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 truncate">
            Rejected Requests
          </p>
          <p className="text-lg sm:text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5 sm:mt-1 truncate">
            {data.loading && !records.length ? (
              <Loader variant="skeleton" className="h-6 w-10 mx-auto mt-1" accent />
            ) : (
              summary.rejectedCount ?? 0
            )}
          </p>
        </div>
      </div>

      {/* Leave Applications Table */}
      {data.loading ? (
        <div className="p-4 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Loader
            variant="table"
            rows={5}
            cols={5}
            showHeader={false}
            text="Loading teacher leave records..."
          />
        </div>
      ) : data.error ? (
        <ErrorMessage error={data.error} onRetry={() => setReload((value) => value + 1)} />
      ) : records.length === 0 ? (
        <div className="py-16 text-center text-xs text-slate-400 space-y-3 bg-white dark:bg-slate-800/40 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Calendar size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="font-bold text-slate-700 dark:text-slate-200 text-sm">
            No Leave Applications Recorded
          </p>
          <p className="max-w-xs mx-auto text-slate-500">
            This teacher does not have any pending or historical leave applications on file.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Ref Code</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Duration &amp; Dates</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Attendance Sync</th>
                  <th className="py-3 px-4">Reviewer Remarks</th>
                  {canReview && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {records.map((req) => (
                  <tr
                    key={req._id || req.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3 px-4 font-mono font-bold text-purple-600 dark:text-purple-400">
                      {req.leaveCode || req._id?.slice(-6) || '—'}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white">
                      {req.category}
                      {req.isHalfDay && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                          Half Day ({req.halfDaySession || '1st'})
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">
                        {formatDateRange(req.startDate, req.endDate)}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400">
                        {req.totalDays} working {req.totalDays === 1 ? 'day' : 'days'}
                      </p>
                    </td>
                    <td
                      className="py-3 px-4 max-w-[200px] truncate text-slate-600 dark:text-slate-300"
                      title={req.reason}
                    >
                      {req.reason || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                          req.status === 'approved'
                            ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                            : req.status === 'pending'
                              ? 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                              : req.status === 'rejected'
                                ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                                : 'bg-slate-500/10 text-slate-600 border-slate-500/20'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {req.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={13} />
                          <span>
                            {req.attendanceSync?.isSynced
                              ? 'Synced to Roster'
                              : 'Pending Sync'}
                          </span>
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                      {req.reviewRemarks ? (
                        <span>
                          <strong className="text-slate-700 dark:text-slate-300">
                            {req.reviewedBy?.name || 'Admin'}:
                          </strong>{' '}
                          {req.reviewRemarks}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    {canReview && (
                      <td className="py-3 px-4 text-right">
                        {req.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <CanButton id="APPROVE_LEAVE">
                              <button
                                type="button"
                                onClick={() =>
                                  setReview({ entry: req, status: 'approved', remarks: '' })
                                }
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold text-[11px] transition cursor-pointer"
                              >
                                Approve
                              </button>
                            </CanButton>
                            <CanButton id="REJECT_LEAVE">
                              <button
                                type="button"
                                onClick={() =>
                                  setReview({ entry: req, status: 'rejected', remarks: '' })
                                }
                                className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/30 font-bold text-[11px] transition cursor-pointer"
                              >
                                Reject
                              </button>
                            </CanButton>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {review && (
        <ConfirmationBox
          heading={isApproval ? 'Approve leave?' : 'Reject leave?'}
          confirmationMessage={`${review.entry.category} · ${formatDateRange(
            review.entry.startDate,
            review.entry.endDate
          )}`}
          leftButtonName="Cancel"
          rightButtonName={isApproval ? 'Approve' : 'Reject'}
          onLeftButtonClick={() => setReview(null)}
          onRightButtonClick={handleSaveReview}
        >
          <TextareaInput
            label="Review remarks"
            rows={3}
            value={review.remarks}
            onChange={(event) => setReview({ ...review, remarks: event.target.value })}
          />
          <ErrorMessage error={review.error} />
        </ConfirmationBox>
      )}
    </div>
  );
}
