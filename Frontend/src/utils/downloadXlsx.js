import { isIdentifierField } from './identifier.js';

export function downloadXlsx(XLSX, { fileName, headers, keys, rows, sheetName = 'Warbixin' }) {
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  for (let column = 0; column < keys.length; column += 1) {
    if (!isIdentifierField(keys[column])) continue;
    for (let row = 1; row <= rows.length; row += 1) {
      const address = XLSX.utils.encode_cell({ r: row, c: column });
      if (sheet[address]) {
        sheet[address].t = 's';
        sheet[address].z = '@';
        sheet[address].v = String(rows[row - 1][column]);
      }
    }
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
  const file = XLSX.write(workbook, { bookType: 'xlsx', type: 'array', cellStyles: true });
  const url = URL.createObjectURL(new Blob([file], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
