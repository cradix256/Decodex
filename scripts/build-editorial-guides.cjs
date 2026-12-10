// Final editorial pass: preserve URLs, give each guide one job, publish reproducible evidence.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const evidence = require('../content/guide-evidence.json');
const localizedSections = require('../content/localized-guide-sections.json');
const fieldGuides = require('./build-field-guides.cjs');
const { writeSitemapDates } = require('./site-release.cjs');
const { createHash } = require('node:crypto');
const sandbox = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'guide-cases.js'), 'utf8'), sandbox);
const fixtures = sandbox.decodexGuideCases.cases;
const keys = ['base64-errors', 'base64-korean', 'base64url', 'base64-padding', 'javascript-base64'];
const groups = ['errors', 'charset', 'url', 'padding', 'javascript'];
const date = '2026-10-21';
const guideDates = new Map();
const helpLabels = {
 en: 'Usage & troubleshooting', ko: '사용 방법·오류 해결',
 es: 'Uso y solución de problemas', 'pt-br': 'Como usar e resolver problemas',
 de: 'Anleitung und Fehlerbehebung', ja: '使い方・トラブル解決',
 'zh-cn': '使用方法与问题排查', fr: 'Utilisation et dépannage',
 it: 'Uso e risoluzione dei problemi', nl: 'Gebruik en probleemoplossing',
 hi: 'उपयोग और समस्या निवारण', ru: 'Инструкции и устранение ошибок'
};
const troubleshootingLinks = {
 es: ['Texto ilegible y UTF-8', 'Errores de relleno Base64', 'Base64 en JavaScript'],
 'pt-BR': ['Texto ilegível e UTF-8', 'Erros de preenchimento Base64', 'Base64 em JavaScript'],
 de: ['Zeichenfehler und UTF-8', 'Base64-Padding-Fehler', 'Base64 in JavaScript'],
 ja: ['文字化けとUTF-8', 'Base64のパディングエラー', 'JavaScriptのBase64変換'],
 'zh-CN': ['乱码与 UTF-8', 'Base64 填充错误', 'JavaScript Base64 转换'],
 fr: ['Texte illisible et UTF-8', 'Erreurs de remplissage Base64', 'Base64 en JavaScript'],
 it: ['Testo illeggibile e UTF-8', 'Errori di padding Base64', 'Base64 in JavaScript'],
 nl: ['Onleesbare tekst en UTF-8', 'Base64-paddingfouten', 'Base64 in JavaScript'],
 hi: ['बिगड़ा टेक्स्ट और UTF-8', 'Base64 पैडिंग की त्रुटियाँ', 'JavaScript में Base64'],
 ru: ['Нечитаемый текст и UTF-8', 'Ошибки заполнения Base64', 'Base64 в JavaScript']
};
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const directory = lang => lang === 'en' ? '' : lang.toLowerCase() + '/';
const url = (lang, file) => 'https://decodex.fyi/' + directory(lang) + file;
const extra = {
 en: [
  [['Start with a known-good value','Paste SGVsbG8= into the text decoder. If Hello appears, the basic conversion works. Test the failing value separately. A rejected Zg= is a syntax error; /w== has valid Base64 syntax but its restored FF byte is not valid UTF-8. These failures need different fixes.'],['Choose text decoding or file decoding','For text, select the original character encoding. For an image, PDF or other binary file, save the Base64 value in a text file and use File decoding. The text output is not a file preview. Our synthetic fixture below deliberately includes 00 and FF to detect accidental text conversions that would damage binary data.'],['Check what happened before the decoder','Copy only the value from JSON, without quotes. The text decoder needs the portion after the comma in a data URL; File decoding also accepts a complete Base64 data URL. Percent escapes belong to URL decoding. A truncated payload cannot be recovered merely by adding padding. Follow the URL transport guide when a value works locally but fails after transmission.']],
  [['Reproduce the same word with different source encodings','Enter 한글 in the encoder. UTF-8 produces 7ZWc6riA; EUC-KR / CP949 produces x9Gx2w==. The experiment below displays the actual byte sequences before encoding. These values represent the same word, not interchangeable byte streams. Match the decoder to the encoding used by the sender.'],['An error-free result can still be wrong','Decoding UTF-8 bytes for Café as Windows-1252 gives CafÃ©. No Base64 character has been lost: the error is the interpretation of the bytes. Repeatedly re-encoding the garbled result makes diagnosis harder. Obtain the original bytes and a known word from the source before choosing an encoding.'],['Know what an encoding cannot represent','CP949 cannot represent 😀. Decodex rejects this conversion instead of silently substituting a question mark. UTF-8 supports the example. An encoding selector does not translate a language, identify a file format or reliably detect the source encoding. Use JavaScript’s explicit UTF-8 pipeline when implementing the same behavior in your application.']]
 ],
 ko: [
  [['정상 값으로 변환 단계부터 구분하기','텍스트 디코더에 SGVsbG8=를 넣어 Hello가 나오는지 확인하세요. 정상 값과 실패한 값을 따로 비교합니다. Zg=는 Base64 형식 오류이고, /w==는 Base64 자체는 정상이지만 복원한 FF 바이트를 UTF-8로 읽을 수 없는 경우입니다. 두 오류를 같은 방식으로 고치면 원인을 놓치기 쉽습니다.'],['텍스트 디코딩과 파일 디코딩 선택하기','문자열이 목적이면 원본 문자 인코딩을 선택합니다. 이미지·PDF 등 원본 파일이 목적이면 Base64를 텍스트 파일로 저장해 파일 디코딩 영역에서 복원하세요. 텍스트 결과 창은 파일 미리보기가 아닙니다. 아래 합성 예제에는 00과 FF를 넣어, 바이너리를 잘못 텍스트로 처리할 때 생기는 바이트 손실을 확인합니다.'],['디코더에 넣기 전의 포장과 전송 확인하기','JSON에서는 따옴표를 제외한 값만 복사하세요. 텍스트 디코더에는 data URL의 쉼표 뒤 부분을 넣고, 파일 디코딩에는 Base64 data URL 전체도 넣을 수 있습니다. 퍼센트 이스케이프는 먼저 URL 디코딩을 해야 합니다. 잘린 본문은 패딩만 추가해 복구할 수 없습니다. 로컬에서는 되는데 전송 후 실패한다면 URL 전송 가이드를 확인하세요.']],
  [['같은 한글을 서로 다른 인코딩으로 만들기','인코더에 한글을 입력하세요. UTF-8에서는 7ZWc6riA, EUC-KR / CP949에서는 x9Gx2w==가 나옵니다. 아래 실험은 Base64 변환 전의 실제 바이트도 보여 줍니다. 같은 문장을 표현하지만 바이트가 다르므로, 받는 쪽은 보낸 쪽의 인코딩과 일치시켜야 합니다.'],['오류가 없는데 글자가 깨지는 경우','Café의 UTF-8 바이트를 Windows-1252로 읽으면 CafÃ©가 됩니다. Base64 문자가 사라진 것이 아니라 복원한 바이트를 잘못 해석한 것입니다. 깨진 글자를 다시 인코딩하는 작업을 반복하면 진단이 더 어려워집니다. 원본 바이트와 원문에서 아는 단어를 확보한 뒤 인코딩을 비교하세요.'],['표현할 수 없는 문자를 확인하기','CP949는 😀를 표현하지 못합니다. Decodex는 물음표로 조용히 바꾸는 대신 변환을 거부하고, UTF-8은 해당 문자를 처리합니다. 문자 인코딩 선택은 번역이나 파일 형식 판별이 아니며 원본 인코딩도 자동으로 알아내지 못합니다. 직접 구현하려면 JavaScript 가이드의 명시적인 UTF-8 변환 순서를 사용하세요.']]
 ]
};
const charsetGuideLinks = {
 en: { guide: 'Compare UTF-8 and CP949 Base64 examples', encoder: 'Open the Base64 encoder', example: 'Try encoding the Unicode example' },
 ko: { guide: 'UTF-8과 CP949의 한글 Base64 예제 비교', encoder: 'Base64 인코더 열기', example: '한글·이모지 인코딩 예제 실행' }
};
const charsetComparison = `<section class="charset-comparison" id="charset-comparison" aria-labelledby="charset-comparison-title">
  <h2 id="charset-comparison-title">UTF-8과 CP949 디코딩 결과 비교</h2>
  <p id="charset-comparison-help">Base64를 붙여넣으면 같은 바이트를 두 인코딩으로 읽은 결과를 보여줘요. 입력은 브라우저에서 처리해요.</p>
  <noscript><p>비교 도구를 사용하려면 JavaScript를 켜세요. 아래의 예제는 그대로 읽을 수 있어요.</p></noscript>
  <form data-charset-comparison hidden>
    <label for="charset-comparison-input">Base64 입력</label>
    <textarea id="charset-comparison-input" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="charset-comparison-help charset-comparison-status"></textarea>
    <div class="charset-comparison-actions">
      <button type="submit" class="primary-button">비교하기</button>
      <button type="button" data-charset-example="7ZWc6riA">UTF-8 예제</button>
      <button type="button" data-charset-example="x9Gx2w==">CP949 예제</button>
    </div>
    <p id="charset-comparison-status" role="status" aria-atomic="true"></p>
    <div class="charset-comparison-results" data-charset-results hidden>
      <div data-charset-output="utf-8">
        <label for="charset-result-utf8">UTF-8</label>
        <textarea id="charset-result-utf8" rows="3" readonly></textarea>
        <p class="charset-comparison-error" data-charset-error hidden></p>
      </div>
      <div data-charset-output="euc-kr">
        <label for="charset-result-cp949">EUC-KR / CP949</label>
        <textarea id="charset-result-cp949" rows="3" readonly></textarea>
        <p class="charset-comparison-error" data-charset-error hidden></p>
      </div>
    </div>
  </form>
  <p class="charset-comparison-note">두 결과가 모두 나오면 알고 있는 원문이나 원본 시스템의 인코딩 설정과 대조하세요.</p>
</section>`;
const practice = {
 en: {
  title: 'Restore a sample PNG from Base64',
  problems: 'Try a common problem',
  garbled: 'Compare UTF-8 and CP949',
  url: 'Try Base64URL',
  padding: 'Reproduce a padding error',
  original: 'Download the original PNG',
  encoded: 'Download the Base64 text file',
  encode: 'Open the file encoder',
  decode: 'Open the file decoder',
  steps: [
   'Download the 8 × 8 checkerboard PNG. To make your own Base64 text file, add the PNG to the file encoder, convert it and download the result. The example text file below contains the same encoded data.',
   'Add sample-grid.png.base64.txt to the file decoder, convert it and download the restored PNG. The decoder restores the original name, sample-grid.png.',
   'Open the newly downloaded PNG and check that it shows the same 8 × 8 checkerboard as the original. For a byte-for-byte check, calculate the SHA-256 of both files and compare it with the digest below.',
  ],
 },
 ko: {
  title: 'Base64에서 PNG 파일 복원하기',
  problems: '문제별 예제',
  garbled: '한글 깨짐 · UTF-8과 CP949 비교',
  url: 'Base64URL 실행',
  padding: '패딩 오류 재현',
  original: '원본 PNG 다운로드',
  encoded: 'Base64 텍스트 파일 다운로드',
  encode: '파일 인코더 열기',
  decode: '파일 디코더 열기',
  steps: [
   '8 × 8 격자 PNG를 내려받으세요. 직접 Base64 텍스트 파일을 만들려면 PNG를 파일 인코더에 넣어 변환하고 결과를 내려받으세요. 아래 예제 텍스트 파일에도 같은 데이터가 들어 있어요.',
   'sample-grid.png.base64.txt를 파일 디코더에 넣어 변환한 뒤 PNG를 내려받으세요. 디코더가 원래 파일 이름인 sample-grid.png를 복원합니다.',
   '새로 내려받은 PNG를 열어 원본과 같은 8 × 8 격자무늬가 나오는지 확인하세요. 두 파일의 내용이 바이트 단위로 일치하는지 확인하려면 SHA-256을 구해 아래 값과 비교하세요.',
  ],
 },
};
const pngDigest = createHash('sha256').update(fs.readFileSync(path.join(root, 'examples/sample-grid.png'))).digest('hex');
const sourceLinks = [
 ['RFC 4648','https://www.rfc-editor.org/rfc/rfc4648'],
 ['MDN · TextDecoder','https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder'],
 ['MDN · URLSearchParams','https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams'],
 ['MDN · btoa','https://developer.mozilla.org/en-US/docs/Web/API/Window/btoa'],
 ['MDN · SHA-256 / digest','https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest']
];
for (const [lang, data] of Object.entries(evidence)) {
 const dir = directory(lang), L = data.ui;
 const charsetLinks = charsetGuideLinks[lang];
 const files = Object.fromEntries(keys.map(key => [key, fs.readFileSync(path.join(root, dir, key + '.html'), 'utf8')]));
 const articles = JSON.parse(fs.readFileSync(path.join(root, 'content', `guides-${lang}.json`), 'utf8'));
 const hubPath = path.join(root, dir, 'guides.html');
 const hub = fs.readFileSync(hubPath, 'utf8');
 const directoryLabels = fieldGuides.labels[lang];
 const hubTitle = directoryLabels?.hub || hub.match(/<h1[^>]*>([^<]*)<\/h1>/)[1];
 const titles = Object.fromEntries(keys.map(key => [key, files[key].match(/<h1[^>]*>([^<]*)<\/h1>/)[1]]));
 if (lang === 'ko') titles['base64-korean'] = 'Base64 디코딩 후 한글이 깨질 때 | UTF-8·CP949 비교';
 const resources = (exclude, id = '', heading = L[13]) => `<section class="guide-resources" data-new-guides${id ? ` id="${id}"` : ''}><h2>${esc(heading)}</h2><div class="guide-grid">${keys.filter(key => key !== exclude).map(key => `<a class="guide-card" href="${key}.html"><h3>${titles[key]}</h3><p>${esc(data.scopes[keys.indexOf(key)])}</p></a>`).join('')}</div></section>`;
 for (let i = 0; i < keys.length; i++) {
  const key = keys[i], group = groups[i], file = files[key], page = key + '.html';
  const title = articles[key]?.title || titles[key];
  const koreanCharsetGuide = lang === 'ko' && key === 'base64-korean';
  const description = koreanCharsetGuide ? `입력한 Base64를 UTF-8과 CP949로 바로 비교하세요. ${data.scopes[i]}` : data.scopes[i];
  const existingSections = articles[key]?.sections || [];
  // Only the English and Korean articles use the five-section source layout.
  const keep = i === 2 ? [2,3,4] : i === 3 ? [0,2,4] : [0,1,4];
  const sections = i < 2 ? (extra[lang] || localizedSections[lang])[i] : extra[lang] ? existingSections.filter((_, n) => keep.includes(n)) : existingSections;
  const defaultModified = i < 2 && !extra[lang] ? '2026-11-23' : koreanCharsetGuide ? '2026-11-25' : i >= 2 && !extra[lang] ? '2026-11-17' : date;
  const modified = articles[key]?.lastModified ?? defaultModified;
  guideDates.set(url(lang,page), modified);
  const encoderLink = i === 1 && charsetLinks
   ? `<p><a href="encode.html">${esc(charsetLinks.encoder)}</a></p>`
   : '';
  const decoderExamples = koreanCharsetGuide
   ? '<ul><li><code>7ZWc6riA</code> · <a href="./?example=hangul-utf8#converter">UTF-8로 한글 디코딩해 보기</a></li><li><code>x9Gx2w==</code> · <a href="./?example=hangul-cp949#converter">EUC-KR / CP949로 한글 디코딩해 보기</a></li></ul>'
   : '';
  const prose = sections.map(([h,p],n) => `<section id="detail-${n+1}"><h2>${esc(h)}</h2><p>${esc(p)}</p>${n === 0 ? decoderExamples + encoderLink : ''}</section>`).join('');
  let head = file.match(/<head>([\s\S]*?)<\/head>/)[1]
   .replace(/\s*<script src="\/(?:file-codec|charsets|guide-cases|guide-lab|charset-comparison)\.js[^<]*<\/script>/g, '')
   .replace(/\s*<link rel="stylesheet" href="\/(?:guide-lab|charset-comparison)\.css[^"]*">/g, '')
   .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
   .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)} | Decodex</title>`)
   .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*(">)/g, (_,a,b) => a + esc(description) + b)
   .replace(/(<meta property="og:type" content=")[^"]*(">)/, '$1article$2');
  if (koreanCharsetGuide) {
   head = head.replace(/(<meta property="og:title" content=")[^"]*(">)/, (_, start, end) => start + esc(title) + ' | Decodex' + end);
  }
  const schema = [ {'@context':'https://schema.org','@type':'Article', headline:title, description, inLanguage:lang, mainEntityOfPage:url(lang,page), datePublished:'2026-10-03', dateModified:modified, author:{'@type':'Person',name:'cradix256',url:'https://github.com/cradix256'},publisher:{'@type':'Organization',name:'Decodex',url:'https://decodex.fyi/'}}, {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Decodex',item:url(lang,'')},{'@type':'ListItem',position:2,name:hubTitle,item:url(lang,'guides.html')},{'@type':'ListItem',position:3,name:title,item:url(lang,page)}]} ];
  head += `\n<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>\n<link rel="stylesheet" href="/guide-lab.css?v=20261123">\n`;
  for (const src of ['file-codec.js','charsets.js','guide-cases.js','guide-lab.js']) head += `<script src="/${src}?v=20261021" defer></script>\n`;
  if (koreanCharsetGuide) head += '<link rel="stylesheet" href="/charset-comparison.css?v=20261125">\n<script src="/charset-comparison.js?v=20261125" defer></script>\n';
  const tests = fixtures.filter(c => c.group === group);
  const operation = c => c.op === 'hash' ? 'SHA-256' : c.op === 'file' ? 'Base64 → bytes' : c.op === 'reject' ? 'Base64 → UTF-8' : '';
  const lab = `<section id="verified-cases" class="guide-lab" data-guide-lab="${group}" data-running="${esc(L[8])}" data-pass="${esc(L[6])}" data-fail="${esc(L[7])}" data-rejected="${esc(L[9])}"><h2>${esc(L[0])}</h2><div class="article-table" tabindex="0" role="region" aria-label="${esc(L[0])}"><table><thead><tr><th scope="col">${esc(L[2])}</th><th scope="col">${esc(L[3])}</th><th scope="col">${esc(L[4])}</th></tr></thead><tbody>${tests.map(c => `<tr><th scope="row"><code>${esc(c.input)}</code>${operation(c) ? `<br><small>${operation(c)}</small>` : ''}</th><td><code>${esc(c.expected === 'error' ? L[9] : c.expected)}</code></td><td data-case="${c.id}">${esc(L[5])}</td></tr>`).join('')}</tbody></table></div><button type="button" class="primary-button" hidden>${esc(L[1])}</button><p role="status" aria-live="polite"></p></section>`;
  const snippets = i === 4 ? `<pre class="article-code"><code>${esc(fs.readFileSync(path.join(root,'content/unicode-example.js'),'utf8'))}</code></pre>` : i === 2 ? `<pre class="article-code"><code>${esc('const p = new URLSearchParams();\np.set("v", "8J+YgA==");\nconsole.log(p.toString()); // v=8J%2BYgA%3D%3D\nconsole.log(new URLSearchParams(p.toString()).get("v")); // 8J+YgA==')}</code></pre>` : '';
  const demo = i === 4 || (i === 1 && charsetLinks) ? 'encode.html?example=unicode#converter' : i === 2 ? './?example=base64url#converter' : i === 3 ? './?example=padding#converter' : './?example=unicode#converter';
  const demoLabel = i === 1 && charsetLinks ? charsetLinks.example : 'Base64 →';
  const notes = i === 0 ? [1,2] : i === 1 ? [0,4] : i === 2 ? [0,3] : i === 3 ? [0,2] : [1,0];
  const compareLink = koreanCharsetGuide ? '<a href="#charset-comparison">UTF-8·CP949 결과 비교</a>' : '';
  const main = `<main class="info-page" data-editorial-guide="${group}"><nav class="article-breadcrumb" aria-label="Decodex"><a href="./">Decodex</a> → <a href="guides.html">${hubTitle}</a></nav><section class="intro"><p class="eyebrow">DECODEX · BASE64</p><h1>${esc(title)}</h1><p class="description">${esc(description)}</p><p class="article-byline"><a href="https://github.com/cradix256">cradix256 · Decodex</a> · ${esc(L[15])}: <time datetime="${modified}">${modified}</time></p></section><article class="info-content"><nav class="article-tool-links" aria-label="Decodex"><a href="./">Base64 → Text</a><a href="encode.html">Text → Base64</a></nav><nav class="article-toc" aria-label="${esc(L[0])}">${compareLink}<a href="#verified-cases">${esc(L[0])}</a><a href="#interpretation">${esc(L[11])}</a><a href="#reproduce">${esc(L[10])}</a><a href="#method">${esc(L[14])}</a></nav>${koreanCharsetGuide ? charsetComparison : ''}${prose}${lab}<section id="interpretation"><h2>${esc(L[11])}</h2><p>${esc(data.findings[i])}</p></section><section id="reproduce"><h2>${esc(L[10])}</h2><p>${esc(data.steps[i])}</p>${snippets}<p><a class="article-example" href="${demo}">${esc(demoLabel)}</a></p></section><section id="method"><h2>${esc(L[14])}</h2><p>${esc(data.method)}</p><p><a href="/guide-cases.js">JavaScript · guide-cases.js</a> · <a href="/file-codec.js">JavaScript · file-codec.js</a></p><h3>${esc(L[12])}</h3><p>${esc(data.limits)}</p></section><section class="article-references"><h2>${lang === 'ko' ? '참고 자료' : lang === 'en' ? 'References' : L[14]}</h2><ul>${sourceLinks.filter((_,n) => i === 0 ? [0,1,4].includes(n) : i === 1 ? [1,3].includes(n) : i === 2 ? [0,2].includes(n) : i === 3 ? n === 0 : [1,3].includes(n)).map(([label,href]) => `<li><a href="${href}">${esc(label)}</a></li>`).join('')}</ul></section><nav aria-label="${esc(L[13])}">${notes.map(n => `<p><a href="${keys[n]}.html">${titles[keys[n]]}</a> — ${esc(data.scopes[n])}</p>`).join('')}</nav>${resources(key)}</article></main>`;
  const header = file.match(/<header[\s\S]*?<\/header>/)[0], footer = file.match(/<footer[\s\S]*?<\/footer>/)[0];
  fs.writeFileSync(path.join(root,dir,page), `<!DOCTYPE html>\n<html lang="${lang}"><head>${head}</head><body data-lang="${lang}">${header}${main}${footer}</body></html>\n`);
 }
 // Turn the index into a problem-based directory, rather than repeated introductions.
 const exercise = practice[lang];
 const filePractice = exercise ? `<section id="file-practice"><h2>${esc(exercise.title)}</h2>${fieldGuides.renderSamplePreview(lang)}<ol><li>${esc(exercise.steps[0])} <a href="/examples/sample-grid.png" download>${esc(exercise.original)}</a> · <a href="encode.html#file-converter">${esc(exercise.encode)}</a></li><li>${esc(exercise.steps[1])} <a href="/examples/sample-grid.png.base64.txt" download>${esc(exercise.encoded)}</a> · <a href="./#file-converter">${esc(exercise.decode)}</a></li><li>${esc(exercise.steps[2])}<pre><code>${pngDigest}</code></pre></li></ol></section>` : '';
 const hubMain = `<main class="info-page" data-guide-directory><section class="intro"><p class="eyebrow">DECODEX · BASE64</p><h1>${hubTitle}</h1><p class="description">${esc(directoryLabels?.intro || L[13])}</p></section><article class="info-content">${fieldGuides.renderDirectory(lang)}${resources('', directoryLabels ? 'guide-basics' : '', directoryLabels?.basics)}<h2>${esc(L[14])}</h2><p>${esc(data.method)}</p><p>${esc(data.limits)}</p><p><a href="./">Base64 → Text</a> · <a href="encode.html">Text → Base64</a></p></article></main>`;
 fs.writeFileSync(hubPath, hub.replace(/<main\b[\s\S]*?<\/main>/, hubMain.replace('</article>', filePractice + '</article>')).replace(/\s*<link rel="stylesheet" href="\/guide-lab\.css[^"]*">/g,''));
 for (const page of ['about.html','privacy.html','contact.html']) {
  const file = path.join(root,dir,page);
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/\s*<link rel="stylesheet" href="\/guide-lab\.css[^"]*">/g,''));
 }
 for (const page of ['index.html','encode.html']) {
  const file = path.join(root, dir, page); let html = fs.readFileSync(file,'utf8');
  html = html.replace(/\s*<nav class="guide-discovery"[\s\S]*?<\/nav>/g,'');
  // Keep the inline usage instructions, link the long format explanations to their owners.
  for (const paragraph of [articles.base64url.sections[0][1],articles['base64-padding'].sections[0][1]]) html = html.replace(`<p>${esc(paragraph)}</p>`,'');
  if (page === 'index.html' && charsetLinks && !html.includes('data-charset-guide')) {
   const guideLink = `<p data-charset-guide><a href="base64-korean.html">${esc(charsetLinks.guide)}</a></p>`;
   html = html.replace(/(<section class="converter-topic" id="decode-topic-1">[\s\S]*?)(<\/section>)/, (_, topic, end) => topic + guideLink + end);
  }
  const helpLabel = helpLabels[lang.toLowerCase()];
  const charsetGuide = lang === 'ko' ? 'base64-korean.html#charset-comparison' : 'base64-korean.html';
  const sample = lang === 'ko' ? '한글' : 'Korean';
  const demoLinks = page === 'encode.html'
   ? [['?example=hangul-utf8#converter', `${sample} · UTF-8`], ['?example=hangul-cp949#converter', `${sample} · CP949`]]
   : [[charsetGuide, exercise?.garbled], ['?example=base64url#converter', exercise?.url], ['?example=padding-error#converter', exercise?.padding]];
  const localizedLinks = troubleshootingLinks[lang];
  const links = exercise
   ? [...demoLinks, ['guides.html#file-practice', exercise.title], ['guides.html', directoryLabels.hub]]
   : [
      ['base64-korean.html', localizedLinks[0]],
      page === 'index.html' ? ['base64-padding.html', localizedLinks[1]] : ['javascript-base64.html', localizedLinks[2]],
      ['base64url.html', 'Base64URL'],
      ['guides.html', helpLabel]
     ];
  const nav = `<nav class="guide-discovery" aria-label="${esc(exercise?.problems || helpLabel)}">${links.map(([href,label]) => `<a href="${href}">${esc(label)}</a>`).join('')}</nav>`;
  html = html.replace(/(<form id="converter"[\s\S]*?<\/form>)/, '$1' + nav);
  html = html.replace(/\s*<link rel="stylesheet" href="\/guide-lab\.css[^"]*">/g,'');
  html = html.replace('</head>','<link rel="stylesheet" href="/guide-lab.css?v=20261123">\n</head>');
  fs.writeFileSync(file,html);
 }
}
writeSitemapDates(guideDates);
console.log('Editorial pass: 60 focused guides, 27 reproducible fixtures, 12 guide directories and 24 converter discovery menus.');
