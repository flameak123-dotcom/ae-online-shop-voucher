# Security Specification — AE Online Shop Voucher App

## 1. Data Invariants
1. Only authenticated Google users whose email is **verified** (`email_verified == true`) and explicitly listed in `allowedEmails()` (`['flameak123@gmail.com', 'arkarmin6820@gmail.com', 'eieimonkhine230898@gmail.com', 'ariel682023@gmail.com']`) may read or write any document in `/vouchers` or `/counters`.
2. Every voucher document ID and counter document ID must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars (`dateKey` must match `^\d{6}$`).
3. Every voucher must contain the exact 15 required keys with zero shadow/extra fields.
4. `total >= 0`, `deposit >= 0`, `deposit <= total`, and `balance == total - deposit` on every create and update.
5. `items` is strictly bounded (`1 <= items.size() <= 30`) and element 0 is validated for required keys and numeric/string bounds.
6. `voucherNo`, `createdByUid`, `createdByEmail`, and `createdAt` are immutable after creation.
7. `createdAt` and `updatedAt` must equal `request.time`.
8. Counter documents (`/counters/{dateKey}`) may only start at `seq == 1` on create and increment strictly by `+1` on update; listing or deleting counters is forbidden.
9. All customer PII (`customerName`, `customerPhone`, `customerAddress`) is strictly restricted to verified allowlisted shop accounts.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield `PERMISSION_DENIED`)
1. **Unauthenticated read/list** on `/vouchers` (`auth = null`).
2. **Unauthorized verified email** (`attacker@gmail.com`, `email_verified: true`) reading or writing `/vouchers`.
3. **Email spoofing** (`flameak123@gmail.com` with `email_verified: false`).
4. **Shadow field injection** on create: adding `isAdmin: true` or `extraNote: "hack"`.
5. **Identity spoofing**: creating a voucher with `createdByUid: "other-user-uid"`.
6. **Email field spoofing**: creating a voucher with `createdByEmail: "other@gmail.com"`.
7. **Tampered balance math**: `total: 10000, deposit: 2000, balance: 0`.
8. **Negative deposit / overpayment**: `total: 10000, deposit: 15000, balance: -5000`.
9. **Empty items array or oversized array**: `items: []` or `items.length === 31`.
10. **Immutable field mutation on update**: modifying `voucherNo`, `createdAt`, or `createdByUid`.
11. **Client-forged timestamp**: `createdAt: new Date('2020-01-01')` instead of `request.time`.
12. **Counter rollback or deletion**: updating `/counters/261230` from `seq: 5` to `seq: 2`, or deleting `/counters/261230`.
