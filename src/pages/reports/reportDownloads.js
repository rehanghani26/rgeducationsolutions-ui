function downloadFile(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value) {
  const raw = String(value ?? '');
  const text = typeof value === 'string' && /^[\s\uFEFF]*[=+@-]/.test(raw) ? "'" + raw : raw;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function downloadReportCsv({ filename, columns, rows }) {
  const lines = [
    columns.map(({ label }) => csvCell(label)).join(','),
    ...rows.map((row) => columns.map(({ read }) => csvCell(read(row))).join(',')),
  ];
  downloadFile(filename + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
}

function writeText(doc, value, x, y, size) {
  const text = String(value ?? '').replaceAll('₹', 'INR ').replaceAll('—', '–');
  doc.setFontSize(size);
  if (!/[^\x20-\x7e\u00a0-\u00ff–]/u.test(text)) {
    doc.text(text, x, y);
    return;
  }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = size * 3 + 'px Arial, sans-serif';
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 4;
  canvas.height = Math.ceil(size * 4);
  ctx.font = font;
  ctx.fillStyle = 'black';
  ctx.fillText(text, 0, size * 3);
  doc.addImage(canvas, 'PNG', x, y - size, canvas.width / 3, canvas.height / 3);
}

export async function downloadReportPdf({ filename, title, scope, summary, columns, rows, summaryOnly }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true });
  const margin = 36;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const bottom = doc.internal.pageSize.getHeight() - margin;
  const size = 9;
  const firstWidth = columns.length > 1 ? Math.min(155, width / columns.length * 1.45) : width;
  const widths = columns.map((_, index) => index === 0 ? firstWidth : (width - firstWidth) / (columns.length - 1));
  let y = margin + 12;

  function showTitle() {
    doc.setFont('helvetica', 'bold');
    writeText(doc, title, margin, y, 16);
    y += 17;
    doc.setFont('helvetica', 'normal');
    for (const line of doc.splitTextToSize(scope, width)) {
      writeText(doc, line, margin, y, size);
      y += 12;
    }
    y += 9;
  }

  function writeRow(cells, header = false) {
    doc.setFont('helvetica', header ? 'bold' : 'normal');
    doc.setFontSize(size);
    const wrapped = cells.map((cell, index) => doc.splitTextToSize(String(cell ?? '—').replaceAll('₹', 'INR '), widths[index] - 12));
    const rowLines = Math.max(...wrapped.map((lines) => lines.length), 1);
    let offset = 0;

    while (offset < rowLines) {
      const available = Math.floor((bottom - y - 9) / 12);
      if (available < 1) {
        doc.addPage();
        y = margin + 12;
        showTitle();
        writeRow(columns.map(({ label }) => label), true);
        doc.setFont('helvetica', 'normal');
        continue;
      }
      const length = Math.min(available, rowLines - offset);
      if (header) {
        doc.setFillColor(255, 239, 224);
        doc.rect(margin, y - 10, width, length * 12 + 8, 'F');
      }
      let x = margin;
      wrapped.forEach((lines, index) => {
        lines.slice(offset, offset + length).forEach((line, lineIndex) =>
          writeText(doc, line, x + 6, y + lineIndex * 12, size));
        x += widths[index];
      });
      y += length * 12 + 8;
      doc.setDrawColor(221, 213, 206);
      doc.line(margin, y - 8, margin + width, y - 8);
      offset += length;
    }
  }

  showTitle();
  for (const { label, value } of summary) {
    writeText(doc, label + ': ' + value, margin, y, 11);
    y += 19;
  }
  if (!summaryOnly && rows.length) {
    y += 12;
    writeRow(columns.map(({ label }) => label), true);
    rows.forEach((row) => writeRow(columns.map(({ read }) => read(row))));
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    writeText(doc, page + ' / ' + pages, margin, bottom + 21, size);
  }
  doc.save(filename + '.pdf');
}
