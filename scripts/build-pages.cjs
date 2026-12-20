// Package generated pages and explicitly listed browser assets.
const fs = require('node:fs');
const path = require('node:path');
const { root, output, origin, settingsPage, noindexRoutes, sitemapRoutes, pageFile, publisherId, fingerprint, checksum } = require('./site-release.cjs');
const { addPrivateTools } = require('./build-private-tools.cjs');

const routes = sitemapRoutes(root);
const allPublicRoutes = [...new Set([...routes, ...noindexRoutes])];
const assets = [
  'style.css', 'tools.css', 'home-toolbar.css', 'home-header.css', 'home-ads.css', 'text-converter.css',
  'guide-lab.css', 'charset-comparison.css', 'theme.js', 'language.js',
  'analytics-preferences.js', 'function.js', 'image-tool.js', 'jwt-tool.js', 'url-tool.js', 'pdf-tool.js', 'hex-tool.js', 'charsets.js', 'charset-messages.js',
  'file-labels.js', 'file-codec.js', 'file-worker.js', 'file-converter.js',
  'guide-lab.js', 'guide-cases.js', 'charset-comparison.js',
  'decodexLogo.png', 'decodexLogo.webp', 'decodexFavicon.png', 'favicon.ico',
  '82e44364c3bb0cd7263ddfb66d9b19d0.txt',
  'vendor/legacy-encoder.js', 'vendor/LICENSES.txt',
  'examples/sample-grid.png', 'examples/sample-grid.png.base64.txt',
  ...fs.readdirSync(path.join(root, 'locales')).filter(file => file.endsWith('.js')).sort().map(file => 'locales/' + file)
];
const files = [...new Set([...assets, ...allPublicRoutes.map(pageFile), settingsPage, 'robots.txt', 'sitemap.xml', 'ads.txt'])];
const sourceRoot = fs.realpathSync(root);
const sources = new Map(files.map(file => {
  const source = path.join(sourceRoot, file);
  if (fs.realpathSync(source) !== source || !fs.statSync(source).isFile()) {
    throw new Error('Expected a regular file in the source tree: ' + file);
  }
  return [file, fs.readFileSync(source)];
}));
const versioned = new Set(assets.filter(file => /\.(?:css|js|webp)$/.test(file)));
const assetVersion = fingerprint([...sources].filter(([file]) => versioned.has(file))).slice(0, 16);
const updateVersion = file => (original, attribute, url) => {
  const asset = new URL(url, origin + '/' + file).pathname.slice(1);
  return versioned.has(asset) ? attribute + url + '?v=' + assetVersion : original;
};
const adsense = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-' +
  publisherId(root) + '" crossorigin="anonymous"></script>';

const published = new Map();
const noindexFileSet = new Set(noindexRoutes.map(pageFile));
for (const [file, content] of sources) {
  if (file.endsWith('.html')) {
    let html = content.toString('utf8').replace(/((?:src|href)=")(\/?[\w./-]+)(?:\?v=[\w.-]+)?(?=")/g, updateVersion(file));
    if (!noindexFileSet.has(file) && /<body\b[^>]*\sdata-mode="(?:decode|encode)"/.test(html)) {
      html = html.replace('</head>', adsense + '\n</head>');
    }
    published.set(file, Buffer.from(html));
  } else if (file.endsWith('.js')) {
    const javascript = content.toString('utf8').replace(/(['"])(\/[\w./-]+)\?v=[\w.-]+(?=\1)/g, updateVersion(file));
    published.set(file, Buffer.from(javascript));
  } else {
    published.set(file, content);
  }
}

const privateRoutes = addPrivateTools(published, allPublicRoutes);
// Serve .html canonicals and redirect public extensionless aliases back to them.
const htmlRoutes = [...allPublicRoutes, ...privateRoutes, '/' + settingsPage].filter(route => route.endsWith('.html'));
const rewrites = htmlRoutes.map(route => `${route} ${route.slice(0, -5)} 200`);
const redirects = allPublicRoutes.filter(route => route.endsWith('.html')).map(route => `${route.slice(0, -5)} ${route} 301`);
published.set('_redirects', Buffer.from([...rewrites, ...redirects].join('\n') + '\n'));
published.set('_headers', Buffer.from([
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  "  Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
  '/private/*',
  '  X-Robots-Tag: noindex',
  '  ! Referrer-Policy',
  '  Referrer-Policy: no-referrer',
  '  Cross-Origin-Opener-Policy: same-origin',
  '  ! Content-Security-Policy',
  "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; worker-src 'self'; connect-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors 'none'",
  '/file-worker.js',
  '  ! Content-Security-Policy',
  "  Content-Security-Policy: default-src 'none'; script-src 'self'; connect-src 'none'",
  '/release.json',
  '  Cache-Control: no-cache',
  ...['/es/*', '/pt-br/*', '/de/*', '/ja/*', '/zh-cn/*', '/fr/*', '/it/*', '/nl/*', '/hi/*', '/ru/*', '/articles/*', '/ko/articles/*']
    .flatMap(pattern => [pattern, '  X-Robots-Tag: noindex, follow']),
  'https://:project.pages.dev/*',
  '  X-Robots-Tag: noindex',
  'https://:version.:project.pages.dev/*',
  '  X-Robots-Tag: noindex',
  ''
].join('\n')));
published.set('404.html', Buffer.from('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | Decodex</title><body><main><h1>Page not found / 페이지를 찾을 수 없습니다</h1><p><a href="/">Decodex Base64 decoder</a></p></main></body></html>\n'));

const commit = process.env.CF_PAGES_COMMIT_SHA;
const hashes = Object.fromEntries([...published.keys()].sort().map(file => [file, checksum(published.get(file))]));
const release = { fingerprint: fingerprint(published), files: hashes, ...(commit && /^[a-f0-9]{40}$/i.test(commit) ? { commit } : {}) };
published.set('release.json', Buffer.from(JSON.stringify(release) + '\n'));
fs.rmSync(output, { recursive: true, force: true });
for (const [file, content] of published) {
  const target = path.join(output, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
}
console.log(`Cloudflare Pages: packaged ${routes.length} sitemap routes, redirected ${redirects.length} public aliases, release ${release.fingerprint.slice(0, 16)}.`);
