const fs = require('node:fs');
const path = require('node:path');

const { root, pageFile, sitemapRoutes } = require('./site-release.cjs');
const labels = require('../content/site-navigation.json');
const brand = /<a class="brand"[^>]*>[\s\S]*?<\/a>/;
const previousNavigation = /\s*<nav class="site-navigation"[^>]*>[\s\S]*?<\/nav>/;
const converterNotes = /<div class="converter-notes">(<p id="auto-convert-hint"[^>]*>[\s\S]*?<\/p>)<a class="mobile-file-link"[^>]*>[\s\S]*?<\/a><\/div>/;

for (const route of sitemapRoutes(root)) {
  const file = path.join(root, pageFile(route));
  const original = fs.readFileSync(file, 'utf8');
  const lang = original.match(/<html lang="([^"]+)"/)[1];
  const [navigationLabel, homeLabel, decode, encode, guides] = labels[lang];
  const home = lang === 'en' ? '/' : `/${lang.toLowerCase()}/`;
  const links = [[home, decode], [`${home}encode.html`, encode], [`${home}guides.html`, guides]];
  const logo = `<a class="brand" href="${home}"><img src="/decodexLogo.webp" alt="${homeLabel}" width="480" height="160"></a>`;
  const navigation = `<nav class="site-navigation" aria-label="${navigationLabel}">` +
    links.map(([href, label]) => `<a href="${href}"${href === route ? ' aria-current="page"' : ''}>${label}</a>`).join('') + '</nav>';
  let html = original.replace(previousNavigation, '').replace(brand, () => `${logo}\n${navigation}`);
  const fileTitle = html.match(/<h2 id="file-title">([^<]+)<\/h2>/)?.[1];

  if (fileTitle) {
    html = html.replace(converterNotes, '$1').replace(
      /<p id="auto-convert-hint"[^>]*>[\s\S]*?<\/p>/,
      hint => `<div class="converter-notes">${hint}<a class="mobile-file-link" href="#file-converter">${fileTitle} <span aria-hidden="true">↓</span></a></div>`
    );
  }

  if (html !== original) fs.writeFileSync(file, html);
}

console.log('Added localized header navigation, logo text and mobile file shortcuts.');
