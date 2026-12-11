import type { Lead } from '../types/database';

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell per RFC-4180 and neutralizes formula injection
 * by prefixing cells starting with =, +, -, @, tab, or CR with a single quote.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value);

  if (FORMULA_PREFIX_REGEX.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

const LEAD_CSV_HEADERS = [
  'ID',
  'Name',
  'Phone',
  'Source',
  'Property',
  'Status',
  'Message',
  'Notes',
  'Created At',
];

/**
 * Converts an array of Lead records into an RFC-4180 compliant CSV string.
 */
export function generateLeadsCsv(leads: Lead[]): string {
  const headerRow = LEAD_CSV_HEADERS.map((h) => escapeCsvCell(h)).join(',');
  const dataRows = leads.map((lead) =>
    [
      lead.id,
      lead.name,
      lead.phone,
      lead.source,
      lead.property_title ?? '',
      lead.status,
      lead.message,
      lead.notes,
      lead.created_at,
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(','),
  );

  return [headerRow, ...dataRows].join('\r\n');
}

/**
 * Triggers a browser download of a CSV string.
 */
export function downloadCsv(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
