const fs = require('node:fs');
const path = require('node:path');
const copy = require('../content/analytics-copy.json');
const root = path.resolve(__dirname, '..');
const preferenceScript = '<script src="/analytics-preferences.js?v=20261125b"';
const oldLoader = /\s*<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js[^"]*"><\/script>/g;
const oldConfiguration = /\s*<script>\s*window\.dataLayer\s*=\s*window\.dataLayer\s*\|\|\s*\[\];[\s\S]*?gtag\('config', 'G-XVJFGV14XL'\);\s*<\/script>/g;
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const pages = Array.from(sitemap.matchAll(/<loc>https:\/\/decodex\.fyi\/(.*?)<\/loc>/g), ([, url]) =>
  !url || url.endsWith('/') ? url + 'index.html' : url
);

for (const page of pages) {
  const target = path.join(root, page);
  const isPrivacyPage = path.basename(page) === 'privacy.html';
  const preferences = preferenceScript + (isPrivacyPage ? '' : ' data-google-analytics') + '></script>';
  let html = fs.readFileSync(target, 'utf8');
  html = html
    .replace(/\s*<script\s+src="\/analytics-preferences\.js[^"]*"[^>]*><\/script>/g, '')
    .replace(oldLoader, '')
    .replace(oldConfiguration, '')
    .replace('</head>', preferences + '\n</head>');
  if (isPrivacyPage) {
    const locale = path.dirname(page) === '.' ? 'en' : path.dirname(page);
    const [heading, detail, off, on, included, excluded] = copy[locale].map(escape);
    const settings = '<section data-analytics-settings><h2>' + heading + '</h2><p>' + detail +
      '</p><p><button type="button" class="info-action" data-analytics-choice="exclude">' + off +
      '</button> <button type="button" class="info-action" data-analytics-choice="allow">' + on +
      '</button></p><p id="visit-statistics" role="status" data-analytics-preference-status data-included="' +
      included + '" data-excluded="' + excluded + '"></p></section>';
    html = html.replace(/<section data-analytics-settings>[\s\S]*?<\/section>/g, '')
      .replace('</article>', settings + '</article>');
  }
  fs.writeFileSync(target, html);
}
console.log(`Added browser analytics preferences to ${pages.length} pages and localized controls to ${Object.keys(copy).length} privacy policies.`);
