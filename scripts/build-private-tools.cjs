const { origin, pageFile } = require('./site-release.cjs');
const labels = require('../content/private-tools.json');

const scripts = new Set([
  '/theme.js', '/language.js', '/function.js', '/charset-messages.js', '/charsets.js',
  '/file-labels.js', '/file-codec.js', '/file-converter.js',
  ...Object.keys(labels).filter(lang => lang !== 'en' && lang !== 'ko').map(lang => '/locales/' + lang + '.js')
]);
const intro = /(<p class="description">)([\s\S]*?)(<\/p>)/;
const referenceAttribute = /((?:\s)(?:src|href)=)"([^"]+)"/;
const privateRoute = route => '/private' + route;
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function privateDocument(html, route, convertible, copy) {
  const canonical = origin + route;
  const address = value => new URL(value.replaceAll('&amp;', '&'), canonical);
  html = html
    .replace(/<aside class="home-ad home-ad-(?:left|right)"[^>]*>[\s\S]*?<\/aside>\s*/g, '')
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>\s*/gi, (tag, attributes) => {
      const reference = attributes.match(/\ssrc="([^"]+)"/)?.[1];
      if (!reference) return '';
      const url = address(reference);
      return url.origin === origin && scripts.has(url.pathname) ? tag : '';
    })
    .replace(/<link\b[^>]*>\s*/gi, tag => {
      const relation = tag.match(/\srel="([^"]+)"/)?.[1];
      const href = tag.match(/\shref="([^"]+)"/)?.[1];
      if (!href || !['stylesheet', 'icon'].includes(relation)) return '';
      const asset = address(href);
      return asset.origin === origin && asset.pathname !== '/home-ads.css' ? tag : '';
    })
    .replace(/<meta\b[^>]*(?:property="og:[^"]+"|name="(?:robots|referrer|google-site-verification)")[^>]*>\s*/gi, '')
    .replace(/<img\b[^>]*>/gi, tag => {
      const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
      return src && address(src).origin === origin ? tag : '';
    })
    .replace(/<(?:a|img|link|script)\b[^>]*>/gi, tag => tag.replace(referenceAttribute, (attribute, name, value) => {
      if (value.startsWith('#')) return attribute;
      const url = address(value);
      if (url.origin !== origin) return attribute;
      const pathname = /^<a\s/i.test(tag) && convertible.has(url.pathname) ? privateRoute(url.pathname) : url.pathname;
      return name + '"' + escape(pathname + url.search + url.hash) + '"';
    }))
    .replace('<body ', '<body data-private-tool ')
    .replace(/(<title>)([^<]+)(<\/title>)/, (_, start, title, end) => start + escape(copy.label) + ' · ' + title + end)
    .replace('</head>', '<meta name="robots" content="noindex">\n<meta name="referrer" content="no-referrer">\n</head>')
    .replace(intro, (_, start, _description, end) => start + '<strong>' + escape(copy.label) + '</strong> · ' +
      escape(copy.description) + ' <a data-private-tool-exit href="' + route + '">' + escape(copy.exit) + '</a>' + end)
    .replace(/(<span class="detail-icon" aria-hidden="true">↔<\/span><h2>[^<]+<\/h2><p>)[^<]*(<\/p>)/g,
      (_, start, end) => start + escape(copy.local) + end)
    // The help section ends in a standard-page disclosure about visit analytics.
    .replace(/(<p>)[^<]*(<\/p><\/section><!-- \/converter-help -->)/,
      (_, start, end) => start + escape(copy.local) + end);
  return html;
}

function addPrivateTools(published, routes) {
  const source = new Map();
  for (const route of routes) {
    const html = published.get(pageFile(route)).toString('utf8');
    const body = html.match(/<body\b[^>]*\sdata-mode="(?:decode|encode)"[^>]*>/)?.[0];
    if (!body) continue;
    const lang = body.match(/\sdata-lang="([^"]+)"/)?.[1];
    if (!labels[lang] || !intro.test(html)) throw new Error('Private conversion copy or intro is missing for ' + route);
    source.set(route, { html, copy: labels[lang] });
  }

  const results = [];
  for (const [route, { html, copy }] of source) {
    const local = privateRoute(route);
    const link = ' <a data-private-tool-link href="' + local + '">' + escape(copy.label) + '</a>';
    published.set(pageFile(route), Buffer.from(html.replace(intro, (_, start, description, end) => start + description + link + end)));
    published.set(pageFile(local), Buffer.from(privateDocument(html, route, source, copy)));
    results.push(local);
  }
  return results;
}

module.exports = { addPrivateTools };
