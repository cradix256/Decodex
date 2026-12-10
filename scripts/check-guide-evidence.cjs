const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash,webcrypto} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const context = {window:{}, TextEncoder, TextDecoder, Uint8Array, atob, btoa, URLSearchParams, crypto:webcrypto};
vm.createContext(context);
for (const file of ['vendor/legacy-encoder.js','charsets.js','file-codec.js','guide-cases.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
}
const keys = ['base64-errors','base64-korean','base64url','base64-padding','javascript-base64'];
const groups = ['errors','charset','url','padding','javascript'];
(async () => {
  let count = 0;
  for (const group of groups) {
    const results = await context.decodexGuideCases.run(group);
    for (const r of results) { assert.equal(r.actual,r.expected,`${group}/${r.id}`); count++; }
  }
  // Independent byte oracle, beyond expected values stored alongside the experiment code.
  const iconv = require('iconv-lite');
  assert.equal(iconv.encode('한글','cp949').toString('base64'),'x9Gx2w==');
  assert.equal(Buffer.from('한글').toString('base64'),'7ZWc6riA');
  assert.equal(Buffer.from('é').toString('base64'),'w6k=');
  const locales = require('../content/guide-evidence.json');
  const png = fs.readFileSync(path.join(root,'examples/sample-grid.png'));
  const base64 = fs.readFileSync(path.join(root,'examples/sample-grid.png.base64.txt'),'utf8');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(context.decodexFiles.encode(png),base64.trim());
  assert.deepEqual(Buffer.from(context.decodexFiles.decode(base64)),png);
  const pngDigest = createHash('sha256').update(png).digest('hex');
  const localizedSections = require('../content/localized-guide-sections.json');
  const contactCopy = require('../content/contact-copy.json');
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const sitemapDates = new Map(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g),
    ([, canonical, modified]) => [canonical, modified]));
  for (const [lang,data] of Object.entries(locales)) {
    const dir = lang === 'en' ? '' : lang.toLowerCase();
    const translated = lang !== 'en' && lang !== 'ko';
    const articles = require(`../content/guides-${lang}.json`);
    const contact = fs.readFileSync(path.join(root,dir,'contact.html'),'utf8');
    const privacy = fs.readFileSync(path.join(root,dir,'privacy.html'),'utf8');
    assert.equal((contact.match(/href="mailto:cradix256@gmail\.com"/g) || []).length,1);
    assert.doesNotMatch(contact, /github\.com\/cradix256\/Decodex\/issues/i);
    assert.doesNotMatch(privacy, /GitHub Issues|public-issue|공개 문의 플랫폼/i);
    assert.ok(privacy.includes(contactCopy[lang][2]), `${lang}: email handling disclosure is published`);
    for (let i = 0; i < keys.length; i++) {
      const html = fs.readFileSync(path.join(root,dir,keys[i]+'.html'),'utf8');
      assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
      assert.equal((html.match(/data-guide-lab=/g)||[]).length,1);
      for (const file of ['guide-cases.js','guide-lab.js','charsets.js','file-codec.js']) assert.equal(html.split('/'+file+'?').length-1,1);
      assert.equal(html.split('/guide-lab.css?').length-1,1);
      const hasComparison = lang === 'ko' && keys[i] === 'base64-korean';
      assert.equal((html.match(/data-charset-comparison\b/g) || []).length, Number(hasComparison));
      assert.equal(html.split('/charset-comparison.js?').length - 1, Number(hasComparison));
      if (hasComparison) {
        assert.match(html, /href="#charset-comparison"/);
        assert.match(html, /data-charset-output="utf-8"/);
        assert.match(html, /data-charset-output="euc-kr"/);
      }
      assert.ok(html.includes(data.scopes[i].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')));
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
      if (translated && i < 2) {
        assert.ok(localizedSections[lang]?.[i]?.length >= 2);
        assert.equal((html.match(/<section id="detail-\d+">/g) || []).length, localizedSections[lang][i].length);
      }
      if (translated && articles[keys[i]]) {
        assert.equal((html.match(/<section id="detail-\d+">/g) || []).length, articles[keys[i]].sections.length, `${lang}/${keys[i]}: all localized sections must be published`);
      }
      const lastModified = schema[0].dateModified;
      assert.match(lastModified, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(html.includes(`<time datetime="${lastModified}">${lastModified}</time>`));
      const { noindexRoutes } = require('./site-release.cjs');
      if (!noindexRoutes.includes(new URL(schema[0].mainEntityOfPage).pathname)) {
        assert.equal(sitemapDates.get(schema[0].mainEntityOfPage), lastModified, `${lang}/${keys[i]}: sitemap modification date`);
      }
      const groupCases = context.decodexGuideCases.cases.filter(c => c.group === groups[i]);
      for (const c of groupCases) assert.ok(html.includes(`data-case="${c.id}"`));
      // Every local href/src and fragment must resolve, including cross-guide navigation.
      for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const ref = match[1];
        if (/^(https?:|data:|mailto:)/.test(ref)) continue;
        const target = new URL(ref,'https://decodex.fyi/'+(dir ? dir+'/' : '')+keys[i]+'.html');
        const filename = path.join(root,decodeURIComponent(target.pathname)+(target.pathname.endsWith('/')?'index.html':''));
        assert.ok(fs.existsSync(filename), `${lang}: missing ${ref}`);
        if (target.hash) {
          const anchor = /^#example=[a-z0-9-]+$/.test(target.hash) ? 'converter' : target.hash.slice(1);
          assert.ok(fs.readFileSync(filename,'utf8').includes(`id="${anchor}"`),`${lang}: missing anchor ${ref}`);
        }
      }
    }
    for (const page of ['index.html','encode.html']) {
      const html=fs.readFileSync(path.join(root,dir,page),'utf8');
      assert.equal((html.match(/class="guide-discovery"/g)||[]).length,1);
      for (const side of ['left', 'right']) {
        assert.equal(html.split(`<aside class="home-ad home-ad-${side}"`).length - 1, 1, `${lang}/${page}: ${side} ad panel`);
      }
      if (lang === 'ko' && page === 'index.html') assert.match(html, /href="base64-korean\.html#charset-comparison"/);
      if (!translated) {
        assert.match(html, /href="guides.html#file-practice"/);
        for (const example of page === 'index.html' ? ['base64url','padding-error'] : ['hangul-utf8','hangul-cp949']) {
          assert.ok(html.includes(`#example=${example}`));
        }
      }
    }
    if (!translated) {
      const hub = fs.readFileSync(path.join(root,dir,'guides.html'),'utf8');
      assert.match(hub, /id="file-practice"/);
      for (const target of ['/examples/sample-grid.png','/examples/sample-grid.png.base64.txt','encode.html#file-converter','./#file-converter']) {
        assert.ok(hub.includes(`href="${target}"`));
      }
      assert.ok(hub.includes(pngDigest));
    }
  }
  console.log(`PASS ${count} measured fixtures; independent UTF-8/CP949 bytes; 60 localized articles, metadata, assets, links and anchors; 24 discovery menus`);
})().catch(error => { console.error(error); process.exitCode=1; });
