/* ============================================================
   OpinionVault — Admin Subscribers Endpoint
   GET    /api/subscribers   → list all subscribers
   DELETE /api/subscribers   { email }  → remove subscriber
   PATCH  /api/subscribers   { email, tier }  → update tier
   ============================================================
   Requires ADMIN_SECRET header for auth.
   Env vars: KV_REST_API_URL, KV_REST_API_TOKEN, ADMIN_SECRET
   ============================================================ */

const { kv } = require('@vercel/kv');

function checkAuth(req) {
  const secret = req.headers['x-admin-secret'] || req.headers['authorization'];
  if (!secret || secret !== process.env.ADMIN_SECRET) {
    return false;
  }
  return true;
}

module.exports = async function handler(req, res) {
  // CORS
  if (req.method === 'OPTIONS') {
    return res.status(200)
      .setHeader('Access-Control-Allow-Origin', '*')
      .setHeader('Access-Control-Allow-Methods', 'GET, DELETE, PATCH, OPTIONS')
      .setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret, Authorization')
      .end();
  }

  if (!checkAuth(req)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    let subscribers = (await kv.get('ov_subscribers')) || [];

    // GET — list all subscribers
    if (req.method === 'GET') {
      const free = subscribers.filter(s => s.tier === 'free').length;
      const paid = subscribers.filter(s => s.tier === 'paid').length;
      return res.status(200).json({
        total: subscribers.length,
        free,
        paid,
        subscribers,
      });
    }

    // DELETE — remove subscriber
    if (req.method === 'DELETE') {
      const { email } = req.body || {};
      if (!email) return res.status(400).json({ error: 'Email required' });

      const before = subscribers.length;
      subscribers = subscribers.filter(s => s.email !== email.trim().toLowerCase());
      if (subscribers.length === before) {
        return res.status(404).json({ error: 'Subscriber not found' });
      }

      await kv.set('ov_subscribers', subscribers);
      await kv.set('ov_subscriber_count', subscribers.length);
      return res.status(200).json({ success: true, remaining: subscribers.length });
    }

    // PATCH — update tier
    if (req.method === 'PATCH') {
      const { email, tier } = req.body || {};
      if (!email || !tier) return res.status(400).json({ error: 'Email and tier required' });
      if (!['free', 'paid'].includes(tier)) return res.status(400).json({ error: 'Tier must be "free" or "paid"' });

      const sub = subscribers.find(s => s.email === email.trim().toLowerCase());
      if (!sub) return res.status(404).json({ error: 'Subscriber not found' });

      sub.tier = tier;
      await kv.set('ov_subscribers', subscribers);
      return res.status(200).json({ success: true, subscriber: sub });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Subscribers API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
