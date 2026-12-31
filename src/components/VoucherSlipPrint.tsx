import { useEffect, useRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import { SHOP_INFO } from '../constants/shop';
import type { VoucherItem } from '../types/voucher';
import { formatDisplayDate, formatMMK } from '../utils/myanmar';

export interface SlipData {
  voucherNo: string;
  voucherDate: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: VoucherItem[];
  total: number;
  deposit: number;
  balance: number;
  remark: string;
}

interface VoucherSlipSheetProps {
  data: SlipData;
  /** Preview mode adds subtle border/shadow; print mode stays flat for exact A4 output. */
  isPreview?: boolean;
}

/**
 * Exact A4 Portrait (210mm × 297mm) sheet split into two equal 148.5mm halves:
 * - Top half: Sale Slip (prices, total, deposit, balance)
 * - Bottom half: Delivery Slip (NO product list, NO prices/total/deposit — customer info, remark, balance to collect only)
 */
export function VoucherSlipSheet({ data, isPreview = false }: VoucherSlipSheetProps) {
  const validItems = data.items.filter((i) => i.name.trim().length > 0 || i.qty > 0 || i.price > 0);
  const compactItems = validItems.length > 8;
  const ultraCompactItems = validItems.length > 14;
  const rowPy = ultraCompactItems ? 'py-[1.5px]' : compactItems ? 'py-[2.5px]' : 'py-1';
  const tableText = ultraCompactItems ? 'text-[8.5px]' : compactItems ? 'text-[9.5px]' : 'text-[10.5px]';

  const displayDate = formatDisplayDate(data.voucherDate);
  const displayNo = data.voucherNo || 'အလိုအလျောက်ထွက်မည်';

  return (
    <div
      className={`a4-sheet ${isPreview ? 'border border-slate-300 shadow-lg rounded-[2px]' : ''}`}
    >
      {/* ===================== TOP HALF: SALE SLIP ===================== */}
      <section className="a4-half justify-between">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Fixed Shop Header */}
          <div className="flex items-center justify-between border-b-2 border-[#0D2B52] pb-2 mb-2.5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={SHOP_INFO.logoUrl}
                alt={SHOP_INFO.name}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-md object-contain bg-[#0D2B52] shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display text-[17px] font-extrabold text-[#0D2B52] leading-tight">
                  {SHOP_INFO.name}
                </h2>
                <p className="text-[10.5px] font-medium text-slate-700 mt-0.5 tabular-nums">
                  ဖုန်း - {SHOP_INFO.phones}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 pl-3">
              <p className="font-display text-[13px] font-bold text-[#0D2B52] tracking-wide">
                Sale Slip
              </p>
              <p className="font-mono text-[10.5px] font-semibold text-slate-800 mt-0.5 tabular-nums">
                {displayNo}
              </p>
              <p className="text-[10px] text-slate-600 tabular-nums">
                ရက်စွဲ - {displayDate}
              </p>
            </div>
          </div>

          {/* Customer Info Row */}
          <div className="grid grid-cols-12 gap-x-3 gap-y-1 text-[10.5px] bg-slate-50 border border-slate-200 rounded px-3 py-1.5 mb-2.5 shrink-0">
            <div className="col-span-6 truncate">
              <span className="text-slate-500">ဝယ်သူ - </span>
              <span className="font-semibold text-[#0F1E33]">
                {data.customerName || '—'}
              </span>
            </div>
            <div className="col-span-6 text-right truncate">
              <span className="text-slate-500">ဖုန်း - </span>
              <span className="font-semibold text-[#0F1E33] tabular-nums">
                {data.customerPhone || '—'}
              </span>
            </div>
            <div className="col-span-12 leading-snug">
              <span className="text-slate-500">လိပ်စာ - </span>
              <span className="text-[#0F1E33]">{data.customerAddress || '—'}</span>
            </div>
          </div>

          {/* Sale Items Table (With Prices) */}
          <div className="border border-slate-300 rounded overflow-hidden min-h-0 flex-1 flex flex-col">
            <table className={`w-full border-collapse ${tableText}`}>
              <thead>
                <tr className="bg-[#0D2B52] text-white">
                  <th className="py-1 px-2 text-center font-semibold w-8">စဉ်</th>
                  <th className="py-1 px-2 text-left font-semibold">ပစ္စည်းအမည်</th>
                  <th className="py-1 px-2 text-center font-semibold w-16">အရေအတွက်</th>
                  <th className="py-1 px-2 text-right font-semibold w-24">ဈေးနှုန်း</th>
                  <th className="py-1 px-2 text-right font-semibold w-28">သင့်ငွေ (ကျပ်)</th>
                </tr>
              </thead>
              <tbody>
                {validItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-400">
                      ပစ္စည်းစာရင်း မထည့်ရသေးပါ
                    </td>
                  </tr>
                ) : (
                  validItems.map((item, idx) => (
                    <tr
                      key={`${idx}-${item.name}`}
                      className={idx % 2 === 1 ? 'bg-slate-50/70 border-t border-slate-200' : 'border-t border-slate-200'}
                    >
                      <td className={`${rowPy} px-2 text-center text-slate-600 tabular-nums`}>
                        {idx + 1}
                      </td>
                      <td className={`${rowPy} px-2 text-left font-medium text-[#0F1E33]`}>
                        {item.name || '—'}
                      </td>
                      <td className={`${rowPy} px-2 text-center tabular-nums`}>
                        {item.qty}
                      </td>
                      <td className={`${rowPy} px-2 text-right tabular-nums text-slate-700`}>
                        {formatMMK(item.price)}
                      </td>
                      <td className={`${rowPy} px-2 text-right font-semibold tabular-nums text-[#0F1E33]`}>
                        {formatMMK(item.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Summary */}
        <div className="pt-2.5 flex items-end justify-between gap-4 shrink-0">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-slate-500">
              ဝယ်ယူအားပေးမှုအတွက် {SHOP_INFO.name} မှ အထူးကျေးဇူးတင်ပါသည်။
            </p>
          </div>

          <div className="w-[68mm] border border-slate-300 rounded overflow-hidden text-[10.5px] shrink-0">
            <div className="flex items-center justify-between px-3 py-1 border-b border-slate-200">
              <span className="text-slate-600">စုစုပေါင်း</span>
              <span className="font-semibold tabular-nums text-[#0F1E33]">
                {formatMMK(data.total)} {SHOP_INFO.currencySymbol}
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-1 border-b border-slate-200">
              <span className="text-slate-600">စရံငွေ</span>
              <span className="font-semibold tabular-nums text-slate-700">
                {formatMMK(data.deposit)} {SHOP_INFO.currencySymbol}
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#0D2B52] text-white">
              <span className="font-semibold">ကျန်ငွေ</span>
              <span className="font-bold text-[12px] tabular-nums">
                {formatMMK(data.balance)} {SHOP_INFO.currencySymbol}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== CUT LINE ===================== */}
      <div className="a4-cut-line">
        <div className="absolute left-6 -top-[9px] bg-white px-2 flex items-center gap-1 text-[9px] text-slate-500">
          <Scissors className="h-3 w-3 text-slate-500" />
          <span>ဖြတ်မျဉ်း</span>
        </div>
        <div className="absolute right-6 -top-[9px] bg-white px-2 flex items-center gap-1 text-[9px] text-slate-500">
          <span>ဖြတ်မျဉ်း</span>
          <Scissors className="h-3 w-3 text-slate-500 rotate-180" />
        </div>
      </div>

      {/* ===================== BOTTOM HALF: DELIVERY SLIP ===================== */}
      <section className="a4-half justify-between">
        <div className="flex flex-col min-h-0 flex-1">
          {/* Fixed Shop Header */}
          <div className="flex items-center justify-between border-b-2 border-[#0D2B52] pb-2.5 mb-5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={SHOP_INFO.logoUrl}
                alt={SHOP_INFO.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-md object-contain bg-[#0D2B52] shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display text-[19px] font-extrabold text-[#0D2B52] leading-tight">
                  {SHOP_INFO.name}
                </h2>
                <p className="text-[11.5px] font-medium text-slate-700 mt-0.5 tabular-nums">
                  ဖုန်း - {SHOP_INFO.phones}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 pl-3">
              <p className="font-display text-[14px] font-extrabold text-[#EA580C] tracking-wide">
                Delivery Slip
              </p>
              <p className="font-mono text-[11px] font-semibold text-slate-800 mt-0.5 tabular-nums">
                {displayNo}
              </p>
              <p className="text-[10.5px] text-slate-600 tabular-nums">
                ရက်စွဲ - {displayDate}
              </p>
            </div>
          </div>

          {/* Prominent Recipient Details for Delivery Rider */}
          <div className="border-2 border-[#0D2B52] rounded-lg px-5 py-4 bg-white flex-1 flex flex-col justify-center gap-4 min-h-0">
            <div className="grid grid-cols-12 gap-x-5 gap-y-2 items-baseline">
              <div className="col-span-7 min-w-0">
                <span className="block text-[10.5px] text-slate-500">လက်ခံသူအမည်</span>
                <span className="text-[18px] font-bold text-[#0D2B52] leading-snug break-words">
                  {data.customerName || '—'}
                </span>
              </div>
              <div className="col-span-5 text-right min-w-0">
                <span className="block text-[10.5px] text-slate-500">ဖုန်းနံပါတ်</span>
                <span className="text-[18px] font-bold text-[#0D2B52] tabular-nums leading-snug break-words">
                  {data.customerPhone || '—'}
                </span>
              </div>
            </div>
            <div className="pt-3 border-t border-slate-200">
              <span className="block text-[10.5px] text-slate-500">ပို့ဆောင်ရမည့်လိပ်စာ</span>
              <span className="mt-1 block text-[15px] font-semibold text-[#0F1E33] leading-relaxed break-words">
                {data.customerAddress || '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Remark + Amount To Collect ONLY (= balance) */}
        <div className="pt-4 flex items-stretch justify-between gap-4 shrink-0">
          <div className="flex-1 min-w-0 border border-slate-300 rounded-lg px-4 py-3 bg-slate-50 flex flex-col justify-center">
            <span className="text-[11px] font-bold text-[#0D2B52]">မှတ်ချက် (Remark)</span>
            <p className="text-[14px] font-semibold text-[#0F1E33] mt-1 leading-snug break-words">
              {data.remark || '—'}
            </p>
          </div>

          <div
            className={`w-[80mm] rounded-lg px-5 py-3.5 flex flex-col items-end justify-center shrink-0 border-2 ${
              data.balance > 0
                ? 'border-[#EA580C] bg-orange-50'
                : 'border-emerald-700 bg-emerald-50'
            }`}
          >
            <span
              className={`text-[11.5px] font-bold ${
                data.balance > 0 ? 'text-[#C2410C]' : 'text-emerald-800'
              }`}
            >
              ကောက်ခံရန်ငွေ
            </span>
            <span
              className={`text-[24px] font-extrabold tabular-nums leading-tight mt-0.5 ${
                data.balance > 0 ? 'text-[#0D2B52]' : 'text-emerald-900'
              }`}
            >
              {formatMMK(data.balance)} {SHOP_INFO.currencySymbol}
            </span>
            {data.balance === 0 ? (
              <span className="text-[10.5px] font-semibold text-emerald-700 mt-0.5">
                ငွေရှင်းပြီး
              </span>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

interface ScaledVoucherPreviewProps {
  data: SlipData;
  className?: string;
}

/**
 * Responsive scaled wrapper that shows the true 210mm × 297mm A4 sheet
 * fitted cleanly to any container width (phone or desktop) with zero overflow.
 */
export function ScaledVoucherPreview({ data, className = '' }: ScaledVoucherPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  // 210mm at 96dpi ≈ 793.7px, 297mm ≈ 1122.5px
  const SHEET_WIDTH_PX = 793.7;
  const SHEET_HEIGHT_PX = 1122.5;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = el.clientWidth;
      if (available > 0) {
        setScale(Math.min(1, available / SHEET_WIDTH_PX));
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={`w-full ${className}`}>
      <div
        className="mx-auto relative"
        style={{
          width: `${Math.floor(SHEET_WIDTH_PX * scale)}px`,
          height: `${Math.floor(SHEET_HEIGHT_PX * scale)}px`,
        }}
      >
        <div
          className="origin-top-left"
          style={{
            width: `${SHEET_WIDTH_PX}px`,
            height: `${SHEET_HEIGHT_PX}px`,
            transform: `scale(${scale})`,
          }}
        >
          <VoucherSlipSheet data={data} isPreview />
        </div>
      </div>
    </div>
  );
}
