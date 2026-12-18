import FileImage from '../ui/FileImage.jsx';
import PropTypes from "prop-types";
import { memo, useEffect, useState, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search as SearchIcon, X as XIcon, Inbox } from "lucide-react";
import Loader, { TableSkeleton } from "../ui/Loader.jsx";
import TablePagination from "./TablePagination.jsx";
import "./table.css";
import { useSelector } from "react-redux";

const COMPANY_PROVIDER = "provider";

// Helper: truncate string to 50 chars with ellipsis
function truncateText(value, maxLength = 50) {
  if (typeof value !== "string") return value;
  if (value.length <= maxLength) return value;
  return value.slice(0, maxLength) + "…";
}

const Table = ({
  className = "",
  tableLayout = [],
  data = [],
  tableLabel,
  tableHeading = "",
  headingClassName = "text-lg font-semibold mb-2",
  showToolbar = true,
  tableClassName = "",
  trClassname = "",
  tableHeadClassName = "",
  inputPlaceholders = [],
  searchClassName = "",
  onSearchChange = () => {},
  searchPlaceholder = "",
  openedRow = [],
  onRowClick,
  Collapse,
  collapseAttribute = "id",
  children,
  noScrollBar = true,
  currentPage = 0,
  totalPages = 0,
  pageSize = 10,
  onButtonClick,
  onDecrease,
  onIncrease,
  initialFilters = {},
  filterOptions = {},
  showfilter = true,
  onFiltersChange = () => {},
  loadingTableContent = false,
  noRecordImage,
  noRecordImageClassName = "",
  noRecordText = "",
  noRecordDescription = "Try adjusting your search or filter criteria",
  noRecordTextClassName = "",
  additionalFilters = <></>,
  totalDataLabel = "",
  totalDataValue = "",
  isFilterMultiple = false,
  additionalButtons = <></>,
  mobileColumns = undefined,
  mobileColumnsCount = 3,
}) => {
  const company = useSelector(
    (state) => state?.authentication?.logInCompanyDetails
  );
  const isProvider = company?.companyType === COMPANY_PROVIDER;
  const textClass = isProvider ? "text-[#FFEDD5]" : "text-white";

  const [searchItem, setSearchItem] = useState("");
  const [isNarrow, setNarrow] = useState(false);
  const hasCollapse = Boolean(Collapse);

  useEffect(() => {
    if (!hasCollapse || typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 768px)");
    const update = () => setNarrow(!desktop.matches);
    update();
    desktop.addEventListener("change", update);
    return () => desktop.removeEventListener("change", update);
  }, [hasCollapse]);

  const columns = (tableLayout || []).filter(Boolean).map((layout, index) => {
    let visibleOnMobile;
    if (layout.showOnMobile !== undefined) visibleOnMobile = Boolean(layout.showOnMobile);
    else if (layout.hideOnMobile !== undefined) visibleOnMobile = !layout.hideOnMobile;
    else if (Array.isArray(mobileColumns) && mobileColumns.length) {
      visibleOnMobile = [layout.key, layout.headData, index].some((value) => mobileColumns.includes(value));
    } else visibleOnMobile = index < mobileColumnsCount;
    return { layout, visibleOnMobile };
  });
  const detailColumnSpan = Math.max(1, isNarrow
    ? columns.filter(({ visibleOnMobile }) => visibleOnMobile).length
    : columns.length);

  function handleSearchChange(e) {
    setSearchItem(e.target.value);
  }

  function onCrossClick() {
    setSearchItem("");
    onSearchChange("");
  }

  function onSearchClick() {
    onSearchChange(searchItem.toLowerCase());
  }

  return (
    <div className={`relative ${className} font-sans antialiased`}>
      {tableHeading && <h1 className={headingClassName}>{tableHeading}</h1>}
      {children}

      {/* Toolbar */}
      {showToolbar && <div className="flex flex-wrap items-center justify-between mb-3 gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {searchPlaceholder && (
            <div className="relative min-w-[240px]">
              <SearchIcon
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id={searchPlaceholder.split(" ").join("-").toLowerCase()}
                name={searchPlaceholder.split(" ").join("-").toLowerCase()}
                type="text"
                className={`bg-white dark:bg-slate-800 border border-[#E5E9F0] dark:border-slate-700 rounded-lg h-9 pl-8 pr-7 text-sm shadow-sm ${searchClassName}`}
                placeholder={searchPlaceholder}
                value={searchItem}
                onChange={handleSearchChange}
                onKeyDown={(e) => e.key === "Enter" && onSearchClick()}
              />
              {searchItem && (
                <button
                  type="button"
                  onClick={onCrossClick}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <XIcon size={13} />
                </button>
              )}
            </div>
          )}

          {inputPlaceholders?.map((placeholder, index) => (
            <input
              id={placeholder?.split(" ")?.join("-")?.toLowerCase()}
              type="text"
              className="min-w-32 h-9 px-3 text-sm bg-white dark:bg-slate-800 border border-[#E5E9F0] dark:border-slate-700 rounded-lg"
              key={index}
              placeholder={placeholder}
            />
          ))}

          {additionalFilters}
        </div>

        <div className="flex items-center gap-3">
          {totalDataLabel && (
            <div className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFF] dark:bg-slate-800 px-3 py-1.5 flex items-center gap-1.5 text-sm font-medium">
              <span className="text-[#6B7280] dark:text-slate-400">
                {totalDataLabel}:
              </span>
              <span className="font-bold text-[#0064E0] dark:text-blue-400">
                {totalDataValue}
              </span>
            </div>
          )}
          {additionalButtons && additionalButtons}
        </div>
      </div>}

      {/* Table wrapper */}
      <div
        className={`overflow-x-auto scroll-smooth rounded-xl border border-[#E5E9F0] dark:border-slate-800 shadow-sm ${
          noScrollBar ? "no-scrollbar" : ""
        } ${tableClassName}`}
      >
        {loadingTableContent ? (
          <TableSkeleton
            rows={6}
            cols={Math.max(3, Math.min(6, columns.length || 5))}
            showHeader={false}
          />
        ) : (
          <table className="min-w-full text-center" aria-label={tableLabel}>
            <thead
              className={`bg-[#000F52] dark:bg-slate-950 border-b-2 border-[#3e8b8250] dark:border-slate-800 ${tableHeadClassName}`}
            >
              <tr>
                {columns.map(({ layout, visibleOnMobile }, index) => {
                  const mobileClass = visibleOnMobile ? "" : "hidden md:table-cell";

                  return (
                    <th
                      key={index}
                      scope="col"
                      className={`px-4 py-3 text-xs font-bold uppercase tracking-widest ${textClass} select-none whitespace-nowrap ${mobileClass}`}
                    >
                      {layout?.headData}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-900 divide-y divide-[#F0F4F8] dark:divide-slate-800">
              {data?.length > 0 &&
                data?.map((dataItem, itemIndex) => {
                  const rowId = dataItem?.[collapseAttribute];
                  const isOpen =
                    openedRow?.includes(dataItem) ||
                    (rowId != null && openedRow?.some(
                      (row) => row?.[collapseAttribute] === rowId
                    ));
                  const handleClick = onRowClick && ((event) => {
                    if (event.target.closest?.("a, button, input, label, select, textarea, [role=button]")) return;
                    onRowClick(dataItem);
                  });

                  return (
                    <Fragment key={rowId == null ? "index:" + itemIndex : "id:" + rowId}>
                      <motion.tr
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: itemIndex * 0.025,
                          duration: 0.18,
                        }}
                        onClick={handleClick}
                        data-expanded={isOpen || undefined}
                        className={`group border-b border-[#F0F4F8] dark:border-slate-800 transition-colors duration-150 ease-in-out hover:bg-[#F5F8FF] dark:hover:bg-slate-800/60 ${onRowClick ? "cursor-pointer" : "cursor-default"} ${
                          isOpen
                            ? "bg-[#F0F5FF] dark:bg-slate-800 border-l-2 border-l-[#0064E0]"
                            : ""
                        } ${trClassname}`}
                      >
                        {columns.map(({ layout, visibleOnMobile }, layoutIndex) => {
                            const mobileClass = visibleOnMobile ? "" : "hidden md:table-cell";

                            // Get the rendered cell value
                            const cellValue = layout?.bodyData(
                              dataItem,
                              itemIndex
                            );

                            // Only truncate plain string output; leave React nodes as-is
                            const isPlainString = typeof cellValue === "string";
                            const displayValue = isPlainString
                              ? truncateText(cellValue)
                              : cellValue;
                            const tooltipTitle =
                              isPlainString && cellValue.length > 50
                                ? cellValue
                                : undefined;

                            return (
                              <td
                                key={layoutIndex}
                                className={`px-4 py-3.5 text-sm font-medium text-[#374151] dark:text-slate-200 whitespace-nowrap max-w-[260px] text-ellipsis ${mobileClass}`}
                                title={tooltipTitle}
                              >
                                {displayValue}
                              </td>
                            );
                          })}
                      </motion.tr>

                      <AnimatePresence>
                        {isOpen && Collapse && (
                          <tr data-table-detail>
                            <td
                              colSpan={detailColumnSpan}
                              className="p-0 border-l-2 border-l-[#0064E0]"
                            >
                              <motion.div
                                className="overflow-hidden"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.28, ease: "easeOut" }}
                              >
                                <div className="p-5 bg-[#F8FAFF] dark:bg-slate-900/70 border-t border-[#E5E9F0] dark:border-slate-800">
                                  {Collapse(dataItem)}
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </Fragment>
                  );
                })}
            </tbody>
          </table>
        )}

        {/* Empty State */}
        {data?.length === 0 && !loadingTableContent && (
          <div className="flex flex-col items-center justify-center py-20 px-4 bg-white dark:bg-slate-900">
            <div className="w-16 h-16 rounded-2xl bg-[#F0F5FF] dark:bg-slate-800 flex items-center justify-center mb-4">
              {noRecordImage ? (
                <FileImage
                  src={noRecordImage}
                  className={noRecordImageClassName || "w-8 h-auto opacity-50"}
                  alt="No records"
                />
              ) : (
                <Inbox className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <p
              className={`text-[#1A1F36] dark:text-slate-200 font-semibold text-sm ${noRecordTextClassName}`}
            >
              {noRecordText || "No records found"}
            </p>
            {noRecordDescription && <p className="text-[#9CA3AF] text-xs mt-1">{noRecordDescription}</p>}
          </div>
        )}
      </div>

      {!!totalPages && (
        <div className="mt-4 flex justify-end">
          <TablePagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={totalDataValue}
            onButtonClick={onButtonClick}
            onIncrease={onIncrease}
            onDecrease={onDecrease}
          />
        </div>
      )}
    </div>
  );
};

Table.propTypes = {
  className: PropTypes.string,
  tableLayout: PropTypes.array,
  data: PropTypes.array,
  tableLabel: PropTypes.string,
  tableHeading: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  headingClassName: PropTypes.string,
  showToolbar: PropTypes.bool,
  tableClassName: PropTypes.string,
  trClassname: PropTypes.string,
  border: PropTypes.string,
  tableHeadClassName: PropTypes.string,
  inputPlaceholders: PropTypes.array,
  searchClassName: PropTypes.string,
  searchPlaceholder: PropTypes.string,
  onSearchChange: PropTypes.func,
  openedRow: PropTypes.array,
  onRowClick: PropTypes.func,
  Collapse: PropTypes.func,
  collapseAttribute: PropTypes.string,
  noScrollBar: PropTypes.bool,
  children: PropTypes.node,
  currentPage: PropTypes.number,
  totalPages: PropTypes.number,
  pageSize: PropTypes.number,
  onButtonClick: PropTypes.func,
  onDecrease: PropTypes.func,
  onIncrease: PropTypes.func,
  initialFilters: PropTypes.oneOfType([PropTypes.object, PropTypes.string]),
  onFiltersChange: PropTypes.func,
  filterOptions: PropTypes.object,
  showfilter: PropTypes.bool,
  additionalFilters: PropTypes.node,
  loadingTableContent: PropTypes.bool,
  noRecordImage: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  noRecordImageClassName: PropTypes.string,
  noRecordText: PropTypes.string,
  noRecordDescription: PropTypes.string,
  noRecordTextClassName: PropTypes.string,
  totalDataLabel: PropTypes.string,
  totalDataValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  isFilterMultiple: PropTypes.bool,
  additionalButtons: PropTypes.node,
};

export default memo(Table);
