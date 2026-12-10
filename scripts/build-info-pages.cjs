// Keep information pages current in every language, including the source HTML pages.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const copy = require('../content/info-pages.json');
const contactCopy = require('../content/contact-copy.json');
const supportEmail = 'cradix256@gmail.com';
const privacyDate = '<p class="info-date">2026-11-26</p>';
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const section = (heading, paragraphs) => `<h2>${escape(heading)}</h2>${paragraphs.map(text => `<p>${escape(text)}</p>`).join('')}`;
for (const [lang, text] of Object.entries(copy)) {
  const directory = path.join(root, lang === 'en' ? '' : lang.toLowerCase());
  const sourceLanguage = lang === 'en' || lang === 'ko';
  const locale = sourceLanguage ? null : require(`../locales/${lang}.json`);
  const privacyLabel = lang === 'en' ? 'Privacy policy' : lang === 'ko' ? '개인정보처리방침' : locale.privacy;
  const contactLabel = lang === 'en' ? 'Contact' : lang === 'ko' ? '문의' : locale.contact;
  const [contactIntro, contactDetails, emailPrivacy] = contactCopy[lang];
  const contactFile = path.join(directory, 'contact.html');
  let contact = fs.readFileSync(contactFile, 'utf8');
  const contactBody = `<p>${escape(contactIntro)}</p><p><a href="mailto:${supportEmail}">${supportEmail}</a></p><p>${escape(contactDetails)}</p><p><a href="privacy.html">${escape(privacyLabel)}</a></p>`;
  contact = contact.replace(/(<article\b[^>]*>)[\s\S]*?<\/article>/, (_, open) => open + contactBody + '</article>');
  contact = contact.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(">)/g, (_, start, end) => start + escape(contactIntro) + end);
  fs.writeFileSync(contactFile, contact);
  const externalPolicies = `<p><a href="https://www.cloudflare.com/privacypolicy/">Cloudflare · ${escape(privacyLabel)}</a> · <a href="https://policies.google.com/privacy">Google · ${escape(privacyLabel)}</a> · <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub · ${escape(privacyLabel)}</a></p>`;
  const advertising = section(text.adsHeading, [text.adsStatus, text.adsCookies, text.adsChoices]) + '<p><a href="https://myadcenter.google.com/">Google My Ad Center</a> · <a href="https://www.aboutads.info/choices/">AboutAds.info</a> · <a href="https://policies.google.com/technologies/ads">Google</a></p>';
  const hosting = section(text.hostingHeading, [text.hosting]) + externalPolicies;
  const filePrivacy = section(text.filesHeading, [text.files]);
  const privacyFile = path.join(directory, 'privacy.html');
  let privacy = fs.readFileSync(privacyFile, 'utf8');
  if (sourceLanguage) {
    const emailContact = `<h2>${escape(contactLabel)}</h2><p>${escape(emailPrivacy)} <a href="contact.html">${escape(contactLabel)}</a></p>`;
    privacy = privacy.replace(/<h2(?: data-email-contact)?>(?:Contact and public posts|문의와 공개 게시물|Contact|문의)<\/h2>[\s\S]*?(?=<h2>)/, emailContact);
    if (!privacy.includes(emailContact)) privacy = privacy.replace(/(<h2>(?:Your choices|사용자의 선택)<\/h2>)/, emailContact + '$1');
    privacy = privacy.replace(/<h2>(?:Hosting and external services|호스팅과 외부 서비스)<\/h2>[\s\S]*?(?=<h2>)/, hosting);
    // Remove the generated file section before inserting it again on later builds.
    privacy = privacy.replace(/<h2>(?:Files you convert|변환하는 파일)<\/h2>[\s\S]*?(?=<h2>)/, '');
    privacy = privacy.replace(/(<h2>(?:Visit statistics|사이트 방문 통계)<\/h2>)/, filePrivacy + '$1');
    privacy = privacy.replace(/<h2>(?:Advertising and changes|Advertising and advertising cookies|광고와 방침 변경|광고와 광고 쿠키)<\/h2>[\s\S]*?(?=<\/article>)/, advertising);
    privacy = privacy.replace(/<p class="info-date">[\s\S]*?<\/p>/, privacyDate);
  } else {
    // Other language pages are freshly generated from privacyText on every build.
    privacy = privacy.replace('<p>2026-10-03</p>', privacyDate);
    privacy = privacy.replace('</article>', filePrivacy + hosting + advertising + '</article>');
  }
  fs.writeFileSync(privacyFile, privacy);
  const aboutFile = path.join(directory, 'about.html');
  let about = fs.readFileSync(aboutFile, 'utf8');
  const project = `<p><a href="https://github.com/cradix256">GitHub · cradix256</a> · <a href="contact.html">${escape(contactLabel)}</a></p>`;
  const toolLink = lang === 'en'
    ? '<p>Try the <a href="/">Decodex Base64 tools</a> to convert text and files in your browser.</p>'
    : lang === 'ko'
      ? '<p><a href="/ko/">Decodex Base64 변환기</a>에서 텍스트와 파일을 바로 변환할 수 있습니다.</p>'
      : '';
  const aboutBody = section(text.featuresHeading, [text.features]) + toolLink + section(text.limitsHeading, [text.limits]) + `<p><a href="privacy.html">${escape(privacyLabel)}</a></p>` + project;
  about = about.replace(/(<article\b[^>]*>)[\s\S]*?<\/article>/, `$1${aboutBody}</article>`);
  about = about.replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(">)/g, `$1${escape(text.description)}$2`);
  about = about.replace(/(<p class="description">)[\s\S]*?(<\/p>)/, `$1${escape(text.description)}$2`);
  fs.writeFileSync(aboutFile, about);
}
console.log('Updated about, hosting, file privacy and future advertising information in 12 languages.');
