const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'function.js'), 'utf8');

function setup(mode = 'decode', lang = 'ko', timers = { setTimeout, clearTimeout }) {
  const nodes = {};
  const opened = [];
  const node = id => nodes[id] ??= {
    get value() { return this.displayValue || ''; },
    set value(text) { this.displayValue = text.replace(/\r\n?/g, '\n'); },
    textContent: '', listeners: {}, children: [], events: [],
    selectionStart: 0, selectionEnd: 0,
    classList: { toggle() {} },
    addEventListener(event, handler) { this.listeners[event] = handler; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    append(child) { this.children.push(child); },
    dispatchEvent(event) { this.events.push(event); },
    focus() { this.focused = true; }, select() { this.selected = true; }
  };
  const context = {
    window: { open: (...args) => opened.push(args) }, URL, TextEncoder, TextDecoder, Uint8Array, atob, btoa,
    ...timers, CustomEvent, navigator: {},
    MutationObserver: class { observe() {} disconnect() {} },
    document: {
      body: { dataset: { mode, lang } }, getElementById: node,
      createElement: () => node('link'), querySelector: () => node('hint')
    }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  node('charset-select').value = 'utf-8';
  return { node, context, opened, convert: () => vm.runInContext('convert()', context) };
}

(async () => {
  const app = setup();
  const open = app.node('open-result-url');
  const host = app.node('result-host');
  assert.equal(open.hidden, true);
  assert.equal(host.textContent, '');
  for (const text of ['https://example.com/path?q=1&x=2#part', 'http://localhost:8080/', '  HTTPS://bücher.example/한글  ']) {
    app.node('userInput').value = Buffer.from(text).toString('base64');
    await app.convert();
    assert.equal(open.hidden, false, text);
    assert.equal(open.href, undefined);
    const destination = new URL(text.trim());
    assert.equal(host.textContent, destination.host);
    const before = app.opened.length;
    open.listeners.click({ isTrusted: false });
    assert.equal(app.opened.length, before, 'ignore synthetic activation');
    open.listeners.click({ isTrusted: true });
    assert.deepEqual(app.opened.at(-1), [destination.href, '_blank', 'noopener,noreferrer']);
    assert.equal(app.node('result').value, text, 'Keep the original copyable result');
    assert.equal(app.node('result')['aria-hidden'], undefined);
  }
  const unsupported = [
    'hello', 'javascript:alert(1)', 'data:text/html,test', 'ftp://example.com', 'https://', 'https://[invalid',
    'Visit https://example.com', 'https://example.com\nhttps://other.com', 'https://example.com/hello world',
    'https://example.com/\u0000', 'https://user@example.test/', 'https://@example.test/',
    'https:///example.test/', 'https://example.test/\u200e'
  ];
  for (const text of unsupported) {
    app.node('userInput').value = Buffer.from(text).toString('base64');
    await app.convert();
    assert.equal(open.hidden, true, text);
    assert.equal(host.textContent, '', 'Remove previous destinations');
    const before = app.opened.length;
    open.listeners.click({ isTrusted: true });
    assert.equal(app.opened.length, before, 'Cleared destinations cannot be opened');
  }
  const showLink = async () => {
    app.node('userInput').value = Buffer.from('https://example.com').toString('base64');
    await app.convert();
    assert.equal(open.hidden, false);
  };
  await showLink();
  app.node('userInput').value = '';
  app.node('userInput').listeners.input();
  assert.equal(open.hidden, true);
  await showLink();
  app.node('clear-button').listeners.click();
  assert.equal(open.hidden, true);
  await showLink();
  app.node('userInput').value = '!invalid';
  await app.convert();
  assert.equal(open.hidden, true);
  await showLink();
  await app.node('copy-button').listeners.click();
  assert.equal(open.hidden, false, 'The destination action stays independent of clipboard access');
  assert.equal(app.node('result').selected, true);
  const encoder = setup('encode');
  encoder.node('userInput').value = 'https://example.com';
  await encoder.convert();
  assert.equal(encoder.node('open-result-url').listeners.click, undefined);

  const original = '\ufeffA\r\nB\rC\n';
  app.node('userInput').value = Buffer.from(original).toString('base64');
  await app.convert();
  const shown = app.node('result');
  assert.equal(shown.value, '\ufeffA\nB\nC\n');
  let copied;
  app.context.navigator.clipboard = { writeText: async text => { copied = text; } };
  await app.node('copy-button').listeners.click();
  assert.equal(copied, original, 'Clipboard keeps the BOM and line endings');
  shown.selectionEnd = shown.value.length;
  shown.listeners.copy({ clipboardData: { setData: (_, text) => { copied = text; } }, preventDefault() {} });
  assert.equal(copied, original, 'Keyboard copying the entire result preserves line endings');

  const source = encoder.node('userInput');
  source.value = 'A';
  source.selectionStart = source.selectionEnd = 1;
  source.listeners.paste({ clipboardData: { getData: () => '\r\nB\r' } });
  source.value = 'A\nB\n';
  source.listeners.input({ inputType: 'insertFromPaste' });
  await encoder.convert();
  assert.equal(encoder.node('result').value, Buffer.from('A\r\nB\r').toString('base64'));
  source.selectionStart = source.selectionEnd = 2;
  source.listeners.paste({ clipboardData: { getData: () => '😀' } });
  source.value = 'A\n😀B\n';
  source.listeners.input({ inputType: 'insertFromPaste' });
  await encoder.convert();
  assert.equal(encoder.node('result').value, Buffer.from('A\r\n😀B\r').toString('base64'));
  source.value = '😀ÿ';
  encoder.node('base64-format').value = 'base64url';
  await encoder.convert();
  assert.equal(encoder.node('result').value, Buffer.from('😀ÿ').toString('base64url'));
  app.node('userInput').value = encoder.node('result').value;
  await app.convert();
  assert.equal(shown.value, '😀ÿ', 'The default decoder accepts the URL-safe output');

  for (const wrapped of ['"SGVsbG8="', 'data:text/plain;charset=utf-8;base64,SGVsbG8=']) {
    app.node('userInput').value = wrapped;
    await app.convert();
    assert.equal(app.node('conversion-normalize').hidden, false, wrapped);
    app.node('conversion-normalize').listeners.click();
    assert.equal(shown.value, 'Hello');
    assert.equal(app.node('conversion-actions').hidden, true);
  }
  for (const bytes of ['data:image/png;base64,iVBORw0KGgo=', '/w==']) {
    app.node('userInput').value = bytes;
    await app.convert();
    assert.equal(app.node('conversion-file').hidden, false);
    assert.equal(app.node('conversion-normalize').hidden, true);
    app.node('conversion-file').listeners.click();
    assert.equal(app.node('file-form').events.at(-1).type, 'decodex:stage-base64');
    assert.equal(app.node('file-form').events.at(-1).detail, bytes);
  }
  assert.equal(app.node('conversion-charset').hidden, false);
  app.node('conversion-charset').listeners.click();
  assert.equal(app.node('charset-select').focused, true);
  app.node('userInput').value = 'Zg=';
  await app.convert();
  assert.equal(app.node('conversion-actions').hidden, true);

  for (const test of [app, encoder]) {
    const input = test.node('userInput');
    const limit = vm.runInContext('RAW_INPUT_LIMIT', test.context);
    const largePaste = 'A'.repeat(limit + 1);
    input.value = '';
    let rejected = false;
    input.listeners.paste({ clipboardData: { getData: () => largePaste }, preventDefault() { rejected = true; } });
    assert.equal(rejected, true);
    assert.equal(input.value, '');
    assert.match(test.node('feedback').textContent, /too large/);
    input.value = largePaste;
    input.listeners.input();
    assert.match(test.node('feedback').textContent, /too large/);
    await test.convert();
    assert.equal(test.node('result').value, '');
    assert.match(test.node('feedback').textContent, /too large/);
  }
  const before = app.node('file-form').events.length;
  app.node('conversion-file').listeners.click();
  assert.equal(app.node('file-form').events.length, before, 'raw oversize goes to file mode without staging a huge string');

  const analyticsTimers = new Map();
  let timerId = 0;
  const tracked = setup('encode', 'ko', {
    setTimeout(callback) { analyticsTimers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { analyticsTimers.delete(id); }
  });
  const events = [];
  tracked.context.gtag = (type, name, parameters) => events.push({ type, name, ...parameters });
  tracked.context.navigator.clipboard = { writeText: async () => {} };
  tracked.node('base64-format').value = 'base64url';
  tracked.node('userInput').value = 'private input';
  await vm.runInContext("convert('auto')", tracked.context);
  tracked.node('userInput').value += ' with changes';
  await vm.runInContext("convert('auto')", tracked.context);
  assert.deepEqual(events.map(event => event.name), ['text_convert_start']);
  await tracked.node('copy-button').listeners.click();
  assert.deepEqual(events.map(event => event.name), ['text_convert_start', 'encode_success', 'result_copy']);
  assert.equal(events[1].conversion_method, 'auto');
  assert.equal(events[1].character_encoding, 'utf-8');
  assert.equal(events[1].output_format, 'base64url');
  assert.equal(events[1].ui_language, 'ko');
  const result = tracked.node('result');
  result.selectionEnd = result.value.length;
  result.listeners.copy({});
  assert.equal(events.at(-1).name, 'result_copy');
  assert.equal(analyticsTimers.size, 0, 'Copy clears the pending conversion event');

  tracked.node('charset-select').value = 'unapproved-value';
  await tracked.convert();
  assert.equal(events.at(-1).name, 'encode_error');
  assert.equal(events.at(-1).error_type, 'encoder_unavailable');
  assert.equal(events.at(-1).character_encoding, undefined);
  assert.doesNotMatch(JSON.stringify(events), /private input|unapproved-value/);
  tracked.context.window['ga-disable-G-XVJFGV14XL'] = true;
  const measured = events.length;
  await tracked.convert();
  assert.equal(events.length, measured);

  for (const lang of Object.keys(require('../content/text-converter.json'))) {
    const directory = lang === 'en' ? '' : lang.toLowerCase();
    const dir = path.join(__dirname, '..', directory);
    const decode = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const encode = fs.readFileSync(path.join(dir, 'encode.html'), 'utf8');
    assert.equal((decode.match(/id="conversion-actions"/g) || []).length, 1, lang);
    assert.match(decode, /<button type="button" id="open-result-url"[^>]* hidden>[^<]+<bdi id="result-host" dir="ltr"><\/bdi><\/button>/);
    assert.doesNotMatch(decode, /id="result-link"|id="result-link-preview"/);
    assert.match(decode, /<textarea id="userInput" data-raw-input-message="[^"]+"/);
    assert.match(encode, /<textarea id="userInput" data-raw-input-message="[^"]+"/);
    assert.equal((encode.match(/id="base64-format"/g) || []).length, 1, lang);
    assert.ok(!decode.includes('id="base64-format"'));
    assert.ok(!encode.includes('id="conversion-actions"'));
    assert.ok(!fs.readFileSync(path.join(dir, 'about.html'), 'utf8').includes('text-converter.css'));
  }
  console.log('PASS: explicit destination actions, raw input bounds, BOM, CRLF paste and copy, URL-safe output and 24 localized converter layouts');
})().catch(error => { console.error(error); process.exitCode = 1; });
