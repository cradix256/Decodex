// Keep search and share metadata, structured data, and noindex rules in sync.
const fs = require('node:fs');
const path = require('node:path');
const languageCopy = require('../content/search-metadata.json');
const { root, origin, noindexRoutes, pageFile } = require('./site-release.cjs');
const { toolRoutes, languages: toolLanguages } = require('./build-specialized-tools.cjs');

// Keep sitemap.xml dieted: exclude noindex boilerplate/low-demand pages and include specialized tools.
const sitemapPath = path.join(root, 'sitemap.xml');
const noindexSet = new Set(noindexRoutes);
const rawSitemapLines = fs.readFileSync(sitemapPath, 'utf8').split('\n');
const dietedLines = rawSitemapLines.filter(line => {
  const m = line.match(/<loc>([^<]+)<\/loc>/);
  if (!m) return true;
  return !noindexSet.has(new URL(m[1]).pathname);
});
const existingLocs = new Set(dietedLines.map(l => l.match(/<loc>([^<]+)<\/loc>/)?.[1]).filter(Boolean));
const toolEntries = [];
for (const lang of toolLanguages) {
  const prefix = lang === 'en' ? '/' : '/ko/';
  for (const file of toolRoutes) {
    const loc = origin + prefix + file;
    if (!existingLocs.has(loc)) toolEntries.push(`<url><loc>${loc}</loc><lastmod>2026-12-10</lastmod></url>`);
  }
}
if (toolEntries.length) {
  const endIdx = dietedLines.findIndex(l => l.includes('</urlset>'));
  dietedLines.splice(endIdx, 0, ...toolEntries);
}
fs.writeFileSync(sitemapPath, dietedLines.join('\n'));

const shareImage = `${origin}/decodexLogo.png`;
const CHROME_EXTENSION_URL = 'https://chromewebstore.google.com/detail/jglpibpcfgindomokaaagmlghdcmmifn';
const extensionFooterLabels = {
  en: 'Chrome Extension',
  ko: 'Chrome 확장 프로그램',
  es: 'Extensión de Chrome',
  'pt-BR': 'Extensão do Chrome',
  de: 'Chrome-Erweiterung',
  ja: 'Chrome 拡張機能',
  'zh-CN': 'Chrome 扩展程序',
  fr: 'Extension Chrome',
  it: 'Estensione Chrome',
  nl: 'Chrome-extensie',
  hi: 'Chrome एक्सटेंशन',
  ru: 'Расширение Chrome',
};
const extensionCalloutLabels = {
  en: 'Chrome Extension (Auto-Decode Base64 URLs on Pages)',
  ko: 'Chrome 확장 프로그램 (웹페이지 Base64 URL 자동 디코딩)',
};
const privacyDescriptions = {
  en: 'How Decodex handles content you convert, visit statistics, browser preferences, cookies, and advertising.',
  ko: '디코덱스에서 변환 데이터, 방문 통계, 브라우저 설정, 쿠키와 광고 정보를 어떻게 처리하는지 확인하세요.',
};

const specificTitles = {
  'fr/contact.html': 'Contacter Decodex',
  'nl/contact.html': 'Contact opnemen met Decodex',
  'it/privacy.html': 'Informativa sulla privacy | Decodex',
  'nl/privacy.html': 'Privacybeleid | Decodex',
  'ko/base64-errors.html': 'Base64 디코딩 오류 해결 방법 · 패딩·형식·UTF-8 깨짐 진단 | 디코덱스',
};
const specificDescriptions = {
  'ko/base64-errors.html': 'Base64 디코딩 실패 원인을 문자 형식, 패딩 오류, UTF-8/CP949 문자 해석, 바이너리 파일 복원 단계별로 진단하고 브라우저에서 직접 재현·해결하는 실전 가이드입니다.',
  'ko/base64url.html': '표준 Base64(+ /)와 Base64URL(- _)의 차이, URL 쿼리 문자열에서 기호가 손상되는 이유, 패딩(=) 생략 규칙과 안전한 디코딩 방법을 실제 예제로 비교해 보세요.',
  'ko/base64-padding.html': 'Base64 문자열 끝의 =와 == 패딩 기호가 붙는 3바이트 계산 원리, 패딩 생략 가능 조건, Zg=처럼 잘못된 패딩 오류가 발생하는 이유와 해결법을 브라우저 예제로 확인하세요.',
  'ko/javascript-base64.html': 'JavaScript btoa()와 atob()에서 한글·이모지 유니코드 오류가 발생하는 원인을 알아보고, TextEncoder·TextDecoder로 UTF-8 Base64를 안전하게 변환하는 코드를 확인하세요.',
};

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const stripTags = text => text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const unescape = text => text.replaceAll('&amp;', '&').replaceAll('&lt;', '<')
  .replaceAll('&gt;', '>').replaceAll('&quot;', '"');

function extractFaqs(html) {
  const items = [];
  for (const [, question, answer] of html.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>\s*<\/details>/g)) {
    const q = unescape(stripTags(question));
    const a = unescape(stripTags(answer));
    if (q && a) {
      items.push({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      });
    }
  }
  return items;
}

function injectDiscoveryToolLinks(html, lang) {
  if (lang !== 'en' && lang !== 'ko') return html;
  if (html.includes('href="url-encoder-decoder.html"')) return html;
  const links = lang === 'ko'
    ? '<a href="base64-to-image.html">Base64 → 이미지</a><a href="image-to-base64.html">이미지 → Base64</a><a href="base64-to-pdf.html">Base64 ↔ PDF</a><a href="jwt-decoder.html">JWT 디코더</a><a href="url-encoder-decoder.html">URL 인코더·디코더</a><a href="hex-base64-converter.html">Hex ↔ Base64</a>'
    : '<a href="base64-to-image.html">Base64 to Image</a><a href="image-to-base64.html">Image to Base64</a><a href="base64-to-pdf.html">Base64 ↔ PDF</a><a href="jwt-decoder.html">JWT Decoder</a><a href="url-encoder-decoder.html">URL Encoder / Decoder</a><a href="hex-base64-converter.html">Hex ↔ Base64</a>';
  return html.replace(/(<nav class="guide-discovery"[^>]*>)/, `$1${links}`);
}

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const [, canonical] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const pathname = new URL(canonical).pathname.slice(1);
  const relative = pathname.endsWith('/') || !pathname ? `${pathname}index.html` : pathname;
  const filename = path.join(root, relative);
  let html = fs.readFileSync(filename, 'utf8');
  html = html.replace(/\s*<meta name="robots" content="[^"]*">/g, '');
  const lang = html.match(/<html lang="([^"]+)"/)[1];
  const page = path.basename(relative);
  const key = { 'index.html': 'decode', 'encode.html': 'encode', 'guides.html': 'guides' }[page];
  const [preferredTitle, preferredDescription] = key ? languageCopy[lang][key] : [];
  let description = preferredDescription || specificDescriptions[relative];
  if (page === 'privacy.html') {
    description = privacyDescriptions[lang] ??
      require(`../locales/${lang}.json`).privacyText.split(/(?<=[。।])|(?<=[.!?])\s+/u)[0];
  }
  const title = preferredTitle ? `${preferredTitle} | ${lang === 'ko' ? '디코덱스' : 'Decodex'}` : specificTitles[relative];
  if (title) html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`);
  if (description) {
    html = html.replace(/<meta name="description" content="[^"]*">/,
      () => `<meta name="description" content="${escape(description)}">`);
  }
  if (key) {
    html = html.replace(/<section class="intro"[^>]*>[\s\S]*?<\/section>/, intro => {
      const updated = intro.replace(/(<p class="description">)[\s\S]*?(<\/p>)/,
        (_, start, end) => start + escape(preferredDescription) + end);
      if (key !== 'guides' || lang === 'en' || lang === 'ko') return updated;
      return updated.replace(/<h1>[^<]+<\/h1>/, () => `<h1>${escape(preferredTitle)}</h1>`);
    });
  }

  if (page === 'index.html' || page === 'encode.html') {
    html = injectDiscoveryToolLinks(html, lang);
  }

  // Inject WebSite (for locale homepages), WebApplication (for converters), and FAQPage JSON-LD.
  html = html.replace(/\s*<script id="seo-structured-data" type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const escapedTitle = html.match(/<title>([^<]*)<\/title>/)[1].replaceAll('"', '&quot;');
  const escapedDescription = html.match(/<meta name="description" content="([^"]*)">/)[1];
  const plainTitle = unescape(escapedTitle);
  const plainDescription = unescape(escapedDescription);
  const seoSchemas = [];

  if (page === 'index.html' && !html.includes('id="website-structured-data"')) {
    seoSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: lang === 'ko' ? '디코덱스' : 'Decodex',
      alternateName: ['Decodex', '디코덱스', 'decodex.fyi'],
      url: canonical,
      inLanguage: lang,
      sameAs: [CHROME_EXTENSION_URL],
    });
  }
  if (page === 'index.html' || page === 'encode.html') {
    seoSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: plainTitle.replace(/\s*\|\s*(?:Decodex|디코덱스)$/, ''),
      url: canonical,
      description: plainDescription,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any',
      inLanguage: lang,
      sameAs: [CHROME_EXTENSION_URL],
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    });
  }
  const faqs = extractFaqs(html);
  if (faqs.length) {
    seoSchemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs,
    });
  }
  if (seoSchemas.length) {
    const ldJson = `<script id="seo-structured-data" type="application/ld+json">${JSON.stringify(seoSchemas.length === 1 ? seoSchemas[0] : seoSchemas).replaceAll('<', '\\u003c')}</script>`;
    html = html.replace('</head>', () => `${ldJson}\n</head>`);
  }

  const type = html.includes('data-editorial-guide=') ? 'article' : 'website';
  const shareTags = [
    ['title', escapedTitle], ['description', escapedDescription], ['url', escape(canonical)],
    ['type', type], ['site_name', 'Decodex'], ['image', shareImage],
    ['image:width', '2172'], ['image:height', '724'], ['image:alt', 'Decodex'],
  ].map(([k, value]) => `<meta property="og:${k}" content="${value}">`).join('\n');
  html = html.replace(/\s*<meta property="og:[^"]+" content="[^"]*">/g, '')
    .replace('</head>', () => `${shareTags}\n</head>`);

  // Add subtle Chrome Extension link in footer and on main decoder pages.
  const extFooterLabel = escape(extensionFooterLabels[lang] || extensionFooterLabels.en);
  const extFooterLink = `<a href="${CHROME_EXTENSION_URL}" target="_blank" rel="noopener noreferrer" data-chrome-extension-link>${extFooterLabel}</a>`;
  html = html.replace(/\s*<a href="https:\/\/chromewebstore\.google\.com\/detail\/jglpibpcfgindomokaaagmlghdcmmifn"[^>]*data-chrome-extension-link>[^<]*<\/a>/g, '');
  html = html.replace(/(<nav class="footer-links"[^>]*>[\s\S]*?)(<\/nav>)/, (_, start, end) => `${start}${extFooterLink}${end}`);

  html = html.replace(/\s*<p class="extension-note">[\s\S]*?<\/p>/g, '');
  if (page === 'index.html' && html.includes('<!-- /converter-help -->')) {
    const extCalloutLabel = escape(extensionCalloutLabels[lang] || extensionCalloutLabels.en);
    const extCallout = `\n<p class="extension-note"><a href="${CHROME_EXTENSION_URL}" target="_blank" rel="noopener noreferrer">${extCalloutLabel} <span aria-hidden="true">↗</span></a></p>`;
    html = html.replace('<!-- /converter-help -->', () => `<!-- /converter-help -->${extCallout}`);
  }

  // Presets change only the converter's local input. Keep indexed documents on their canonical paths.
  html = html.replace(/\bhref="((?:\.\/|encode\.html)?)\?example=([a-z0-9-]+)(?:#converter)?"/g,
    'href="$1#example=$2"');
  fs.writeFileSync(filename, html);
}

const localeTitleSuffix = {
  en: 'Free Online Base64 & File Tool',
  ko: '무료 온라인 Base64 텍스트·파일 도구',
  es: 'Herramienta Base64 en línea gratis',
  'pt-BR': 'Ferramenta Base64 online grátis',
  de: 'Kostenloses Online-Base64-Tool',
  ja: '無料オンラインBase64変換ツール',
  'zh-CN': '免费在线Base64文本与文件转换工具',
  fr: 'Outil Base64 en ligne gratuit',
  it: 'Strumento Base64 online gratuito',
  nl: 'Gratis online Base64-tool',
  hi: 'मुफ़्त ऑनलाइन Base64 टूल',
  ru: 'Бесплатный онлайн-инструмент Base64',
};
const localeDescSuffix = {
  en: 'All text, Base64URL, and file conversions run locally in your browser with zero server uploads and full UTF-8 support.',
  ko: '모든 텍스트·Base64URL·파일 변환은 외부 서버 전송 없이 사용자 브라우저 내부에서 안전하고 빠르게 로컬로 처리됩니다.',
  es: 'Todas las conversiones de texto, Base64URL y archivos se ejecutan localmente en tu navegador sin subir datos a ningún servidor.',
  'pt-BR': 'Todas as conversões de texto, Base64URL e arquivos rodam localmente no seu navegador sem enviar dados a nenhum servidor.',
  de: 'Alle Text-, Base64URL- und Dateikonvertierungen laufen lokal im Browser ohne Server-Upload und mit voller UTF-8-Unterstützung.',
  ja: 'テキスト・Base64URL・ファイルの変換はすべてサーバー送信なしでブラウザー内で安全にローカル処理されます。',
  'zh-CN': '所有文本、Base64URL 与文件转换均在浏览器本地安全完成，无需上传数据到服务器，支持 UTF-8 与多种字符编码。',
  fr: 'Toutes les conversions de texte, Base64URL et fichiers fonctionnent localement dans votre navigateur sans envoi vers un serveur.',
  it: 'Tutte le conversioni di testo, Base64URL e file avvengono localmente nel browser senza inviare dati ad alcun server.',
  nl: 'Alle tekst-, Base64URL- en bestandsconversies draaien lokaal in je browser zonder gegevens naar een server te uploaden.',
  hi: 'सभी टेक्स्ट, Base64URL और फ़ाइल रूपांतरण बिना सर्वर अपलोड के आपके ब्राउज़र में स्थानीय रूप से सुरक्षित चलते हैं।',
  ru: 'Все преобразования текста, Base64URL и файлов выполняются локально в браузере без отправки данных на сервер.',
};

// Keep non-sitemap boilerplate and low-demand localized pages noindex, follow.
for (const route of noindexRoutes) {
  const filename = path.join(root, pageFile(route));
  let html = fs.readFileSync(filename, 'utf8');
  const lang = html.match(/<html lang="([^"]+)"/)?.[1] || 'en';
  const page = path.basename(pageFile(route));
  const key = { 'index.html': 'decode', 'encode.html': 'encode', 'guides.html': 'guides' }[page];
  const [preferredTitle, preferredDescription] = key && languageCopy[lang]?.[key] ? languageCopy[lang][key] : [];

  let title = html.match(/<title>([^<]*)<\/title>/)?.[1] || '';
  if (preferredTitle) title = `${preferredTitle} | ${lang === 'ko' ? '디코덱스' : 'Decodex'}`;
  if (title.length < 32) {
    const base = title.replace(/\s*\|\s*(?:Decodex|디코덱스)$/, '').trim();
    title = `${base} · ${localeTitleSuffix[lang] || localeTitleSuffix.en} | ${lang === 'ko' ? '디코덱스' : 'Decodex'}`;
  }
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`);

  let desc = preferredDescription || html.match(/<meta name="description" content="([^"]*)">/)?.[1] || '';
  if (page === 'privacy.html') {
    const firstSentence = privacyDescriptions[lang] ??
      require(`../locales/${lang}.json`).privacyText.split(/(?<=[。।])|(?<=[.!?])\s+/u)[0];
    desc = firstSentence;
  }
  if (desc.length < 85) {
    const extra = localeDescSuffix[lang] || localeDescSuffix.en;
    desc = desc ? `${desc} ${extra}` : extra;
  }
  html = html.replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${escape(desc)}">`);
  html = html.replace(/<meta property="og:title" content="[^"]*">/, () => `<meta property="og:title" content="${escape(title)}">`);
  html = html.replace(/<meta property="og:description" content="[^"]*">/, () => `<meta property="og:description" content="${escape(desc)}">`);

  const extFooterLabel = escape(extensionFooterLabels[lang] || extensionFooterLabels.en);
  const extFooterLink = `<a href="${CHROME_EXTENSION_URL}" target="_blank" rel="noopener noreferrer" data-chrome-extension-link>${extFooterLabel}</a>`;
  html = html.replace(/\s*<meta name="robots" content="[^"]*">/g, '');
  html = html.replace(/\s*<link rel="alternate" hreflang="[^"]+" href="[^"]+">/g, '');
  html = html.replace(/\s*<script id="seo-structured-data" type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  html = html.replace(/\s*<a href="https:\/\/chromewebstore\.google\.com\/detail\/jglpibpcfgindomokaaagmlghdcmmifn"[^>]*data-chrome-extension-link>[^<]*<\/a>/g, '');
  html = html.replace(/(<nav class="footer-links"[^>]*>[\s\S]*?)(<\/nav>)/, (_, start, end) => `${start}${extFooterLink}${end}`);
  html = html.replace(/\bhref="((?:\.\/|encode\.html)?)\?example=([a-z0-9-]+)(?:#converter)?"/g, 'href="$1#example=$2"');
  html = html.replace(/<meta name="viewport"[^>]*>/, m => `${m}\n  <meta name="robots" content="noindex, follow">`);
  fs.writeFileSync(filename, html);
}

// Keep hreflang on all indexed pages restricted to their indexed language editions only.
for (const [, canonical] of fs.readFileSync(sitemapPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const pathname = new URL(canonical).pathname;
  const basePath = pathname.startsWith('/ko/') ? pathname.slice(3)
    : pathname.startsWith('/zh-cn/') ? pathname.slice(6) : pathname;
  const enHref = origin + basePath;
  const koHref = origin + '/ko' + basePath;
  const zhHref = origin + '/zh-cn' + basePath;
  const isConverter = basePath === '/' || basePath === '/encode.html';
  const alternates = [
    `<link rel="alternate" hreflang="en" href="${enHref}">`,
    `<link rel="alternate" hreflang="ko" href="${koHref}">`,
    ...(isConverter ? [`<link rel="alternate" hreflang="zh-CN" href="${zhHref}">`] : []),
    `<link rel="alternate" hreflang="x-default" href="${enHref}">`,
  ].join('\n');
  const filename = path.join(root, pageFile(pathname));
  let html = fs.readFileSync(filename, 'utf8');
  html = html.replace(/(?:<link rel="alternate" hreflang="[^"]+" href="[^"]+">\s*)+/, `${alternates}\n`);
  fs.writeFileSync(filename, html);
}

console.log(`Updated canonical-page search snippets, structured data, share metadata, and ${noindexRoutes.length} noindex pages.`);
