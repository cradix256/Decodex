const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const origin = 'https://decodex.fyi';
const fieldGuides = require('../content/field-guides/catalog.cjs');
const settingsPage = 'analytics-settings.html';
const localeFolders = ['', 'ko/', 'es/', 'pt-br/', 'de/', 'ja/', 'zh-cn/', 'fr/', 'it/', 'nl/', 'hi/', 'ru/'];
const nonCoreFolders = localeFolders.filter(folder => folder !== '' && folder !== 'ko/');
const localePages = ['', 'encode.html', 'about.html', 'privacy.html', 'contact.html', 'guides.html',
  'base64-errors.html', 'base64-korean.html', 'base64url.html', 'base64-padding.html', 'javascript-base64.html'];
const articleNoindexRoutes = fieldGuides.languages.flatMap(lang =>
  fieldGuides.articles.map(({ slug }) => fieldGuides.articlePath(lang, slug))
);
const zhCnIndexed = new Set(['/zh-cn/', '/zh-cn/encode.html']);
const noindexRoutes = [
  ...['', 'ko/'].flatMap(folder => ['about.html', 'privacy.html', 'contact.html'].map(page => '/' + folder + page)),
  ...nonCoreFolders.flatMap(folder => localePages.map(page => '/' + folder + page)).filter(route => !zhCnIndexed.has(route)),
  ...articleNoindexRoutes,
];

function sitemapRoutes(directory) {
  const sitemap = fs.readFileSync(path.join(directory, 'sitemap.xml'), 'utf8');
  return Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => {
    const address = new URL(url);
    if (address.origin !== origin || address.search || address.hash) throw new Error(`Invalid sitemap URL ${url}`);
    return address.pathname;
  });
}

function writeSitemapDates(dates) {
  const sitemapFile = path.join(root, 'sitemap.xml');
  const sitemap = fs.readFileSync(sitemapFile, 'utf8');
  const updated = sitemap.replace(/(<loc>([^<]+)<\/loc>)(?:<lastmod>[^<]+<\/lastmod>)?/g, (entry, location, canonical) => {
    const modified = dates.get(canonical);
    return modified ? `${location}<lastmod>${modified}</lastmod>` : entry;
  });
  fs.writeFileSync(sitemapFile, updated);
}

function pageFile(route) {
  return route.slice(1) + (route.endsWith('/') ? 'index.html' : '');
}

function publisherId(directory) {
  const ads = fs.readFileSync(path.join(directory, 'ads.txt'), 'utf8');
  const publisher = ads.match(/^google\.com,\s*(pub-\d+),\s*DIRECT,\s*f08c47fec0942fa0\s*$/im)?.[1];
  if (!publisher) throw new Error('ads.txt is missing the Google DIRECT publisher entry.');
  return publisher;
}

function fingerprint(inputs) {
  const hash = createHash('sha256');
  const ordered = [...inputs].sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0);
  for (const [file, content] of ordered) {
    hash.update(file + '\0' + content.length + '\0');
    hash.update(content);
  }
  return hash.digest('hex');
}

function checksum(content) {
  return createHash('sha256').update(content).digest('hex');
}

module.exports = { root, output, origin, settingsPage, noindexRoutes, sitemapRoutes, writeSitemapDates, pageFile, publisherId, fingerprint, checksum };
