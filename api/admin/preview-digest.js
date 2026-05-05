/* ============================================================
   OpinionVault — Admin Digest Preview Endpoint
   GET /api/admin/preview-digest   → returns HTML preview
   POST /api/admin/send-test       → send test to admin email
   ============================================================
   Requires ADMIN_SECRET header for auth.
   ============================================================ */

const { kv } = require('@vercel/kv');

module.exports = async function handler(req, res) {
  // CORS
  if (req.method === 'OPTIONS') {
    return res.status(200)
      .setHeader('Access-Control-Allow-Origin', '*')
      .setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      .setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Secret')
      .end();
  }

  const adminSecret = req.headers['x-admin-secret'];
  if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    if (req.method === 'GET') {
      // Call the digest endpoint in preview mode
      const siteUrl = process.env.SITE_URL || req.headers.origin || 'http://localhost:3000';

      // Fetch the digest preview
      const resp = await fetch(`${siteUrl}/api/cron/weekly-digest?test=true`, {
        headers: { 'X-Admin-Secret': adminSecret },
      });

      if (!resp.ok) {
        return res.status(500).json({ error: 'Failed to generate preview' });
      }

      const data = await resp.json();
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      // Send test email to admin
      const { email } = req.body || {};
      if (!email) return res.status(400).json({ error: 'Email required' });

      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) return res.status(500).json({ error: 'RESEND_API_KEY not configured' });

      // Get preview HTML
      const siteUrl = process.env.SITE_URL || req.headers.origin || 'http://localhost:3000';
      const previewResp = await fetch(`${siteUrl}/api/cron/weekly-digest?test=true`, {
        headers: { 'X-Admin-Secret': adminSecret },
      });

      if (!previewResp.ok) {
        return res.status(500).json({ error: 'Failed to generate test email' });
      }

      const preview = await previewResp.json();

      // Send via Resend
      const fromEmail = process.env.DIGEST_FROM_EMAIL || 'hello@opinionvault.com';
      const sendResp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: `[TEST] ${preview.subject}`,
          html: preview.paidHtml.replace('{{email}}', encodeURIComponent(email)),
        }),
      });

      const sendData = await sendResp.json();
      return res.status(200).json({
        success: sendResp.ok,
        message: sendResp.ok ? `Test email sent to ${email}` : 'Send failed',
        data: sendData,
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Preview digest error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
