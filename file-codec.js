'use strict';
// Byte-preserving file conversion is independent of the text character encoding.
globalThis.decodexFiles = (() => {
 const MAX_BYTES=100*1000*1000, MAX_UPLOAD=140*1000*1000;
 const fail=code=>{const e=new Error(code);e.code=code;throw e;};
 function encode(bytes) {
  if(bytes.length>MAX_BYTES) fail('size');
  const chunks=[];
  for(let i=0;i<bytes.length;i+=8192) chunks.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return btoa(chunks.join(''));
 }
 function decode(text) {
  if(text.length>MAX_UPLOAD) fail('size');
  text=text.trim();
  if(/^data:/i.test(text)) {
   const match=/^data:[^,]*;base64,([\s\S]*)$/i.exec(text);
   if(!match) fail('invalid');
   text=match[1];
  }
  let s=text.replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/');
  if(!s || /[^A-Za-z0-9+/=]/.test(s) || (s.includes('=') && !/^={1,2}$/.test(s.slice(s.indexOf('=')))) || s.length%4===1 || (s.includes('=')&&s.length%4!==0)) fail('invalid');
  if(s.length>Math.ceil(MAX_BYTES/3)*4) fail('size');
  s+='='.repeat((4-s.length%4)%4);
  let binary;try{binary=atob(s);}catch{fail('invalid');}
  if(binary.length>MAX_BYTES) fail('size');
  return Uint8Array.from(binary,c=>c.charCodeAt(0));
 }
 return {MAX_BYTES,MAX_UPLOAD,encode,decode};
})();
