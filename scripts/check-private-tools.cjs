const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { origin, output, pageFile, noindexRoutes, sitemapRoutes } = require('./site-release.cjs');

function checkPrivateTools(directory = output) {
  const read = route => fs.readFileSync(path.join(directory, pageFile(route)), 'utf8');
  const routes = [...new Set([...sitemapRoutes(directory), ...noindexRoutes])];
  const privateRoutes = new Set();
  const converters = [];
  for (const route of routes) {
    assert(!route.startsWith('/private/'), 'Private conversion must be excluded from the sitemap');
    const publicPage = read(route);
    const mode = publicPage.match(/\bdata-mode="(encode|decode)"/)?.[1];
    if (!mode) continue;
    const privateRoute = '/private' + route;
    assert(publicPage.includes('<a data-private-tool-link href="' + privateRoute + '">'), route + ' private conversion link');
    privateRoutes.add(privateRoute);
    converters.push({ route, privateRoute, mode });
  }
  assert.equal(converters.length, 24);

  const redirects = fs.readFileSync(path.join(directory, '_redirects'), 'utf8').split('\n');
  for (const { route, privateRoute, mode } of converters) {
    const html = read(privateRoute);
    const location = origin + privateRoute;
    assert.match(html, /<body\s+data-private-tool\b/, privateRoute);
    assert.match(html, /<meta name="robots" content="noindex">/, privateRoute);
    assert.match(html, /<meta name="referrer" content="no-referrer">/, privateRoute);
    assert.doesNotMatch(html, /home-ad(?:s\.css|\s)|adsbygoogle|googletagmanager|analytics-preferences\.js|data-google-analytics|rel="canonical"|rel="alternate"|Google (?:Analytics|애널리틱스|アナリティクス)/, privateRoute);
    assert.doesNotMatch(html, /<(?:base|iframe|style)\b|\son[a-z]+="|\sping="/i, privateRoute);
    assert(html.includes('<a data-private-tool-exit href="' + route + '">'), privateRoute + ' exit link');
    assert(html.includes('data-mode="' + mode + '"'), privateRoute + ' conversion mode');
    assert.match(html, /id="userInput"/, privateRoute);
    assert.match(html, /id="result"/, privateRoute);
    assert.match(html, /id="file-form"/, privateRoute);
    if (privateRoute.endsWith('.html')) {
      assert(redirects.includes(privateRoute + ' ' + privateRoute.slice(0, -5) + ' 200'), privateRoute);
    }

    const scriptPaths = new Set();
    for (const [, attributes, inline] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      assert.equal(inline.trim(), '', privateRoute + ' inline JavaScript');
      const src = attributes.match(/\ssrc="([^"]+)"/)?.[1];
      assert(src && src.startsWith('/') && !src.startsWith('//'), privateRoute + ' same-origin JavaScript');
      scriptPaths.add(new URL(src, location).pathname);
    }
    for (const script of ['/function.js', '/file-converter.js', '/file-codec.js', '/charsets.js']) {
      assert(scriptPaths.has(script), privateRoute + ' conversion asset ' + script);
    }

    const navigations = [...html.matchAll(/<nav class="(language-switch|mode-switch)"[^>]*>([\s\S]*?)<\/nav>/g)];
    assert.equal(navigations.length, 2, privateRoute + ' language and mode navigation');
    for (const [, kind, navigation] of navigations) {
      const links = [...navigation.matchAll(/\bhref="([^"]+)"/g)];
      assert.equal(links.length, kind === 'mode-switch' ? 2 : 12, privateRoute + ' navigation links');
      for (const [, href] of links) {
        assert(privateRoutes.has(new URL(href, location).pathname), privateRoute + ' navigation remains private');
      }
    }
    const policy = new URL('privacy.html', origin + route).pathname;
    assert(html.includes('href="' + policy + '"'), privateRoute + ' privacy policy');
    const siteNavigation = html.match(/<nav class="site-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    const home = new URL('./', origin + route).pathname;
    assert(siteNavigation, privateRoute + ' site navigation');
    assert.deepEqual([...siteNavigation.matchAll(/href="([^"]+)"/g)].map(([, href]) => href),
      ['/private' + home, '/private' + home + 'encode.html', home + 'guides.html'], privateRoute + ' navigation destinations');
    for (const [, tag, attributes] of html.matchAll(/<(script|img|link|a)\b([^>]*)>/g)) {
      const reference = attributes.match(/\s(?:src|href)="([^"]+)"/)?.[1];
      if (!reference) continue;
      const address = new URL(reference.replaceAll('&amp;', '&'), location);
      if (tag !== 'a') assert.equal(address.origin, origin, privateRoute + ' document subresource origin');
      if (address.origin === origin) assert(fs.existsSync(path.join(directory, pageFile(address.pathname))), reference);
    }
  }
  console.log(`PASS ${converters.length} private converter pages, localized navigation, no tracking scripts, and same-origin assets.`);
}

if (require.main === module) checkPrivateTools();
module.exports = { checkPrivateTools };
