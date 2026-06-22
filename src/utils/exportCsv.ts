export type ExportRow = Record<string, string | number | boolean | null | undefined>;

export function exportToCsv(filename: string, rows: ExportRow[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown): string => {
    if (v === null || v === undefined) return '';
    const s = String(v).replace(/"/g, '""');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
  };
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\r\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Formatter helpers
export const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : '';
export const fmtDateTime = (d: string) => d ? new Date(d).toLocaleString('en-GB') : '';
