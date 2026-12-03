import { useState, useEffect } from "react";
import { format } from "date-fns";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchFilters from "../../components/ui/SearchFilters.jsx";
import ActivityTimeline from "../../components/ui/ActivityTimeline.jsx";
import auditLogService from "../../services/auditLogService.js";
import { ListFeedSkeleton } from "../../components/ui/Loader.jsx";

const AuditLogList = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [module, setModule] = useState("");
  const [action, setAction] = useState("");
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [isLoading, setLoading] = useState(false);

  // Direct useEffect API Fetch
  useEffect(() => {
    setLoading(true);
    auditLogService.getAll({ page, limit: 30, search, module, action })
      .then((res) => {
        if (res.data?.data) {
          setLogs(res.data.data);
          if (res.data.pagination) setPagination(res.data.pagination);
        } else {
          setLogs([]);
        }
      })
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [page, search, module, action]);

  const columns = [
    {
      key: "timestamp",
      label: "Time",
      render: (row) =>
        row.timestamp
          ? format(new Date(row.timestamp), "MMM d, yyyy h:mm a")
          : "—",
    },
    {
      key: "userId",
      label: "User",
      render: (row) => row.userId?.name || row.userId?.email || "System",
    },
    {
      key: "action",
      label: "Action",
      render: (row) => (
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
          {row.action}
        </span>
      ),
    },
    { key: "module", label: "Module" },
    {
      key: "details",
      label: "Details",
      render: (row) => (
        <span className="text-slate-500 truncate max-w-xs block">
          {row.details || "—"}
        </span>
      ),
    },
    { key: "ipAddress", label: "IP" },
  ];

  const handleSearchChange = (v) => {
    setSearch(v);
    setPage(1);
  };

  const handleSearchChange2 = () => {
    setSearch("");
    setModule("");
    setAction("");
    setPage(1);
  };

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title="Audit Logs"
        subtitle="System-wide activity, login history, and admin actions."
        breadcrumbs={[{ label: "Audit Logs" }]}
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm">
        <SearchFilters
          search={search}
          onSearchChange={handleSearchChange}
          placeholder="Search activity details..."
          filters={[
            {
              key: "module",
              value: module,
              onChange: (v) => {
                setModule(v);
                setPage(1);
              },
              options: [
                { value: "", label: "All Modules" },
                { value: "students", label: "Students" },
                { value: "teachers", label: "Teachers" },
                { value: "exams", label: "Exams" },
                { value: "attendance", label: "Attendance" },
                { value: "finance", label: "Finance" },
                { value: "inventory", label: "Inventory" },
              ],
            },
            {
              key: "action",
              value: action,
              onChange: (v) => {
                setAction(v);
                setPage(1);
              },
              options: [
                { value: "", label: "All Actions" },
                { value: "CREATE", label: "Create" },
                { value: "UPDATE", label: "Update" },
                { value: "DELETE", label: "Delete" },
                { value: "LOGIN", label: "Login" },
                { value: "BULK", label: "Bulk" },
              ],
            },
          ]}
          onClear={handleSearchChange2}
        />

        <DataTable
          columns={columns}
          data={logs}
          loading={isLoading}
          skeletonRows={8}
          pagination={pagination}
          onPageChange={setPage}
        />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-sm">
        <h3 className="text-sm sm:text-base font-bold mb-3 sm:mb-4">Recent Activity Timeline</h3>
        {isLoading && !logs.length ? (
          <ListFeedSkeleton rows={5} compact label="Loading activity timeline…" />
        ) : (
          <ActivityTimeline logs={logs.slice(0, 15)} />
        )}
      </div>
    </div>
  );
};

export default AuditLogList;
