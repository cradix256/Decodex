const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');const context={window:{},Uint8Array,btoa,atob};
vm.runInNewContext(fs.readFileSync(path.join(root,'file-codec.js'),'utf8'),context);const c=context.window.decodexFiles;
for(const bytes of [Buffer.from('한글 😀'),Buffer.from([0,255,1,128]),Buffer.alloc(c.MAX_BYTES,255)]){
 const text=c.encode(bytes);assert.equal(text,bytes.toString('base64'));assert.deepEqual(Buffer.from(c.decode(text)),bytes);
}
assert.deepEqual(Buffer.from(c.decode('data:application/octet-stream;base64,AP8B')),Buffer.from([0,255,1]));
assert.deepEqual(Buffer.from(c.decode(' AP8B\n')),Buffer.from([0,255,1]));assert.equal(Buffer.from(c.decode('8J-YgA')).toString(),'😀');
for(const bad of ['','!','A','Zg=','data:text/plain,Hello'])assert.throws(()=>c.decode(bad));
assert.throws(()=>c.encode(Buffer.alloc(c.MAX_BYTES+1)));assert.throws(()=>c.decode(Buffer.alloc(c.MAX_BYTES+1).toString('base64')));
for(const lang of Object.keys(require('../content/file-labels.json')))for(const page of ['index.html','encode.html']){
 const h=fs.readFileSync(path.join(root,lang==='en'?'':lang.toLowerCase(),page),'utf8');
 for(const id of ['file-input','file-form','file-converter','file-download','converter','userInput','result'])assert.equal((h.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.equal((h.match(/class="text-converter"/g)||[]).length,1);
}
console.log('PASS binary file fixtures, 5 MiB round-trip, data URL/Base64URL, malformed input, size limits and 24 localized file layouts');
