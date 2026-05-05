/* ============================================================
   OpinionVault - Admin Panel Logic
   ============================================================ */

const OVAdmin = (function() {
  'use strict';

  const ADMIN_PASS = 'ov2026admin';
  const ADMIN_KEY = 'ov_admin_auth';

  let allListings = [];
  let users = [];
  let discountCodes = [];
  let currentTab = 'overview';

  /** Escape HTML entities to prevent XSS */
  function esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
  }

  function isAuthenticated() { return localStorage.getItem(ADMIN_KEY) === 'true'; }

  function login() {
    const input = document.getElementById('admin-password');
    if (input.value === ADMIN_PASS) {
      localStorage.setItem(ADMIN_KEY, 'true');
      showDashboard();
    } else {
      input.style.borderColor = 'var(--danger)';
      input.placeholder = 'Wrong password';
      input.value = '';
    }
  }

  function logout() {
    localStorage.removeItem(ADMIN_KEY);
    window.location.reload();
  }

  async function loadData() {
    try {
      const r = await fetch('data/listings.json');
      allListings = await r.json();
    } catch(e) { allListings = []; }

    // Load users from localStorage (simulated)
    users = JSON.parse(localStorage.getItem('ov_admin_users') || 'null') || generateSeedUsers();
    localStorage.setItem('ov_admin_users', JSON.stringify(users));

    // Load discount codes
    discountCodes = JSON.parse(localStorage.getItem('ov_admin_codes') || 'null') || [
      { code: 'LAUNCH50', type: 'percent', amount: 50, description: '50% off first month', maxUses: 500, uses: 47, expiresAt: '2026-07-01', active: true },
      { code: 'FRIEND20', type: 'percent', amount: 20, description: '20% off any plan', maxUses: 1000, uses: 123, expiresAt: '2026-12-31', active: true },
      { code: 'FIRSTMONTH', type: 'trial', amount: 0, description: 'First month free', maxUses: 200, uses: 31, expiresAt: '2026-08-01', active: true },
    ];
    localStorage.setItem('ov_admin_codes', JSON.stringify(discountCodes));
  }

  function generateSeedUsers() {
    return [
      { email: 'sarah.j@gmail.com', name: 'Sarah Johnson', plan: 'annual', status: 'active', joined: '2026-04-15' },
      { email: 'mike.c@outlook.com', name: 'Mike Chen', plan: 'monthly', status: 'active', joined: '2026-04-22' },
      { email: 'jessica.r@yahoo.com', name: 'Jessica Ramirez', plan: 'annual', status: 'active', joined: '2026-04-18' },
      { email: 'alex.w@gmail.com', name: 'Alex Wu', plan: 'monthly', status: 'active', joined: '2026-05-01' },
      { email: 'dana.k@hotmail.com', name: 'Dana Kim', plan: 'monthly', status: 'cancelled', joined: '2026-04-10' },
      { email: 'omar.f@gmail.com', name: 'Omar Farooq', plan: 'annual', status: 'active', joined: '2026-04-25' },
      { email: 'rachel.s@proton.me', name: 'Rachel Stone', plan: 'monthly', status: 'active', joined: '2026-05-02' },
      { email: 'james.b@icloud.com', name: 'James Brown', plan: 'monthly', status: 'past_due', joined: '2026-04-28' },
    ];
  }

  function showDashboard() {
    document.getElementById('admin-login-screen').style.display = 'none';
    document.getElementById('admin-dashboard').style.display = 'block';
    loadData().then(() => { switchTab('overview'); });
  }

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tab));
    renderTab(tab);
  }

  function renderTab(tab) {
    switch(tab) {
      case 'overview': renderOverview(); break;
      case 'listings': renderListings(); break;
      case 'users': renderUsers(); break;
      case 'discounts': renderDiscounts(); break;
      case 'scraper': renderScraper(); break;
      case 'digest': renderDigest(); break;
    }
  }

  function renderOverview() {
    const active = allListings.filter(l => new Date(l.deadline) >= new Date()).length;
    const activeUsers = users.filter(u => u.status === 'active').length;
    const monthlyUsers = users.filter(u => u.plan === 'monthly' && u.status === 'active').length;
    const annualUsers = users.filter(u => u.plan === 'annual' && u.status === 'active').length;
    const mrr = (monthlyUsers * 9.99) + (annualUsers * 79.99 / 12);
    const churn = users.filter(u => u.status === 'cancelled').length;

    document.getElementById('panel-overview').innerHTML = `
      <div class="admin-stats">
        <div class="admin-stat-card">
          <div class="label">Active Listings</div>
          <div class="value">${active}</div>
          <div class="sub">${allListings.length} total</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Active Subscribers</div>
          <div class="value">${activeUsers}</div>
          <div class="sub">${monthlyUsers} monthly · ${annualUsers} annual</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">MRR</div>
          <div class="value green">$${mrr.toFixed(2)}</div>
          <div class="sub">Monthly recurring revenue</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Churn</div>
          <div class="value">${churn}</div>
          <div class="sub">${users.length > 0 ? Math.round(churn / users.length * 100) : 0}% of total</div>
        </div>
      </div>
      <div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));">
        <div class="admin-stat-card">
          <div class="label">Categories Breakdown</div>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
            ${['focus_group','survey','user_interview','clinical_trial','product_testing','taste_test'].map(cat => {
              const count = allListings.filter(l => l.category === cat).length;
              const pct = Math.round(count / allListings.length * 100);
              const labels = {focus_group:'Focus Groups',survey:'Surveys',user_interview:'Interviews',clinical_trial:'Clinical Trials',product_testing:'Product Testing',taste_test:'Taste Tests'};
              return `<div>
                <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--dim);margin-bottom:4px;">
                  <span>${labels[cat]}</span><span>${count} (${pct}%)</span>
                </div>
                <div style="height:6px;border-radius:3px;background:var(--surface-alt);overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:var(--accent);border-radius:3px;transition:width .5s;"></div>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Quick Actions</div>
          <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">
            <button class="btn btn-primary btn-sm" onclick="OVAdmin.switchTab('listings')">Manage Listings</button>
            <button class="btn btn-secondary btn-sm" onclick="OVAdmin.switchTab('discounts')">Manage Discount Codes</button>
            <button class="btn btn-secondary btn-sm" onclick="OVAdmin.switchTab('scraper')">View Scraper Log</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderListings() {
    const el = document.getElementById('panel-listings');
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px;">
        <h3 style="font-size:18px;font-weight:600;">All Listings (${allListings.length})</h3>
        <button class="btn btn-primary btn-sm" onclick="OVAdmin.openAddListing()">+ Add Listing</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr>
            <th>Title</th><th>Category</th><th>Pay</th><th>Format</th><th>Region</th><th>Deadline</th><th>Featured</th><th>Actions</th>
          </tr></thead>
          <tbody>
            ${allListings.map((l, i) => `
              <tr>
                <td style="max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(l.title)}</td>
                <td><span class="category-tag tag-${l.category}" style="font-size:11px;">${fmtCat(l.category)}</span></td>
                <td style="color:var(--green);font-weight:700;">$${l.pay}</td>
                <td>${fmtFmt(l.format)}</td>
                <td>${l.region}</td>
                <td>${l.deadline}</td>
                <td>
                  <label class="toggle"><input type="checkbox" ${l.featured ? 'checked' : ''} onchange="OVAdmin.toggleFeatured(${i})"><span class="toggle-slider"></span></label>
                </td>
                <td><button class="btn btn-danger btn-sm" style="padding:4px 10px;font-size:11px;" onclick="OVAdmin.deleteListing(${i})">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function toggleFeatured(idx) {
    allListings[idx].featured = !allListings[idx].featured;
    // In production, save to server
  }

  function deleteListing(idx) {
    if (!confirm('Delete "' + allListings[idx].title + '"?')) return;
    allListings.splice(idx, 1);
    renderListings();
  }

  function openAddListing() {
    document.getElementById('add-listing-modal').classList.add('active');
  }

  function closeAddListing() {
    document.getElementById('add-listing-modal').classList.remove('active');
  }

  function saveNewListing() {
    const g = id => document.getElementById(id)?.value || '';
    const listing = {
      id: Date.now(),
      title: g('new-title'),
      company: g('new-company'),
      description: g('new-desc'),
      pay: parseInt(g('new-pay')) || 0,
      payType: 'flat',
      format: g('new-format'),
      timeMinutes: parseInt(g('new-time')) || 30,
      ageMin: parseInt(g('new-age-min')) || 18,
      ageMax: parseInt(g('new-age-max')) || 65,
      region: g('new-region'),
      state: g('new-state') || null,
      category: g('new-category'),
      deadline: g('new-deadline'),
      applyUrl: g('new-url'),
      source: 'manual',
      featured: false,
      clicks: 0,
      createdAt: new Date().toISOString().split('T')[0],
    };
    if (!listing.title || !listing.pay) { alert('Title and pay required.'); return; }
    allListings.unshift(listing);
    closeAddListing();
    renderListings();
  }

  function renderUsers() {
    const el = document.getElementById('panel-users');
    el.innerHTML = `
      <h3 style="font-size:18px;font-weight:600;margin-bottom:16px;">Subscribers (${users.length})</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Email</th><th>Name</th><th>Plan</th><th>Status</th><th>Joined</th></tr></thead>
          <tbody>
            ${users.map(u => `
              <tr>
                <td>${esc(u.email)}</td>
                <td>${esc(u.name)}</td>
                <td><span style="color:${u.plan==='annual'?'var(--gold)':'var(--accent)'}; font-weight:600;">${u.plan}</span></td>
                <td>
                  <span style="padding:2px 10px;border-radius:999px;font-size:12px;font-weight:500;
                    background:${u.status==='active'?'var(--green-dim)':u.status==='past_due'?'var(--gold-dim)':'rgba(239,68,68,.15)'};
                    color:${u.status==='active'?'var(--green)':u.status==='past_due'?'var(--gold)':'var(--danger)'};">
                    ${u.status}
                  </span>
                </td>
                <td>${u.joined}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDiscounts() {
    const el = document.getElementById('panel-discounts');
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px;">
        <h3 style="font-size:18px;font-weight:600;">Discount Codes (${discountCodes.length})</h3>
        <button class="btn btn-primary btn-sm" onclick="OVAdmin.openAddCode()">+ Add Code</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Uses</th><th>Expires</th><th>Active</th></tr></thead>
          <tbody>
            ${discountCodes.map((c, i) => `
              <tr>
                <td style="font-weight:700;font-family:monospace;letter-spacing:.05em;">${esc(c.code)}</td>
                <td>${c.type}</td>
                <td>${c.type==='percent'?c.amount+'%':c.type==='trial'?'Free trial':'$'+c.amount}</td>
                <td>${c.uses} / ${c.maxUses}</td>
                <td>${c.expiresAt}</td>
                <td>
                  <label class="toggle"><input type="checkbox" ${c.active?'checked':''} onchange="OVAdmin.toggleCode(${i})"><span class="toggle-slider"></span></label>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function toggleCode(idx) {
    discountCodes[idx].active = !discountCodes[idx].active;
    localStorage.setItem('ov_admin_codes', JSON.stringify(discountCodes));
  }

  function openAddCode() {
    const code = prompt('Enter discount code (e.g. SUMMER30):');
    if (!code) return;
    const type = prompt('Type: percent, fixed, or trial?') || 'percent';
    const amount = parseInt(prompt('Amount (percentage or dollar amount, 0 for trial):')) || 0;
    const maxUses = parseInt(prompt('Max uses:')) || 100;
    const expires = prompt('Expires (YYYY-MM-DD):') || '2026-12-31';
    discountCodes.push({
      code: code.toUpperCase(), type, amount, description: code + ' discount',
      maxUses, uses: 0, expiresAt: expires, active: true,
    });
    localStorage.setItem('ov_admin_codes', JSON.stringify(discountCodes));
    renderDiscounts();
  }

  function renderScraper() {
    const el = document.getElementById('panel-scraper');
    const logs = [
      { date: '2026-05-04 09:00', source: 'Respondent.io', found: 12, added: 4, status: 'success' },
      { date: '2026-05-04 09:01', source: 'UserInterviews.com', found: 8, added: 3, status: 'success' },
      { date: '2026-05-04 09:02', source: 'Prolific.co', found: 15, added: 6, status: 'success' },
      { date: '2026-05-04 09:03', source: 'dscout.com', found: 5, added: 2, status: 'success' },
      { date: '2026-05-04 09:04', source: 'FocusGroup.com', found: 7, added: 1, status: 'success' },
      { date: '2026-05-03 09:00', source: 'Respondent.io', found: 10, added: 5, status: 'success' },
      { date: '2026-05-03 09:01', source: 'UserInterviews.com', found: 6, added: 2, status: 'success' },
      { date: '2026-05-03 09:02', source: 'Prolific.co', found: 11, added: 4, status: 'success' },
      { date: '2026-05-02 09:00', source: 'All sources', found: 38, added: 14, status: 'success' },
    ];
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px;">
        <div>
          <h3 style="font-size:18px;font-weight:600;">Scraper Log</h3>
          <p style="font-size:13px;color:var(--dim);margin-top:4px;">Auto-scraper runs daily at 9:00 AM CT</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="alert('Manual scrape triggered! Check back in a few minutes.')">Run Manual Scrape</button>
      </div>
      <div class="admin-stats" style="margin-bottom:24px;">
        <div class="admin-stat-card">
          <div class="label">Last Run</div>
          <div class="value" style="font-size:18px;">Today, 9:04 AM</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Today's Finds</div>
          <div class="value">${logs.filter(l=>l.date.startsWith('2026-05-04')).reduce((s,l)=>s+l.found,0)}</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Today's Added</div>
          <div class="value green">${logs.filter(l=>l.date.startsWith('2026-05-04')).reduce((s,l)=>s+l.added,0)}</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Deduped / Rejected</div>
          <div class="value">${logs.filter(l=>l.date.startsWith('2026-05-04')).reduce((s,l)=>s+(l.found-l.added),0)}</div>
        </div>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Date</th><th>Source</th><th>Found</th><th>Added</th><th>Status</th></tr></thead>
          <tbody>
            ${logs.map(l => `
              <tr>
                <td>${l.date}</td>
                <td>${l.source}</td>
                <td>${l.found}</td>
                <td style="color:var(--green);font-weight:600;">${l.added}</td>
                <td><span style="padding:2px 10px;border-radius:999px;font-size:12px;background:var(--green-dim);color:var(--green);">${l.status}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function fmtCat(c) { return {focus_group:'Focus Groups',survey:'Surveys',user_interview:'Interviews',clinical_trial:'Clinical Trials',product_testing:'Product Test',taste_test:'Taste Tests'}[c]||c; }
  function fmtFmt(f) { return {online:'Online',in_person:'In-Person',hybrid:'Hybrid'}[f]||f; }

  /* ---- Email Digest Tab ---- */

  let digestSubscribers = [];
  let digestLog = [];
  let digestSettings = {
    subject: '💰 This Week\'s Top Studies | OpinionVault',
    headerText: 'Your Weekly Study Preview',
    footerText: '© 2026 OpinionVault. Unsubscribe anytime.',
  };

  // Load subscriber data - falls back to localStorage for demo mode
  async function loadDigestData() {
    const adminSecret = localStorage.getItem('ov_admin_secret') || '';

    // Try API first (production)
    if (adminSecret) {
      try {
        const resp = await fetch('/api/subscribers', {
          headers: { 'X-Admin-Secret': adminSecret },
        });
        if (resp.ok) {
          const data = await resp.json();
          digestSubscribers = data.subscribers || [];
          // Also load digest log
          try {
            const logResp = await fetch('/api/cron/weekly-digest?test=true', {
              headers: { 'X-Admin-Secret': adminSecret },
            });
            if (logResp.ok) {
              const logData = await logResp.json();
              // Store for preview
              window._digestPreview = logData;
            }
          } catch(e) { /* ignore */ }
          return;
        }
      } catch(e) { /* fall through to demo mode */ }
    }

    // Demo mode - use localStorage
    digestSubscribers = JSON.parse(localStorage.getItem('ov_digest_subscribers') || 'null') || generateSeedSubscribers();
    localStorage.setItem('ov_digest_subscribers', JSON.stringify(digestSubscribers));

    digestLog = JSON.parse(localStorage.getItem('ov_digest_log') || 'null') || [
      { date: '2026-05-04T09:00:00Z', sent: 42, failed: 0, freeSent: 31, paidSent: 11, topPay: 300 },
      { date: '2026-04-27T09:00:00Z', sent: 38, failed: 1, freeSent: 28, paidSent: 10, topPay: 250 },
      { date: '2026-04-20T09:00:00Z', sent: 35, failed: 0, freeSent: 27, paidSent: 8, topPay: 350 },
      { date: '2026-04-13T09:00:00Z', sent: 29, failed: 0, freeSent: 22, paidSent: 7, topPay: 200 },
      { date: '2026-04-06T09:00:00Z', sent: 24, failed: 2, freeSent: 19, paidSent: 5, topPay: 175 },
    ];
    localStorage.setItem('ov_digest_log', JSON.stringify(digestLog));
  }

  function generateSeedSubscribers() {
    return [
      { email: 'sarah.j@gmail.com', tier: 'paid', subscribedAt: '2026-04-15T10:00:00Z' },
      { email: 'mike.c@outlook.com', tier: 'paid', subscribedAt: '2026-04-22T14:30:00Z' },
      { email: 'jessica.r@yahoo.com', tier: 'paid', subscribedAt: '2026-04-18T09:15:00Z' },
      { email: 'alex.w@gmail.com', tier: 'free', subscribedAt: '2026-05-01T11:00:00Z' },
      { email: 'dana.k@hotmail.com', tier: 'free', subscribedAt: '2026-04-10T16:45:00Z' },
      { email: 'omar.f@gmail.com', tier: 'paid', subscribedAt: '2026-04-25T08:20:00Z' },
      { email: 'rachel.s@proton.me', tier: 'free', subscribedAt: '2026-05-02T13:10:00Z' },
      { email: 'james.b@icloud.com', tier: 'free', subscribedAt: '2026-04-28T10:55:00Z' },
      { email: 'emily.d@gmail.com', tier: 'free', subscribedAt: '2026-05-03T07:30:00Z' },
      { email: 'chris.p@outlook.com', tier: 'free', subscribedAt: '2026-04-30T15:20:00Z' },
      { email: 'taylor.m@gmail.com', tier: 'free', subscribedAt: '2026-05-04T09:00:00Z' },
    ];
  }

  async function renderDigest() {
    await loadDigestData();

    const el = document.getElementById('panel-digest');
    const total = digestSubscribers.length;
    const free = digestSubscribers.filter(s => s.tier === 'free').length;
    const paid = digestSubscribers.filter(s => s.tier === 'paid').length;

    el.innerHTML = `
      <!-- Stats -->
      <div class="admin-stats" style="margin-bottom:24px;">
        <div class="admin-stat-card">
          <div class="label">Total Subscribers</div>
          <div class="value">${total}</div>
          <div class="sub">Email list</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Free Tier</div>
          <div class="value">${free}</div>
          <div class="sub">${total > 0 ? Math.round(free/total*100) : 0}% of total</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Paid Tier</div>
          <div class="value green">${paid}</div>
          <div class="sub">${total > 0 ? Math.round(paid/total*100) : 0}% of total</div>
        </div>
        <div class="admin-stat-card">
          <div class="label">Next Digest</div>
          <div class="value" style="font-size:16px;">${getNextMonday()}</div>
          <div class="sub">Monday 9 AM UTC</div>
        </div>
      </div>

      <!-- Actions -->
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:24px;">
        <button class="btn btn-primary btn-sm" onclick="OVAdmin.previewDigest()">👁️ Preview Digest</button>
        <button class="btn btn-secondary btn-sm" onclick="OVAdmin.sendTestDigest()">📧 Send Test Email</button>
      </div>

      <!-- Digest Preview Modal area -->
      <div id="digest-preview-area" style="display:none;margin-bottom:24px;"></div>

      <!-- Subscriber Table -->
      <h3 style="font-size:18px;font-weight:600;margin-bottom:16px;">Subscribers (${total})</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Email</th><th>Tier</th><th>Subscribed</th><th>Actions</th></tr></thead>
          <tbody>
            ${digestSubscribers.map((s, i) => `
              <tr>
                <td>${esc(s.email)}</td>
                <td>
                  <span style="padding:2px 10px;border-radius:999px;font-size:12px;font-weight:500;
                    background:${s.tier==='paid' ? 'var(--green-dim)' : 'rgba(100,116,139,.15)'};
                    color:${s.tier==='paid' ? 'var(--green)' : 'var(--dim)'};">
                    ${s.tier}
                  </span>
                </td>
                <td>${new Date(s.subscribedAt).toLocaleDateString()}</td>
                <td style="display:flex;gap:8px;">
                  <button class="btn btn-sm btn-secondary" style="padding:4px 10px;font-size:11px;" onclick="OVAdmin.toggleSubTier(${i})">
                    ${s.tier === 'free' ? '↑ Upgrade' : '↓ Downgrade'}
                  </button>
                  <button class="btn btn-sm btn-danger" style="padding:4px 10px;font-size:11px;" onclick="OVAdmin.removeSubscriber(${i})">Remove</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Digest History -->
      <h3 style="font-size:18px;font-weight:600;margin:32px 0 16px;">Digest History</h3>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Date</th><th>Sent</th><th>Failed</th><th>Free</th><th>Paid</th><th>Top Pay</th></tr></thead>
          <tbody>
            ${digestLog.map(l => `
              <tr>
                <td>${new Date(l.date).toLocaleDateString()}</td>
                <td style="color:var(--green);font-weight:600;">${l.sent}</td>
                <td style="color:${l.failed > 0 ? 'var(--danger)' : 'var(--dim)'};">${l.failed}</td>
                <td>${l.freeSent}</td>
                <td>${l.paidSent}</td>
                <td style="color:var(--green);">$${l.topPay}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Settings -->
      <h3 style="font-size:18px;font-weight:600;margin:32px 0 16px;">Email Template Settings</h3>
      <div style="display:flex;flex-direction:column;gap:16px;max-width:500px;">
        <div class="form-group">
          <label class="form-label">Subject Line</label>
          <input class="form-input" id="digest-subject" value="${esc(digestSettings.subject)}" onchange="OVAdmin.updateDigestSetting('subject', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Header Text</label>
          <input class="form-input" id="digest-header" value="${esc(digestSettings.headerText)}" onchange="OVAdmin.updateDigestSetting('headerText', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Footer Text</label>
          <input class="form-input" id="digest-footer" value="${esc(digestSettings.footerText)}" onchange="OVAdmin.updateDigestSetting('footerText', this.value)">
        </div>
        <div class="form-group">
          <label class="form-label">Admin API Secret</label>
          <input class="form-input" type="password" id="digest-admin-secret" placeholder="Set for API access (matches ADMIN_SECRET env var)" value="${localStorage.getItem('ov_admin_secret') || ''}" onchange="localStorage.setItem('ov_admin_secret', this.value)">
          <p style="font-size:12px;color:var(--dim);margin-top:4px;">Used for live subscriber management &amp; digest preview. Not needed in demo mode.</p>
        </div>
      </div>
    `;
  }

  function getNextMonday() {
    const now = new Date();
    const day = now.getDay();
    const diff = day === 0 ? 1 : (8 - day);
    const next = new Date(now);
    next.setDate(now.getDate() + diff);
    return next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function toggleSubTier(idx) {
    digestSubscribers[idx].tier = digestSubscribers[idx].tier === 'free' ? 'paid' : 'free';
    // Save locally (demo) and try API
    localStorage.setItem('ov_digest_subscribers', JSON.stringify(digestSubscribers));
    const secret = localStorage.getItem('ov_admin_secret');
    if (secret) {
      fetch('/api/subscribers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': secret },
        body: JSON.stringify({ email: digestSubscribers[idx].email, tier: digestSubscribers[idx].tier }),
      }).catch(() => {});
    }
    renderDigest();
  }

  function removeSubscriber(idx) {
    const email = digestSubscribers[idx].email;
    if (!confirm('Remove ' + email + '?')) return;
    digestSubscribers.splice(idx, 1);
    localStorage.setItem('ov_digest_subscribers', JSON.stringify(digestSubscribers));
    const secret = localStorage.getItem('ov_admin_secret');
    if (secret) {
      fetch('/api/subscribers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': secret },
        body: JSON.stringify({ email }),
      }).catch(() => {});
    }
    renderDigest();
  }

  function previewDigest() {
    const area = document.getElementById('digest-preview-area');
    // Build a sample preview locally
    const sampleHtml = buildLocalPreview();
    area.style.display = 'block';
    area.innerHTML = `
      <div style="border:1px solid var(--border);border-radius:12px;overflow:hidden;">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:var(--surface-alt);border-bottom:1px solid var(--border);">
          <span style="font-weight:600;font-size:14px;">📧 Digest Preview (Paid Version)</span>
          <button class="btn btn-sm btn-ghost" onclick="document.getElementById('digest-preview-area').style.display='none'">Close</button>
        </div>
        <iframe srcdoc='${sampleHtml.replace(/'/g, "&#39;")}' style="width:100%;height:600px;border:none;background:#0f172a;"></iframe>
      </div>
    `;
  }

  function buildLocalPreview() {
    const topListings = allListings.sort((a,b) => b.pay - a.pay).slice(0, 10);
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const maxPay = topListings.length > 0 ? topListings[0].pay : 300;

    return `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:Segoe UI,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:24px;">
  <div style="text-align:center;padding:24px 0;border-bottom:1px solid #1e293b;">
    <h1 style="margin:0;color:#0d9488;font-size:24px;">OpinionVault</h1>
    <p style="margin:8px 0 0;color:#94a3b8;font-size:14px;">${esc(digestSettings.headerText)} - ${dateStr}</p>
    <span style="display:inline-block;margin-top:8px;background:#22c55e20;color:#22c55e;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:600;">⭐ MEMBER ACCESS</span>
  </div>
  <div style="padding:24px 0;">
    <p style="color:#e2e8f0;font-size:16px;line-height:1.6;margin:0;">
      Here are the <strong style="color:#22c55e;">${topListings.length} highest-paying studies</strong> this week.
    </p>
  </div>
  ${topListings.map(l => `
  <div style="background:#1e293b;border:1px solid #334155;border-radius:12px;padding:20px;margin-bottom:12px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span style="color:#94a3b8;font-size:12px;text-transform:uppercase;letter-spacing:1px;">${fmtCat(l.category)}</span>
      <span style="color:#22c55e;font-weight:700;font-size:20px;">$${l.pay}</span>
    </div>
    <h3 style="margin:0 0 4px;color:#f1f5f9;font-size:16px;">${esc(l.title)}</h3>
    <p style="margin:0 0 8px;color:#64748b;font-size:13px;">${esc(l.company)} · ${l.timeMinutes} min · ${fmtFmt(l.format)}</p>
    <a href="#" style="display:inline-block;background:#0d9488;color:white;padding:8px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;">Apply Now →</a>
  </div>`).join('')}
  <div style="padding:20px 0;border-top:1px solid #1e293b;text-align:center;">
    <p style="color:#475569;font-size:12px;margin:0;">${esc(digestSettings.footerText)}</p>
  </div>
</div></body></html>`;
  }

  function sendTestDigest() {
    const email = prompt('Send test digest to which email?');
    if (!email) return;

    const secret = localStorage.getItem('ov_admin_secret');
    if (secret) {
      // Try real API
      fetch('/api/admin/preview-digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': secret },
        body: JSON.stringify({ email }),
      }).then(r => r.json()).then(data => {
        if (data.success) {
          showToast('Test email sent to ' + email, 'success');
        } else {
          showToast('Send failed: ' + (data.error || 'unknown error'), 'error');
        }
      }).catch(() => {
        showToast('API error - check your admin secret and env vars', 'error');
      });
    } else {
      showToast('Set your Admin API Secret in settings below to send test emails', 'info');
    }
  }

  function updateDigestSetting(key, value) {
    digestSettings[key] = value;
    localStorage.setItem('ov_digest_settings', JSON.stringify(digestSettings));
  }

  function showToast(msg, type) {
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + (type || 'info');
    toast.textContent = msg;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3500);
  }

  function init() {
    if (isAuthenticated()) {
      showDashboard();
    }
    // Enter key on password field
    document.getElementById('admin-password')?.addEventListener('keydown', e => { if (e.key === 'Enter') login(); });
  }

  return { init, login, logout, switchTab, toggleFeatured, deleteListing, openAddListing, closeAddListing, saveNewListing, toggleCode, openAddCode, toggleSubTier, removeSubscriber, previewDigest, sendTestDigest, updateDigestSetting };
})();

document.addEventListener('DOMContentLoaded', OVAdmin.init);
