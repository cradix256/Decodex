const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');const context={window:{},Uint8Array,btoa,atob};
vm.runInNewContext(fs.readFileSync(path.join(root,'file-codec.js'),'utf8'),context);const c=context.decodexFiles;
for(const bytes of [Buffer.from('한글 😀'),Buffer.from([0,255,1,128]),Buffer.alloc(5*1024*1024,255)]){
 const text=c.encode(bytes);assert.equal(text,bytes.toString('base64'));assert.deepEqual(Buffer.from(c.decode(text)),bytes);
}
assert.deepEqual(Buffer.from(c.decode('data:application/octet-stream;base64,AP8B')),Buffer.from([0,255,1]));
assert.deepEqual(Buffer.from(c.decode(' AP8B\n')),Buffer.from([0,255,1]));assert.equal(Buffer.from(c.decode('8J-YgA')).toString(),'😀');
for(const bad of ['','!','A','Zg=','data:text/plain,Hello'])assert.throws(()=>c.decode(bad));
assert.throws(()=>c.encode(Buffer.alloc(c.MAX_BYTES+1)));assert.throws(()=>c.decode('A'.repeat(Math.ceil(c.MAX_BYTES/3)*4+4)));
const labelsByLocale = require('../content/file-labels.json');
for(const [lang, labels] of Object.entries(labelsByLocale))for(const page of ['index.html','encode.html']){
 const h=fs.readFileSync(path.join(root,lang==='en'?'':lang.toLowerCase(),page),'utf8');
 for(const id of ['file-input','file-form','file-converter','file-download','converter','userInput','result'])assert.equal((h.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.equal((h.match(/class="text-converter"/g)||[]).length,1);
 assert.equal((h.match(/id="file-cancel-button"/g)||[]).length,1);
 assert.ok(h.includes(`id="file-cancel-button" type="button" hidden>${labels[19]}</button>`), lang);
 assert.ok(labels[20], lang);
 assert.equal((h.match(/id="file-safety-warning" hidden>/g)||[]).length, page==='index.html'?1:0, lang);
 assert.ok(labels[21], lang);
}
console.log('PASS binary file fixtures, 5 MiB fixtures; 100 MB bounds, data URL/Base64URL, malformed input, size limits and 24 localized file layouts');

const nodes = new Map();
const window = new EventTarget();
window.decodexFileLabels = labelsByLocale;
const document = {
  body: { dataset: { mode: 'decode', lang: 'ko' } },
  documentElement: { style: { setProperty() {} } },
  getElementById(id) {
    if (!nodes.has(id)) {
      const node = Object.assign(new EventTarget(), {
        textContent: '', hidden: false, disabled: false,
        classList: { add() {}, remove() {}, toggle() {} },
        removeAttribute(name) { delete this[name]; },
        focus() { document.activeElement = this; }
      });
      nodes.set(id, node);
    }
    return nodes.get(id);
  },
  querySelector: () => ({ getBoundingClientRect: () => ({ height: 0 }) })
};
const workers = [];
let workerUnavailable = false;
class MockWorker {
  constructor() {
    if (workerUnavailable) throw new Error('Worker unavailable');
    workers.push(this);
  }
  postMessage(data) { this.data = data; }
  terminate() { this.terminated = true; }
  send(data) { this.onmessage({ data }); }
}
const revoked = [];
const events = [];
const { File } = require('node:buffer');
vm.runInNewContext(fs.readFileSync(path.join(root, 'file-converter.js'), 'utf8'), {
  window, document, File, decodexFiles: c, Worker: MockWorker,
  trackUsage: (name, parameters) => events.push([name, { ...parameters }]),
  URL: { createObjectURL: () => 'blob:download', revokeObjectURL: url => revoked.push(url) },
  ResizeObserver: class { observe() {} }
});
const form = nodes.get('file-form');
const picker = nodes.get('file-input');
const button = nodes.get('file-convert-button');
const cancel = nodes.get('file-cancel-button');
const status = nodes.get('file-status');
const download = nodes.get('file-download');
const warning = nodes.get('file-safety-warning');
const selected = new File(['SGVsbG8='], 'sample.txt.base64.txt');
picker.files = [selected];
picker.value = selected.name;
picker.dispatchEvent(new Event('change'));
assert.equal(picker.value, '', 'allow reselecting the same native file');
button.focus();
form.dispatchEvent(new Event('submit'));
const first = workers[0];
assert.equal(first.data.file, selected);
assert.equal(first.data.mode, 'decode');
assert.equal(document.activeElement, cancel);
first.send({ progress: 30 });
download.dispatchEvent(new Event('click'));
assert.equal(status.textContent, labelsByLocale.ko[15] + ' 30%');
form.dispatchEvent(new Event('submit'));
assert.equal(workers.length, 1, 'ignore a second submit during conversion');
const stage = () => form.dispatchEvent(Object.assign(new Event('decodex:stage-base64'), { detail: 'SGk=' }));
stage();
cancel.dispatchEvent(new Event('click'));
assert.equal(first.terminated, true);
assert.equal(cancel.hidden, true);
assert.equal(button.disabled, false);
assert.equal(document.activeElement, button);
assert.equal(status.textContent, labelsByLocale.ko[20]);
form.dispatchEvent(new Event('submit'));
assert.equal(workers[1].data.file, selected, 'retry the retained file after cancellation');
first.send({ blob: new Blob(['stale result']) });
assert.equal(download.hidden, true, 'ignore a stale worker result');
assert.equal(status.textContent, labelsByLocale.ko[15]);
workers[1].send({ blob: new Blob(['Hello']) });
assert.equal(workers[1].terminated, true);
assert.equal(download.download, 'sample.txt');
assert.equal(download.href, 'blob:download');
assert.equal(download.hidden, false);
assert.equal(warning.hidden, true);
download.dispatchEvent(new Event('click'));
assert.deepEqual(events, [
  ['file_decode_selected', {}], ['file_decode_start', {}], ['file_decode_cancel', {}],
  ['file_decode_start', {}], ['file_decode_success', {}], ['file_decode_download', {}]
]);
stage();
assert.equal(workers.length, 2, 'staging text should require an explicit submit');
assert.deepEqual(revoked, ['blob:download']);
form.dispatchEvent(new Event('submit'));
assert.equal(workers[2].data.file.name, 'decoded.base64');
assert.notEqual(workers[2].data.file, selected);
workers[2].onmessageerror();
assert.equal(workers[2].terminated, true);
assert.equal(button.disabled, false);
assert.equal(status.textContent, labelsByLocale.ko[18]);
workerUnavailable = true;
form.dispatchEvent(new Event('submit'));
assert.equal(button.disabled, false);
assert.equal(cancel.hidden, true);
assert.equal(status.textContent, labelsByLocale.ko[18]);
workerUnavailable = false;
form.dispatchEvent(new Event('submit'));
window.dispatchEvent(new Event('pagehide'));
assert.equal(workers[3].terminated, true);
assert.equal(status.textContent, '');
assert.equal(download.hidden, true);
picker.files = [new File(['SGk='], 'sample.SVG.base64.txt')];
picker.dispatchEvent(new Event('change'));
form.dispatchEvent(new Event('submit'));
workers.at(-1).send({ blob: new Blob(['Hi']) });
assert.equal(download.download, 'sample.SVG');
assert.equal(warning.hidden, false);
assert.equal(download.hidden, false);
stage();
assert.equal(warning.hidden, true);
form.dispatchEvent(new Event('submit'));
workers.at(-1).send({ blob: new Blob(['Hi']) });
assert.equal(download.download, 'decoded.bin');
assert.equal(warning.hidden, true);
stage();
form.dispatchEvent(new Event('submit'));
workers.at(-1).send({ error: 'invalid' });
assert.deepEqual(events.at(-1), ['file_decode_error', { error_type: 'invalid_base64' }]);
assert.equal(events.filter(([name, parameters]) => name === 'file_decode_error' && parameters.error_type === 'worker_failure').length, 2);
picker.files = [{ name: 'private-filename.txt', size: c.MAX_UPLOAD + 1 }];
picker.dispatchEvent(new Event('change'));
assert.deepEqual(events.at(-1), ['file_decode_selection_error', { error_type: 'size_limit' }]);
assert(events.every(([, parameters]) => Object.keys(parameters).every(key => key === 'error_type')));
console.log('PASS file controls, progress, cancel/retry, staged text, worker failure, cleanup and restored-file safety notice');
