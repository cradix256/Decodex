// Keep search and share metadata in sync after the localized pages are generated.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const origin = 'https://decodex.fyi';
const shareImage = `${origin}/decodexLogo.png`;
const languageCopy = {
  en: {
    decode: ['Decodex | Online Base64 Decoder for Text and Files', 'Decode Base64 and Base64URL in your browser. Read UTF-8, CP949, and other text encodings, or restore the original file from Base64.'],
    encode: ['Base64 Encoder for Text and Files | Decodex', 'Encode text and emoji as standard Base64 or Base64URL. Choose UTF-8 or another character encoding, or turn a file into Base64 in your browser.'],
    guides: ['Base64 Guides for Files, Text, APIs and Code | Decodex', 'Restore files, diagnose encoding differences and handle API payloads with worked Base64 examples for Python, Java, Node.js, PowerShell and the terminal.'],
    privacy: 'How Decodex handles content you convert, visit statistics, browser preferences, cookies, and advertising.',
  },
  ko: {
    decode: ['디코덱스(Decodex) | Base64 디코딩·파일 복원', 'Base64·Base64URL을 한글이나 원본 파일로 복원하세요. 브라우저에서 변환하고, 한글이 깨지면 UTF-8과 CP949 결과를 비교할 수 있어요.'],
    encode: ['Base64 인코딩 · 한글과 파일 변환 | 디코덱스', '한글·이모지를 Base64 또는 Base64URL로 인코딩하세요. UTF-8과 CP949를 선택하고 이미지나 문서도 브라우저에서 Base64로 변환할 수 있어요.'],
    guides: ['Base64 실전 가이드 · 파일 복원, 한글 깨짐, API와 코드 예제 | 디코덱스', 'PNG 파일 복원부터 한글 깨짐, 메일 첨부와 JSON 처리까지 실제 입력값으로 확인하세요. Python, Java, Node.js, PowerShell, 터미널 예제를 제공합니다.'],
    privacy: '디코덱스에서 변환 데이터, 방문 통계, 브라우저 설정, 쿠키와 광고 정보를 어떻게 처리하는지 확인하세요.',
  },
};

const specificTitles = {
  'fr/contact.html': 'Contacter Decodex',
  'nl/contact.html': 'Contact opnemen met Decodex',
  'it/privacy.html': 'Informativa sulla privacy | Decodex',
  'nl/privacy.html': 'Privacybeleid | Decodex',
};

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const [, canonical] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const pathname = new URL(canonical).pathname.slice(1);
  const relative = pathname.endsWith('/') || !pathname ? `${pathname}index.html` : pathname;
  const filename = path.join(root, relative);
  let html = fs.readFileSync(filename, 'utf8');
  const lang = html.match(/<html lang="([^"]+)"/)[1];
  const page = path.basename(relative);
  const key = { 'index.html': 'decode', 'encode.html': 'encode', 'guides.html': 'guides' }[page];
  const copy = languageCopy[lang];
  const [preferredTitle, preferredDescription] = copy?.[key] ?? [];
  let description = preferredDescription;
  if (page === 'privacy.html') {
    // Use the opening policy sentence for locales without dedicated snippet copy.
    const privacyText = copy ? '' : require(`../locales/${lang}.json`).privacyText;
    description = copy?.privacy ?? privacyText.split(/(?<=[。।])|(?<=[.!?])\s+/u)[0];
  }
  const title = preferredTitle ?? specificTitles[relative];
  if (title) html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`);
  if (description) {
    html = html.replace(/<meta name="description" content="[^"]*">/,
      () => `<meta name="description" content="${escape(description)}">`);
  }
  if (lang === 'ko' && page === 'index.html') {
    html = html.replace(/(<section class="intro"[^>]*>[\s\S]*?<p class="description">)[^<]*(<\/p>)/,
      '$1디코덱스(Decodex)에서 Base64·Base64URL을 텍스트로 디코딩하거나 원본 파일로 복원하세요. 한글이 깨지면 UTF-8과 CP949 결과를 비교할 수 있어요.$2');
  }

  const escapedTitle = html.match(/<title>([^<]*)<\/title>/)[1].replaceAll('"', '&quot;');
  const escapedDescription = html.match(/<meta name="description" content="([^"]*)">/)[1];
  const type = html.includes('data-editorial-guide=') ? 'article' : 'website';
  const shareTags = [
    ['title', escapedTitle], ['description', escapedDescription], ['url', escape(canonical)],
    ['type', type], ['site_name', 'Decodex'], ['image', shareImage],
    ['image:width', '2172'], ['image:height', '724'], ['image:alt', 'Decodex'],
  ].map(([key, value]) => `<meta property="og:${key}" content="${value}">`).join('\n');
  html = html.replace(/\s*<meta property="og:[^"]+" content="[^"]*">/g, '')
    .replace('</head>', () => `${shareTags}\n</head>`);

  // Presets change only the converter's local input. Keep indexed documents on their canonical paths.
  html = html.replace(/\bhref="((?:\.\/|encode\.html)?)\?example=([a-z0-9-]+)(?:#converter)?"/g,
    'href="$1#example=$2"');
  fs.writeFileSync(filename, html);
}

console.log('Updated canonical-page search snippets, share metadata, and converter example links.');
