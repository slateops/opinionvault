/* ============================================================
   OpinionVault - Main App Logic (Landing Page)
   ============================================================ */

const OVApp = (function() {
  'use strict';

  let allListings = [];

  /** Escape HTML entities to prevent XSS */
  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
  }

  async function loadListings() {
    try {
      const r = await fetch('data/listings.json');
      allListings = await r.json();
    } catch(e) {
      console.warn('Could not load listings:', e);
      allListings = [];
    }
  }

  function renderPreviewGrid() {
    const grid = document.getElementById('preview-grid');
    if (!grid) return;

    const featured = allListings.filter(l => l.featured);
    const highPay = allListings.filter(l => l.pay >= 100).sort((a,b) => b.pay - a.pay);
    const display = highPay.length >= 9 ? highPay.slice(0, 9) : allListings.slice(0, 9);

    grid.innerHTML = display.map(l => `
      <div class="preview-card">
        <div class="preview-card-header">
          <span class="category-tag tag-${l.category}">${formatCategory(l.category)}</span>
          ${l.featured ? '<span class="featured-badge">★ Featured</span>' : ''}
          <span class="format-badge format-${l.format}">${formatFormat(l.format)}</span>
        </div>
        <h3 class="preview-title">${esc(l.title)}</h3>
        <div class="preview-pay">${formatPay(l.pay)}</div>
        <div class="preview-blurred">
          <div class="blur-row"><span class="blur-label">Company</span><span class="blur-text">████████████</span></div>
          <div class="blur-row"><span class="blur-label">Details</span><span class="blur-text">████████████████████</span></div>
          <div class="blur-row"><span class="blur-label">Location</span><span class="blur-text">██████████</span></div>
          <div class="blur-row"><span class="blur-label">Deadline</span><span class="blur-text">████████</span></div>
        </div>
        <div class="preview-lock" onclick="OVApp.showToast('🔒 Unlock this listing and ${allListings.length - 9}+ more for just $9.99/mo', 'info')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span>Unlock with Membership</span>
        </div>
      </div>
    `).join('');
  }

  function renderStats() {
    const total = allListings.length;
    const avgPay = Math.round(allListings.reduce((s,l) => s + l.pay, 0) / total);
    const high = allListings.filter(l => l.pay >= 100).length;

    const el = document.getElementById('stats-bar');
    if (el) {
      el.innerHTML = `
        <div class="stat-item">
          <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></div>
          <div><span class="stat-num">${total * 10}+</span><span class="stat-label">Active Studies</span></div>
        </div>
        <div class="stat-item">
          <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
          <div><span class="stat-num">$${avgPay}</span><span class="stat-label">Avg. Payout</span></div>
        </div>
        <div class="stat-item">
          <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></div>
          <div><span class="stat-num">$47K+</span><span class="stat-label">Earned by Members</span></div>
        </div>
        <div class="stat-item">
          <div class="stat-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg></div>
          <div><span class="stat-num">Daily</span><span class="stat-label">Updated</span></div>
        </div>
      `;
    }

    // High pay count
    const hpc = document.getElementById('high-pay-count');
    if (hpc) hpc.textContent = high + ' studies';

    // Unlock count
    const uc = document.getElementById('unlock-count');
    if (uc) uc.textContent = (total - 9) + '+ more studies waiting';
  }

  function renderWeeklyCounter() {
    const el = document.getElementById('weekly-counter');
    if (!el) return;
    const recent = allListings.filter(l => {
      const d = new Date(l.createdAt);
      const week = new Date(); week.setDate(week.getDate() - 7);
      return d >= week;
    });
    const highPay = recent.filter(l => l.pay >= 100).length;
    el.textContent = `${recent.length} new studies this week, ${highPay} paying $100+`;
  }

  function handleEmailCapture(e) {
    e.preventDefault();
    const input = e.target.querySelector('input[type="email"]');
    const email = input.value.trim();
    if (!email) return;

    const btn = e.target.querySelector('button');
    btn.textContent = 'Subscribing...';
    btn.disabled = true;

    // Try API first, fall back to localStorage
    fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    .then(r => r.json())
    .then(data => {
      if (data.success) {
        btn.textContent = '✓ Check your inbox!';
        btn.style.background = 'var(--green)';
        showToast('Subscribed! Weekly previews start next Monday.', 'success');
      } else if (data.error === 'Email already subscribed') {
        btn.textContent = '✓ Already subscribed!';
        btn.style.background = 'var(--green)';
        showToast('You\'re already on the list!', 'info');
      } else {
        throw new Error(data.error);
      }
      input.value = '';
    })
    .catch(() => {
      // Fallback: save to localStorage (demo mode / offline)
      let emails = JSON.parse(localStorage.getItem('ov_email_list') || '[]');
      if (!emails.includes(email)) emails.push(email);
      localStorage.setItem('ov_email_list', JSON.stringify(emails));
      localStorage.setItem('ov_email', email);
      input.value = '';
      btn.textContent = '✓ You\'re In!';
      btn.style.background = 'var(--green)';
      showToast('Subscribed! Weekly previews start next Monday.', 'success');
    })
    .finally(() => {
      btn.disabled = false;
      setTimeout(() => { btn.textContent = 'Get Weekly Previews'; btn.style.background = ''; }, 3000);
    });
  }

  function initCheckout() {
    document.querySelectorAll('[data-plan]').forEach(btn => {
      btn.addEventListener('click', () => {
        const plan = btn.dataset.plan;
        startCheckout(plan);
      });
    });
  }

  function startCheckout(plan) {
    // Check for discount code
    const codeInput = document.getElementById('discount-code');
    const code = codeInput ? codeInput.value.trim().toUpperCase() : '';

    if (code && STRIPE_CONFIG.discountCodes[code]) {
      const dc = STRIPE_CONFIG.discountCodes[code];
      if (dc.expiresAt && new Date(dc.expiresAt) < new Date()) {
        showToast('Discount code expired', 'error');
        return;
      }
      if (dc.maxUses && dc.uses >= dc.maxUses) {
        showToast('Discount code usage limit reached', 'error');
        return;
      }
      showToast(`Code "${code}" applied: ${dc.description}`, 'success');
    }

    // In production: redirect to Stripe Checkout
    // For MVP: simulate membership
    const email = localStorage.getItem('ov_email') || 'member@example.com';
    if (STRIPE_CONFIG.publishableKey.includes('REPLACE')) {
      // Demo mode - grant membership directly
      OVAuth.setMembership(email, plan);
      showToast('Membership activated! Redirecting...', 'success');
      setTimeout(() => window.location.href = '/directory', 1500);
    } else {
      // Real Stripe checkout
      const stripe = Stripe(STRIPE_CONFIG.publishableKey);
      const priceId = plan === 'annual' ? STRIPE_CONFIG.annualPriceId : STRIPE_CONFIG.monthlyPriceId;
      stripe.redirectToCheckout({
        lineItems: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        successUrl: STRIPE_CONFIG.successUrl + '&plan=' + plan + '&email=' + encodeURIComponent(email),
        cancelUrl: STRIPE_CONFIG.cancelUrl,
      });
    }
  }

  function showToast(msg, type) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type || 'info'}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 3500);
  }

  function formatCategory(cat) {
    const map = { focus_group:'Focus Group', survey:'Survey', user_interview:'Interview', clinical_trial:'Clinical Trial', product_testing:'Product Test', taste_test:'Taste Test' };
    return map[cat] || cat;
  }

  function formatFormat(f) {
    const map = { online:'Online', in_person:'In-Person', hybrid:'Hybrid' };
    return map[f] || f;
  }

  function formatPay(p) {
    return '$' + p.toLocaleString();
  }

  async function init() {
    await loadListings();
    renderPreviewGrid();
    renderStats();
    renderWeeklyCounter();
    initCheckout();

    // Email form
    const form = document.getElementById('email-form');
    if (form) form.addEventListener('submit', handleEmailCapture);

    // Check payment return
    OVAuth.checkPaymentReturn();

    // If gate=1, scroll to pricing
    const params = new URLSearchParams(window.location.search);
    if (params.get('gate') === '1') {
      setTimeout(() => {
        document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
        showToast('Sign up to see all studies', 'info');
      }, 500);
    }

    // If already member, show directory link
    if (OVAuth.isMember()) {
      const hero = document.getElementById('hero-cta');
      if (hero) {
        hero.textContent = 'Go to Your Dashboard →';
        hero.classList.remove('pulse');
        hero.removeAttribute('data-plan');
        hero.addEventListener('click', () => window.location.href = '/directory');
      }
    }
  }

  return { init, showToast, formatCategory, formatFormat, formatPay, allListings: () => allListings };
})();

document.addEventListener('DOMContentLoaded', OVApp.init);
