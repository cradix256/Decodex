'use strict';
(() => {
  const key = 'decodex-analytics-excluded';
  const measurement = 'G-XVJFGV14XL';
  const loadAnalytics = document.currentScript?.hasAttribute('data-google-analytics');

  function readPreference() {
    let localStorageAvailable = false;
    try {
      const saved = localStorage.getItem(key);
      localStorageAvailable = true;
      if (saved === '1') return true;
    } catch {}
    try { return document.cookie.split(';').some(part => part.trim() === key + '=1'); }
    catch { return !localStorageAvailable; }
  }

  function savePreference(excluded) {
    try { localStorage.setItem(key, excluded ? '1' : '0'); } catch {}
    try {
      const domain = /(^|\.)decodex\.fyi$/.test(location.hostname) ? '; Domain=decodex.fyi' : '';
      const attributes = '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
      document.cookie = key + '=; Max-Age=0' + attributes;
      document.cookie = key + '=' + (excluded ? '1' : '') + '; Max-Age=' + (excluded ? 31536000 : 0) + attributes + domain;
    } catch {}
  }

  // Legacy links may still exist. Navigating to one must never change a preference.
  const url = new URL(location.href);
  if (url.searchParams.has('analytics')) {
    url.searchParams.delete('analytics');
    try { history.replaceState(history.state, '', url.pathname + url.search + url.hash); } catch {}
  }

  let temporaryChoice;
  let excluded;
  let status;
  let buttons = [];

  function applyPreference() {
    excluded = temporaryChoice ?? readPreference();
    window['ga-disable-' + measurement] = excluded;
    window.decodexAnalyticsExcluded = excluded;
    if (document.documentElement) document.documentElement.dataset.analyticsExcluded = String(excluded);
    if (status) {
      const message = excluded ? status.dataset.excluded : status.dataset.included;
      if (status.textContent !== message) status.textContent = message;
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(excluded === (button.dataset.analyticsChoice === 'exclude')));
    }
  }

  applyPreference();
  if (!excluded && loadAnalytics) {
    const queue = window.dataLayer = window.dataLayer || [];
    window.gtag = function () { queue.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurement);
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
    document.head.append(tag);
  }

  function bindControls() {
    const settings = document.querySelector('[data-analytics-settings]');
    if (!settings) return;
    status = settings.querySelector('[data-analytics-preference-status]');
    buttons = settings.querySelectorAll('button[data-analytics-choice]');
    for (const button of buttons) {
      button.addEventListener('click', event => {
        if (!event.isTrusted) return;
        const choice = button.dataset.analyticsChoice === 'exclude';
        savePreference(choice);
        temporaryChoice = readPreference() === choice ? undefined : choice;
        applyPreference();
      });
    }
    applyPreference();
  }

  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    temporaryChoice = undefined;
    applyPreference();
  });
  window.addEventListener('pageshow', applyPreference);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') applyPreference();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindControls, { once: true });
  else bindControls();
})();
