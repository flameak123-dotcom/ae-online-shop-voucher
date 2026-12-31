import type { Timestamp } from 'firebase/firestore';

export interface VoucherItem {
  name: string;
  qty: number;
  price: number;
  amount: number;
}

export interface Voucher {
  id: string;
  voucherNo: string;
  voucherDate: string; // YYYY-MM-DD in Asia/Yangon
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: VoucherItem[];
  total: number;
  deposit: number;
  balance: number;
  remark: string;
  createdByUid: string;
  createdByEmail: string;
  updatedByUid: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface VoucherItemDraft {
  key: string;
  name: string;
  qtyText: string;
  priceText: string;
}

export interface VoucherFormState {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  items: VoucherItemDraft[];
  depositText: string;
  remark: string;
}

export type FilterPreset = 'all' | 'today' | 'month' | 'range';
export type ActiveTab = 'new' | 'records';
