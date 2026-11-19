// Apply the approved converter presentation to both modes in every locale.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const languages=['en','ko','es','pt-BR','de','ja','zh-CN','fr','it','nl','hi','ru'];
const shortTabs={fr:['Décoder','Encoder'],ru:['Декодировать','Кодировать'],it:['Decodifica','Codifica'],de:['Dekodieren','Kodieren'],nl:['Decoderen','Coderen']};
const adLabels={en:'Ad',ko:'광고',es:'Anuncio','pt-BR':'Anúncio',de:'Anzeige',ja:'広告','zh-CN':'广告',fr:'Publicité',it:'Pubblicità',nl:'Advertentie',hi:'विज्ञापन',ru:'Реклама'};
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
for(const lang of languages)for(const page of ['index.html','encode.html']){
 const file=path.join(root,lang==='en'?page:lang.toLowerCase()+'/'+page);
 const labels=lang==='ko'?{auto:'자동 변환',decode:'디코딩',encode:'인코딩'}:lang==='en'?{auto:'Auto convert',decode:'Decode',encode:'Encode'}:JSON.parse(fs.readFileSync(path.join(root,'locales',lang+'.json'),'utf8'));
 let html=fs.readFileSync(file,'utf8');
 html=html.replace(/\s*<link rel="stylesheet" href="(?:\/|\.\.\/|\.\/)?(?:ko\/)?home-toolbar\.css[^"\s]*">/g,'');
 html=html.replace(/\s*<link rel="stylesheet" href="\/(?:ko\/header-controls|home-header)\.css[^"\s]*">/g,'');
 html=html.replace('</head>','<link rel="stylesheet" href="/home-toolbar.css?v=20261119b">\n<link rel="stylesheet" href="/home-header.css?v=20261102b">\n</head>');
 html=html.replace(/(<details class="language-menu">)<summary>[\s\S]*?<\/summary>/,(_,start)=>start+`<summary><svg class="language-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 5 4 13 0 18-4-5-4-13 0-18Z"/></svg><span>${escape({en:'English',ko:'한국어',es:'Español','pt-BR':'Português (Brasil)',de:'Deutsch',ja:'日本語','zh-CN':'简体中文',fr:'Français',it:'Italiano',nl:'Nederlands',hi:'हिन्दी',ru:'Русский'}[lang])}</span><svg class="language-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></summary>`);
 if(!html.includes('class="home-converter"')) html=html.replace(/(<body)(\s)/,'$1 class="home-converter"$2');
 html=html.replace(/\s*<link rel="stylesheet" href="(?:\/|\.\.\/|\.\/)?(?:ko\/)?home-ads\.css[^"\s]*">/g,'');
 html=html.replace('</head>','<link rel="stylesheet" href="/home-ads.css?v=20261031a">\n</head>');
 html=html.replace(/\s*<aside class="home-ad home-ad-(?:left|right)"[\s\S]*?<\/aside>/g,'');
 const ad=escape(adLabels[lang]);
 html=html.replace(/(<body[^>]*>)/,`$1\n<aside class="home-ad home-ad-left" aria-label="${ad}"><span>${ad}</span></aside>\n<aside class="home-ad home-ad-right" aria-label="${ad}"><span>${ad}</span></aside>`);
 html=html.replace(/(<button[^>]*id="auto-convert-button")([^>]*>)/,(_,start,rest)=>start+rest.replace(/\s(?:aria-label|data-auto-label)="[^"]*"/g,'').replace('>',` aria-label="${escape(labels.auto)}" data-auto-label="${escape(labels.auto)}">`));
 html=html.replace(/(<div class="converter-toolbar">)\s*(<button[\s\S]*?<\/button>)\s*(<nav class="mode-switch"[\s\S]*?<\/nav>)/,'$1\n$3\n$2');
 html=html.replace(/(<nav class="mode-switch"[^>]*>)([\s\S]*?)(<\/nav>)/,(_,start,nav,end)=>{
  let index=0;
  return start+nav.replace(/(<a\b[^>]*>)[\s\S]*?(<\/a>)/g,(_,a,b)=>{const tab=index++;return a+escape((shortTabs[lang]?.[tab] || (tab===0?labels.decode:labels.encode)).replace(/Base64\s*/gi,'').trim())+b;})+end;
 });
 fs.writeFileSync(file,html);
}
