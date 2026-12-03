import { useRoleAccess } from '../../config/access.jsx';
import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, CircleDollarSign, Package, Plus, ShoppingCart, Wallet } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { Skeleton } from '../../components/ui/Loader.jsx';
import { DataTable, Empty, ErrorMessage, Metric, Pagination, Pending, SearchField, Status } from '../../components/ui/ProcurementUI.jsx';
import { useDebouncedSearch, useProcurementResource } from '../../hooks/useProcurement.js';
import { getVendors } from '../../services/vendorService.js';
import { ROUTES } from '../../routes/routes.js';
import { formatCurrency } from '../../utils';
import { recordId, VENDOR_CATEGORIES, VENDOR_STATUS_OPTIONS } from '../../utils/procurement.js';
import VendorFormModal from './components/VendorFormModal.jsx';
import { SelectInput } from '../../components/ui/FormControls.jsx';

const columns = [
  { key: 'name', label: 'Vendor', full: true, render: (vendor) => <>
    <Link className="proc-link" to={ROUTES.VENDORS.detail(recordId(vendor))}>{vendor.name}</Link>
    <small>{[vendor.vendorCode, vendor.city].filter(Boolean).join(' · ')}</small>
  </> },
  { key: 'category', label: 'Category' },
  { key: 'contact', label: 'Contact', render: (vendor) => <>{vendor.contactPerson || '—'}<small>{vendor.phone || vendor.email}</small></> },
  { key: 'terms', label: 'Payment terms', render: (vendor) => vendor.paymentTerms || '—' },
  { key: 'balance', label: 'Balance due', render: (vendor) => {
    const formattedOutstandingBalance = formatCurrency(vendor.outstandingBalance);

    return ( <strong className={vendor.outstandingBalance > 0 ? 'proc-warn' : ''}>{formattedOutstandingBalance}</strong>);
  } },
  { key: 'status', label: 'Status', render: (vendor) => <Status value={vendor.status || 'active'} /> },
];

async function loadSummary() {
  return (await getVendors({ summary: true, limit: 1 })).data.summary;
}

export default function AllVendors() {
  const { can } = useRoleAccess();
  const canManageStock = can('ADD_VENDOR');
  const [keyword, setKeyword] = useState('');
  const search = useDebouncedSearch(keyword);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const loadList = useCallback(async () => (await getVendors({ search, category, status, page, limit: 15 })).data, [search, category, status, page]);
  const list = useProcurementResource(loadList);
  const stats = useProcurementResource(loadSummary);
  const summary = stats.data;

  function complete() {
    setDialog(null);
    setPage(1);
    list.refresh();
    stats.refresh();
  }

  const handleKeywordChange = (value) => { setKeyword(value); setPage(1); };

  const handleVendorCategoryChange = (event) => { setCategory(event.target.value); setPage(1); };

  const handleVendorStatusChange = (event) => { setStatus(event.target.value); setPage(1); };

  const formattedBilled = (summary) ? formatCurrency(summary.billed) : undefined;
  const formattedOutstanding = (summary) ? formatCurrency(summary.outstanding) : undefined;

  return <div className="proc-page">
    <PageHeader title="Vendors" subtitle="Manage suppliers, purchase receipts, and outstanding payments."
      actions={<>
        <Link to={ROUTES.INVENTORY.LIST} className="proc-btn"><Package size={15} /> Inventory</Link>
        {canManageStock && <>
          <Link className="proc-btn" to={ROUTES.INVENTORY.BUY}><ShoppingCart size={15} /> Buy items</Link>
          <button type="button" className="proc-btn proc-primary" onClick={() => setDialog('vendor')}><Plus size={16} /> Add vendor</button>
        </>}
      </>}
    />
    {stats.loading && !summary && (
      <div className="proc-metrics" role="status" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full" rounded="xl" accent={i === 0} />
        ))}
        <span className="sr-only">Loading vendor metrics…</span>
      </div>
    )}
    {summary && <div className="proc-metrics">
      <Metric icon={Building2} label="Vendors" value={summary.total} />
      <Metric icon={CheckCircle2} label="Active suppliers" value={summary.active} />
      <Metric icon={CircleDollarSign} label="Total invoiced" value={formattedBilled} />
      <Metric icon={Wallet} label="Outstanding" value={formattedOutstanding} tone={summary.outstanding > 0 ? 'warn' : undefined} />
    </div>}
    <ErrorMessage error={stats.error} onRetry={stats.refresh} />
    <section className="proc-panel proc-pad proc-stack" aria-label="Vendor directory">
      <div className="proc-toolbar">
        <SearchField label="Search vendors, contacts, or GSTIN" value={keyword} onChange={handleKeywordChange} />
        <SelectInput className="proc-input" aria-label="Vendor category" value={category} options={VENDOR_CATEGORIES} placeholder="All categories"
          onChange={handleVendorCategoryChange} />
        <SelectInput className="proc-input" aria-label="Vendor status" value={status} options={VENDOR_STATUS_OPTIONS} placeholder="All statuses"
          onChange={handleVendorStatusChange} />
      </div>
      {list.loading && <Pending variant="table" rows={7} cols={6} label="Loading vendors…" />}
      <ErrorMessage error={list.error} onRetry={list.refresh} />
      {list.data && <>
        <DataTable label="Vendors" columns={columns} rows={list.data.vendors} empty={<Empty icon={Building2} title={search || category || status ? 'No matching vendors' : 'No vendors yet'} />} />
        <Pagination pagination={list.data.pagination} onPage={setPage} />
      </>}
    </section>
    {dialog === 'vendor' && <VendorFormModal onClose={() => setDialog(null)} onSaved={complete} />}
  </div>;
}
