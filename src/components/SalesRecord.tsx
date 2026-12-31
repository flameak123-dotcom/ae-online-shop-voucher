import { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { FilterPreset, Voucher } from '../types/voucher';
import { exportVouchersToCsv } from '../utils/csv';
import {
  compactDigits,
  formatDisplayDate,
  formatMMK,
  getYangonDateString,
  getYangonMonthPrefix,
  normalizeForSearch,
} from '../utils/myanmar';

interface SalesRecordProps {
  vouchers: Voucher[];
  loading: boolean;
  error: string;
  onView: (voucher: Voucher) => void;
  onPrint: (voucher: Voucher) => void;
  onEdit: (voucher: Voucher) => void;
  onDelete: (voucherId: string) => Promise<void>;
  onCreateNew: () => void;
}

export function SalesRecord({
  vouchers,
  loading,
  error,
  onView,
  onPrint,
  onEdit,
  onDelete,
  onCreateNew,
}: SalesRecordProps) {
  const [preset, setPreset] = useState<FilterPreset>('all');
  const [fromDate, setFromDate] = useState(() => getYangonDateString());
  const [toDate, setToDate] = useState(() => getYangonDateString());
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Voucher | null>(null);
  const [deleting, setDeleting] = useState(false);

  const today = useMemo(() => getYangonDateString(), []);
  const currentMonth = useMemo(() => getYangonMonthPrefix(), []);

  const filteredVouchers = useMemo(() => {
    const rawSearch = searchQuery.trim();
    const qText = normalizeForSearch(rawSearch);
    const qDigits = compactDigits(rawSearch);

    return vouchers.filter((v) => {
      if (preset === 'today' && v.voucherDate !== today) return false;
      if (preset === 'month' && !v.voucherDate.startsWith(currentMonth)) return false;
      if (preset === 'range') {
        if (fromDate && v.voucherDate < fromDate) return false;
        if (toDate && v.voucherDate > toDate) return false;
      }

      if (!qText) return true;
      const nameMatch = normalizeForSearch(v.customerName).includes(qText);
      const voucherNoMatch = normalizeForSearch(v.voucherNo).includes(qText);
      const phoneMatch =
        normalizeForSearch(v.customerPhone).includes(qText) ||
        (qDigits.length >= 2 && compactDigits(v.customerPhone).includes(qDigits));

      return nameMatch || voucherNoMatch || phoneMatch;
    });
  }, [vouchers, preset, today, currentMonth, fromDate, toDate, searchQuery]);

  const summary = useMemo(() => {
    let totalSum = 0;
    let depositSum = 0;
    let balanceSum = 0;
    for (const v of filteredVouchers) {
      totalSum += v.total;
      depositSum += v.deposit;
      balanceSum += v.balance;
    }
    return {
      count: filteredVouchers.length,
      totalSum,
      depositSum,
      balanceSum,
    };
  }, [filteredVouchers]);

  const handleExport = () => {
    const labelMap: Record<FilterPreset, string> = {
      all: 'all',
      today: 'today',
      month: currentMonth,
      range: `${fromDate}_to_${toDate}`,
    };
    exportVouchersToCsv(filteredVouchers, labelMap[preset]);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await onDelete(confirmDelete.id);
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const presetButtons: { key: FilterPreset; label: string }[] = [
    { key: 'all', label: 'အားလုံး' },
    { key: 'today', label: 'ယနေ့' },
    { key: 'month', label: 'ယခုလ' },
    { key: 'range', label: 'ရက်စွဲရွေး' },
  ];

  const renderItemsSummary = (v: Voucher) => {
    return v.items.map((item) => `${item.name} ×${item.qty}`).join(', ');
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <p className="text-xs text-slate-500">ဘောက်ချာအရေအတွက်</p>
          <p className="mt-1 text-xl font-bold text-[#0D2B52] tabular-nums">
            {summary.count.toLocaleString('en-US')}{' '}
            <span className="text-xs font-medium text-slate-500">စောင်</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <p className="text-xs text-slate-500">စုစုပေါင်းရောင်းရငွေ</p>
          <p className="mt-1 text-xl font-bold text-[#0F1E33] tabular-nums">
            {formatMMK(summary.totalSum)}{' '}
            <span className="text-xs font-medium text-slate-500">ကျပ်</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <p className="text-xs text-slate-500">စရံငွေစုစုပေါင်း</p>
          <p className="mt-1 text-xl font-bold text-slate-700 tabular-nums">
            {formatMMK(summary.depositSum)}{' '}
            <span className="text-xs font-medium text-slate-500">ကျပ်</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3.5">
          <p className="text-xs text-[#C2410C] font-medium">ကျန်ငွေစုစုပေါင်း</p>
          <p className="mt-1 text-xl font-bold text-[#0D2B52] tabular-nums">
            {formatMMK(summary.balanceSum)}{' '}
            <span className="text-xs font-medium text-slate-500">ကျပ်</span>
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Date Filter */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto max-w-full">
            {presetButtons.map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setPreset(btn.key)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preset === btn.key
                    ? 'bg-white text-[#0D2B52] shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-[#0D2B52]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Search + CSV Export */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="အမည်၊ ဖုန်း သို့မဟုတ် ဘောက်ချာနံပါတ်"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 py-2 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ရှာဖွေမှုဖျက်မည်"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={filteredVouchers.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D2B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#163C6E] transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Excel ထုတ်မည်</span>
            </button>
          </div>
        </div>

        {/* Date Range Inputs */}
        {preset === 'range' ? (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2">
              <label htmlFor="fromDate" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                မှ
              </label>
              <input
                id="fromDate"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F1E33] tabular-nums focus:border-[#0D2B52] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="toDate" className="text-xs font-medium text-slate-600 whitespace-nowrap">
                ထိ
              </label>
              <input
                id="toDate"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-[#0F1E33] tabular-nums focus:border-[#0D2B52] focus:outline-none"
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Error State */}
      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {/* Main List Surface */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3" aria-label="ဒေတာဖတ်နေသည်">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredVouchers.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-[#0D2B52]">
              {vouchers.length === 0
                ? 'ဘောက်ချာမှတ်တမ်း မရှိသေးပါ'
                : 'ရှာဖွေထားသော စာရင်း မတွေ့ပါ'}
            </p>
            <p className="mt-1.5 text-sm text-slate-500">
              {vouchers.length === 0
                ? 'ပထမဆုံး အရောင်းဘောက်ချာကို ဖန်တီးပြီး သိမ်းဆည်းလိုက်ပါ။'
                : 'ရက်စွဲစစ်ထုတ်မှု သို့မဟုတ် ရှာဖွေစကားလုံးကို ပြောင်းလဲကြည့်ပါ။'}
            </p>
            {vouchers.length === 0 ? (
              <button
                type="button"
                onClick={onCreateNew}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#EA580C] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>ဘောက်ချာအသစ် ဖန်တီးမည်</span>
              </button>
            ) : null}
          </div>
        ) : (
          <>
            {/* Desktop High-Density Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                    <th className="py-3 px-4 text-left font-semibold whitespace-nowrap">ရက်စွဲ</th>
                    <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">ဘောက်ချာနံပါတ်</th>
                    <th className="py-3 px-3 text-left font-semibold">ဝယ်သူအမည်</th>
                    <th className="py-3 px-3 text-left font-semibold whitespace-nowrap">ဖုန်း</th>
                    <th className="py-3 px-3 text-left font-semibold">ပစ္စည်းများ</th>
                    <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">စုစုပေါင်း</th>
                    <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">စရံငွေ</th>
                    <th className="py-3 px-3 text-right font-semibold whitespace-nowrap">ကျန်ငွေ</th>
                    <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">လုပ်ဆောင်ချက်</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredVouchers.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(v.voucherDate)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-[#0D2B52] tabular-nums whitespace-nowrap">
                        {v.voucherNo}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#0F1E33] max-w-[160px] truncate">
                        {v.customerName}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 tabular-nums whitespace-nowrap">
                        {v.customerPhone}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 max-w-[220px] truncate" title={renderItemsSummary(v)}>
                        {renderItemsSummary(v)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-[#0F1E33] tabular-nums whitespace-nowrap">
                        {formatMMK(v.total)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                        {formatMMK(v.deposit)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap ${
                          v.balance > 0 ? 'text-[#C2410C]' : 'text-emerald-700'
                        }`}
                      >
                        {formatMMK(v.balance)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onView(v)}
                            title="ကြည့်မည်"
                            aria-label="ကြည့်မည်"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0D2B52] cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrint(v)}
                            title="ပြန်ထုတ်မည်"
                            aria-label="ပြန်ထုတ်မည်"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-orange-50 hover:text-[#EA580C] cursor-pointer"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEdit(v)}
                            title="ပြင်ဆင်မည်"
                            aria-label="ပြင်ဆင်မည်"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0D2B52] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(v)}
                            title="ဖျက်မည်"
                            aria-label="ဖျက်မည်"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card List */}
            <div className="lg:hidden divide-y divide-slate-200">
              {filteredVouchers.map((v) => (
                <div key={v.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F1E33] truncate">{v.customerName}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#0D2B52] tabular-nums">
                          {v.voucherNo}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDisplayDate(v.voucherDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{v.customerPhone}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">{renderItemsSummary(v)}</p>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <span className="block text-slate-500">စုစုပေါင်း</span>
                      <span className="font-semibold text-[#0F1E33] tabular-nums">
                        {formatMMK(v.total)} ကျပ်
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500">စရံငွေ</span>
                      <span className="font-semibold text-slate-700 tabular-nums">
                        {formatMMK(v.deposit)} ကျပ်
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-slate-500">ကျန်ငွေ</span>
                      <span
                        className={`font-bold tabular-nums ${
                          v.balance > 0 ? 'text-[#C2410C]' : 'text-emerald-700'
                        }`}
                      >
                        {formatMMK(v.balance)} ကျပ်
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onView(v)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-[#0D2B52] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>ကြည့်</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrint(v)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#F97316] py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>ထုတ်</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(v)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-[#0D2B52] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>ပြင်</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(v)}
                      aria-label="ဖျက်မည်"
                      className="inline-flex h-8 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Custom In-App Delete Confirmation Modal */}
      {confirmDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#0D2B52]">ဘောက်ချာ ဖျက်ရန် အတည်ပြုပါ</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              ဘောက်ချာနံပါတ်{' '}
              <strong className="font-mono text-[#0D2B52] tabular-nums">
                {confirmDelete.voucherNo}
              </strong>{' '}
              ({confirmDelete.customerName}) ကို အပြီးအပိုင် ဖျက်ပစ်မည်မှာ သေချာပါသလား။
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                မဖျက်တော့ပါ
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting ? 'ဖျက်နေသည်...' : 'ဖျက်မည်'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
