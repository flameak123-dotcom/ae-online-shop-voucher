import { useMemo, useState } from 'react';
import { Eye, Plus, Printer, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { SHOP_INFO, VOUCHER_LIMITS } from '../constants/shop';
import { createVoucher, updateVoucher } from '../services/voucherService';
import type { Voucher, VoucherItem, VoucherItemDraft } from '../types/voucher';
import {
  formatDisplayDate,
  formatMMK,
  getYangonDateString,
  normalizePhoneText,
  parseMyanmarInt,
  sanitizeNumericInput,
} from '../utils/myanmar';
import { ScaledVoucherPreview, type SlipData } from './VoucherSlipPrint';

interface VoucherFormProps {
  editingVoucher: Voucher | null;
  onCancelEdit: () => void;
  onSaved: (voucher: Voucher, shouldPrint: boolean, wasEdit: boolean) => void;
}

function makeItemKey(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyItemRow(): VoucherItemDraft {
  return {
    key: makeItemKey(),
    name: '',
    qtyText: '1',
    priceText: '',
  };
}

function buildInitialItems(editing: Voucher | null): VoucherItemDraft[] {
  if (!editing || editing.items.length === 0) {
    return [emptyItemRow()];
  }
  return editing.items.map((item) => ({
    key: makeItemKey(),
    name: item.name,
    qtyText: String(item.qty),
    priceText: String(item.price),
  }));
}

export function VoucherForm({ editingVoucher, onCancelEdit, onSaved }: VoucherFormProps) {
  const [customerName, setCustomerName] = useState(editingVoucher?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(editingVoucher?.customerPhone ?? '');
  const [customerAddress, setCustomerAddress] = useState(editingVoucher?.customerAddress ?? '');
  const [items, setItems] = useState<VoucherItemDraft[]>(() => buildInitialItems(editingVoucher));
  const [depositText, setDepositText] = useState(
    editingVoucher && editingVoucher.deposit > 0 ? String(editingVoucher.deposit) : '',
  );
  const [remark, setRemark] = useState(editingVoucher?.remark ?? '');
  const [errorMsg, setErrorMsg] = useState('');
  const [savingMode, setSavingMode] = useState<'none' | 'save' | 'print'>('none');
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  const voucherDate = editingVoucher?.voucherDate ?? getYangonDateString();

  // Live parsed items accepting both Burmese (၀-၉) and English (0-9) digits
  const parsedItems: VoucherItem[] = useMemo(() => {
    return items.map((row) => {
      const qty = parseMyanmarInt(row.qtyText);
      const price = parseMyanmarInt(row.priceText);
      return {
        name: row.name,
        qty,
        price,
        amount: qty * price,
      };
    });
  }, [items]);

  const total = useMemo(
    () => parsedItems.reduce((sum, item) => sum + item.amount, 0),
    [parsedItems],
  );
  const deposit = useMemo(() => parseMyanmarInt(depositText), [depositText]);
  const balance = total - deposit;
  const isDepositExceeded = deposit > total && total >= 0;

  const previewData: SlipData = useMemo(
    () => ({
      voucherNo: editingVoucher?.voucherNo ?? 'AE-အလိုအလျောက်',
      voucherDate,
      customerName: customerName.trim(),
      customerPhone: normalizePhoneText(customerPhone),
      customerAddress: customerAddress.trim(),
      items: parsedItems.filter((i) => i.name.trim() !== '' || i.price > 0),
      total,
      deposit: Math.min(deposit, total),
      balance: Math.max(0, balance),
      remark: remark.trim(),
    }),
    [editingVoucher, voucherDate, customerName, customerPhone, customerAddress, parsedItems, total, deposit, balance, remark],
  );

  const handleAddItem = () => {
    if (items.length >= VOUCHER_LIMITS.maxItems) {
      setErrorMsg(`ပစ္စည်းအမျိုးအစား အများဆုံး ${VOUCHER_LIMITS.maxItems} မျိုးသာ ထည့်သွင်းနိုင်ပါသည်။`);
      return;
    }
    setErrorMsg('');
    setItems((prev) => [...prev, emptyItemRow()]);
  };

  const handleRemoveItem = (key: string) => {
    setItems((prev) => {
      if (prev.length === 1) return [emptyItemRow()];
      return prev.filter((row) => row.key !== key);
    });
  };

  const handleItemChange = (key: string, field: keyof Omit<VoucherItemDraft, 'key'>, value: string) => {
    setItems((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        if (field === 'qtyText' || field === 'priceText') {
          return { ...row, [field]: sanitizeNumericInput(value) };
        }
        return { ...row, [field]: value };
      }),
    );
  };

  const handleReset = () => {
    if (editingVoucher) {
      onCancelEdit();
      return;
    }
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setItems([emptyItemRow()]);
    setDepositText('');
    setRemark('');
    setErrorMsg('');
  };

  const validateBeforeSave = (): VoucherItem[] | null => {
    if (!customerName.trim()) {
      setErrorMsg('ဝယ်သူအမည် ထည့်သွင်းပေးပါ။');
      return null;
    }
    const normalizedPhone = normalizePhoneText(customerPhone);
    if (!normalizedPhone) {
      setErrorMsg('ဝယ်သူဖုန်းနံပါတ် ထည့်သွင်းပေးပါ။');
      return null;
    }
    if (!customerAddress.trim()) {
      setErrorMsg('ပို့ဆောင်ရမည့်လိပ်စာ ထည့်သွင်းပေးပါ။');
      return null;
    }

    const filledRows = items.filter((r) => r.name.trim() !== '' || r.priceText.trim() !== '');
    if (filledRows.length === 0) {
      setErrorMsg('အနည်းဆုံး ပစ္စည်း (၁) မျိုး ထည့်သွင်းပေးပါ။');
      return null;
    }

    const validatedItems: VoucherItem[] = [];
    for (let i = 0; i < filledRows.length; i += 1) {
      const row = filledRows[i];
      const name = row.name.trim();
      const qty = parseMyanmarInt(row.qtyText);
      const price = parseMyanmarInt(row.priceText);
      if (!name) {
        setErrorMsg(`ပစ္စည်းအမှတ် (${i + 1}) ၏ အမည်ကို ထည့်သွင်းပေးပါ။`);
        return null;
      }
      if (qty < VOUCHER_LIMITS.minQty || qty > VOUCHER_LIMITS.maxQty) {
        setErrorMsg(`"${name}" ၏ အရေအတွက်သည် ၁ မှ ၉,၉၉၉ အတွင်း ဖြစ်ရပါမည်။`);
        return null;
      }
      if (price < 0 || price > VOUCHER_LIMITS.maxPrice) {
        setErrorMsg(`"${name}" ၏ ဈေးနှုန်း မမှန်ကန်ပါ။`);
        return null;
      }
      validatedItems.push({
        name,
        qty,
        price,
        amount: qty * price,
      });
    }

    const calcTotal = validatedItems.reduce((sum, item) => sum + item.amount, 0);
    if (deposit > calcTotal) {
      setErrorMsg('စရံငွေသည် စုစုပေါင်းငွေထက် မကျော်လွန်ရပါ။');
      return null;
    }

    return validatedItems;
  };

  const handleSubmit = async (shouldPrint: boolean) => {
    setErrorMsg('');
    const validatedItems = validateBeforeSave();
    if (!validatedItems) return;

    setSavingMode(shouldPrint ? 'print' : 'save');
    try {
      const payload = {
        voucherDate,
        customerName: customerName.trim(),
        customerPhone: normalizePhoneText(customerPhone),
        customerAddress: customerAddress.trim(),
        items: validatedItems,
        deposit,
        remark: remark.trim(),
      };

      const saved = editingVoucher
        ? await updateVoucher(editingVoucher, payload)
        : await createVoucher(payload);

      if (!editingVoucher) {
        setCustomerName('');
        setCustomerPhone('');
        setCustomerAddress('');
        setItems([emptyItemRow()]);
        setDepositText('');
        setRemark('');
      }

      onSaved(saved, shouldPrint, Boolean(editingVoucher));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        setErrorMsg('သိမ်းဆည်းခွင့် မရှိပါ။ ခွင့်ပြုထားသော Gmail အကောင့်ဖြင့် ဝင်ရောက်ထားခြင်း ရှိမရှိ စစ်ဆေးပါ။');
      } else if (msg.startsWith('{')) {
        setErrorMsg('ဘောက်ချာသိမ်းဆည်းရာတွင် အမှားဖြစ်ပွားခဲ့ပါသည်။ ထပ်မံကြိုးစားပါ။');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSavingMode('none');
    }
  };

  const isBusy = savingMode !== 'none';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Form Panel */}
      <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Form Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div>
            <h1 className="text-lg font-bold text-[#0D2B52]">
              {editingVoucher ? 'ဘောက်ချာ ပြင်ဆင်မည်' : 'ဘောက်ချာအသစ် ဖန်တီးမည်'}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span>
                နံပါတ်:{' '}
                <strong className="font-mono font-semibold text-[#0D2B52] tabular-nums">
                  {editingVoucher ? editingVoucher.voucherNo : 'အလိုအလျောက်ထွက်မည်'}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                ရက်စွဲ:{' '}
                <strong className="font-semibold text-[#0D2B52] tabular-nums">
                  {formatDisplayDate(voucherDate)}
                </strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMobilePreview(true)}
            className="xl:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0D2B52] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-4 w-4" />
            <span>စာရွက်ကြည့်မည်</span>
          </button>
        </div>

        {/* Fixed Shop Identity Strip (non-editable) */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-3">
          <img
            src={SHOP_INFO.logoUrl}
            alt={SHOP_INFO.name}
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-lg object-contain bg-[#0D2B52] shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#0D2B52] truncate">{SHOP_INFO.name}</p>
            <p className="text-xs text-slate-600 tabular-nums truncate">{SHOP_INFO.phones}</p>
          </div>
          <span className="ml-auto text-xs text-slate-400 whitespace-nowrap shrink-0">
            ပုံသေအချက်အလက်
          </span>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Customer Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="customerName" className="block text-sm font-medium text-[#0D2B52] mb-1.5">
                ဝယ်သူအမည် <span className="text-red-500">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                maxLength={VOUCHER_LIMITS.maxCustomerName}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="ဥပမာ - ဒေါ်မြမြ"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
              />
            </div>

            <div>
              <label htmlFor="customerPhone" className="block text-sm font-medium text-[#0D2B52] mb-1.5">
                ဖုန်းနံပါတ် <span className="text-red-500">*</span>
              </label>
              <input
                id="customerPhone"
                type="tel"
                inputMode="tel"
                maxLength={VOUCHER_LIMITS.maxCustomerPhone}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="09xxxxxxxxx သို့မဟုတ် ၀၉..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F1E33] placeholder:text-slate-400 tabular-nums focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="customerAddress" className="block text-sm font-medium text-[#0D2B52] mb-1.5">
                ပို့ဆောင်ရမည့်လိပ်စာ <span className="text-red-500">*</span>
              </label>
              <textarea
                id="customerAddress"
                rows={2}
                maxLength={VOUCHER_LIMITS.maxCustomerAddress}
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="အိမ်အမှတ်၊ လမ်း၊ ရပ်ကွက်၊ မြို့နယ်"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15 resize-none"
              />
            </div>
          </div>

          {/* Items Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-[#0D2B52]">ပစ္စည်းစာရင်း</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  မြန်မာဂဏန်း (၀-၉) သို့မဟုတ် အင်္ဂလိပ်ဂဏန်း (0-9) ဖြင့် ထည့်သွင်းနိုင်ပါသည်
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D2B52] bg-white px-3 py-2 text-xs font-semibold text-[#0D2B52] hover:bg-[#0D2B52] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>ပစ္စည်းထပ်ထည့်</span>
              </button>
            </div>

            <div className="space-y-3">
              {items.map((row, idx) => {
                const parsed = parsedItems[idx];
                return (
                  <div
                    key={row.key}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2.5 sm:space-y-0 sm:grid sm:grid-cols-12 sm:gap-2.5 sm:items-end"
                  >
                    <div className="sm:col-span-5">
                      <label className="block text-xs text-slate-600 mb-1">
                        ပစ္စည်းအမည် ({idx + 1})
                      </label>
                      <input
                        type="text"
                        maxLength={VOUCHER_LIMITS.maxItemName}
                        value={row.name}
                        onChange={(e) => handleItemChange(row.key, 'name', e.target.value)}
                        placeholder="ဥပမာ - အင်္ကျီ (L)"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
                      />
                    </div>

                    <div className="grid grid-cols-12 gap-2 sm:col-span-7 sm:items-end">
                      <div className="col-span-3">
                        <label className="block text-xs text-slate-600 mb-1">အရေအတွက်</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.qtyText}
                          onChange={(e) => handleItemChange(row.key, 'qtyText', e.target.value)}
                          placeholder="1"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-center tabular-nums text-[#0F1E33] focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
                        />
                      </div>

                      <div className="col-span-4">
                        <label className="block text-xs text-slate-600 mb-1">ဈေးနှုန်း (ကျပ်)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={row.priceText}
                          onChange={(e) => handleItemChange(row.key, 'priceText', e.target.value)}
                          placeholder="15000"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-right tabular-nums text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
                        />
                      </div>

                      <div className="col-span-3 text-right pb-2">
                        <span className="block text-[11px] text-slate-500">သင့်ငွေ</span>
                        <span className="text-sm font-semibold text-[#0D2B52] tabular-nums">
                          {formatMMK(parsed.amount)}
                        </span>
                      </div>

                      <div className="col-span-2 flex justify-end pb-0.5">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(row.key)}
                          aria-label="ဖယ်ရှားမည်"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deposit & Remark */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div>
              <label htmlFor="deposit" className="block text-sm font-medium text-[#0D2B52] mb-1.5">
                စရံငွေ (ကျပ်)
              </label>
              <input
                id="deposit"
                type="text"
                inputMode="numeric"
                value={depositText}
                onChange={(e) => setDepositText(sanitizeNumericInput(e.target.value))}
                placeholder="0 (မရှိလျှင် အလွတ်ထားပါ)"
                className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-right tabular-nums text-[#0F1E33] placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                  isDepositExceeded
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                    : 'border-slate-300 focus:border-[#0D2B52] focus:ring-[#0D2B52]/15'
                }`}
              />
              {isDepositExceeded ? (
                <p className="mt-1 text-xs text-red-600">
                  စရံငွေသည် စုစုပေါင်းငွေထက် မကျော်လွန်ရပါ။
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="remark" className="block text-sm font-medium text-[#0D2B52] mb-1.5">
                မှတ်ချက် (Delivery Slip)
              </label>
              <input
                id="remark"
                type="text"
                maxLength={VOUCHER_LIMITS.maxRemark}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="ဥပမာ - မပို့ခင် ဖုန်းဆက်ပါ"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0D2B52] focus:outline-none focus:ring-2 focus:ring-[#0D2B52]/15"
              />
            </div>
          </div>

          {/* Live Totals Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 grid grid-cols-3 gap-4 text-center sm:text-left">
            <div>
              <p className="text-xs text-slate-500">စုစုပေါင်း</p>
              <p className="mt-1 text-base sm:text-lg font-bold text-[#0F1E33] tabular-nums">
                {formatMMK(total)} <span className="text-xs font-medium text-slate-500">ကျပ်</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">စရံငွေ</p>
              <p className="mt-1 text-base sm:text-lg font-bold text-slate-700 tabular-nums">
                {formatMMK(deposit)} <span className="text-xs font-medium text-slate-500">ကျပ်</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#C2410C] font-medium">ကျန်ငွေ (ကောက်ခံရန်)</p>
              <p className={`mt-1 text-base sm:text-lg font-extrabold tabular-nums ${isDepositExceeded ? 'text-red-600' : 'text-[#0D2B52]'}`}>
                {formatMMK(balance)} <span className="text-xs font-medium text-slate-500">ကျပ်</span>
              </p>
            </div>
          </div>

          {errorMsg ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{editingVoucher ? 'မပြင်တော့ပါ' : 'အသစ်ပြန်စမည်'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={isBusy || isDepositExceeded}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D2B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163C6E] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              <span>
                {savingMode === 'save'
                  ? 'သိမ်းနေသည်...'
                  : editingVoucher
                    ? 'ပြင်ဆင်မှု သိမ်းမည်'
                    : 'သိမ်းဆည်းမည်'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={isBusy || isDepositExceeded}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F97316] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#EA580C] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              <span>
                {savingMode === 'print' ? 'သိမ်းပြီးထုတ်နေသည်...' : 'သိမ်းပြီး ပရင့်ထုတ်မည်'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Right: Desktop Live A4 Split Preview */}
      <div className="hidden xl:block xl:col-span-5 sticky top-20">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-sm font-bold text-[#0D2B52]">A4 စာရွက် အကြိုကြည့်ရှုခြင်း</span>
            <span className="text-xs text-slate-500">အပေါ် · Sale Slip / အောက် · Delivery Slip</span>
          </div>
          <div className="p-4 bg-slate-100">
            <ScaledVoucherPreview data={previewData} />
          </div>
        </div>
      </div>

      {/* Mobile Preview Drawer / Modal */}
      {showMobilePreview ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 xl:hidden no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowMobilePreview(false)}
        >
          <div
            className="w-full max-w-lg max-h-[90vh] bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="text-sm font-bold text-[#0D2B52]">A4 စာရွက် အကြိုကြည့်ရှုခြင်း</span>
              <button
                type="button"
                onClick={() => setShowMobilePreview(false)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="ပိတ်မည်"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-100 p-3">
              <ScaledVoucherPreview data={previewData} />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
