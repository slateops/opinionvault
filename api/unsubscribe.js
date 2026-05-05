/* ============================================================
   OpinionVault — Unsubscribe Endpoint
   GET /api/unsubscribe?email=user@example.com
   ============================================================ */

const { kv } = require('@vercel/kv');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = (req.query.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).send(unsubPage('Invalid link', 'No email address found in the unsubscribe link.', false));
  }

  try {
    let subscribers = (await kv.get('ov_subscribers')) || [];
    const before = subscribers.length;
    subscribers = subscribers.filter(s => s.email !== email);

    if (subscribers.length === before) {
      return res.status(200).send(unsubPage('Already Unsubscribed', `${email} is not on our mailing list.`, true));
    }

    await kv.set('ov_subscribers', subscribers);
    await kv.set('ov_subscriber_count', subscribers.length);

    return res.status(200).send(unsubPage('Unsubscribed', `${email} has been removed from our mailing list. You won't receive any more emails from us.`, true));
  } catch (err) {
    console.error('Unsubscribe error:', err);
    return res.status(500).send(unsubPage('Error', 'Something went wrong. Please contact support@opinionvault.com.', false));
  }
};

function unsubPage(title, message, success) {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Unsubscribe — OpinionVault</title>
<style>
  body { margin:0; padding:40px 20px; background:#0f172a; font-family:'Segoe UI',sans-serif; color:#e2e8f0; }
  .box { max-width:500px; margin:0 auto; text-align:center; background:#1e293b; border:1px solid #334155; border-radius:16px; padding:40px; }
  h1 { color:${success ? '#22c55e' : '#ef4444'}; font-size:24px; margin:0 0 12px; }
  p { color:#94a3b8; font-size:16px; line-height:1.6; margin:0 0 24px; }
  a { color:#0d9488; text-decoration:none; }
</style>
</head><body>
  <div class="box">
    <h1>${success ? '✓' : '✗'} ${title}</h1>
    <p>${message}</p>
    <a href="${process.env.SITE_URL || 'https://opinionvault.com'}">← Back to OpinionVault</a>
  </div>
</body></html>`;
}
