# OpinionVault

> A membership-based directory of paid focus groups, market research studies, surveys, and user interviews.

## 🚀 Quick Deploy (Vercel)

1. Push this folder to a GitHub repo
2. Connect to [Vercel](https://vercel.com) → Import Project
3. Framework preset: **Other** (static + serverless functions)
4. Set environment variables (see below)
5. Deploy — done!

## 🔧 Environment Variables

Set these in your Vercel project settings → Environment Variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `RESEND_API_KEY` | Yes | API key from [resend.com](https://resend.com) (free: 100 emails/day) |
| `KV_REST_API_URL` | Yes | Vercel KV connection URL (auto-set when you create a KV store) |
| `KV_REST_API_TOKEN` | Yes | Vercel KV auth token (auto-set when you create a KV store) |
| `ADMIN_SECRET` | Yes | Secret for admin API auth (set to any strong string) |
| `CRON_SECRET` | Yes | Vercel cron secret (auto-set by Vercel for cron jobs) |
| `DIGEST_FROM_EMAIL` | No | From address for digest emails (default: `hello@opinionvault.com`) |
| `SITE_URL` | No | Your production URL (default: `https://opinionvault.com`) |

### Setting Up Vercel KV

1. In your Vercel dashboard → Storage → Create Store → KV
2. Link the store to your project
3. `KV_REST_API_URL` and `KV_REST_API_TOKEN` are auto-populated

### Setting Up Resend

1. Sign up at [resend.com](https://resend.com) (free tier: 100 emails/day)
2. Add your domain (or use their onboarding domain for testing)
3. Create an API key → paste as `RESEND_API_KEY`

## 💳 Stripe Setup

1. Create a [Stripe](https://stripe.com) account
2. Create two products/prices:
   - **Monthly**: $9.99/mo recurring
   - **Annual**: $79.99/yr recurring
3. Edit `js/stripe-config.js`:
   - Replace `pk_live_REPLACE_WITH_YOUR_KEY` with your Stripe publishable key
   - Replace `price_monthly_999` with your monthly price ID
   - Replace `price_annual_7999` with your annual price ID
4. Set up a Stripe webhook to handle `checkout.session.completed` events (for production)

### Discount Codes

Three built-in codes (configure in `js/stripe-config.js`):
- **LAUNCH50** — 50% off first month
- **FRIEND20** — 20% off any plan
- **FIRSTMONTH** — First month free

To use with real Stripe, create matching coupon codes in your Stripe dashboard.

## 📧 Weekly Email Digest

OpinionVault sends a weekly email to subscribers every **Monday at 9 AM UTC**.

- **Free subscribers**: See top 3 listings with blurred details + upgrade CTA
- **Paid subscribers**: See full top 10 listings with direct apply links
- **Powered by**: Vercel Cron + Resend + Vercel KV
- **Admin controls**: Preview digest, send test emails, manage subscribers (Admin → Email Digest tab)

### How It Works

1. `api/cron/weekly-digest.js` is triggered by Vercel Cron every Monday
2. It scrapes public listing pages from Respondent, User Interviews, Prolific, dscout
3. Falls back to curated listings from the database if scraping fails
4. Builds separate HTML emails for free vs paid subscribers
5. Sends via Resend API
6. Logs the run for the admin dashboard

## 📁 File Structure

```
├── index.html              # Landing page (hero, preview, pricing, testimonials)
├── directory.html           # Members-only study directory
├── admin.html              # Admin panel (password: ov2026admin)
├── css/style.css           # All styles
├── js/
│   ├── app.js              # Landing page logic
│   ├── directory.js        # Directory filtering, pagination, cards
│   ├── admin.js            # Admin dashboard, CRUD, stats, digest management
│   ├── auth.js             # Membership auth (localStorage MVP)
│   └── stripe-config.js    # Stripe keys and discount codes
├── api/
│   ├── subscribe.js        # POST — email signup endpoint
│   ├── subscribers.js      # GET/DELETE/PATCH — admin subscriber management
│   ├── unsubscribe.js      # GET — one-click unsubscribe
│   ├── cron/
│   │   └── weekly-digest.js # Weekly email cron job
│   └── admin/
│       └── preview-digest.js # Admin digest preview & test send
├── data/
│   └── listings.json       # 55 seed listings
├── package.json            # Dependencies (@vercel/kv)
├── vercel.json             # Deploy config + cron schedule
└── README.md
```

## 🔐 Admin Panel

- URL: `/admin`
- Password: `ov2026admin`
- **6 tabs**: Overview, Listings, Users, Discounts, Scraper, Email Digest
- Email Digest tab: subscriber management, preview digest, send test, view history, template settings

## 🎨 Design

- **Theme**: Dark SaaS (Slate #1E293B background)
- **Accent**: Deep Teal #0D9488
- **Font**: Plus Jakarta Sans
- **Key UX**: Free-tier users see blurred preview cards with visible titles/pay to drive conversion

## 🧪 Demo Mode

Without API keys configured:
- **Stripe**: Clicking "Get Access" simulates payment via localStorage
- **Email signup**: Saves to localStorage instead of Vercel KV
- **Admin digest**: Uses seed subscriber data from localStorage
- **Weekly digest**: Won't send (no RESEND_API_KEY), but preview works

## 📝 Adding Listings

### Via Admin Panel
1. Go to `/admin` and log in
2. Click "Listings" tab → "+ Add Listing"
3. Fill in the form and save

### Via JSON
Edit `data/listings.json` directly. Each listing needs:
```json
{
  "id": 56,
  "title": "Study Title",
  "company": "Company Name",
  "description": "Brief description",
  "pay": 150,
  "payType": "flat",
  "format": "online",
  "timeMinutes": 60,
  "ageMin": 18,
  "ageMax": 65,
  "region": "Nationwide",
  "state": null,
  "category": "user_interview",
  "deadline": "2026-06-30",
  "applyUrl": "https://...",
  "source": "manual",
  "featured": false,
  "clicks": 0,
  "createdAt": "2026-05-04"
}
```

## License

Private — All rights reserved.
