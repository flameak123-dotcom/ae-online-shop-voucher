import { useRef, useState } from 'react';
import { Download, Pencil, Printer, X } from 'lucide-react';
import type { Voucher } from '../types/voucher';
import { downloadVoucherPdf } from '../utils/print';
import { ScaledVoucherPreview, VoucherSlipSheet } from './VoucherSlipPrint';

interface PrintModalProps {
  voucher: Voucher | null;
  onClose: () => void;
  onPrint: (voucher: Voucher) => void;
  onEdit?: (voucher: Voucher) => void;
  onNotify?: (msg: string) => void;
}

export function PrintModal({ voucher, onClose, onPrint, onEdit, onNotify }: PrintModalProps) {
  const captureRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [printBlockedHint, setPrintBlockedHint] = useState(false);

  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();

  if (!voucher) return null;

  const handlePrintClick = () => {
    let dialogOpened = false;
    const onBeforePrint = () => {
      dialogOpened = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      onPrint(voucher);
    } finally {
      window.setTimeout(() => {
        window.removeEventListener('beforeprint', onBeforePrint);
        if (!dialogOpened && isInIframe) {
          setPrintBlockedHint(true);
          onNotify?.('Preview အတွင်း print ကို ပိတ်ထားပါသည်။ PDF ဒေါင်းမည် ကို အသုံးပြုပါ။');
        }
      }, 350);
    }
  };

  const handleDownloadPdf = async () => {
    const el = captureRef.current;
    if (!el || downloading) return;

    setDownloading(true);
    try {
      await downloadVoucherPdf(el, voucher.voucherNo);
      onNotify?.(`${voucher.voucherNo}.pdf ကို ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ။`);
    } catch (err) {
      console.error('PDF export failed:', err);
      onNotify?.('PDF ဖန်တီးရာတွင် အမှားဖြစ်ပွားခဲ့ပါသည်။ ထပ်မံကြိုးစားပါ။');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="ဘောက်ချာအကြိုကြည့်ရှုခြင်း"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0D2B52] truncate">
              ဘောက်ချာနံပါတ် — <span className="font-mono tabular-nums">{voucher.voucherNo}</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              A4 စာရွက်တစ်ရွက် (အပေါ်ပိုင်း Sale Slip · အောက်ပိုင်း Delivery Slip)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {onEdit ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(voucher);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0D2B52] hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="h-4 w-4" />
                <span className="hidden sm:inline">ပြင်ဆင်မည်</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D2B52] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#163C6E] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{downloading ? 'ဖန်တီးနေသည်...' : 'PDF ဒေါင်းမည်'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#EA580C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>ပရင့်ထုတ်မည်</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ပိတ်မည်"
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          className={`px-4 sm:px-6 py-2.5 border-b text-xs leading-relaxed ${
            printBlockedHint
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          {printBlockedHint ? (
            <span>
              <strong>သတိပြုရန် — </strong>
              ယခု preview window (iframe) အတွင်းတွင် browser က <strong>ပရင့်ထုတ်မည်</strong> ကို ပိတ်ထားပါသည်။ <strong>PDF ဒေါင်းမည်</strong> ကို နှိပ်၍ ထုတ်ယူပါ သို့မဟုတ် အက်ပ်ကို browser tab အသစ်တွင် ဖွင့်ပြီး ပရင့်ထုတ်ပါ။
            </span>
          ) : (
            <span>
              ပရင့်မျက်နှာပြင် မပေါ်ပါက <strong>PDF ဒေါင်းမည်</strong> ကို နှိပ်ပြီး ဖုန်း သို့မဟုတ် ကွန်ပျူတာမှ A4 အပြည့် ထုတ်ယူနိုင်ပါသည်။
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
          <div className="max-w-[680px] mx-auto">
            <ScaledVoucherPreview data={voucher} />
          </div>
        </div>

        {/* Off-screen unscaled A4 DOM node captured cleanly for high-res PDF download */}
        <div
          aria-hidden="true"
          className="fixed -left-[10000px] top-0 pointer-events-none"
          style={{ width: '794px', height: '1122px' }}
        >
          <div ref={captureRef} style={{ width: '794px', height: '1122px', background: '#ffffff' }}>
            <VoucherSlipSheet data={voucher} />
          </div>
        </div>
      </div>
    </div>
  );
}
