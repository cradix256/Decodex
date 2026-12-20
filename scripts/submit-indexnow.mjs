// Submit all sitemap.xml URLs to IndexNow (Bing, Yandex, Naver, Seznam, Yep).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'decodex.fyi';
const KEY = '82e44364c3bb0cd7263ddfb66d9b19d0';
const KEY_FILE = `${KEY}.txt`;
const KEY_LOCATION = `https://${HOST}/${KEY_FILE}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const localKey = fs.readFileSync(path.join(root, KEY_FILE), 'utf8').trim();
if (localKey !== KEY) {
  throw new Error(`Key mismatch between ${KEY_FILE} and submit-indexnow.mjs`);
}

const sitemapPath = path.join(root, 'sitemap.xml');
const sitemapXml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = Array.from(sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => url.trim());

if (!urlList.length) {
  throw new Error('No <loc> URLs found in sitemap.xml');
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList,
};

console.log(`Submitting ${urlList.length} URLs from sitemap.xml to IndexNow (${ENDPOINT})...`);
const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(20000),
});

const body = await response.text();
console.log(`IndexNow HTTP ${response.status} ${response.statusText}${body ? `: ${body}` : ''}`);
if (response.status !== 200 && response.status !== 202) {
  process.exitCode = 1;
}
