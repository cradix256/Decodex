const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const origin = 'https://decodex.fyi';
const settingsPage = 'analytics-settings.html';

function sitemapRoutes(directory) {
  const sitemap = fs.readFileSync(path.join(directory, 'sitemap.xml'), 'utf8');
  return Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => {
    const address = new URL(url);
    if (address.origin !== origin || address.search || address.hash) throw new Error(`Invalid sitemap URL ${url}`);
    return address.pathname;
  });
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

module.exports = { root, output, origin, settingsPage, sitemapRoutes, pageFile, publisherId, fingerprint, checksum };
