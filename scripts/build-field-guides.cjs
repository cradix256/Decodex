const fs = require('node:fs');
const path = require('node:path');
const {root, origin, pageFile, sitemapRoutes} = require('./site-release.cjs');
const {articles, groups, languages, sources, home, articlePath} = require('../content/field-guides/catalog.cjs');

const labels = {
  en: {
    hub: 'Base64 practical guides', intro: 'Browse worked examples for file recovery, text encodings, API payloads and command-line tools.',
    topics: 'Browse by topic', basics: 'Base64 fundamentals and common errors', related: 'Related guides', sources: 'References',
    input: 'Input', hex: 'Bytes in hexadecimal', compare: 'Input bytes and Base64 output',
    png: 'Download the original PNG', encodedPng: 'Download its Base64 text',
    sampleAlt: '8 × 8 pixel sample with alternating light and dark green squares',
    encode: 'Open the text encoder', decode: 'Open the text decoder', fileDecode: 'Open the file decoder', fileEncode: 'Open the file encoder',
  },
  ko: {
    hub: 'Base64 실전 가이드', intro: '파일 복원, 눈에 보이지 않는 문자 차이, API 전송과 터미널 사용법을 실제 입력값과 결과로 살펴보세요.',
    topics: '주제별로 찾기', basics: 'Base64 기초와 자주 발생하는 오류', related: '함께 읽을 글', sources: '참고 자료',
    input: '입력', hex: '바이트(16진수)', compare: '입력 바이트와 Base64 결과',
    png: '원본 PNG 다운로드', encodedPng: '같은 PNG의 Base64 텍스트 다운로드',
    sampleAlt: '밝은 초록색과 짙은 초록색이 번갈아 나오는 8 × 8픽셀 격자 샘플',
    encode: '텍스트 인코더 열기', decode: '텍스트 디코더 열기', fileDecode: '파일 디코더 열기', fileEncode: '파일 인코더 열기',
  },
};
const toolPaths = {encode: 'encode.html#converter', decode: '#converter', fileDecode: '#file-converter', fileEncode: 'encode.html#file-converter'};
const articlesBySlug = new Map(articles.map(article => [article.slug, article]));
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (href, label) => `<a href="${esc(href)}">${esc(label)}</a>`;

function renderSamplePreview(lang) {
  return `<img class="sample-preview" src="/examples/sample-grid.png" alt="${esc(labels[lang].sampleAlt)}" width="8" height="8" loading="lazy" decoding="async">`;
}

function renderExample(article, ui) {
  if (!article.bytes) return `<pre class="article-code"><code>${esc(article.example)}</code></pre>`;
  const rows = article.bytes.map(([label, hex]) => {
    const bytes = Buffer.from(hex, 'hex');
    if (bytes.toString('hex') !== hex) throw new Error('Invalid sample bytes in ' + article.slug);
    const cells = [label, hex.match(/../g).join(' ').toUpperCase(), bytes.toString('base64')];
    return '<tr>' + cells.map(value => `<td><code>${esc(value)}</code></td>`).join('') + '</tr>';
  });
  return `<div class="article-table"><table><caption>${ui.compare}</caption><thead><tr><th scope="col">${ui.input}</th><th scope="col">${ui.hex}</th><th scope="col">Base64</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

function renderArticle(article, lang, hubHtml) {
  const ui = labels[lang];
  const copy = article[lang];
  const prefix = home(lang);
  const hub = prefix + 'guides.html';
  const canonical = origin + articlePath(lang, article.slug);
  const equivalents = [...languages, 'x-default'].map(language => {
    const other = language === 'x-default' ? 'en' : language;
    return `<link rel="alternate" hreflang="${language}" href="${origin + articlePath(other, article.slug)}">`;
  }).join('\n');
  const breadcrumbs = [['Decodex', origin + prefix], [ui.hub, origin + hub], [copy.title, canonical]];
  const schema = [
    {'@context': 'https://schema.org', '@type': 'Article', headline: copy.title, description: copy.summary,
      inLanguage: lang, mainEntityOfPage: canonical, author: {'@type': 'Organization', name: 'Decodex', url: origin + prefix + 'about.html'}},
    {'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: breadcrumbs.map(([name, item], i) =>
      ({'@type': 'ListItem', position: i + 1, name, item}))},
  ];
  const langLinks = languages.map(other => `<a href="${articlePath(other, article.slug)}" lang="${other}" hreflang="${other}"${other === lang ? ' aria-current="page"' : ''}>${other === 'en' ? 'English' : '한국어'}</a>`).join('');
  const header = hubHtml.match(/<header\b[\s\S]*?<\/header>/)[0]
    .replace('href="./"', `href="${prefix}"`)
    .replace(/(<div class="language-options">)[\s\S]*?(<\/div>)/, (_, open, close) => open + langLinks + close);
  const footer = hubHtml.match(/<footer\b[\s\S]*?<\/footer>/)[0].replace(' aria-current="page"', '')
    .replace(/href="([\w-]+\.html)"/g, (_, file) => `href="${prefix + file}"`);
  const samples = article.sampleFiles ? `${renderSamplePreview(lang)}<p><a href="/examples/sample-grid.png" download>${ui.png}</a> · <a href="/examples/sample-grid.png.base64.txt" download>${ui.encodedPng}</a></p>` : '';
  const sections = copy.sections.map(([heading, paragraph], index) =>
    `<section><h2>${esc(heading)}</h2><p>${esc(paragraph)}</p>${index === 1 ? renderExample(article, ui) + samples : ''}</section>`);
  const related = article.related.map(slug => link(articlePath(lang, slug), articlesBySlug.get(slug)[lang].title));
  const refs = article.refs.map(key => link(sources[key][1], sources[key][0]));

  return `<!DOCTYPE html>
<html lang="${lang}"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(copy.title)} | Decodex</title>
<meta name="description" content="${esc(copy.summary)}">
<link rel="canonical" href="${canonical}">
${equivalents}
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48 96x96">
<meta name="color-scheme" content="light dark">
<script src="/theme.js"></script>
<link rel="stylesheet" href="/style.css">
<script src="/language.js" defer></script>
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
</head><body data-lang="${lang}">
${header}
<main class="info-page" data-editorial-guide="${article.slug}">
<nav class="article-breadcrumb" aria-label="${lang === 'ko' ? '현재 위치' : 'Breadcrumb'}">${link(prefix, 'Decodex')} → ${link(hub, ui.hub)}</nav>
<article><header class="intro"><h1>${esc(copy.title)}</h1><p class="description">${esc(copy.summary)}</p><p class="article-byline">${link(prefix + 'about.html', 'Decodex')}</p></header>
<div class="info-content">
${sections.join('\n')}
<p>${link(prefix + toolPaths[article.tool], ui[article.tool])}</p>
<section class="article-related"><h2>${ui.related}</h2><ul>${related.map(item => `<li>${item}</li>`).join('')}</ul></section>
<section class="article-references"><h2>${ui.sources}</h2><ul>${refs.map(item => `<li>${item}</li>`).join('')}</ul></section>
</div></article></main>
${footer}</body></html>
`;
}

function renderDirectory(lang) {
  const ui = labels[lang];
  if (!ui) return '';
  const sections = Object.entries(groups).map(([key, group]) => {
    const entries = group.entries.map(article =>
      `<li><a href="${esc(articlePath(lang, article.slug))}" rel="nofollow">${esc(article[lang].title)}</a></li>`);
    return `<section id="${key}"><h2>${esc(group[lang])}</h2><ul>${entries.join('')}</ul></section>`;
  });
  const categories = Object.entries(groups).map(([key, group]) => link('#' + key, group[lang]));
  categories.push(link('#guide-basics', ui.basics));
  return `<nav class="article-tool-links" aria-label="${ui.topics}">${categories.join(' ')}</nav>\n${sections.join('\n')}`;
}

function buildArticles() {
  const existing = new Set(sitemapRoutes(root));
  const xmlRows = [];
  for (const lang of languages) {
    const hubFile = path.join(root, pageFile(home(lang) + 'guides.html'));
    const hub = fs.readFileSync(hubFile, 'utf8');
    for (const article of articles) {
      const route = articlePath(lang, article.slug);
      const file = path.join(root, pageFile(route));
      fs.mkdirSync(path.dirname(file), {recursive: true});
      fs.writeFileSync(file, renderArticle(article, lang, hub));
      if (!existing.has(route)) xmlRows.push(`<url><loc>${origin + route}</loc></url>`);
    }
  }
  if (xmlRows.length) {
    const sitemap = path.join(root, 'sitemap.xml');
    fs.writeFileSync(sitemap, fs.readFileSync(sitemap, 'utf8').replace('</urlset>', xmlRows.join('\n') + '\n</urlset>'));
  }
  console.log(`Generated ${articles.length} practical topics in ${languages.length} languages.`);
}

module.exports = {labels, renderDirectory, renderSamplePreview, buildArticles};
