// Package the already generated site without publishing source data or dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const omitted = new Set(['dist', 'node_modules', 'scripts', 'content']);
const adsenseCode = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2673251249528164" crossorigin="anonymous"></script>';
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
const pages = [];
function copy(directory, prefix = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || omitted.has(entry.name)) continue;
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) {
      copy(path.join(directory, entry.name), relative);
      continue;
    }
    if (!/\.(html|css|js|png|ico|svg|jpg|jpeg|webp|woff2?|xml|txt|webmanifest)$/i.test(entry.name)) continue;
    const target = path.join(output, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const source = path.join(directory, entry.name);
    if (relative.endsWith('.html')) pages.push(relative);
    if (entry.name === 'index.html' || entry.name === 'encode.html') {
      const html = fs.readFileSync(source, 'utf8');
      if (/<body\b[^>]*\sdata-mode="(?:decode|encode)"/.test(html)) {
        fs.writeFileSync(target, html.replace('</head>', `${adsenseCode}\n</head>`));
        continue;
      }
    }
    fs.copyFileSync(source, target);
  }
}
copy(root);
// Keep .html canonical and permanently redirect the extensionless aliases.
const rules = pages.filter(file => path.posix.basename(file) !== 'index.html').flatMap(file => {
  const alias = file.slice(0, -5);
  return [`/${file} /${alias} 200`, `/${alias} /${file} 301`];
});
fs.writeFileSync(path.join(output, '_redirects'), rules.join('\n') + '\n');
// Only the custom domain should appear in search; do not index Pages aliases.
fs.writeFileSync(path.join(output, '_headers'), 'https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n');
fs.writeFileSync(path.join(output, '404.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Decodex</title><body><main><h1>Page not found / 페이지를 찾을 수 없습니다</h1><p><a href="/">Decodex Base64 decoder</a></p></main></body></html>\n');
console.log(`Cloudflare Pages: packaged ${pages.length} HTML pages; generated ${rules.length / 2} canonical redirects.`);
