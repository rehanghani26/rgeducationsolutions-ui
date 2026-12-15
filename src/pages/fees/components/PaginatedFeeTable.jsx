import PropTypes from 'prop-types';
import { useEffect, useMemo, useState } from 'react';
import Table from '../../../components/Table/Table.jsx';

export default function PaginatedFeeTable({
  rows = [],
  columns = [],
  pageSize = 10,
  resetKey = '',
  tableLabel = 'Fee data table',
  showToolbar = false,
  additionalFilters = null,
  additionalButtons = null,
  totalDataLabel = '',
  totalDataValue,
  Collapse = null,
  openedRow = [],
  collapseAttribute = 'id',
  onRowClick,
  loadingTableContent = false,
  noRecordText = 'No records found',
  noRecordDescription = 'Try adjusting your search or filter criteria',
  className = '',
  tableClassName = '',
  tableHeadClassName = '',
  trClassname = '',
  mobileColumns,
  mobileColumnsCount = 3,
}) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const visibleRows = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage, pageSize]
  );

  return (
    <Table
      className={className}
      tableClassName={tableClassName}
      tableHeadClassName={tableHeadClassName}
      trClassname={trClassname}
      tableLabel={tableLabel}
      tableLayout={columns}
      data={visibleRows}
      showToolbar={showToolbar}
      additionalFilters={additionalFilters}
      additionalButtons={additionalButtons}
      totalDataLabel={totalDataLabel}
      totalDataValue={totalDataValue !== undefined ? totalDataValue : totalItems}
      currentPage={safePage}
      totalPages={totalPages}
      pageSize={pageSize}
      onButtonClick={(index) => setPage(index + 1)}
      onDecrease={() => setPage((p) => Math.max(1, p - 1))}
      onIncrease={() => setPage((p) => Math.min(totalPages, p + 1))}
      Collapse={Collapse}
      openedRow={openedRow}
      collapseAttribute={collapseAttribute}
      onRowClick={onRowClick}
      loadingTableContent={loadingTableContent}
      noRecordText={noRecordText}
      noRecordDescription={noRecordDescription}
      mobileColumns={mobileColumns}
      mobileColumnsCount={mobileColumnsCount}
    />
  );
}

PaginatedFeeTable.propTypes = {
  rows: PropTypes.array,
  columns: PropTypes.array.isRequired,
  pageSize: PropTypes.number,
  resetKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  tableLabel: PropTypes.string,
  showToolbar: PropTypes.bool,
  additionalFilters: PropTypes.node,
  additionalButtons: PropTypes.node,
  totalDataLabel: PropTypes.string,
  totalDataValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  Collapse: PropTypes.func,
  openedRow: PropTypes.array,
  collapseAttribute: PropTypes.string,
  onRowClick: PropTypes.func,
  loadingTableContent: PropTypes.bool,
  noRecordText: PropTypes.string,
  noRecordDescription: PropTypes.string,
  className: PropTypes.string,
  tableClassName: PropTypes.string,
  tableHeadClassName: PropTypes.string,
  trClassname: PropTypes.string,
  mobileColumns: PropTypes.array,
  mobileColumnsCount: PropTypes.number,
};
