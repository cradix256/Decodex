const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'function.js'), 'utf8');

function setup(mode = 'decode', lang = 'ko') {
  const nodes = {};
  const node = id => nodes[id] ??= {
    value: '', textContent: '', listeners: {}, children: [],
    classList: { toggle() {} },
    addEventListener(event, handler) { this.listeners[event] = handler; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    append(child) { this.children.push(child); },
    focus() {}, select() { this.selected = true; }
  };
  const context = {
    window: {}, URL, TextEncoder, TextDecoder, Uint8Array, atob, btoa,
    setTimeout, clearTimeout, navigator: {},
    MutationObserver: class { observe() {} disconnect() {} },
    document: {
      body: { dataset: { mode, lang } }, getElementById: node,
      createElement: () => node('link'), querySelector: () => node('hint')
    }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  node('charset-select').value = 'utf-8';
  return { node, context, convert: () => vm.runInContext('convert()', context) };
}

(async () => {
  const app = setup();
  const link = app.node('result-link');
  const preview = app.node('result-link-preview');
  assert.equal(preview.hidden, true);
  assert.equal(link.textContent, '');
  for (const text of ['https://example.com/path?q=1&x=2#part', 'http://localhost:8080/', '  HTTPS://example.com/한글  ']) {
    app.node('userInput').value = Buffer.from(text).toString('base64');
    await app.convert();
    assert.equal(preview.hidden, false, text);
    assert.equal(link.href, new URL(text.trim()).href);
    assert.equal(link.textContent, text, 'The URL itself is the clickable text');
    assert.equal(app.node('result').value, text, 'Keep the original copyable result');
  }
  for (const text of ['hello', 'javascript:alert(1)', 'data:text/html,test', 'ftp://example.com', 'https://', 'https://[invalid', 'Visit https://example.com', 'https://example.com\nhttps://other.com', 'https://example.com/hello world', 'https://example.com/\u0000']) {
    app.node('userInput').value = Buffer.from(text).toString('base64');
    await app.convert();
    assert.equal(preview.hidden, true, text);
    assert.equal(link.href, undefined, 'Remove previous destinations');
  }
  const showLink = async () => {
    app.node('userInput').value = Buffer.from('https://example.com').toString('base64');
    await app.convert();
    assert.equal(preview.hidden, false);
  };
  await showLink();
  app.node('userInput').value = '';
  app.node('userInput').listeners.input();
  assert.equal(preview.hidden, true);
  await showLink();
  app.node('clear-button').listeners.click();
  assert.equal(preview.hidden, true);
  await showLink();
  app.node('userInput').value = '!invalid';
  await app.convert();
  assert.equal(preview.hidden, true);
  await showLink();
  await app.node('copy-button').listeners.click();
  assert.equal(preview.hidden, true, 'Clipboard fallback reveals the selectable textarea');
  assert.equal(app.node('result').selected, true);
  const encoder = setup('encode');
  encoder.node('userInput').value = 'https://example.com';
  await encoder.convert();
  assert.equal(encoder.node('result-link').href, undefined);
  for (const directory of ['', 'ko/', 'ja/']) {
    const html = fs.readFileSync(path.join(__dirname, '..', directory, 'index.html'), 'utf8');
    assert.equal((html.match(/id="result-link"/g) || []).length, 1);
    assert.match(html, /id="result-link"[^>]*target="_blank" rel="noopener noreferrer"/);
  }
  console.log('PASS: decoded web links, unsafe schemes, malformed URLs, original output, stale link cleanup, decode-only display');
})().catch(error => { console.error(error); process.exitCode = 1; });
