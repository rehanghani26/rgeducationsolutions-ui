import FileImage from '../../components/ui/FileImage.jsx';
import { useRoleAccess } from '../../config/access.jsx';
import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowDownUp, Boxes, Building2, IndianRupee, Package, PackageX, Plus, ReceiptText, ShoppingCart, Wallet } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import { DashboardSkeleton } from '../../components/ui/Loader.jsx';
import { DataTable, Empty, ErrorMessage, Metric, Pagination, Pending, SearchField, Status } from '../../components/ui/ProcurementUI.jsx';
import { useDebouncedSearch, useProcurementAccess, useProcurementResource } from '../../hooks/useProcurement.js';
import { getAcademicSessions } from '../../services/budgetService.js';
import { getInventoryItems, getInventorySummary, getInventoryTransactions, getPurchases, inventoryAttachmentUrl } from '../../services/inventoryService.js';
import { INVENTORY_ITEM_CATEGORIES } from '../../constants/inventoryOptions.js';
import { ROUTES } from '../../routes/routes.js';
import { formatCurrency } from '../../utils';
import { optionsFromRecord } from '../../utils/formOptions.js';
import { MOVEMENT_LABELS, recordId, sessionOptions, STOCK_LABELS } from '../../utils/procurement.js';
import PurchaseReceipt from '../vendors/components/PurchaseReceipt.jsx';
import StockAdjustmentModal from './components/StockAdjustmentModal.jsx';
import { movementColumns, purchaseColumns } from './components/inventoryTableColumns.jsx';
import { SelectInput } from '../../components/ui/FormControls.jsx';

const tabs = [['catalog', 'Stocks', Boxes], ['purchases', 'Purchases', ReceiptText], ['ledger', 'Movements', ArrowDownUp]];
const searches = { catalog: 'Search items, SKUs, or barcodes', purchases: 'Search invoices or vendors', ledger: 'Search movements or references' };
const listReaders = { catalog: getInventoryItems, purchases: getPurchases, ledger: getInventoryTransactions };
const listKeys = { catalog: 'inventory', purchases: 'purchases', ledger: 'transactions' };

function BudgetStrip({ summary, canReadBudget }) {
  const { budgetHealth: budget, session } = summary;
  const formattedSchoolRequirementsBudget = (budget) ? formatCurrency(budget.schoolRequirementsBudget) : undefined;
  const formattedSchoolRequirementsSpent = (budget) ? formatCurrency(budget.schoolRequirementsSpent) : undefined;
  const formattedRemainingBudget = (budget) ? formatCurrency(Math.abs(budget.remainingBudget)) : undefined;

  return <section className="proc-panel proc-pad proc-stock-budget">
    <div className="proc-heading"><span className="proc-icon"><Wallet size={18} /></span><div>
      <h2>Inventory budget</h2>
      <p>{session?.sessionName || 'No active academic session'}{budget?.allocationStatus === 'closed' ? ' · Closed' : ''}</p>
    </div></div>
    {budget ? <dl className="proc-details">
      <div><dt>Allocated</dt><dd>{formattedSchoolRequirementsBudget}</dd></div>
      <div><dt>Committed</dt><dd>{formattedSchoolRequirementsSpent}</dd></div>
      <div><dt>{budget.remainingBudget < 0 ? 'Over budget' : 'Available'}</dt><dd className={budget.remainingBudget < 0 ? 'proc-danger font-bold' : 'font-bold'}>{formattedRemainingBudget}</dd></div>
    </dl> : <p className="proc-hint">No approved inventory allocation.</p>}
    {canReadBudget && <Link className="proc-btn" to={ROUTES.BUDGET + (session ? '?session=' + encodeURIComponent(recordId(session)) : '')}>Budget details</Link>}
  </section>;
}

export default function AllInventory() {
  const { can } = useRoleAccess();
  const { canReadBudget } = useProcurementAccess();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = tabs.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'catalog';
  const sessionId = params.get('session') || '';
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const recordedPurchase = location.state?.recordedPurchase;
  const search = useDebouncedSearch(keyword);
  const sessions = useProcurementResource(getAcademicSessions, tab === 'purchases');

  const loadSummary = useCallback(async () => (await getInventorySummary({ sessionId })).data, [sessionId]);
  const summary = useProcurementResource(loadSummary);
  const loadRows = useCallback(async () => {
    const filters = tab === 'catalog' ? { category, status: filter } :
      tab === 'purchases' ? { sessionId, status: filter } : { type: filter };
    return (await listReaders[tab]({ page, limit: 16, search, ...filters })).data;
  }, [tab, category, sessionId, filter, page, search]);
  const rows = useProcurementResource(loadRows);

  function changeTab(key) {
    setKeyword('');
    setFilter('');
    setPage(1);
    setParams(key === 'catalog' ? {} : { tab: key, ...(key === 'purchases' && sessionId ? { session: sessionId } : {}) });
  }

  function closeDialog() {
    setDialog(null);
    if (recordedPurchase) navigate(location.pathname + location.search, { replace: true, state: null });
  }

  function saved() {
    closeDialog();
    setPage(1);
    rows.refresh();
    summary.refresh();
  }

  const catalogColumns = [
    { key: 'item', label: 'Item', full: true, render: (item) => {
      const image = inventoryAttachmentUrl(item.imageUrl);
      return <div className="proc-heading">
        {image ? <FileImage className="proc-item-thumb" src={image} alt="" loading="lazy" /> : <span className="proc-icon"><Package size={16} /></span>}
        <div className="min-w-0">
          <Link className="proc-link" to={ROUTES.INVENTORY.detail(recordId(item))}>{item.name}</Link>
          <small>{item.sku} · {item.category}{item.legacyBundle ? ' · Historical bundle' : ''}</small>
        </div>
      </div>;
    } },
    { key: 'stock', label: 'Stock', render: (item) => <><strong>{item.quantity} {item.unit}</strong><small>Min {item.minStockLevel ?? 0}</small></> },
    { key: 'stockValue', label: 'Stock value', render: (item) => formatCurrency(item.stockValue) },
    { key: 'location', label: 'Location', render: (item) => <>{item.location || '—'}<small>{item.storageBin}</small></> },
    { key: 'vendor', label: 'Preferred vendor', render: (item) => item.vendorId?.name || '—' },
    { key: 'status', label: 'Status', render: (item) => <Status value={item.status} label={STOCK_LABELS[item.status]} /> },
    ...(can('ADJUST_STOCK') ? [{ key: 'adjust', label: 'Actions', render: (item) => (item.status !== 'discontinued' || item.quantity > 0) &&
      <button className="proc-btn proc-btn-sm" type="button" onClick={() => setDialog({ kind: 'adjust', item })}>Adjust stock</button> }] : []),
  ];
  const columns = tab === 'catalog' ? catalogColumns :
    tab === 'purchases' ? purchaseColumns((bill) => setDialog({ kind: 'receipt', bill })) : movementColumns;
  const data = summary.data;

  const handleKeywordChange = (value) => { setKeyword(value); setPage(1); };

  const handleItemCategoryChange = (event) => { setCategory(event.target.value); setPage(1); };

  const handlePurchaseSessionChange = (event) => {
  const session = event.target.value;
  setPage(1);
  setParams({ tab, ...(session ? { session } : {}) });
};

  const handleFilterChange = (event) => { setFilter(event.target.value); setPage(1); };

  const formattedTotalStockValue = (data) ? formatCurrency(data.totalStockValue) : undefined;

  return <main className="proc-page">
    <PageHeader title="Inventory" subtitle="Buy supplies, manage stock on hand, and track stock movements."
      actions={<>
        <Link className="proc-btn" to={ROUTES.VENDORS.LIST}><Building2 size={15} /> Vendors</Link>
        {can('CREATE_PURCHASE_ORDER') && <Link className="proc-btn proc-primary" to={ROUTES.INVENTORY.BUY + (sessionId ? '?session=' + encodeURIComponent(sessionId) : '')}><ShoppingCart size={16} /> Buy items</Link>}
      </>}
    />
    {summary.loading && !data && <DashboardSkeleton metrics={4} panels={1} compact label="Loading inventory summary" />}
    {data && <>
      <div className="proc-metrics">
        <Metric icon={Boxes} label="Stock items" value={data.totalItems} note={data.discontinuedCount ? data.discontinuedCount + ' discontinued' : undefined} />
        <Metric icon={IndianRupee} label="Stock value" value={formattedTotalStockValue} />
        <Metric icon={AlertTriangle} label="Low stock" value={data.lowStockCount} tone={data.lowStockCount ? 'warn' : undefined} />
        <Metric icon={PackageX} label="Out of stock" value={data.outOfStockCount} tone={data.outOfStockCount ? 'danger' : undefined} />
      </div>
      <BudgetStrip summary={data} canReadBudget={canReadBudget} />
    </>}
    <ErrorMessage error={summary.error} onRetry={summary.refresh} />
    <nav className="proc-tabs" aria-label="Inventory sections">
      {tabs.map(([key, label, Icon]) => <button type="button" key={key} aria-pressed={tab === key} onClick={() => changeTab(key)}><Icon size={14} /> {label}</button>)}
    </nav>
    <section className="proc-panel proc-pad proc-stack" aria-label={tabs.find(([key]) => key === tab)[1]}>
      <div className="proc-toolbar">
        <SearchField label={searches[tab]} value={keyword} onChange={handleKeywordChange} />
        {tab === 'catalog' && <SelectInput className="proc-input" aria-label="Item category" value={category}
          options={INVENTORY_ITEM_CATEGORIES} placeholder="All categories" onChange={handleItemCategoryChange} />}
        {tab === 'purchases' && <SelectInput className="proc-input" aria-label="Purchase session" value={sessionId}
          options={sessionOptions(sessions.data || [])} placeholder="All sessions" emptyMessage="" onChange={handlePurchaseSessionChange} />}
        <SelectInput className="proc-input" aria-label={tab === 'ledger' ? 'Movement type' : 'Status'} value={filter}
          options={tab === 'catalog' ? optionsFromRecord(STOCK_LABELS) : tab === 'ledger' ? optionsFromRecord(MOVEMENT_LABELS) : ['Paid', 'Partial', 'Unpaid']}
          placeholder={tab === 'ledger' ? 'All movements' : 'All statuses'} onChange={handleFilterChange} />
        {tab === 'catalog' && can('ADD_INVENTORY_ITEM') && <Link className="proc-btn" to={ROUTES.INVENTORY.ADD_STOCK}><Plus size={16} /> Add stock</Link>}
      </div>
      {tab === 'purchases' && <ErrorMessage error={sessions.error} onRetry={sessions.refresh} />}
      {rows.loading && <Pending variant="table" label={tab === 'catalog' ? 'Loading stock' : tab === 'purchases' ? 'Loading purchases' : 'Loading movements'} />}
      <ErrorMessage error={rows.error} onRetry={rows.refresh} />
      {rows.data && <>
        <DataTable columns={columns} rows={rows.data[listKeys[tab]]} label={tabs.find(([key]) => key === tab)[1]}
          empty={<Empty icon={tab === 'purchases' ? ReceiptText : Boxes} title={search || filter || (tab === 'catalog' && category) ? 'No matching records' : 'No records yet'} />} />
        <Pagination pagination={rows.data.pagination} onPage={setPage} />
      </>}
    </section>
    {dialog?.kind === 'adjust' && <StockAdjustmentModal item={dialog.item} onClose={closeDialog} onSaved={saved} />}
    {(dialog?.kind === 'receipt' || recordedPurchase) && <PurchaseReceipt bill={dialog?.bill || recordedPurchase} onClose={closeDialog} />}
  </main>;
}
