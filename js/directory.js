/* ============================================================
   OpinionVault - Directory Logic (Members Only)
   ============================================================ */

const OVDirectory = (function() {
  'use strict';

  let allListings = [];
  let filtered    = [];
  let currentPage = 1;
  const PER_PAGE  = 12;

  /** Escape HTML entities to prevent XSS */
  function esc(s) {
    const d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
  }

  // Filters state
  let filters = {
    search: '',
    category: '',
    format: '',
    duration: '',
    payRange: '',
    ageRange: '',
    sort: 'newest',
  };

  /** Update sort from external callers (e.g. sort buttons) */
  function setSort(value) {
    filters.sort = value;
    applyFilters();
  }

  async function loadListings() {
    try {
      const r = await fetch('data/listings.json');
      allListings = await r.json();
      // Only show active (deadline in future)
      allListings = allListings.filter(l => new Date(l.deadline) >= new Date());
    } catch(e) {
      allListings = [];
    }
  }

  function applyFilters() {
    filtered = allListings.filter(l => {
      // Search
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!l.title.toLowerCase().includes(q) &&
            !l.company.toLowerCase().includes(q) &&
            !l.description.toLowerCase().includes(q)) return false;
      }
      // Category
      if (filters.category && l.category !== filters.category) return false;
      // Format
      if (filters.format && l.format !== filters.format) return false;
      // Region
      if (filters.duration) { const dur = l.duration || 0; const [min,max] = filters.duration.split('-').map(Number); if (dur < min || dur > max) return false; }
      // Pay range
      if (filters.payRange) {
        const [min, max] = filters.payRange.split('-').map(Number);
        if (max && (l.pay < min || l.pay > max)) return false;
        if (!max && l.pay < min) return false;
      }
      // Age range
      if (filters.ageRange) {
        const [min, max] = filters.ageRange.split('-').map(Number);
        if (l.ageMax < min || l.ageMin > max) return false;
      }
      return true;
    });

    // Sort
    switch(filters.sort) {
      case 'highest_pay': filtered.sort((a,b) => b.pay - a.pay); break;
      case 'closing_soon': filtered.sort((a,b) => new Date(a.deadline) - new Date(b.deadline)); break;
      case 'most_popular': filtered.sort((a,b) => b.clicks - a.clicks); break;
      case 'newest': default: filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)); break;
    }

    currentPage = 1;
    render();
  }

  function render() {
    const grid = document.getElementById('listings-grid');
    const info = document.getElementById('results-info');
    const pag  = document.getElementById('pagination');
    if (!grid) return;

    const start = (currentPage - 1) * PER_PAGE;
    const page  = filtered.slice(start, start + PER_PAGE);
    const totalPages = Math.ceil(filtered.length / PER_PAGE);

    if (info) {
      const highPay = filtered.filter(l => l.pay >= 100).length;
      info.innerHTML = `${filtered.length} studies · <span class="green">${highPay} paying $100+</span>`;
    }

    if (page.length === 0) {
      grid.innerHTML = '<div class="empty-state"><h3>No studies match your filters</h3><p>Try different filters or clear them all.</p></div>';
      if (pag) pag.innerHTML = '';
      return;
    }

    grid.innerHTML = page.map(l => {
      const days = daysUntil(l.deadline);
      const urgency = days <= 3 ? 'urgent' : days <= 7 ? 'soon' : '';
      return `
      <div class="listing-card ${l.featured ? 'card-featured' : ''}">
        ${l.featured ? '<div class="featured-ribbon">★ Featured</div>' : ''}
        <div class="card-body">
          <div class="card-top">
            <span class="category-tag tag-${l.category}">${fmtCat(l.category)}</span>
            <span class="format-badge format-${l.format}">${fmtFmt(l.format)}</span>
          </div>
          <h3 class="card-title">${esc(l.title)}</h3>
          <p class="card-company">${esc(l.company)}</p>
          <p class="card-desc">${esc(l.description)}</p>
          <div class="card-meta">
            <div class="meta-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>${l.timeMinutes > 0 ? l.timeMinutes + ' min' : 'Varies'}</div>
            <div class="meta-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>${l.ageMin}–${l.ageMax} yrs</div>
            <div class="meta-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${l.duration ? l.duration + " min" : "Varies"}</div>
          </div>
        </div>
        <div class="card-footer">
          <div class="card-pay-block">
            <div class="card-pay">$${l.pay}</div>
            <div class="card-deadline ${urgency}">${days <= 0 ? 'Expired' : days === 1 ? 'Closes tomorrow' : days + ' days left'}</div>
          </div>
          <div class="card-apply-block">
            <a href="${esc(l.applyUrl)}" target="_blank" rel="noopener" class="btn-apply" onclick="OVDirectory.trackClick(${l.id})">Apply <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg></a>
            <div class="apply-note">via ${esc(l.source || 'Source')}</div>
          </div>
        </div>
      </div>`;
    }).join('');

    // Pagination
    if (pag && totalPages > 1) {
      let html = '';
      html += `<button class="page-btn ${currentPage===1?'disabled':''}" onclick="OVDirectory.goPage(${currentPage-1})" ${currentPage===1?'disabled':''}>← Prev</button>`;
      for (let p = 1; p <= totalPages; p++) {
        if (totalPages > 7 && p > 2 && p < totalPages - 1 && Math.abs(p - currentPage) > 1) {
          if (p === 3 || p === totalPages - 2) html += '<span class="page-dots">…</span>';
          continue;
        }
        html += `<button class="page-btn ${p===currentPage?'active':''}" onclick="OVDirectory.goPage(${p})">${p}</button>`;
      }
      html += `<button class="page-btn ${currentPage===totalPages?'disabled':''}" onclick="OVDirectory.goPage(${currentPage+1})" ${currentPage===totalPages?'disabled':''}>Next →</button>`;
      pag.innerHTML = html;
    } else if (pag) {
      pag.innerHTML = '';
    }
  }

  function goPage(p) {
    const totalPages = Math.ceil(filtered.length / PER_PAGE);
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    render();
    document.getElementById('listings-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function trackClick(id) {
    // In production, send to server
    console.log('Listing clicked:', id);
  }

  function bindFilters() {
    const s = (id, key) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { filters[key] = el.value; applyFilters(); });
    };
    s('filter-category', 'category');
    s('filter-format', 'format');
    s('filter-duration', 'duration');
    s('filter-pay', 'payRange');
    s('filter-age', 'ageRange');
    // Sort is handled by setSort() called from sort buttons in directory.html

    const search = document.getElementById('filter-search');
    if (search) {
      let debounce;
      search.addEventListener('input', () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => { filters.search = search.value; applyFilters(); }, 300);
      });
    }

    const clear = document.getElementById('clear-filters');
    if (clear) clear.addEventListener('click', () => {
      filters = { search:'', category:'', format:'', duration:'', payRange:'', ageRange:'', sort:'newest' };
      document.querySelectorAll('.filter-select').forEach(el => el.value = '');
      document.getElementById('filter-search').value = '';
      // Reset sort UI
      document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
      const defaultSort = document.querySelector('.sort-btn[data-sort="newest"]');
      if (defaultSort) defaultSort.classList.add('active');
      applyFilters();
    });
  }

  function daysUntil(d) { return Math.ceil((new Date(d) - new Date()) / 86400000); }
  function fmtCat(c) { return {focus_group:'Focus Group',survey:'Survey',user_interview:'Interview',clinical_trial:'Clinical Trial',product_testing:'Product Test',taste_test:'Taste Test'}[c]||c; }
  function fmtFmt(f) { return {online:'Online',in_person:'In-Person',hybrid:'Hybrid'}[f]||f; }

  async function init() {
    // Gate
    if (!OVAuth.isMember()) {
      // Show gate overlay instead of redirecting
      document.getElementById('gate-overlay')?.classList.add('active');
    }
    OVAuth.checkPaymentReturn();
    await loadListings();
    applyFilters();
    bindFilters();

    // Member info
    const plan = OVAuth.getPlan();
    const exp = OVAuth.getExpiry();
    const mi = document.getElementById('member-info');
    if (mi && OVAuth.isMember()) {
      mi.innerHTML = `<span class="member-badge">${plan === 'annual' ? '🏆 Annual' : '⭐ Monthly'} Member</span>`;
    }

    // Logout
    const lo = document.getElementById('logout-btn');
    if (lo) lo.addEventListener('click', () => { OVAuth.clearMembership(); window.location.href = '/'; });
  }

  return { init, goPage, trackClick, setSort };
})();

document.addEventListener('DOMContentLoaded', OVDirectory.init);
