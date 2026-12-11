import { describe, expect, it } from 'vitest';
import { escapeCsvCell, generateLeadsCsv } from '../csv';
import type { Lead } from '../../types/database';

function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: 'lead-1',
    name: 'Rajesh Sharma',
    phone: '9910003577',
    message: 'Interested in Sector 73',
    source: 'HOME_PAGE',
    property_id: null,
    property_title: null,
    status: 'NEW',
    notes: '',
    honeypot: '',
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
    ...overrides,
  };
}

describe('escapeCsvCell', () => {
  it('wraps cells with commas, quotes, and newlines per RFC-4180', () => {
    expect(escapeCsvCell('Sector 45, Gurugram')).toBe('"Sector 45, Gurugram"');
    expect(escapeCsvCell('He said "Hello"')).toBe('"He said ""Hello"""');
    expect(escapeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
  });

  it('neutralizes CSV formula injection prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+919910003577')).toBe("'+919910003577");
    expect(escapeCsvCell('-10+20')).toBe("'-10+20");
    expect(escapeCsvCell('@cmd')).toBe("'@cmd");
    expect(escapeCsvCell('=1+1,"quoted"')).toBe('"\'=1+1,""quoted"""');
  });
});

describe('generateLeadsCsv', () => {
  it('includes headers and properly formats lead rows', () => {
    const csv = generateLeadsCsv([
      makeLead({
        name: 'Meera, Kapoor',
        property_title: 'DLF Almeda "5 BHK"',
        message: '=HYPERLINK("http://evil.test")',
      }),
    ]);

    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      'ID,Name,Phone,Source,Property,Status,Message,Notes,Created At',
    );
    expect(lines[1]).toContain('"Meera, Kapoor"');
    expect(lines[1]).toContain('"DLF Almeda ""5 BHK"""');
    expect(lines[1]).toContain('"\'=HYPERLINK(""http://evil.test"")"');
  });
});
