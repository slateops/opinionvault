/* ============================================================
   OpinionVault - Auth / Membership Helper
   ============================================================ */

const OVAuth = (function() {
  'use strict';

  const MEMBER_KEY = 'ov_member';
  const EMAIL_KEY  = 'ov_email';
  const PLAN_KEY   = 'ov_plan';
  const EXP_KEY    = 'ov_expires';

  function isMember() {
    const m = localStorage.getItem(MEMBER_KEY);
    if (m !== 'true') return false;
    const exp = localStorage.getItem(EXP_KEY);
    if (exp && new Date(exp) < new Date()) {
      clearMembership();
      return false;
    }
    return true;
  }

  function setMembership(email, plan) {
    localStorage.setItem(MEMBER_KEY, 'true');
    localStorage.setItem(EMAIL_KEY, email || '');
    localStorage.setItem(PLAN_KEY, plan || 'monthly');
    const exp = new Date();
    if (plan === 'annual') {
      exp.setFullYear(exp.getFullYear() + 1);
    } else {
      exp.setMonth(exp.getMonth() + 1);
    }
    localStorage.setItem(EXP_KEY, exp.toISOString());
  }

  function clearMembership() {
    localStorage.removeItem(MEMBER_KEY);
    localStorage.removeItem(EMAIL_KEY);
    localStorage.removeItem(PLAN_KEY);
    localStorage.removeItem(EXP_KEY);
  }

  function getEmail() {
    return localStorage.getItem(EMAIL_KEY) || '';
  }

  function getPlan() {
    return localStorage.getItem(PLAN_KEY) || 'free';
  }

  function getExpiry() {
    return localStorage.getItem(EXP_KEY) || null;
  }

  // Check URL for payment success
  function checkPaymentReturn() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      const plan = params.get('plan') || 'monthly';
      const email = params.get('email') || getEmail();
      setMembership(email, plan);
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
      return true;
    }
    return false;
  }

  // Gate - redirect if not member
  function requireMembership() {
    if (!isMember()) {
      window.location.href = '/?gate=1';
      return false;
    }
    return true;
  }

  return { isMember, setMembership, clearMembership, getEmail, getPlan, getExpiry, checkPaymentReturn, requireMembership };
})();
