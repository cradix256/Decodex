'use strict';
(() => {
  const folders = {en: '', ko: 'ko', es: 'es', 'pt-BR': 'pt-br', de: 'de', ja: 'ja', 'zh-CN': 'zh-cn', fr: 'fr', it: 'it', nl: 'nl', hi: 'hi', ru: 'ru'};
  const supported = value => Object.prototype.hasOwnProperty.call(folders, value);
  const {pathname, search, hash} = window.location;
  const params = new URLSearchParams(search);
  const requested = params.get('language');
  // The URL fixes the page language. Keep explicit language requests from old links working.
  if (supported(requested)) {
    const current = Object.values(folders).find(folder => folder && pathname.startsWith(`/${folder}/`));
    const page = current ? pathname.slice(current.length + 1) : pathname;
    const supportedPage = ['/', '/index.html', '/encode.html', '/about.html', '/privacy.html', '/contact.html', '/guides.html', '/base64-errors.html', '/base64-korean.html', '/base64url.html', '/base64-padding.html', '/javascript-base64.html'].includes(page);
    if (supportedPage && (current || '') !== folders[requested]) {
      params.delete('language');
      const query = params.toString();
      const prefix = folders[requested] ? `/${folders[requested]}` : '';
      window.location.replace(prefix + (page === '/index.html' ? '/' : page) + (query ? `?${query}` : '') + hash);
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      document.querySelectorAll('.language-menu[open]').forEach(menu => {
        menu.open = false;
        menu.querySelector('summary').focus();
      });
    });
    document.addEventListener('click', event => {
      document.querySelectorAll('.language-menu[open]').forEach(menu => {
        if (!menu.contains(event.target)) menu.open = false;
      });
    });
  });
})();
