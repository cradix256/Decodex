'use strict';
(() => {
 const form=document.getElementById('file-form'); if(!form)return;
 const L=window.decodexFileLabels[document.body.dataset.lang]||window.decodexFileLabels.en;
 const enc=document.body.dataset.mode==='encode', codec=window.decodexFiles;
 const picker=document.getElementById('file-input'),zone=document.getElementById('file-dropzone');
 const button=document.getElementById('file-convert-button'),status=document.getElementById('file-status');
 const selection=document.getElementById('file-selection'),download=document.getElementById('file-download');
 let file=null,version=0,url=null;
 const limit=enc?codec.MAX_BYTES:codec.MAX_UPLOAD;
 function clearResult(){if(url)URL.revokeObjectURL(url);url=null;download.hidden=true;download.removeAttribute('href');status.textContent='';status.classList.remove('error');}
 function error(text){status.textContent=text;status.classList.add('error');}
 function choose(files){version++;clearResult();file=null;button.disabled=true;button.textContent=L[enc?7:8];selection.textContent='';
  if(files.length!==1){error(L[12]);return;}
  if(files[0].size>limit){error(L[13]);return;}
  file=files[0];selection.textContent=file.name+' · '+(file.size/1024/1024).toFixed(2)+' MiB';button.disabled=false;
 }
 picker.addEventListener('change',()=>choose(picker.files));
 zone.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();picker.click();}});
 let depth=0;
 zone.addEventListener('dragenter',e=>{e.preventDefault();depth++;zone.classList.add('dragging');});
 zone.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';});
 zone.addEventListener('dragleave',()=>{if(--depth<=0){depth=0;zone.classList.remove('dragging');}});
 zone.addEventListener('drop',e=>{e.preventDefault();depth=0;zone.classList.remove('dragging');choose(e.dataTransfer.files);});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!file){error(L[12]);return;}
  const current=++version,source=file;clearResult();button.disabled=true;button.textContent=L[15];status.textContent=L[15];
  try {
   const raw=await source.arrayBuffer();if(current!==version)return;
   let result;
   if(enc)result=codec.encode(new Uint8Array(raw));
   else {let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(raw);}catch{throw Object.assign(new Error('invalid'),{code:'invalid'});}result=codec.decode(text);}
   if(current!==version)return;
   const blob=new Blob([result],{type:enc?'text/plain;charset=utf-8':'application/octet-stream'});
   url=URL.createObjectURL(blob);download.href=url;
   download.download=enc?source.name+'.base64.txt':source.name.replace(/(?:\.base64\.txt|\.base64|\.b64)$/i,'')+'.bin';
   // Our encoded filenames retain the original extension; unknown inputs get .bin.
   if(!enc&&/\.base64\.txt$/i.test(source.name))download.download=source.name.replace(/\.base64\.txt$/i,'')||'decoded.bin';
   download.hidden=false;status.textContent=L[17];
   if(typeof trackUsage==='function')trackUsage('file_'+(enc?'encode':'decode')+'_success');
  }catch(err){if(current!==version)return;error(L[err.code==='size'?13:err.code==='invalid'?14:18]);}
  finally{if(current===version){button.disabled=false;button.textContent=L[enc?7:8];}}
 });
 window.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);url=null;download.hidden=true;});
 const header=document.querySelector('.header');
 const measure=()=>document.documentElement.style.setProperty('--site-header-height',header.getBoundingClientRect().height+'px');
 measure();new ResizeObserver(measure).observe(header);
})();
