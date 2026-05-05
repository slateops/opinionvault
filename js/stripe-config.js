/* ============================================================
   OpinionVault - Stripe Configuration
   ============================================================
   Replace these placeholder IDs with your real Stripe price IDs
   from your Stripe Dashboard → Products → OpinionVault.
   ============================================================ */

const STRIPE_CONFIG = {
  // Your Stripe publishable key
  publishableKey: 'pk_live_REPLACE_WITH_YOUR_KEY',

  // Price IDs from Stripe Dashboard
  monthlyPriceId: 'price_monthly_999',   // $9.99/month
  annualPriceId:  'price_annual_7999',    // $79.99/year

  // Success and cancel URLs (update with your domain)
  successUrl: window.location.origin + '/directory?payment=success',
  cancelUrl:  window.location.origin + '/?payment=cancelled',

  // Discount codes (managed here or via Stripe Coupons)
  discountCodes: {
    'LAUNCH50':    { type: 'percent', amount: 50, description: '50% off first month', maxUses: 500, uses: 0, expiresAt: '2026-07-01' },
    'FRIEND20':    { type: 'percent', amount: 20, description: '20% off any plan',    maxUses: 1000, uses: 0, expiresAt: '2026-12-31' },
    'FIRSTMONTH':  { type: 'trial',   amount: 0,  description: 'First month free',    maxUses: 200,  uses: 0, expiresAt: '2026-08-01' },
  }
};
