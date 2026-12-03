import { column, reportId } from '../reportColumns.js';

export const field = (key) => typeof key === 'function' ? key : (row) => row[key];
export const month = (key) => (row) => String(field(key)(row) ?? '').slice(0, 7);
export const equals = (key, value) => (row) => String(field(key)(row) ?? '').toLowerCase() === value.toLowerCase();
export const missing = (key) => (row) => !String(field(key)(row) ?? '').trim();
const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const formatNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const getNumber = (value) => value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;

export const count = (label, predicate = () => true) => ({ label, read: (row) => Number(predicate(row)), mode: 'sum' });
export const total = (label, key) => ({ label, read: field(key), mode: 'sum' });
export const average = (label, key) => ({ label, read: field(key), mode: 'average' });
export const rate = (label, key, denominator) => ({ label, read: field(key), denominator: field(denominator), mode: 'rate' });

export const register = (title, options = {}) => ({
  id: slug(title), title, type: options.where ? 'Filtered reports' : 'Registers', ...options,
});

export const breakdown = (title, groupLabel, group, metrics, options = {}) => ({
  id: slug(title), title, type: 'Breakdowns', groupLabel, group: field(group), metrics, ...options,
});

function calculate(metrics, rows) {
  const accumulators = metrics.map(() => ({ sum: 0, count: 0, denominator: 0 }));
  for (const row of rows) {
    metrics.forEach(({ read, denominator }, index) => {
      const value = getNumber(read(row));
      if (value == null) return;
      const accumulator = accumulators[index];
      accumulator.sum += value;
      accumulator.count += 1;
      accumulator.denominator += getNumber(denominator?.(row)) ?? 0;
    });
  }
  return accumulators.map(({ sum, count: n, denominator }, index) => {
    const { mode } = metrics[index];
    if (mode === 'rate') return denominator ? formatNumber.format(100 * sum / denominator) + '%' : '—';
    if (!n) return '—';
    return formatNumber.format(mode === 'average' ? sum / n : sum);
  });
}

function groupRows(rows, reportCase) {
  const groups = new Map();
  for (const row of rows) {
    const values = reportCase.group(row);
    const keys = new Set((Array.isArray(values) ? values : [values])
      .map((value) => String(value ?? '').trim() || 'Unspecified'));
    if (!keys.size) keys.add('Unspecified');
    for (const key of keys) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
  }
  const output = [...groups]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([key, group]) => ({ key, metrics: calculate(reportCase.metrics, group) }));
  return {
    rows: output,
    columns: [column(reportCase.groupLabel, 'key'), ...reportCase.metrics.map(({ label }, index) =>
      column(label, (row) => row.metrics[index]))],
  };
}

export function buildReport(report, reportCase, response, search) {
  const dataset = report.datasets?.find(({ id }) => id === reportCase.dataset) || report.datasets?.[0];
  const source = dataset
    ? dataset.getRows ? dataset.getRows(response.workspace) : response.workspace[dataset.key]
    : response.rows;
  if (!Array.isArray(source)) throw new Error('The report returned an unexpected response.');

  const prepared = reportCase.expand ? source.flatMap(reportCase.expand) : source;
  const columns = reportCase.columns || dataset?.columns || report.columns;
  const term = search?.trim().toLowerCase();
  const rows = prepared.filter((row) =>
    (!reportCase.where || reportCase.where(row)) &&
    (!term || String(reportCase.group?.(row) ?? '').toLowerCase().includes(term) ||
      columns.some(({ read }) => String(read(row) ?? '').toLowerCase().includes(term))));
  const metrics = reportCase.metrics || [count('Matching rows')];
  const values = calculate(metrics, rows);

  return {
    ...(reportCase.group ? groupRows(rows, reportCase) : { rows, columns, recordLink: reportCase.expand ? null : report.recordLink }),
    sourceCount: rows.length,
    summary: [{ label: reportCase.group ? 'Source records' : 'Report rows', value: formatNumber.format(rows.length) },
      ...metrics.map(({ label }, index) => ({ label, value: values[index] })).filter(({ label }) => label !== 'Matching rows')],
  };
}

export function expandChildren(key, parentFields) {
  return (parent) => (parent[key] || []).map((child, index) => ({
    ...parentFields(parent),
    ...child,
    _id: reportId(child) || reportId(parent) + '-' + index,
  }));
}
