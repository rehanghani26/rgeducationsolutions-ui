import { Link } from 'react-router-dom';
import { reportId } from '../reportColumns.js';

function displayValue(value) {
  return value === '' || value == null ? '—' : value;
}

function ReportTable({ title, rows, columns, recordLink }) {
  const tableRows = rows.map((row, index) => {
    const id = reportId(row);
    return {
      key: id || row.className || index,
      cells: columns.map((column) => displayValue(column.read(row))),
      link: id && recordLink ? recordLink(row) : null,
    };
  });

  return (
    <div className="reports-table-scroll" tabIndex={0} role="region" aria-label={title}>
      <table className="reports-table">
        <thead>
          <tr>{columns.map(({ label }) => <th className="font-semibold" scope="col" key={label}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {tableRows.map(({ key, cells: [name, ...values], link }) => (
            <tr key={key}>
              <th scope="row" className="font-medium">
                {link ? <Link to={link}>{name}</Link> : name}
              </th>
              {values.map((value, index) => <td key={columns[index + 1].label}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ReportTable;
