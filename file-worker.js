'use strict';
importScripts('/file-codec.js?v=20261004g');
const codec=globalThis.decodexFiles;
self.onmessage=async ({data:{file,mode}})=>{
 try {
  const encode=mode==='encode';
  if(file.size>(encode?codec.MAX_BYTES:codec.MAX_UPLOAD))throw Object.assign(new Error('size'),{code:'size'});
  const parts=[];let total=0,carry='',started=false,ended=false,header='';
  const decoder=new TextDecoder('utf-8',{fatal:true});
  // Encoding slices are divisible by three; only the final slice needs padding.
  const chunk=encode?3*1024*1024:256*1024;
  function append(text,final=false){
   if(!started){
    header+=text;header=header.trimStart();
    if(!final && header.length<5)return;
    if(/^data:/i.test(header)){
     const comma=header.indexOf(',');
     if(comma<0){if(header.length>4096||final)throw Object.assign(new Error('invalid'),{code:'invalid'});return;}
     if(!/^data:[^,]*;base64,$/i.test(header.slice(0,comma+1)))throw Object.assign(new Error('invalid'),{code:'invalid'});
     text=header.slice(comma+1);
    }else text=header;
    header='';started=true;
   }
   const cleaned=text.replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/');
   if(ended && cleaned)throw Object.assign(new Error('invalid'),{code:'invalid'});
   carry+=cleaned;
   // Reserve the final quartet to validate incomplete or trailing padding.
   const n=final?carry.length:Math.max(0,Math.floor((carry.length-4)/4)*4);
   if(!n)return;
   const piece=carry.slice(0,n);carry=carry.slice(n);
   if(piece.includes('=')){
    if(carry)throw Object.assign(new Error('invalid'),{code:'invalid'});
    ended=true;
   }
   const bytes=codec.decode(piece);total+=bytes.length;
   if(total>codec.MAX_BYTES)throw Object.assign(new Error('size'),{code:'size'});
   parts.push(bytes);
  }
  for(let offset=0;offset<file.size;offset+=chunk){
   const bytes=new Uint8Array(await file.slice(offset,offset+chunk).arrayBuffer());
   if(encode)parts.push(codec.encode(bytes));
   else append(decoder.decode(bytes,{stream:true}));
   self.postMessage({progress:Math.floor(Math.min(offset+chunk,file.size)/file.size*100)});
  }
  if(!encode){append(decoder.decode(),true);if(!total&&file.size>0)throw Object.assign(new Error('invalid'),{code:'invalid'});}
  self.postMessage({blob:new Blob(parts,{type:encode?'text/plain;charset=utf-8':'application/octet-stream'})});
 }catch(error){self.postMessage({error:error.code||(error instanceof TypeError?'invalid':'read')});}
};
