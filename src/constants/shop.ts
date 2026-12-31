/**
 * Fixed shop identity and security/schema constants for AE Online Shop.
 * Slip header values are intentionally frozen and non-editable in the UI.
 */
export const SHOP_INFO = Object.freeze({
  name: 'AE Online Shop',
  phones: '09987435972, 09792835613',
  logoUrl: '/assets/aistudio/image_1f3efe87.png',
  currencySymbol: 'ကျပ်',
  currencyCode: 'MMK',
});

/**
 * Authorized Gmail allowlist — MUST stay synchronized with `allowedEmails()` in `firestore.rules`.
 * Firestore security rules enforce this server-side; the UI list only drives helpful feedback.
 */
export const ALLOWED_EMAILS: readonly string[] = Object.freeze([
  'flameak123@gmail.com',
  'arkarmin6820@gmail.com',
  'eieimonkhine230898@gmail.com',
  'ariel682023@gmail.com',
]);

/**
 * Validation limits synchronized verbatim with `firebase-blueprint.json` and `firestore.rules`.
 */
export const VOUCHER_LIMITS = Object.freeze({
  maxCustomerName: 120,
  maxCustomerPhone: 60,
  maxCustomerAddress: 400,
  maxItemName: 150,
  minItems: 1,
  maxItems: 30,
  minQty: 1,
  maxQty: 9999,
  maxPrice: 100_000_000,
  maxTotal: 1_000_000_000,
  maxRemark: 500,
});
