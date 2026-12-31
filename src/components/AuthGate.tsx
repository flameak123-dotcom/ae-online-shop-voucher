import { useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogOut, ShieldAlert } from 'lucide-react';
import { SHOP_INFO } from '../constants/shop';
import { auth, googleProvider } from '../firebase';

interface AuthGateProps {
  mode: 'signin' | 'denied';
  user?: User | null;
}

export function AuthGate({ mode, user }: AuthGateProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setErrorMsg('Google အကောင့်ဖြင့် ဝင်ရောက်၍ မရပါ။ ထပ်မံကြိုးစားကြည့်ပါ။');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOut(auth);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F6F9] px-4 py-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="bg-[#0D2B52] px-8 py-8 flex flex-col items-center text-center">
          <img
            src={SHOP_INFO.logoUrl}
            alt={SHOP_INFO.name}
            referrerPolicy="no-referrer"
            className="h-24 w-24 rounded-xl object-contain bg-[#0D2B52] mb-4"
          />
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            {SHOP_INFO.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-200 tabular-nums">{SHOP_INFO.phones}</p>
        </div>

        <div className="px-8 py-7">
          {mode === 'signin' ? (
            <div className="text-center">
              <h2 className="text-lg font-semibold text-[#0D2B52]">
                ဘောက်ချာစနစ်သို့ ဝင်ရောက်ပါ
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                ဆိုင်အရောင်းဘောက်ချာများကို ဖုန်းနှင့် ကွန်ပျူတာများကြား အလိုအလျောက်ချိတ်ဆက်သိမ်းဆည်းရန် ခွင့်ပြုထားသော Google အကောင့်ဖြင့် ဝင်ရောက်ပါ။
              </p>

              {errorMsg ? (
                <p className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </p>
              ) : null}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-lg bg-[#0D2B52] px-5 py-3 text-sm font-semibold text-white hover:bg-[#163C6E] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.18v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{loading ? 'ဝင်ရောက်နေသည်...' : 'Google ဖြင့် ဝင်ရောက်မည်'}</span>
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-[#0D2B52]">ဝင်ရောက်ခွင့် မရှိပါ</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                ယခုဝင်ရောက်ထားသော အကောင့်သည် {SHOP_INFO.name} ဘောက်ချာစနစ်ကို အသုံးပြုရန် ခွင့်ပြုစာရင်းတွင် မပါဝင်သေးပါ။
              </p>
              {user?.email ? (
                <p className="mt-3 font-mono text-xs text-slate-700 bg-slate-100 rounded-md px-3 py-2 break-all">
                  {user.email}
                </p>
              ) : null}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={loading}
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#0D2B52] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>အခြားအကောင့်ဖြင့် ပြောင်းဝင်မည်</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
