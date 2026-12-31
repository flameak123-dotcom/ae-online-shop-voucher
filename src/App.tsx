import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { ClipboardList, FilePlus2, LogOut } from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PrintModal } from './components/PrintModal';
import { SalesRecord } from './components/SalesRecord';
import { VoucherForm } from './components/VoucherForm';
import { VoucherSlipSheet } from './components/VoucherSlipPrint';
import { SHOP_INFO } from './constants/shop';
import { auth, isAuthorizedEmail } from './firebase';
import { deleteVoucher, subscribeVouchers } from './services/voucherService';
import type { ActiveTab, Voucher } from './types/voucher';

function VoucherApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('new');

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [vouchersLoading, setVouchersLoading] = useState(true);
  const [vouchersError, setVouchersError] = useState('');

  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [viewingVoucher, setViewingVoucher] = useState<Voucher | null>(null);
  const [printingVoucher, setPrintingVoucher] = useState<Voucher | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(''), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const authorized = Boolean(user && isAuthorizedEmail(user.email, user.emailVerified));

  useEffect(() => {
    if (!authReady || !authorized) {
      setVouchers([]);
      setVouchersLoading(false);
      return;
    }

    setVouchersLoading(true);
    setVouchersError('');
    const unsub = subscribeVouchers(
      (list) => {
        setVouchers(list);
        setVouchersLoading(false);
      },
      (err) => {
        setVouchersLoading(false);
        const msg = err.message || '';
        if (msg.includes('Missing or insufficient permissions')) {
          setVouchersError('ဘောက်ချာမှတ်တမ်းများ ဖတ်ယူခွင့် မရှိပါ။ ခွင့်ပြုထားသော Gmail အကောင့်ဖြင့် ဝင်ရောက်ပါ။');
        } else {
          setVouchersError('မှတ်တမ်းများ ဖတ်ယူရာတွင် အမှားဖြစ်ပွားခဲ့ပါသည်။');
        }
      },
    );

    return unsub;
  }, [authReady, authorized]);

  const handleTriggerPrint = (voucher: Voucher) => {
    // Commit the A4 print portal and preview modal synchronously inside the user gesture
    // so both native Print and PDF Download fallback work across phones, desktops, and iframes.
    flushSync(() => {
      setViewingVoucher(voucher);
      setPrintingVoucher(voucher);
    });
    try {
      window.print();
    } catch {
      // Fallback Print & PDF Download buttons remain open inside PrintModal
    }
  };

  const handleSaved = (saved: Voucher, shouldPrint: boolean, wasEdit: boolean) => {
    setEditingVoucher(null);
    setFormKey((k) => k + 1);
    showToast(
      wasEdit
        ? `ဘောက်ချာ ${saved.voucherNo} ကို ပြင်ဆင်သိမ်းဆည်းပြီးပါပြီ။`
        : `ဘောက်ချာ ${saved.voucherNo} ကို သိမ်းဆည်းပြီးပါပြီ။`,
    );

    if (shouldPrint) {
      // Always show PrintModal so users have both one-tap Print and PDF Download
      flushSync(() => {
        setViewingVoucher(saved);
        setPrintingVoucher(saved);
      });
      try {
        window.print();
      } catch {
        // Fallback buttons remain visible inside PrintModal
      }
    } else if (wasEdit) {
      setActiveTab('records');
    }
  };

  const handleStartEdit = (voucher: Voucher) => {
    setEditingVoucher(voucher);
    setFormKey((k) => k + 1);
    setActiveTab('new');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingVoucher(null);
    setFormKey((k) => k + 1);
  };

  const handleDelete = async (voucherId: string) => {
    try {
      await deleteVoucher(voucherId);
      if (editingVoucher?.id === voucherId) {
        setEditingVoucher(null);
        setFormKey((k) => k + 1);
      }
      showToast('ဘောက်ချာကို ဖျက်ပြီးပါပြီ။');
    } catch {
      showToast('ဘောက်ချာဖျက်ရာတွင် အမှားဖြစ်ပွားခဲ့ပါသည်။');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F6F9] px-4">
        <img
          src={SHOP_INFO.logoUrl}
          alt={SHOP_INFO.name}
          referrerPolicy="no-referrer"
          className="h-16 w-16 rounded-xl object-contain bg-[#0D2B52] mb-4"
        />
        <p className="text-sm font-medium text-slate-600">စစ်ဆေးနေသည်...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate mode="signin" />;
  }

  if (!authorized) {
    return <AuthGate mode="denied" user={user} />;
  }

  return (
    <>
      <div className="min-h-screen flex flex-col bg-[#F4F6F9] no-print">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('new');
              if (editingVoucher) handleCancelEdit();
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={SHOP_INFO.logoUrl}
              alt={SHOP_INFO.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-md object-contain bg-[#0D2B52] shrink-0"
            />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0D2B52] whitespace-nowrap">
              {SHOP_INFO.name}
            </span>
          </button>

          {/* Zone 2: Desktop primary navigation */}
          <nav className="hidden md:flex items-center gap-6" aria-label="ပင်မမီနူး">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`inline-flex items-center gap-2 py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'new'
                  ? 'border-[#F97316] text-[#0D2B52] font-semibold'
                  : 'border-transparent text-slate-600 hover:text-[#0D2B52]'
              }`}
            >
              <FilePlus2 className="h-4 w-4" />
              <span>ဘောက်ချာအသစ်</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('records')}
              className={`inline-flex items-center gap-2 py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'records'
                  ? 'border-[#F97316] text-[#0D2B52] font-semibold'
                  : 'border-transparent text-slate-600 hover:text-[#0D2B52]'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              <span>အရောင်းမှတ်တမ်း</span>
            </button>
          </nav>

          {/* Zone 3: Sign Out */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden lg:inline text-xs text-slate-500 max-w-[180px] truncate">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D2B52] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>ထွက်မည်</span>
            </button>
          </div>
        </header>

        {isOffline ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-center text-xs font-medium text-amber-900">
            အင်တာနက်လိုင်း ပြတ်တောက်နေပါသည် — သိမ်းထားပြီးသား မှတ်တမ်းများကို ကြည့်ရှုနိုင်ပြီး လိုင်းပြန်ရပါက အလိုအလျောက်ချိတ်ဆက်ပါမည်။
          </div>
        ) : null}

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-5 pb-20 md:pb-10">
          {activeTab === 'new' ? (
            <VoucherForm
              key={formKey}
              editingVoucher={editingVoucher}
              onCancelEdit={handleCancelEdit}
              onSaved={handleSaved}
            />
          ) : (
            <SalesRecord
              vouchers={vouchers}
              loading={vouchersLoading}
              error={vouchersError}
              onView={(v) => setViewingVoucher(v)}
              onPrint={handleTriggerPrint}
              onEdit={handleStartEdit}
              onDelete={handleDelete}
              onCreateNew={() => {
                setEditingVoucher(null);
                setFormKey((k) => k + 1);
                setActiveTab('new');
              }}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar (56px, total sticky mobile chrome stays <= 15%) */}
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-2"
          aria-label="မိုဘိုင်းမီနူး"
        >
          <button
            type="button"
            onClick={() => setActiveTab('new')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer ${
              activeTab === 'new' ? 'text-[#EA580C] font-semibold' : 'text-slate-600'
            }`}
          >
            <FilePlus2 className="h-5 w-5" />
            <span>ဘောက်ချာအသစ်</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer ${
              activeTab === 'records' ? 'text-[#EA580C] font-semibold' : 'text-slate-600'
            }`}
          >
            <ClipboardList className="h-5 w-5" />
            <span>အရောင်းမှတ်တမ်း</span>
          </button>
        </nav>

        {/* View / Reprint Modal */}
        <PrintModal
          voucher={viewingVoucher}
          onClose={() => setViewingVoucher(null)}
          onPrint={handleTriggerPrint}
          onEdit={handleStartEdit}
          onNotify={showToast}
        />

        {/* Transient Burmese Toast */}
        {toastMsg ? (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-[#0D2B52] px-4 py-2.5 text-sm font-medium text-white shadow-lg whitespace-nowrap max-w-[92vw] truncate"
          >
            {toastMsg}
          </div>
        ) : null}
      </div>

      {/* Dedicated A4 Print Portal — rendered cleanly ONLY during browser printing */}
      {printingVoucher ? (
        <div className="print-only-portal">
          <VoucherSlipSheet data={printingVoucher} />
        </div>
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VoucherApp />
    </ErrorBoundary>
  );
}
