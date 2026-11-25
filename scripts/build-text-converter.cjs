const fs = require('node:fs');
const path = require('node:path');
const labels = require('../content/text-converter.json');

const root = path.join(__dirname, '..');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

for (const [lang, label] of Object.entries(labels)) {
  for (const mode of ['encode', 'decode']) {
    const page = path.join(root, lang === 'en' ? '' : lang.toLowerCase(), mode === 'encode' ? 'encode.html' : 'index.html');
    let html = fs.readFileSync(page, 'utf8');
    html = html.replace(/\s*<link rel="stylesheet" href="\/text-converter\.css[^"]*">/g, '');
    html = html.replace('</head>', '<link rel="stylesheet" href="/text-converter.css?v=20261125a">\n</head>');
    html = html.replace(/(function\.js)\?v=[^"\s]+/, '$1?v=20261125a');
    html = html.replace(/\sdata-raw-input-message="[^"]*"/g, '');
    html = html.replace('<textarea id="userInput"', () => `<textarea id="userInput" data-raw-input-message="${escape(label.inputLimit)}"`);
    if (mode === 'encode') {
      html = html.replace(/<label class="base64-format">[\s\S]*?<\/label>/g, '');
      html = html.replace(/<span class="current-charset">([\s\S]*?<\/span>)<\/span>/g, '$1');
      const format = `<label class="base64-format"><span class="sr-only">${escape(label.format)}</span><select id="base64-format"><option value="base64">Base64</option><option value="base64url">Base64URL</option></select></label>`;
      html = html.replace(/(<p class="output-action-hint">)([\s\S]*?)(<\/p>)/, (_, start, charset, end) => `${start}<span class="current-charset">${charset}</span>${format}${end}`);
    } else {
      html = html.replace(/<button[^>]*id="open-result-url"[^>]*>[\s\S]*?<\/button>/g, '');
      html = html.replace(/<span class="current-charset">([\s\S]*?<\/span>)<\/span>/g, '$1');
      const button = `<button type="button" id="open-result-url" class="result-destination" hidden>${escape(label.openUrl)} · <bdi id="result-host" dir="ltr"></bdi></button>`;
      html = html.replace(/(<p class="output-action-hint">)([\s\S]*?)(<\/p>)/, (_, start, charset, end) => `${start}<span class="current-charset">${charset}</span>${button}${end}`);
      html = html.replace(/<div id="conversion-actions"[^>]*>[\s\S]*?<\/div>/g, '');
      const actions = `<div id="conversion-actions" class="conversion-actions" data-wrapped-message="${escape(label.wrappedMessage)}" data-file-message="${escape(label.fileMessage)}" hidden><button type="button" id="conversion-normalize" hidden>${escape(label.normalize)}</button><button type="button" id="conversion-charset" hidden>${escape(label.charset)}</button><a id="conversion-file" href="#file-converter" hidden>${escape(label.file)}</a></div>`;
      html = html.replace(/(<p id="feedback"[^>]*><\/p>)/, '$1' + actions);
    }
    fs.writeFileSync(page, html);
  }
}
console.log('Added localized Base64 output formats and decoder error actions.');
