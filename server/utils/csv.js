// Escapes one CSV cell. Cells starting with = + - @ are prefixed with ' so spreadsheet
// apps don't run attacker-controlled text (e.g. a User-Agent) as a formula.
function cell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function toCsv(headers, rows) {
  const lines = [headers.map(cell).join(',')];
  rows.forEach((row) => lines.push(row.map(cell).join(',')));
  return lines.join('\r\n');
}

module.exports = { toCsv, cell };
