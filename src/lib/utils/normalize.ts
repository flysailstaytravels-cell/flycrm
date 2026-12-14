/**
 * Normalize phone numbers before duplicate matching:
 * strips spaces, dashes, parentheses, and leading '+' or '00',
 * keeping digits only. Returns empty string if no digits exist.
 */
export function normalizePhone(phone: string | null | undefined): string {
  if (!phone) return "";
  let digits = phone.replace(/[^\d+]/g, "").trim();
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/\+/g, "");
  return digits;
}

/**
 * Normalize external IDs from Google Sheets by trimming whitespace
 * and collapsing empty values to null.
 */
export function normalizeExternalId(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Safely normalize a string field from CSV or form input.
 */
export function cleanOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Escape a value for RFC-4180 CSV export and mitigate spreadsheet formula injection.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
