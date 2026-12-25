const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const context={TextEncoder,TextDecoder,Uint8Array,atob,btoa,console:{log(){}}};
vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'content/unicode-example.js'),'utf8'),context);
for(const value of ['','f','fo','foo','안녕하세요 😀','Olá नमस्ते 你好 Привет 日本語','a'.repeat(100000)]){
 context.value=value;
 assert.equal(vm.runInContext('utf8ToBase64(value)',context),Buffer.from(value).toString('base64'));
 assert.equal(vm.runInContext('base64ToUtf8(utf8ToBase64(value))',context),value);
}
for(const [value,expected] of [['Zg','f'],['Zg==','f'],['8J-YgA','😀'],['SGVs bG8\n','Hello']]){context.value=value;assert.equal(vm.runInContext('base64ToUtf8(value)',context),expected);}
for(const value of ['A','Zg=','A=AA','Zg===','!','/w==']){context.value=value;assert.throws(()=>vm.runInContext('base64ToUtf8(value)',context));}
const langs=['en','ko','es','pt-BR','de','ja','zh-CN','fr','it','nl','hi','ru'];
for(const lang of langs)for(const key of ['base64url','base64-padding','javascript-base64']){
 const folder=lang==='en'?'':lang.toLowerCase()+'/';
 const html=fs.readFileSync(path.join(root,folder,key+'.html'),'utf8');
 const article=JSON.parse(fs.readFileSync(path.join(root,'content',`guides-${lang}.json`),'utf8'))[key];
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 assert.ok(html.includes(`https://decodex.fyi/${folder}${key}.html`));
 const schemas=JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
 assert.equal(schemas[0].headline,article.title);assert.equal(schemas[0].inLanguage,lang);
 assert.equal(schemas[1].itemListElement.length,3);
 assert.match(html, /href="[^"?]*#example=[a-z0-9-]+"/);
 assert.equal((html.match(/data-new-guides/g)||[]).length,1);
}
const presets = [
 ['decode','base64url','😀'], ['decode','padding','f'], ['decode','unicode','안녕하세요 😀'],
 ['encode','unicode','7JWI64WV7ZWY7IS47JqUIPCfmIA='], ['decode','unknown',''],
 ['decode','chinese-utf8','你好','utf-8','5L2g5aW9'], ['decode','chinese-gb18030','你好','gb18030','xOO6ww=='],
 ['decode','ola-utf8','Olá','utf-8','T2zDoQ=='], ['decode','ola-windows1252','Olá','windows-1252','T2zh'],
 ['encode','emoji-base64url','8J-YgA','utf-8','😀','base64url'],
];
for(const [mode,preset,result,encoding,input,format] of presets)for(const legacy of [true,false]){
 const nodes={};const node=id=>nodes[id]??={value:'',textContent:'',classList:{toggle(){}},addEventListener(){},setAttribute(){},removeAttribute(){},scrollIntoView(){}};
 const tasks=[];
 const location=legacy?{search:`?example=${preset}`,hash:'#converter'}:{search:'',hash:`#example=${preset}`};
 const ctx={MutationObserver:class {observe(){} disconnect(){}},window:{location,addEventListener(){}},URL,URLSearchParams,TextEncoder,TextDecoder,Uint8Array,atob,btoa,setTimeout(fn){tasks.push(fn);return tasks.length},clearTimeout(){},document:{body:{dataset:{lang:'ko',mode}},getElementById:node,createElement:()=>node('result-link'),querySelector:()=>({append(){}}),addEventListener(){}},navigator:{}};
 vm.createContext(ctx);
 vm.runInContext(fs.readFileSync(path.join(root,'charsets.js'),'utf8'),ctx);
 vm.runInContext(fs.readFileSync(path.join(root,'function.js'),'utf8'),ctx);
 tasks.shift()?.();
 assert.equal(node('result').value,result);
 if(encoding){
  assert.equal(node('charset-select').value,encoding);
  assert.equal(node('userInput').value,input);
 }
 if(format) assert.equal(node('base64-format').value,format);
}
const help=JSON.parse(fs.readFileSync(path.join(root,'content/converter-help.json'),'utf8'));
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
const codecContext={window:{},TextEncoder,TextDecoder,Uint8Array,ArrayBuffer};
vm.createContext(codecContext);
vm.runInContext(fs.readFileSync(path.join(root,'charsets.js'),'utf8'),codecContext);
for(const lang of langs)for(const mode of ['decode','encode']){
 const folder=lang==='en'?'':lang.toLowerCase()+'/';
 const html=fs.readFileSync(path.join(root,folder,mode==='decode'?'index.html':'encode.html'),'utf8');
 assert.equal((html.match(/<h1[ >]/g)||[]).length,1);
 assert.equal((html.match(/data-converter-help=/g)||[]).length,1);
 assert.ok(!/class="guide-resources/.test(html),'Converter explanations must stay inline');
 for(const section of help[lang][mode].sections){
  assert.ok(html.includes(section.heading));
  for(const paragraph of section.paragraphs)assert.ok(html.includes(paragraph.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')));
  for(const [preset] of section.presets || []) assert.ok(html.includes(`href="#example=${preset}"`));
 }
 const lastModified=help[lang][mode].lastModified;
 if(lastModified && (lang==='en' || lang==='ko' || lang==='zh-CN')) assert.ok(sitemap.includes(`<loc>https://decodex.fyi/${folder}${mode==='encode'?'encode.html':''}</loc><lastmod>${lastModified}</lastmod>`));
 const rows=help[lang][mode].sections[0].table.rows;
 for(const [encoding,text,base64] of rows){
  const key=encoding==='EUC-KR / CP949'?'euc-kr':encoding.toLowerCase();
  const bytes=Uint8Array.from(Buffer.from(base64,'base64'));
  assert.equal(codecContext.window.decodexCharsets.decode(bytes,key),text);
 }
}
context.value='U0dWc2JHOD0=';assert.equal(vm.runInContext('base64ToUtf8(base64ToUtf8(value))',context),'Hello');
for(const [text,value] of [['Hello','SGVsbG8='],['Hello ','SGVsbG8g'],['Hello\n','SGVsbG8K']])assert.equal(Buffer.from(text).toString('base64'),value);
const titles=new Set();
const pageDescriptions=new Set();
const navigationLabels=require('../content/site-navigation.json');
for(const [,canonical] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)){
 const pathname=new URL(canonical).pathname;
 const html=fs.readFileSync(path.join(root,pathname,pathname.endsWith('/')?'index.html':''),'utf8');
 const lang=html.match(/<html lang="([^"]+)"/)[1];
 const title=html.match(/<title>([^<]+)<\/title>/)[1];
 const description=html.match(/<meta name="description" content="([^"]+)">/)[1];
 assert.ok(!titles.has(title),`Duplicate title for ${canonical}: ${title}`);
 assert.ok(!pageDescriptions.has(description),`Duplicate description for ${canonical}: ${description}`);
 titles.add(title);
 pageDescriptions.add(description);
 if(pathname.endsWith('/guides.html')) assert.match(title,/Base64/i,pathname+' descriptive guide directory title');
 const home=lang==='en'?'/':`/${lang.toLowerCase()}/`;
 const header=html.match(/<header class="header">[\s\S]*?<\/header>/)[0];
 const navigation=header.match(/<nav class="site-navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
 assert.ok(navigation,pathname+' main navigation');
 assert.deepEqual([...navigation.matchAll(/href="([^"]+)"/g)].map(([,href])=>href),[home,home+'encode.html',home+'guides.html'],pathname);
 assert.ok(header.includes(`<a class="brand" href="${home}"><img src="/decodexLogo.webp" alt="${navigationLabels[lang][1]}"`),pathname+' logo links to the localized home');
 for(const [image] of html.matchAll(/<img\b[^>]*>/g)) assert.match(image,/\balt="[^"]+"/,pathname+' image text');
 if(lang!=='en' && lang!=='ko' && /data-mode="(?:decode|encode)"/.test(html)){
  const discovery=html.match(/<nav class="guide-discovery"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  const task=/data-mode="decode"/.test(html)?'base64-padding.html':'javascript-base64.html';
  for(const guide of ['base64-korean.html',task,'base64url.html','guides.html']) assert.ok(discovery?.includes(`href="${guide}"`),pathname+' direct guide link');
 }
 assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`));
 assert.ok(html.includes(`<meta property="og:url" content="${canonical}">`));
 assert.ok(html.includes(`<meta property="og:title" content="${title.replaceAll('"','&quot;')}">`));
 assert.ok(html.includes(`<meta property="og:description" content="${description}">`));
 assert.doesNotMatch(html,/href="[^"#]*\?example=|&amp;amp; troubleshooting/);
}
const {articles, languages, home, articlePath} = require('../content/field-guides/catalog.cjs');
const sitemapUrls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname));
const descriptions = new Set();
const textContent = value => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>');
for (const lang of languages) {
  const folder = lang === 'en' ? '' : lang;
  const hub = fs.readFileSync(path.join(root, folder, 'guides.html'), 'utf8');
  const sample = /<img class="sample-preview" src="\/examples\/sample-grid\.png" alt="[^"]*8 × 8[^"]+"/;
  assert.match(hub,sample,lang+' PNG exercise preview');
  const front = fs.readFileSync(path.join(root, folder, 'index.html'), 'utf8');
  assert.match(front, /<nav class="guide-discovery"[^>]*>[^]*?<a href="guides\.html">/);
  for (const article of articles) {
    const route = articlePath(lang, article.slug);
    assert(!sitemapUrls.has(route), route + ' excluded from dieted sitemap');
    assert(hub.includes(`href="${route}"`), route + ' in guide directory');
    const html = fs.readFileSync(path.join(root, route), 'utf8');
    assert.match(html, /<meta name="robots" content="noindex, follow">/, route + ' noindex directive');
    assert.equal(sample.test(html),Boolean(article.sampleFiles),route+' PNG preview accessibility');
    const [schema, breadcrumb] = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)[1]);
    assert.equal(schema.headline, textContent(html.match(/<h1>([^<]+)<\/h1>/)[1]));
    assert.equal(schema.inLanguage, lang);
    assert.equal(schema.mainEntityOfPage, 'https://decodex.fyi' + route);
    assert.equal(breadcrumb.itemListElement[1].item, 'https://decodex.fyi' + home(lang) + 'guides.html');
    assert.equal(breadcrumb.itemListElement.at(-1).item, schema.mainEntityOfPage);
    assert(!descriptions.has(schema.description), route + ' repeated description');
    descriptions.add(schema.description);
    for (const [, paragraph] of article[lang].sections) {
      assert(textContent(html).includes(paragraph), route + ' missing article body');
      assert(!textContent(front).includes(paragraph), route + ' article body on converter home');
    }
    for (const related of article.related) assert(html.includes(`href="${articlePath(lang, related)}"`), route + ' related link');
  }
}
const {toolRoutes, languages: toolLanguages} = require('./build-specialized-tools.cjs');
const {noindexRoutes} = require('./site-release.cjs');
assert.equal(titles.size, 132 - noindexRoutes.length + articles.length * languages.length + toolRoutes.length * toolLanguages.length);
console.log(`PASS ${titles.size} unique titles and descriptions, localized navigation and image text, guide discovery, article bodies, breadcrumbs and converter presets`);
