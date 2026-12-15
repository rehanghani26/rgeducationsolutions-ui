export const BILLING_CYCLE_OPTIONS = [
  { value: 'Monthly', label: 'Monthly (12 Cycles)' },
  { value: 'Bi-Monthly', label: 'Bi-Monthly (6 Cycles)' },
  { value: 'Quarterly', label: 'Quarterly (4 Cycles)' },
  { value: 'Bi-Annual', label: 'Bi-Annual (2 Semesters)' },
  { value: 'Annual', label: 'Annual (1 Cycle)' },
];

export const CLASS_FREQUENCY_OPTIONS = [
  { value: 'one_time', label: 'One-Time' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'bi_monthly', label: 'Bi-Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half-Yearly' },
  { value: 'annual', label: 'Annual' },
  { value: 'custom', label: 'Custom Dates' },
];

export const HEAD_FREQUENCY_OPTIONS = [
  { value: 'one_time', label: 'One-Time' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'bi_monthly', label: 'Bi-Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half-Yearly' },
  { value: 'annual', label: 'Annual' },
  { value: 'on_demand', label: 'On-Demand / Ad-Hoc' },
];

export const ADMISSION_SCOPE_OPTIONS = [
  { value: 'all', label: 'All Students' },
  { value: 'new_only', label: 'New Admissions Only' },
  { value: 'existing_only', label: 'Promoted / Existing Only' },
];

export const SCHOLAR_SCOPE_OPTIONS = [
  { value: 'all', label: 'All (Day + Hostel)' },
  { value: 'day_scholar_only', label: 'Day Scholars Only' },
  { value: 'hosteller_only', label: 'Hostellers Only' },
];

export const PRORATION_OPTIONS = [
  { value: 'half_month_cutoff', label: 'Half-Month Cutoff (1st–15th Full, 16th+ Half)' },
  { value: 'exact_days', label: 'Exact Daily Pro-Rata' },
  { value: 'full_month', label: 'Full Month Always' },
];

export const TRANSFER_POLICY_OPTIONS = [
  { value: 'immediate_prorate', label: 'Immediate Pro-Rata Adjustment' },
  { value: 'next_cycle', label: 'Apply From Next Billing Cycle' },
];

export const VEHICLE_TYPE_OPTIONS = [
  'AC Bus',
  'Non-AC Bus',
  'Mini-Bus',
  'AC Van',
  'Non-AC Van',
  'Cab / Auto',
  'Other',
];

export const VEHICLE_ADJUSTMENT_OPTIONS = [
  { value: 'none', label: 'No Adjustment (Base Fare)' },
  { value: 'fixed_addon', label: 'Fixed Monthly Add-On (+/-)' },
  { value: 'percent_surcharge', label: 'Percentage Adjustment (+/- %)' },
  { value: 'flat_override', label: 'Flat Vehicle Rate (Replaces Base)' },
];

export const LATE_FEE_POLICY_OPTIONS = [
  { value: 'None', label: 'No Late Fine' },
  { value: 'Flat Fee', label: 'Flat Fine (One-Time)' },
  { value: 'Percentage', label: 'Percentage of Unpaid Principal (%)' },
  { value: 'Per Day', label: 'Per-Day Accrual (with Cap)' },
  { value: 'Slab Based', label: 'Day Slabs (Tiered)' },
];

export const FEE_CATEGORY_OPTIONS = [
  { value: 'academic', label: 'Academic & Tuition' },
  { value: 'admission', label: 'Admission & Registration' },
  { value: 'exam', label: 'Exams & Assessments' },
  { value: 'lab_activity', label: 'Labs, Sports & Activities' },
  { value: 'transport', label: 'Transport' },
  { value: 'hostel', label: 'Hostel & Boarding' },
  { value: 'library', label: 'Library Fines' },
  { value: 'inventory', label: 'Inventory, Uniforms & Books' },
  { value: 'certificate', label: 'Certificates & ID Cards' },
  { value: 'deposit', label: 'Refundable Deposits' },
  { value: 'fine', label: 'Fines & Penalties' },
  { value: 'custom', label: 'Custom / Miscellaneous' },
];

export const ACCOUNTING_TYPE_OPTIONS = [
  { value: 'revenue', label: 'Revenue Income' },
  { value: 'liability_deposit', label: 'Refundable Security Deposit (Liability)' },
  { value: 'fine', label: 'Penalty / Fine' },
  { value: 'pass_through', label: 'Pass-Through Charge (Exam Board / Tour)' },
];

export const ASSIGNMENT_MODE_OPTIONS = [
  { value: 'class_structure', label: 'Class Fee Structure' },
  { value: 'facility_linked', label: 'Facility Linked (Hostel / Transport / Library / Store)' },
  { value: 'manual', label: 'Manual Ad-Hoc Assignment' },
  { value: 'rule_based', label: 'Rule-Based Bulk Targeting' },
  { value: 'opt_in', label: 'Optional / Parent-Student Opt-In Catalog' },
];

export const MONTH_PILLS = [
  { value: 4, label: 'Apr' },
  { value: 5, label: 'May' },
  { value: 6, label: 'Jun' },
  { value: 7, label: 'Jul' },
  { value: 8, label: 'Aug' },
  { value: 9, label: 'Sep' },
  { value: 10, label: 'Oct' },
  { value: 11, label: 'Nov' },
  { value: 12, label: 'Dec' },
  { value: 1, label: 'Jan' },
  { value: 2, label: 'Feb' },
  { value: 3, label: 'Mar' },
];

export const ALLOCATION_BUCKET_LABELS = {
  arrears: 'Previous Session Arrears',
  fine: 'Late & Penalty Fines',
  school: 'School & Tuition Fees',
  hostel: 'Hostel & Mess Fees',
  transport: 'Transport Fees',
  other: 'Other & Custom Fees',
};

export function formatMoney(amount, symbol = '₹') {
  const num = Number(amount || 0);
  const formatted = Number.isFinite(num)
    ? num.toLocaleString('en-IN', { maximumFractionDigits: 2 })
    : '0';
  return `${symbol}${formatted}`;
}

export function calculateAnnualizedItems(items = []) {
  const factor = {
    one_time: 1,
    annual: 1,
    half_yearly: 2,
    quarterly: 4,
    bi_monthly: 6,
  };
  return items.reduce((sum, item) => {
    const amt = Number(item.amount || 0);
    if (item.frequency === 'monthly') {
      const count = item.applicableMonths?.length ? item.applicableMonths.length : 12;
      return sum + amt * count;
    }
    if (item.frequency === 'custom') {
      const count = item.customDueDates?.length ? item.customDueDates.length : 1;
      return sum + amt * count;
    }
    return sum + amt * (factor[item.frequency] || 1);
  }, 0);
}

export function optionLabel(options = [], value, fallback = '') {
  const found = options.find((o) => o.value === value);
  return found ? found.label : fallback || value || '—';
}

export function ordinalDay(day) {
  const n = Number(day || 10);
  if (!Number.isFinite(n) || n <= 0) return '10th';
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function formatMonthsList(months = [], emptyText = 'All 12 months') {
  if (!Array.isArray(months) || !months.length) return emptyText;
  const labelByVal = new Map(MONTH_PILLS.map((m) => [m.value, m.label]));
  return months.map((m) => labelByVal.get(m) || String(m)).join(', ');
}

export function isTransportConfigured(config) {
  if (!config) return false;
  return Boolean(
    config._id ||
      config.id ||
      config.updatedAt ||
      config.zones?.length ||
      config.distanceSlabs?.length ||
      config.vehicleOverrides?.length ||
      config.routeConfigs?.length ||
      config.vehicleTypeRules?.some((r) => r.adjustmentMode && r.adjustmentMode !== 'none') ||
      Number(config.defaultRouteFare || 0) > 0
  );
}
