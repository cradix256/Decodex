'use strict';
(() => {
 const form=document.getElementById('file-form'); if(!form)return;
 const L=window.decodexFileLabels[document.body.dataset.lang]||window.decodexFileLabels.en;
 const enc=document.body.dataset.mode==='encode', codec=globalThis.decodexFiles;
 const picker=document.getElementById('file-input'),zone=document.getElementById('file-dropzone');
 const button=document.getElementById('file-convert-button'),status=document.getElementById('file-status');
 const selection=document.getElementById('file-selection'),download=document.getElementById('file-download');
 let file=null,version=0,url=null,worker=null;
 function stopWorker(){if(worker)worker.terminate();worker=null;}
 const limit=enc?codec.MAX_BYTES:codec.MAX_UPLOAD;
 function clearResult(){if(url)URL.revokeObjectURL(url);url=null;download.hidden=true;download.removeAttribute('href');status.textContent='';status.classList.remove('error');}
 function error(text){status.textContent=text;status.classList.add('error');}
 function choose(files){version++;stopWorker();clearResult();file=null;button.disabled=true;button.textContent=L[enc?7:8];selection.textContent='';
  if(files.length!==1){error(L[12]);return;}
  if(files[0].size>limit){error(L[13]);return;}
  file=files[0];selection.textContent=file.name+' · '+(file.size/1000/1000).toFixed(2)+' MB';button.disabled=false;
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
   const blob=await new Promise((resolve,reject)=>{
    stopWorker();worker=new Worker('/file-worker.js?v=20261118a');
    worker.onmessage=event=>{
     if(current!==version)return;
     const data=event.data;
     if(data.progress!==undefined){status.textContent=L[15]+' '+data.progress+'%';return;}
     stopWorker();
     if(data.error)reject(Object.assign(new Error(data.error),{code:data.error}));
     else resolve(data.blob);
    };
    worker.onerror=()=>{if(current!==version)return;stopWorker();reject(new Error('worker'));};
    worker.postMessage({file:source,mode:enc?'encode':'decode'});
   });
   if(current!==version)return;
   url=URL.createObjectURL(blob);download.href=url;
   download.download=enc?source.name+'.base64.txt':source.name.replace(/(?:\.base64\.txt|\.base64|\.b64)$/i,'')+'.bin';
   // Our encoded filenames retain the original extension; unknown inputs get .bin.
   if(!enc&&/\.base64\.txt$/i.test(source.name))download.download=source.name.replace(/\.base64\.txt$/i,'')||'decoded.bin';
   download.hidden=false;status.textContent=L[17];
   if(typeof trackUsage==='function')trackUsage('file_'+(enc?'encode':'decode')+'_success');
  }catch(err){if(current!==version)return;error(L[err.code==='size'?13:err.code==='invalid'?14:18]);}
  finally{if(current===version){button.disabled=false;button.textContent=L[enc?7:8];}}
 });
 window.addEventListener('pagehide',()=>{version++;stopWorker();status.textContent='';button.disabled=!file;button.textContent=L[enc?7:8];if(url)URL.revokeObjectURL(url);url=null;download.hidden=true;});
 const header=document.querySelector('.header');
 const measure=()=>document.documentElement.style.setProperty('--site-header-height',header.getBoundingClientRect().height+'px');
 measure();new ResizeObserver(measure).observe(header);
})();
