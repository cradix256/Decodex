'use strict';
(() => {
  const key = 'decodex-analytics-excluded';
  const measurement = 'G-XVJFGV14XL';
  const cookieValue = () => document.cookie.split(';').some(part => part.trim() === key + '=1');
  let excluded = false;
  try { excluded = localStorage.getItem(key) === '1'; } catch {}
  try { excluded = excluded || cookieValue(); } catch {}
  const url = new URL(location.href);
  const requested = url.searchParams.get('analytics');
  if (requested === 'off' || requested === 'on') {
    excluded = requested === 'off';
    try { if (excluded) localStorage.setItem(key, '1'); else localStorage.removeItem(key); } catch {}
    try {
      const domain = /(^|\.)decodex\.fyi$/.test(location.hostname) ? '; Domain=decodex.fyi' : '';
      const secure = location.protocol === 'https:' ? '; Secure' : '';
      // Clear any older host-only preference before setting the shared domain cookie.
      document.cookie = key + '=; Max-Age=0; Path=/; SameSite=Lax' + secure;
      document.cookie = key + '=' + (excluded ? '1' : '') + '; Max-Age=' + (excluded ? 31536000 : 0) + '; Path=/; SameSite=Lax' + domain + secure;
    } catch {}
    url.searchParams.delete('analytics');
    try { history.replaceState(null, '', url.pathname + url.search + url.hash); } catch {}
  }
  // Set before the Google tag/config runs, on every page.
  window['ga-disable-' + measurement] = excluded;
  window.decodexAnalyticsExcluded = excluded;
  if (document.documentElement) document.documentElement.dataset.analyticsExcluded = String(excluded);
  document.addEventListener('DOMContentLoaded', () => {
    const status = document.getElementById('analytics-preference-status');
    if (status) status.textContent = excluded
      ? '이 브라우저의 방문은 Google 애널리틱스 통계에서 제외됩니다.'
      : '이 브라우저는 일반 방문자와 동일하게 통계 수집 대상입니다.';
  });
})();
