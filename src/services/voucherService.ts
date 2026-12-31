import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { VOUCHER_LIMITS } from '../constants/shop';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type { Voucher, VoucherItem } from '../types/voucher';
import { getYangonDateKey, getYangonDateString } from '../utils/myanmar';

export interface VoucherPayloadInput {
  voucherDate?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: VoucherItem[];
  deposit: number;
  remark: string;
}

const VOUCHERS_COLLECTION = 'vouchers';
const COUNTERS_COLLECTION = 'counters';

function sanitizeVoucherData(input: VoucherPayloadInput): {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: VoucherItem[];
  total: number;
  deposit: number;
  balance: number;
  remark: string;
} {
  const customerName = input.customerName.trim().slice(0, VOUCHER_LIMITS.maxCustomerName);
  const customerPhone = input.customerPhone.trim().slice(0, VOUCHER_LIMITS.maxCustomerPhone);
  const customerAddress = input.customerAddress.trim().slice(0, VOUCHER_LIMITS.maxCustomerAddress);
  const remark = input.remark.trim().slice(0, VOUCHER_LIMITS.maxRemark);

  if (!customerName) {
    throw new Error('ဝယ်သူအမည် ထည့်သွင်းပါ။');
  }
  if (!customerPhone) {
    throw new Error('ဖုန်းနံပါတ် ထည့်သွင်းပါ။');
  }
  if (!customerAddress) {
    throw new Error('လိပ်စာ ထည့်သွင်းပါ။');
  }

  const items: VoucherItem[] = input.items
    .slice(0, VOUCHER_LIMITS.maxItems)
    .map((item) => {
      const name = item.name.trim().slice(0, VOUCHER_LIMITS.maxItemName);
      const qty = Math.floor(item.qty);
      const price = Math.floor(item.price);
      if (!name) {
        throw new Error('ပစ္စည်းအမည် အပြည့်အစုံ ထည့်သွင်းပါ။');
      }
      if (!Number.isFinite(qty) || qty < VOUCHER_LIMITS.minQty || qty > VOUCHER_LIMITS.maxQty) {
        throw new Error('အရေအတွက်သည် ၁ မှ ၉,၉၉၉ အတွင်း ဖြစ်ရပါမည်။');
      }
      if (!Number.isFinite(price) || price < 0 || price > VOUCHER_LIMITS.maxPrice) {
        throw new Error('ပစ္စည်းဈေးနှုန်း မမှန်ကန်ပါ။');
      }
      return {
        name,
        qty,
        price,
        amount: qty * price,
      };
    });

  if (items.length < VOUCHER_LIMITS.minItems) {
    throw new Error('အနည်းဆုံး ပစ္စည်း (၁) မျိုး ထည့်သွင်းပါ။');
  }

  const total = items.reduce((sum, item) => sum + item.amount, 0);
  if (total > VOUCHER_LIMITS.maxTotal) {
    throw new Error('စုစုပေါင်းငွေပမာဏ ခွင့်ပြုထားသည်ထက် ကျော်လွန်နေပါသည်။');
  }

  const deposit = Math.max(0, Math.floor(input.deposit));
  if (deposit > total) {
    throw new Error('စရံငွေသည် စုစုပေါင်းငွေထက် မကျော်လွန်ရပါ။');
  }

  const balance = total - deposit;

  return {
    customerName,
    customerPhone,
    customerAddress,
    items,
    total,
    deposit,
    balance,
    remark,
  };
}

function docToVoucher(id: string, data: Record<string, unknown>): Voucher {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: VoucherItem[] = rawItems.map((raw) => {
    const item = raw as Record<string, unknown>;
    const qty = Number(item.qty) || 0;
    const price = Number(item.price) || 0;
    const amount = Number(item.amount ?? qty * price) || 0;
    return {
      name: String(item.name ?? ''),
      qty,
      price,
      amount,
    };
  });

  return {
    id,
    voucherNo: String(data.voucherNo ?? ''),
    voucherDate: String(data.voucherDate ?? ''),
    customerName: String(data.customerName ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    customerAddress: String(data.customerAddress ?? ''),
    items,
    total: Number(data.total) || 0,
    deposit: Number(data.deposit) || 0,
    balance: Number(data.balance) || 0,
    remark: String(data.remark ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    createdByEmail: String(data.createdByEmail ?? ''),
    updatedByUid: String(data.updatedByUid ?? ''),
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  };
}

/**
 * Subscribe to shop vouchers in real time for cross-device sync.
 * Sorts newest-first (voucherDate desc, createdAt desc, voucherNo desc).
 */
export function subscribeVouchers(
  onData: (vouchers: Voucher[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, VOUCHERS_COLLECTION),
    orderBy('voucherDate', 'desc'),
    limit(500),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) =>
        docToVoucher(docSnap.id, docSnap.data() as Record<string, unknown>),
      );

      list.sort((a, b) => {
        if (a.voucherDate !== b.voucherDate) {
          return b.voucherDate.localeCompare(a.voucherDate);
        }
        const aTime = a.createdAt?.toMillis() ?? 0;
        const bTime = b.createdAt?.toMillis() ?? 0;
        if (aTime !== bTime) {
          return bTime - aTime;
        }
        return b.voucherNo.localeCompare(a.voucherNo);
      });

      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, VOUCHERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/**
 * Atomically allocate a sequential voucher number for today (Asia/Yangon)
 * using `/counters/{YYMMDD}` and save the new voucher in the same transaction.
 */
export async function createVoucher(input: VoucherPayloadInput): Promise<Voucher> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('ကျေးဇူးပြု၍ Google အကောင့်ဖြင့် ပြန်လည်ဝင်ရောက်ပါ။');
  }

  const clean = sanitizeVoucherData(input);
  const now = new Date();
  const voucherDate = input.voucherDate && /^\d{4}-\d{2}-\d{2}$/.test(input.voucherDate)
    ? input.voucherDate
    : getYangonDateString(now);
  const dateKey = getYangonDateKey(now);

  const counterRef = doc(db, COUNTERS_COLLECTION, dateKey);
  const voucherRef = doc(collection(db, VOUCHERS_COLLECTION));

  try {
    const voucherNo = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      let nextSeq = 1;
      if (counterSnap.exists()) {
        const currentSeq = Number(counterSnap.data().seq) || 0;
        nextSeq = currentSeq + 1;
        tx.update(counterRef, {
          seq: nextSeq,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(counterRef, {
          dateKey,
          seq: 1,
          updatedAt: serverTimestamp(),
        });
      }

      const generatedNo = `AE-${dateKey}-${String(nextSeq).padStart(4, '0')}`;
      const creatorEmail = user.email!.trim().toLowerCase();

      tx.set(voucherRef, {
        voucherNo: generatedNo,
        voucherDate,
        customerName: clean.customerName,
        customerPhone: clean.customerPhone,
        customerAddress: clean.customerAddress,
        items: clean.items,
        total: clean.total,
        deposit: clean.deposit,
        balance: clean.balance,
        remark: clean.remark,
        createdByUid: user.uid,
        createdByEmail: creatorEmail,
        updatedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return generatedNo;
    });

    return {
      id: voucherRef.id,
      voucherNo,
      voucherDate,
      customerName: clean.customerName,
      customerPhone: clean.customerPhone,
      customerAddress: clean.customerAddress,
      items: clean.items,
      total: clean.total,
      deposit: clean.deposit,
      balance: clean.balance,
      remark: clean.remark,
      createdByUid: user.uid,
      createdByEmail: user.email.trim().toLowerCase(),
      updatedByUid: user.uid,
      createdAt: Timestamp.fromDate(now),
      updatedAt: Timestamp.fromDate(now),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, VOUCHERS_COLLECTION);
  }
}

/**
 * Update mutable fields of an existing voucher (voucherNo and creator fields remain immutable).
 */
export async function updateVoucher(
  existingVoucher: Voucher,
  input: VoucherPayloadInput,
): Promise<Voucher> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('ကျေးဇူးပြု၍ Google အကောင့်ဖြင့် ပြန်လည်ဝင်ရောက်ပါ။');
  }

  const clean = sanitizeVoucherData(input);
  const voucherDate = input.voucherDate && /^\d{4}-\d{2}-\d{2}$/.test(input.voucherDate)
    ? input.voucherDate
    : existingVoucher.voucherDate;
  const docPath = `${VOUCHERS_COLLECTION}/${existingVoucher.id}`;

  try {
    await updateDoc(doc(db, VOUCHERS_COLLECTION, existingVoucher.id), {
      voucherDate,
      customerName: clean.customerName,
      customerPhone: clean.customerPhone,
      customerAddress: clean.customerAddress,
      items: clean.items,
      total: clean.total,
      deposit: clean.deposit,
      balance: clean.balance,
      remark: clean.remark,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });

    return {
      ...existingVoucher,
      voucherDate,
      customerName: clean.customerName,
      customerPhone: clean.customerPhone,
      customerAddress: clean.customerAddress,
      items: clean.items,
      total: clean.total,
      deposit: clean.deposit,
      balance: clean.balance,
      remark: clean.remark,
      updatedByUid: user.uid,
      updatedAt: Timestamp.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteVoucher(voucherId: string): Promise<void> {
  const docPath = `${VOUCHERS_COLLECTION}/${voucherId}`;
  try {
    await deleteDoc(doc(db, VOUCHERS_COLLECTION, voucherId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
