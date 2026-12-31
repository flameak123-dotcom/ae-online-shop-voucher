/**
 * Security Rules Verification Cases (mapped to security_spec.md Dirty Dozen)
 *
 * To execute with @firebase/rules-unit-testing + Firestore emulator:
 * 1. Start emulator with firestore.rules
 * 2. Assert every case below resolves to PERMISSION_DENIED (except positive cases).
 */
export const SECURITY_TEST_CASES = [
  { id: 1, name: 'Unauthenticated read/list on /vouchers', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unauthorized verified Gmail read/write on /vouchers', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Allowlisted Gmail with email_verified=false', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field (isAdmin: true) injected on voucher create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Identity spoof (createdByUid != auth.uid)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Email spoof (createdByEmail != auth.token.email.lower())', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Tampered balance math (balance != total - deposit)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Deposit greater than total (negative balance)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Empty items array or >30 items array', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Mutating immutable voucherNo/createdAt/createdByUid on update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Client-forged createdAt instead of serverTimestamp()', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Counter seq rollback or deletion on /counters/{dateKey}', expected: 'PERMISSION_DENIED' },
] as const;
