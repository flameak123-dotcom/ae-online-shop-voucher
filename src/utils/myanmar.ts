const BURMESE_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'] as const;

const BURMESE_TO_ENG_MAP: Record<string, string> = {
  '၀': '0',
  '၁': '1',
  '၂': '2',
  '၃': '3',
  '၄': '4',
  '၅': '5',
  '၆': '6',
  '၇': '7',
  '၈': '8',
  '၉': '9',
};

/**
 * Convert any Burmese digits (၀-၉) in a string to ASCII English digits (0-9).
 */
export function toEnglishDigits(input: string): string {
  return input.replace(/[၀-၉]/g, (ch) => BURMESE_TO_ENG_MAP[ch] ?? ch);
}

/**
 * Convert ASCII English digits (0-9) to Burmese digits (၀-၉).
 */
export function toBurmeseDigits(input: string | number): string {
  return String(input).replace(/\d/g, (ch) => BURMESE_DIGITS[Number(ch)] ?? ch);
}

/**
 * Sanitize free-form numeric text while keeping Burmese and English digits intact
 * (strips letters/symbols except digits and optional leading minus? No negatives allowed).
 */
export function sanitizeNumericInput(raw: string): string {
  return raw.replace(/[^0-9၀-၉,]/g, '');
}

/**
 * Parse a string containing Burmese and/or English digits into a non-negative integer.
 * Returns 0 when empty or invalid.
 */
export function parseMyanmarInt(raw: string): number {
  const normalized = toEnglishDigits(raw).replace(/,/g, '').replace(/[^\d]/g, '');
  if (!normalized) return 0;
  const parsed = Number.parseInt(normalized, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return parsed;
}

/**
 * Normalize phone input keeping digits (converted to ASCII), spaces, commas, dashes, and '+'.
 */
export function normalizePhoneText(raw: string): string {
  return toEnglishDigits(raw).replace(/\s+/g, ' ').trim();
}

/**
 * Normalize searchable text so searching with either Burmese or English digits matches.
 */
export function normalizeForSearch(raw: string): string {
  return toEnglishDigits(raw).toLowerCase().trim();
}

/**
 * Strip punctuation/spaces from phone number for forgiving search matching.
 */
export function compactDigits(raw: string): string {
  return toEnglishDigits(raw).replace(/[^0-9]/g, '');
}

/**
 * Format MMK integer with thousands separators (English numerals for crisp ledger alignment).
 */
export function formatMMK(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return safe.toLocaleString('en-US');
}

/**
 * Get current date string (YYYY-MM-DD) in Asia/Yangon (UTC+06:30).
 */
export function getYangonDateString(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  // en-CA returns YYYY-MM-DD
  return formatter.format(date);
}

/**
 * Get 6-digit YYMMDD key in Asia/Yangon for sequential voucher numbering.
 */
export function getYangonDateKey(date: Date = new Date()): string {
  const ymd = getYangonDateString(date); // YYYY-MM-DD
  const [yyyy, mm, dd] = ymd.split('-');
  return `${yyyy.slice(2)}${mm}${dd}`;
}

/**
 * Get current month prefix (YYYY-MM) in Asia/Yangon.
 */
export function getYangonMonthPrefix(date: Date = new Date()): string {
  return getYangonDateString(date).slice(0, 7);
}

/**
 * Format YYYY-MM-DD as DD/MM/YYYY for slips and tables.
 */
export function formatDisplayDate(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [yyyy, mm, dd] = ymd.split('-');
  return `${dd}/${mm}/${yyyy}`;
}
