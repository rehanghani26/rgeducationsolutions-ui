import api from '../../services/api.js';

export const reportPageSize = 25;

export function getCurrentPayPeriod() {
  const today = new Date();
  return today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
}

async function readReportPage(report, { page, sessionId, filters, signal }) {
  const { period, ...params } = filters;
  params.report = 'true';
  if (period) {
    const date = new Date(period + '-01T00:00:00');
    params.month = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    params.year = date.getFullYear();
  }
  if (sessionId) params.sessionId = sessionId;
  if (report.isPaged) {
    params.page = page;
    params.limit = 100;
  }

  const { data } = await api.get(report.url, { params, signal, localErrorUi: true });
  if (data?.success === false) throw new Error(data.message);
  const payload = Array.isArray(data?.data) ? data : data?.data ?? data;
  if (report.datasets) return { workspace: payload };
  const rows = payload?.[report.key];
  if (!Array.isArray(rows)) throw new Error('The report returned an unexpected response.');
  return { rows, pagination: payload.pagination };
}

export async function readReport(report, options) {
  const initial = await readReportPage(report, { ...options, page: 1 });
  if (!report.isPaged) return initial;
  const pages = initial.pagination?.pages ?? 1;
  let rows = initial.rows;
  for (let page = 2; page <= pages; page += 4) {
    const pageNumbers = Array.from({ length: Math.min(4, pages - page + 1) }, (_, index) => page + index);
    const results = await Promise.all(pageNumbers.map((number) => readReportPage(report, { ...options, page: number })));
    rows = rows.concat(...results.map((result) => result.rows));
  }
  return { rows };
}
