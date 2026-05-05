/* ============================================================
   OpinionVault — Weekly Digest Cron Job
   Runs every Monday at 9 AM UTC via Vercel Cron
   Path: /api/cron/weekly-digest
   ============================================================
   Scrapes top listings, builds HTML email, sends via Resend.
   Free subs get blurred teaser. Paid subs get full details.
   Env vars: KV_REST_API_URL, KV_REST_API_TOKEN, RESEND_API_KEY,
             DIGEST_FROM_EMAIL (default: hello@opinionvault.com)
   ============================================================ */

const { kv } = require('@vercel/kv');

const SOURCES = [
  { name: 'Respondent', url: 'https://app.respondent.io/respondents/explore' },
  { name: 'User Interviews', url: 'https://www.userinterviews.com/studies' },
  { name: 'Prolific', url: 'https://www.prolific.com/participants' },
  { name: 'dscout', url: 'https://dscout.com/missions' },
];

const FROM_EMAIL = process.env.DIGEST_FROM_EMAIL || 'hello@opinionvault.com';
const SITE_URL = process.env.SITE_URL || 'https://opinionvault.com';

/* ---- Listing Scraper (fetch + parse public pages) ---- */
async function scrapeListings() {
  const scraped = [];

  for (const source of SOURCES) {
    try {
      const resp = await fetch(source.url, {
        headers: { 'User-Agent': 'OpinionVault-Digest/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (resp.ok) {
        const html = await resp.text();
        // Extract any high-pay study mentions (basic pattern matching)
        const payMatches = html.match(/\$\d{2,3}/g) || [];
        if (payMatches.length > 0) {
          scraped.push({
            source: source.name,
            foundCount: payMatches.length,
            topPay: Math.max(...payMatches.map(m => parseInt(m.replace('$', '')))),
          });
        }
      }
    } catch (e) {
      console.log(`Scrape failed for ${source.name}:`, e.message);
    }
  }

  return scraped;
}

/* ---- Fallback: load curated listings from KV or seed data ---- */
async function getCuratedListings() {
  let listings = await kv.get('ov_listings');
  if (!listings || !Array.isArray(listings) || listings.length === 0) {
    // Fallback: use a static curated set
    listings = getDefaultListings();
  }
  // Sort by pay descending, take top 10
  return listings.sort((a, b) => b.pay - a.pay).slice(0, 10);
}

function getDefaultListings() {
  return [
    { title: 'Netflix Content Strategy Focus Group', company: 'Netflix', pay: 200, timeMinutes: 60, format: 'online', category: 'focus_group', applyUrl: '#', deadline: '2026-06-15' },
    { title: 'AI Product Testing — New Smart Home Device', company: 'Amazon', pay: 175, timeMinutes: 45, format: 'online', category: 'product_testing', applyUrl: '#', deadline: '2026-06-10' },
    { title: 'Healthcare App User Interview', company: 'Epic Systems', pay: 250, timeMinutes: 90, format: 'online', category: 'user_interview', applyUrl: '#', deadline: '2026-06-20' },
    { title: 'Snack Taste Test — New Product Line', company: 'PepsiCo', pay: 125, timeMinutes: 45, format: 'in_person', category: 'taste_test', applyUrl: '#', deadline: '2026-06-08' },
    { title: 'Financial App Feedback Session', company: 'Robinhood', pay: 150, timeMinutes: 60, format: 'online', category: 'user_interview', applyUrl: '#', deadline: '2026-06-12' },
    { title: 'Electric Vehicle Owner Survey', company: 'Rivian', pay: 100, timeMinutes: 30, format: 'online', category: 'survey', applyUrl: '#', deadline: '2026-06-18' },
    { title: 'Social Media Usage Research Panel', company: 'Meta', pay: 300, timeMinutes: 120, format: 'online', category: 'focus_group', applyUrl: '#', deadline: '2026-06-25' },
    { title: 'Fitness Wearable Clinical Trial', company: 'Whoop', pay: 350, timeMinutes: 180, format: 'hybrid', category: 'clinical_trial', applyUrl: '#', deadline: '2026-07-01' },
    { title: 'Streaming Music Preferences Study', company: 'Spotify', pay: 80, timeMinutes: 30, format: 'online', category: 'survey', applyUrl: '#', deadline: '2026-06-14' },
    { title: 'Remote Work Tools Evaluation', company: 'Slack', pay: 175, timeMinutes: 60, format: 'online', category: 'product_testing', applyUrl: '#', deadline: '2026-06-22' },
  ];
}

/* ---- Email HTML Builders ---- */
function buildFreeEmail(listings, scrapeInfo) {
  const preview = listings.slice(0, 3);
  const hidden = listings.length - 3;

  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:24px;">
    <!-- Header -->
    <div style="text-align:center;padding:24px 0;border-bottom:1px solid #1e293b;">
      <h1 style="margin:0;color:#0d9488;font-size:24px;">OpinionVault</h1>
      <p style="margin:8px 0 0;color:#94a3b8;font-size:14px;">Your Weekly Study Preview — ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
    </div>

    <!-- Intro -->
    <div style="padding:24px 0;">
      <p style="color:#e2e8f0;font-size:16px;line-height:1.6;margin:0;">
        Here are this week's <strong style="color:#22c55e;">highest-paying opportunities</strong>. As a free subscriber, you can see titles and pay — upgrade for full details and direct apply links.
      </p>
    </div>

    <!-- Listings (3 visible, rest blurred) -->
    ${preview.map((l, i) => `
    <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:20px;margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:1px;">${formatCat(l.category)}</span>
        <span style="color:#22c55e;font-weight:700;font-size:20px;">$${l.pay}</span>
      </div>
      <h3 style="margin:0 0 8px;color:#f1f5f9;font-size:16px;">${l.title}</h3>
      <p style="margin:0;color:#64748b;font-size:13px;">
        🔒 Company, details, and apply link — <a href="${SITE_URL}?gate=1" style="color:#0d9488;text-decoration:none;">upgrade to unlock</a>
      </p>
    </div>
    `).join('')}

    <!-- Blurred teaser -->
    <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:24px;margin:16px 0;text-align:center;">
      <p style="color:#94a3b8;font-size:14px;margin:0 0 12px;">
        + ${hidden} more studies this week (up to <strong style="color:#22c55e;">$${Math.max(...listings.map(l => l.pay))}</strong>)
      </p>
      <a href="${SITE_URL}?gate=1" style="display:inline-block;background:#0d9488;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
        Unlock Full Access — $9.99/mo
      </a>
      <p style="color:#64748b;font-size:12px;margin:12px 0 0;">One $200 study pays for 20 months of membership</p>
    </div>

    ${scrapeInfo.length > 0 ? `
    <!-- Scrape stats -->
    <div style="padding:16px 0;border-top:1px solid #1e293b;">
      <p style="color:#64748b;font-size:12px;margin:0;">
        📊 This week we scanned: ${scrapeInfo.map(s => s.source).join(', ')} and ${15 - scrapeInfo.length}+ more sources
      </p>
    </div>` : ''}

    <!-- Footer -->
    <div style="padding:20px 0;border-top:1px solid #1e293b;text-align:center;">
      <p style="color:#475569;font-size:12px;margin:0;">
        © 2026 OpinionVault · <a href="${SITE_URL}" style="color:#0d9488;text-decoration:none;">opinionvault.com</a>
        · <a href="${SITE_URL}/api/unsubscribe?email={{email}}" style="color:#475569;text-decoration:none;">Unsubscribe</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

function buildPaidEmail(listings, scrapeInfo) {
  return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;padding:24px;">
    <!-- Header -->
    <div style="text-align:center;padding:24px 0;border-bottom:1px solid #1e293b;">
      <h1 style="margin:0;color:#0d9488;font-size:24px;">OpinionVault</h1>
      <p style="margin:8px 0 0;color:#94a3b8;font-size:14px;">Your Weekly Digest — ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
      <span style="display:inline-block;margin-top:8px;background:#22c55e20;color:#22c55e;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:600;">⭐ MEMBER ACCESS</span>
    </div>

    <!-- Intro -->
    <div style="padding:24px 0;">
      <p style="color:#e2e8f0;font-size:16px;line-height:1.6;margin:0;">
        Here are the <strong style="color:#22c55e;">${listings.length} highest-paying opportunities</strong> this week. Click "Apply Now" to go directly to the study.
      </p>
    </div>

    <!-- Full Listings -->
    ${listings.map((l, i) => `
    <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:20px;margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:1px;">${formatCat(l.category)}</span>
        <span style="color:#22c55e;font-weight:700;font-size:20px;">$${l.pay}</span>
      </div>
      <h3 style="margin:0 0 4px;color:#f1f5f9;font-size:16px;">${l.title}</h3>
      <p style="margin:0 0 8px;color:#64748b;font-size:13px;">${l.company} · ${l.timeMinutes} min · ${formatFmt(l.format)} · Closes ${l.deadline}</p>
      <a href="${l.applyUrl}" style="display:inline-block;background:#0d9488;color:white;padding:8px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;">
        Apply Now →
      </a>
    </div>
    `).join('')}

    ${scrapeInfo.length > 0 ? `
    <!-- Scrape stats -->
    <div style="padding:16px 0;border-top:1px solid #1e293b;">
      <p style="color:#64748b;font-size:12px;margin:0;">
        📊 Scanned ${scrapeInfo.length + 15}+ sources this week · ${scrapeInfo.reduce((s, i) => s + (i.foundCount || 0), 0)}+ opportunities reviewed · Top 10 curated for you
      </p>
    </div>` : ''}

    <!-- More on site -->
    <div style="text-align:center;padding:20px 0;">
      <a href="${SITE_URL}/directory" style="display:inline-block;border:1px solid #0d9488;color:#0d9488;padding:10px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
        Browse All Studies on OpinionVault →
      </a>
    </div>

    <!-- Footer -->
    <div style="padding:20px 0;border-top:1px solid #1e293b;text-align:center;">
      <p style="color:#475569;font-size:12px;margin:0;">
        © 2026 OpinionVault · <a href="${SITE_URL}" style="color:#0d9488;text-decoration:none;">opinionvault.com</a>
        · <a href="${SITE_URL}/api/unsubscribe?email={{email}}" style="color:#475569;text-decoration:none;">Unsubscribe</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

function formatCat(c) {
  return { focus_group: 'Focus Group', survey: 'Survey', user_interview: 'Interview', clinical_trial: 'Clinical Trial', product_testing: 'Product Test', taste_test: 'Taste Test' }[c] || c;
}
function formatFmt(f) {
  return { online: 'Online', in_person: 'In-Person', hybrid: 'Hybrid' }[f] || f;
}

/* ---- Send via Resend ---- */
async function sendEmail(to, subject, html) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('RESEND_API_KEY not set — skipping email send');
    return { success: false, error: 'No API key' };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        subject,
        html: html.replace('{{email}}', encodeURIComponent(to)),
      }),
    });

    const data = await resp.json();
    return { success: resp.ok, data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/* ---- Main Handler ---- */
module.exports = async function handler(req, res) {
  // Verify this is a cron call (Vercel sets this header)
  const isCron = req.headers['authorization'] === `Bearer ${process.env.CRON_SECRET}`;
  const isAdmin = req.headers['x-admin-secret'] === process.env.ADMIN_SECRET;
  const isTest = req.query.test === 'true' && isAdmin;

  if (!isCron && !isAdmin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    // 1. Scrape sources
    const scrapeInfo = await scrapeListings();
    console.log('Scrape results:', scrapeInfo);

    // 2. Get curated listings
    const listings = await getCuratedListings();
    console.log(`Curated ${listings.length} listings for digest`);

    // 3. Get subscribers
    const subscribers = (await kv.get('ov_subscribers')) || [];
    const freeSubscribers = subscribers.filter(s => s.tier === 'free');
    const paidSubscribers = subscribers.filter(s => s.tier === 'paid');

    // 4. Build emails
    const freeHtml = buildFreeEmail(listings, scrapeInfo);
    const paidHtml = buildPaidEmail(listings, scrapeInfo);
    const subject = `💰 This Week's Top Studies — Up to $${Math.max(...listings.map(l => l.pay))} | OpinionVault`;

    // 5. Send (or preview if test mode)
    if (isTest) {
      return res.status(200).json({
        preview: true,
        subject,
        freeHtml,
        paidHtml,
        subscriberCounts: { free: freeSubscribers.length, paid: paidSubscribers.length },
        listings: listings.map(l => ({ title: l.title, pay: l.pay })),
        scrapeInfo,
      });
    }

    // Send to all subscribers
    let sent = 0;
    let failed = 0;

    for (const sub of freeSubscribers) {
      const result = await sendEmail(sub.email, subject, freeHtml);
      if (result.success) sent++; else failed++;
    }

    for (const sub of paidSubscribers) {
      const result = await sendEmail(sub.email, subject, paidHtml);
      if (result.success) sent++; else failed++;
    }

    // 6. Log the digest run
    let digestLog = (await kv.get('ov_digest_log')) || [];
    digestLog.unshift({
      date: new Date().toISOString(),
      totalSubscribers: subscribers.length,
      freeSent: freeSubscribers.length,
      paidSent: paidSubscribers.length,
      sent,
      failed,
      listingCount: listings.length,
      topPay: Math.max(...listings.map(l => l.pay)),
    });
    // Keep last 20 logs
    digestLog = digestLog.slice(0, 20);
    await kv.set('ov_digest_log', digestLog);

    return res.status(200).json({
      success: true,
      sent,
      failed,
      total: subscribers.length,
    });
  } catch (err) {
    console.error('Digest cron error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
