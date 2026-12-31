import type { Voucher } from '../types/voucher';
import { formatDisplayDate, getYangonDateString } from './myanmar';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Export vouchers to an Excel-compatible CSV file using UTF-8 with BOM (\uFEFF)
 * so Myanmar Unicode text displays accurately when opened in Microsoft Excel.
 */
export function exportVouchersToCsv(vouchers: Voucher[], label?: string): void {
  const headers = [
    'ရက်စွဲ',
    'ဘောက်ချာနံပါတ်',
    'ဝယ်သူအမည်',
    'ဖုန်းနံပါတ်',
    'လိပ်စာ',
    'ပစ္စည်းများ',
    'စုစုပေါင်း (MMK)',
    'စရံငွေ (MMK)',
    'ကျန်ငွေ (MMK)',
    'မှတ်ချက်',
  ];

  const rows = vouchers.map((v) => {
    const itemsText = v.items
      .map((item) => `${item.name} × ${item.qty} (${item.price})`)
      .join('; ');

    return [
      formatDisplayDate(v.voucherDate),
      v.voucherNo,
      v.customerName,
      `'${v.customerPhone}`, // Leading apostrophe preserves leading 0 in Excel
      v.customerAddress,
      itemsText,
      v.total,
      v.deposit,
      v.balance,
      v.remark,
    ].map(escapeCsvCell).join(',');
  });

  const csvBody = [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const utf8WithBom = `\uFEFF${csvBody}`;

  const blob = new Blob([utf8WithBom], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const suffix = label ? `-${label}` : '';
  link.href = url;
  link.download = `AE-Online-Shop-Vouchers-${getYangonDateString()}${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
