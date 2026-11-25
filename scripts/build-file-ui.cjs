const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const labels=require('../content/file-labels.json');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const [lang,L] of Object.entries(labels)) for(const mode of ['encode','decode']) {
 const enc=mode==='encode', file=path.join(root,lang==='en'?'':lang.toLowerCase(),enc?'encode.html':'index.html');
 let html=fs.readFileSync(file,'utf8');
 // Unwrap the previous generated section before rebuilding (English/Korean are source HTML).
 html=html.replace(/<section class="text-converter">/g,'').replace(/<a class="file-scroll-hint"[\s\S]*?<!-- \/file-converter -->/g,'');
 html=html.replace(/\s*<script src="\/file-(?:labels|codec|converter)\.js[^<]*<\/script>/g,'');
 const start=html.indexOf('<section class="intro"');
 const end=html.indexOf('</form>',start)+7;
 html=html.slice(0,start)+'<section class="text-converter">'+html.slice(start,end)+`<a class="file-scroll-hint" href="#file-converter">${esc(L[9])}</a></section>
<section class="file-converter" id="file-converter" aria-labelledby="file-title">
<h2 id="file-title">${esc(L[enc?0:1])}</h2><p class="file-description">${esc(L[enc?2:3])}</p>
<form id="file-form" novalidate><input class="sr-only" type="file" id="file-input" tabindex="-1" aria-label="${esc(L[4])}">
<label class="file-dropzone" id="file-dropzone" for="file-input" tabindex="0" role="button" aria-describedby="file-limit file-status"><svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 2h13l9 9v25H7z M20 2v10h9"/></svg><strong>${esc(L[4])}</strong><span>${esc(L[enc?5:6])}</span><span id="file-selection" class="file-selection"></span></label>
<div class="file-action-row"><p id="file-limit">${esc(L[enc?10:11])}</p><button class="primary-button" id="file-convert-button" type="submit" disabled>${esc(L[enc?7:8])}</button><button class="primary-button file-cancel-button" id="file-cancel-button" type="button" hidden>${esc(L[19])}</button></div>
<div role="status" aria-atomic="true"><p class="file-status" id="file-status"></p>${enc?'':`<p class="file-safety-warning" id="file-safety-warning" hidden>${esc(L[21])}</p>`}</div><a class="file-download" id="file-download" hidden>${esc(L[16])} ↓</a></form>
</section><!-- /file-converter -->`+html.slice(end);
 html=html.replace('</head>','<script src="/file-labels.js?v=20261125b" defer></script>\n<script src="/file-codec.js?v=20261004g" defer></script>\n<script src="/file-converter.js?v=20261125b" defer></script>\n</head>');
 fs.writeFileSync(file,html);
}
fs.writeFileSync(path.join(root,'file-labels.js'),'window.decodexFileLabels='+JSON.stringify(labels)+';\n');
console.log('Added localized file converters to 24 pages.');
