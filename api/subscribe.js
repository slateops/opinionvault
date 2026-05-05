/* ============================================================
   OpinionVault — Subscriber Signup Endpoint
   POST /api/subscribe   { email: "user@example.com" }
   ============================================================
   Stores subscribers in Vercel KV.
   Env vars: KV_REST_API_URL, KV_REST_API_TOKEN
   ============================================================ */

const { kv } = require('@vercel/kv');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

module.exports = async function handler(req, res) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).setHeader('Access-Control-Allow-Origin', '*')
      .setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
      .setHeader('Access-Control-Allow-Headers', 'Content-Type')
      .end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { email } = req.body || {};

    // Validate email
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    const trimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Get existing subscribers
    let subscribers = (await kv.get('ov_subscribers')) || [];

    // Check for duplicate
    if (subscribers.some(s => s.email === trimmed)) {
      return res.status(409).json({ error: 'Email already subscribed' });
    }

    // Add subscriber
    subscribers.push({
      email: trimmed,
      subscribedAt: new Date().toISOString(),
      tier: 'free',
    });

    await kv.set('ov_subscribers', subscribers);

    // Track count for analytics
    const count = subscribers.length;
    await kv.set('ov_subscriber_count', count);

    return res.status(200).json({
      success: true,
      message: 'Subscribed! Weekly previews start next Monday.',
      subscriberCount: count,
    });
  } catch (err) {
    console.error('Subscribe error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
