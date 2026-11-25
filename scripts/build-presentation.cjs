const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
const routes = Array.from(sitemap.matchAll(/<loc>https:\/\/decodex\.fyi(\/[^<]*)<\/loc>/g), match => match[1]);
const originalLogo = /<img\b[^>]*\bsrc="(?:\/|\.\.\/)?decodexLogo\.png"[^>]*>/;
const optimizedLogo = '<img src="/decodexLogo.webp" alt="Decodex" width="480" height="160">';
const converterNotes = /<div class="converter-notes">(<p id="auto-convert-hint"[^>]*>[\s\S]*?<\/p>)<a class="mobile-file-link"[^>]*>[\s\S]*?<\/a><\/div>/;

for (const route of routes) {
  const file = path.join(root, route.endsWith('/') ? `${route}index.html` : route);
  const original = fs.readFileSync(file, 'utf8');
  let html = original.replace(originalLogo, optimizedLogo);
  const fileTitle = html.match(/<h2 id="file-title">([^<]+)<\/h2>/)?.[1];

  if (fileTitle) {
    html = html.replace(converterNotes, '$1').replace(
      /<p id="auto-convert-hint"[^>]*>[\s\S]*?<\/p>/,
      hint => `<div class="converter-notes">${hint}<a class="mobile-file-link" href="#file-converter">${fileTitle} <span aria-hidden="true">↓</span></a></div>`
    );
  }

  if (html !== original) fs.writeFileSync(file, html);
}

console.log(`Optimized the header logo and added a mobile file shortcut to converter pages.`);
