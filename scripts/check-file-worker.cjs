const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{Worker}=require('node:worker_threads'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
function convert(file,mode){return new Promise((resolve,reject)=>{
 const worker=new Worker(`const {parentPort}=require('node:worker_threads'),fs=require('node:fs'),vm=require('node:vm');globalThis.self=globalThis;globalThis.importScripts=()=>vm.runInThisContext(fs.readFileSync(${JSON.stringify(path.join(root,'file-codec.js'))},'utf8'));self.postMessage=data=>parentPort.postMessage(data);vm.runInThisContext(fs.readFileSync(${JSON.stringify(path.join(root,'file-worker.js'))},'utf8'));parentPort.on('message',data=>self.onmessage({data}));`,{eval:true});
 worker.on('message',m=>{if(m.progress!==undefined)return;worker.terminate();if(m.error)reject(Object.assign(new Error(m.error),{code:m.error}));else resolve(m.blob);});worker.on('error',reject);worker.postMessage({file,mode});
});}
async function hash(blob){const hash=createHash('sha256');for await(const chunk of blob.stream())hash.update(chunk);return hash.digest('hex');}
(async()=>{
 for(const size of [0,1,2,3,3*1024*1024-1,3*1024*1024,3*1024*1024+1,100*1000*1000]){
  const seed=Buffer.from(Array.from({length:251},(_,i)=>i)),parts=[];
  for(let n=0;n<size;n+=seed.length)parts.push(seed.subarray(0,Math.min(seed.length,size-n)));
  const source=new Blob(parts);const encoded=await convert(source,'encode');assert.equal(encoded.size,4*Math.ceil(size/3));const decoded=await convert(encoded,'decode');assert.equal(decoded.size,size);assert.equal(await hash(decoded),await hash(source));console.log('PASS worker round-trip',size,'bytes');
 }
 for(const text of ['data:application/octet-stream;base64,AP8B','\uFEFF AP8B\n','AP8B'.repeat(70000)+'\n','8J-YgA'])assert.ok((await convert(new Blob([text]),'decode')).size>0);
 for(const text of ['  \n','Zg=','A','!','data:text/plain,Hello','Zg==AAAA','AAAA'.repeat(70000)+'Zg==AAAA'])await assert.rejects(convert(new Blob([text]),'decode'),e=>e.code==='invalid');
 await assert.rejects(convert({size:100000001},'encode'),e=>e.code==='size');await assert.rejects(convert({size:140000001},'decode'),e=>e.code==='size');
 const oversized=new Blob([...Array(133).fill('AAAA'.repeat(250000)),'AAAA'.repeat(83334)]);await assert.rejects(convert(oversized,'decode'),e=>e.code==='size');
 console.log('PASS streaming boundaries, UTF-8 BOM, data URL, whitespace, malformed padding and input/output limits');
})().catch(e=>{console.error(e);process.exitCode=1});
