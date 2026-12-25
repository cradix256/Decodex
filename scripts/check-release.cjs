const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { output, origin, settingsPage, noindexRoutes, sitemapRoutes, pageFile, publisherId, fingerprint, checksum } = require('./site-release.cjs');
const fieldGuides = require('../content/field-guides/catalog.cjs');
const { toolRoutes, languages: toolLanguages } = require('./build-specialized-tools.cjs');

const routes = sitemapRoutes(output);
const publisher = publisherId(output);
assert(fs.lstatSync(path.join(output, 'release.json')).isFile(), 'Expected a regular release.json');
const release = JSON.parse(fs.readFileSync(path.join(output, 'release.json'), 'utf8'));
const read = file => fs.readFileSync(path.join(output, file), 'utf8');
const property = (html, key) => html.match(new RegExp('<meta property="og:' + key + '" content="([^"]+)"'))?.[1];
const canonical = html => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const advertises = html => html.includes('adsbygoogle.js?client=ca-' + publisher);

function releaseFiles(directory, prefix = '') {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...releaseFiles(target, relative + '/'));
    else {
      assert(entry.isFile(), 'Unexpected release entry: ' + relative);
      if (relative !== 'release.json') files.push([relative, fs.readFileSync(target)]);
    }
  }
  return files;
}

function checkIntegrity() {
  assert(release.files && typeof release.files === 'object', 'Build the release to generate its file manifest.');
  const files = releaseFiles(output);
  const hashes = Object.fromEntries(files.map(([file, content]) => [file, checksum(content)]));
  for (const file of Object.keys(hashes)) {
    assert(Object.hasOwn(release.files, file), 'Unexpected release file: ' + file);
    assert.equal(hashes[file], release.files[file], 'Modified release file: ' + file);
  }
  for (const file of Object.keys(release.files)) {
    assert(Object.hasOwn(hashes, file), 'Missing release file: ' + file);
  }
  assert.equal(fingerprint(files), release.fingerprint, 'Release fingerprint does not match the output directory.');
}

function checkBuild() {
  checkIntegrity();
  assert.match(release.fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(new Set(routes).size, routes.length, 'Sitemap contains duplicate URLs');
  assert.match(read('robots.txt'), /^Sitemap: https:\/\/decodex\.fyi\/sitemap\.xml$/m);
  assert.match(read('404.html'), /name="robots" content="noindex"/);
  assert.match(read(settingsPage), /name="robots" content="noindex/);
  assert.doesNotMatch(read(settingsPage), /adsbygoogle\.js/);
  for (const source of ['content', 'scripts', 'node_modules', 'generated_images', '.git', 'package.json']) {
    assert.equal(fs.existsSync(path.join(output, source)), false, 'Unexpected public path: ' + source);
  }

  const pages = new Map(routes.map(route => [route, read(pageFile(route))]));
  const titles = new Set();
  const versions = new Set();
  const languageCount = new Set([...pages.keys()].filter(route => route.endsWith('/'))).size;
  const guideAlternates = new Map();
  for (const { slug } of fieldGuides.articles) {
    const equivalents = new Map(fieldGuides.languages.map(lang => [lang, origin + fieldGuides.articlePath(lang, slug)]));
    equivalents.set('x-default', equivalents.get('en'));
    for (const lang of fieldGuides.languages) guideAlternates.set(fieldGuides.articlePath(lang, slug), equivalents);
  }
  for (const file of ['guides.html', 'base64-errors.html', 'base64-korean.html', 'base64url.html', 'base64-padding.html', 'javascript-base64.html', ...toolRoutes]) {
    const equivalents = new Map(toolLanguages.map(lang => [lang, origin + (lang === 'en' ? '/' : '/ko/') + file]));
    equivalents.set('x-default', equivalents.get('en'));
    for (const lang of toolLanguages) guideAlternates.set((lang === 'en' ? '/' : '/ko/') + file, equivalents);
  }
  for (const route of noindexRoutes) {
    const html = read(pageFile(route));
    assert.match(html, /<meta name="robots" content="noindex, follow">/, route + ' noindex directive');
    assert.doesNotMatch(html, /adsbygoogle\.js/, route + ' no advertising on noindex page');
  }
  const redirects = new Set(read('_redirects').trim().split('\n'));
  const headers = read('_headers');
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Permissions-Policy: camera=\(\), microphone=\(\), geolocation=\(\)/);
  assert.match(headers, /^\/private\/\*\n(?:(?:  [^\n]*\n)+)  Content-Security-Policy: [^\n]*connect-src 'none'[^\n]*frame-ancestors 'none'/m);
  assert.match(headers, /^\/file-worker\.js\n  ! Content-Security-Policy\n  Content-Security-Policy: [^\n]*connect-src 'none'/m);
  let converters = 0;
  for (const [route, html] of pages) {
    const url = origin + route;
    assert.equal(canonical(html), url, route + ' canonical');
    assert.equal(property(html, 'url'), url, route + ' Open Graph URL');
    assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex|&amp;amp;/, route);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert(title && !titles.has(title), 'Missing or repeated title on ' + route);
    titles.add(title);
    assert.match(html, /<meta name="description" content="[^"]+"/, route);
    assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, route);
    if (route.endsWith('.html')) {
      const alias = route.slice(0, -5);
      assert(redirects.has(`${route} ${alias} 200`), 'Missing Pages route ' + route);
      assert(redirects.has(`${alias} ${route} 301`), 'Missing canonical redirect for ' + alias);
    }
    const alternates = Array.from(html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g));
    const languages = new Map(alternates.map(([, lang, href]) => [lang, href]));
    assert.equal(languages.size, alternates.length, route + ' duplicate alternate');
    if (guideAlternates.has(route)) assert.deepEqual(languages, guideAlternates.get(route), route + ' translated editions');
    else assert.equal(languages.size, languageCount + 1, route + ' languages plus x-default');
    for (const [, , equivalent] of alternates) {
      const address = new URL(equivalent);
      const target = pages.get(address.pathname);
      assert(address.origin === origin && target && target.includes(`<link rel="alternate" hreflang="${html.match(/<html lang="([^"]+)"/)[1]}" href="${url}"`), route + ' reciprocal language URL');
    }

    const converter = /<body\b[^>]*\sdata-mode="(?:decode|encode)"/.test(html);
    assert.equal((html.match(/adsbygoogle\.js\?client=/g) || []).length, converter ? 1 : 0, route + ' advertising');
    for (const side of ['left', 'right']) {
      assert.equal(html.split(`<aside class="home-ad home-ad-${side}"`).length - 1, Number(converter), route + ' ad panel ' + side);
    }
    if (converter) {
      assert(advertises(html), route + ' advertising publisher');
      converters++;
    }

    const references = Array.from(html.matchAll(/\b(?:href|src)="([^"]+)"/g), match => match[1]);
    references.push(property(html, 'image'));
    for (const reference of references) {
      assert(reference, 'Missing Open Graph image on ' + route);
      const destination = new URL(reference.replaceAll('&amp;', '&'), url);
      if (destination.origin !== origin) continue;
      const target = pageFile(destination.pathname);
      assert(fs.existsSync(path.join(output, target)), route + ' → missing ' + reference);
      if (/\.(?:js|css|webp)$/.test(target)) {
        const version = destination.searchParams.get('v');
        assert.match(version || '', /^[a-f0-9]{16}$/, reference + ' asset version');
        versions.add(version);
      }
      if (destination.hash && pages.has(destination.pathname)) {
        const anchor = decodeURIComponent(destination.hash.slice(1));
        const targetHtml = pages.get(destination.pathname);
        const preset = /^example=[a-z0-9-]+$/.test(anchor) && /data-mode="(?:encode|decode)"/.test(targetHtml);
        assert(preset || targetHtml.includes(`id="${anchor}"`), route + ' → missing anchor ' + reference);
      }
    }
  }
  assert.equal(versions.size, 1, 'Static assets disagree about the release version.');
  assert.equal(converters, languageCount * 2);
  console.log(`PASS release package: ${pages.size} canonical pages, ${Object.keys(release.files).length} file hashes, security policies, and matching ads.txt on ${converters} tools.`);
}

async function fetchPublic(route, ...statuses) {
  let response;
  try {
    response = await fetch(origin + route, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  } catch (error) {
    throw new Error(`${route}: ${error.cause?.code || error.message}`, { cause: error });
  }
  assert((statuses.length ? statuses : [200]).includes(response.status), `${route} returned HTTP ${response.status}`);
  return response;
}

function checkPublicPage(route, response, body) {
  assert.match(response.headers.get('content-type') || '', /^text\/html\b/i, route + ' live HTML content type');
  assert.equal(canonical(body), origin + route, route + ' live canonical');
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /\bnoindex\b/i, route + ' live robots header');
  assert.doesNotMatch(body, /<meta\b(?=[^>]*\bname=["'](?:robots|googlebot)["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)[^>]*>/i,
    route + ' live robots directive');
}

async function checkProduction() {
  checkIntegrity();
  const paths = ['/', '/encode.html', '/ko/', '/ko/encode.html', '/privacy.html', '/ko/privacy.html',
    '/robots.txt', '/sitemap.xml', '/ads.txt', '/release.json', '/private/', '/private/ko/encode.html'];
  let hsts;
  const live = new Map(await Promise.all(paths.map(async route => {
    const response = await fetchPublic(route);
    if (route === '/') hsts = response.headers.get('strict-transport-security');
    if (route.startsWith('/private/')) {
      assert.match(response.headers.get('x-robots-tag') || '', /\bnoindex\b/i, route + ' live robots header');
      assert.match(response.headers.get('content-security-policy') || '', /connect-src 'none'/, route + ' live CSP');
      assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'none'/, route + ' live frame policy');
      assert.equal(response.headers.get('cross-origin-opener-policy'), 'same-origin', route + ' live opener policy');
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer', route + ' live referrer policy');
    } else if (route.endsWith('/') || route.endsWith('.html')) {
      assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'self'/, route + ' live frame policy');
      assert.match(response.headers.get('permissions-policy') || '', /camera=\(\)/, route + ' live permissions');
      assert.match(response.headers.get('x-content-type-options') || '', /\bnosniff\b/i, route + ' live MIME policy');
    }
    const body = await response.text();
    if (routes.includes(route)) checkPublicPage(route, response, body);
    return [route, body];
  })));
  const manifest = JSON.parse(live.get('/release.json'));
  assert.equal(manifest.fingerprint, release.fingerprint, 'The operational release differs from local dist.');
  assert.deepEqual(manifest.files, release.files, 'The operational file manifest differs from local dist.');
  for (const route of paths.filter(route => !route.startsWith('/private/') && (route.endsWith('/') || route.endsWith('.html')))) {
    const body = live.get(route);
    assert.equal(advertises(body), !route.endsWith('/privacy.html'), route + ' live AdSense');
  }
  assert.equal(live.get('/ads.txt').trim(), read('ads.txt').trim(), 'Live ads.txt');
  assert.equal(live.get('/sitemap.xml').trim(), read('sitemap.xml').trim(), 'Live sitemap');
  assert.match(live.get('/robots.txt'), /^Sitemap: https:\/\/decodex\.fyi\/sitemap\.xml$/m);
  const remainingPages = routes.filter(route => !live.has(route));
  for (let offset = 0; offset < remainingPages.length; offset += 6) {
    await Promise.all(remainingPages.slice(offset, offset + 6).map(async route => {
      const response = await fetchPublic(route);
      checkPublicPage(route, response, await response.text());
    }));
  }
  console.log(`PASS ${routes.length} live sitemap pages return HTML with the expected canonical and no indexing blocks.`);
  for (const route of ['/encode.html', '/ko/encode.html']) {
    const query = '?example=unicode';
    const alias = route.slice(0, -5) + query;
    const response = await fetchPublic(alias, 301);
    assert.equal(new URL(response.headers.get('location'), origin).href, origin + route + query, alias + ' canonical redirect');
  }
  const preset = await fetchPublic('/encode.html?example=unicode');
  assert.equal(canonical(await preset.text()), origin + '/encode.html');
  await fetchPublic('/decodex-release-check-missing', 404);
  for (const route of paths.filter(route => route.startsWith('/private/'))) {
    assert.equal(checksum(Buffer.from(live.get(route))), release.files[pageFile(route)], route + ' live HTML');
  }

  const version = read('index.html').match(/function\.js\?v=([a-f0-9]{16})"/)?.[1];
  assert(version, 'Converter asset version missing');
  const assets = Object.entries(release.files).filter(([file]) => /\.(?:css|js)$/.test(file));
  for (let offset = 0; offset < assets.length; offset += 6) {
    await Promise.all(assets.slice(offset, offset + 6).map(async ([file, digest]) => {
      const response = await fetchPublic('/' + file + '?v=' + version);
      if (file === 'file-worker.js') {
        assert.match(response.headers.get('content-security-policy') || '', /connect-src 'none'/, 'Live file worker CSP');
      }
      assert.equal(checksum(Buffer.from(await response.arrayBuffer())), digest, 'Live asset differs: ' + file);
    }));
  }
  console.log('PASS production release, live JavaScript and CSS hashes, private tools, security headers, and search and AdSense settings.');
  await reportTransport(hsts);
}

async function reportTransport(hsts) {
  if (hsts) console.log('Production HSTS:', hsts);
  else console.warn('Production HTTPS responses have no HSTS header.');
  try {
    const httpOrigin = origin.replace('https:', 'http:');
    const response = await fetch(httpOrigin + '/', { redirect: 'manual', signal: AbortSignal.timeout(8000) });
    const location = response.headers.get('location');
    if ([301, 302, 307, 308].includes(response.status) && location && new URL(location, httpOrigin).origin === origin) {
      console.log('PASS HTTP redirects to HTTPS.');
    } else {
      console.warn('Production HTTP-to-HTTPS redirect was not confirmed (HTTP ' + response.status + ').');
    }
  } catch (error) {
    console.warn('Could not confirm the HTTP-to-HTTPS redirect:', error.cause?.code || error.message);
  }
}

if (process.argv.includes('--live')) {
  checkProduction().catch(error => {
    console.error('Production check failed:', error.message);
    process.exitCode = 1;
  });
} else {
  checkBuild();
}
