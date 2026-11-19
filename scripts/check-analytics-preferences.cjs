const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','analytics-preferences.js'),'utf8');
function run(url,{saved=null,cookie='',blocked=false}={}) {
 const store=new Map(saved?[['decodex-analytics-excluded',saved]]:[]);
 const jar=new Map(cookie?cookie.split(';').map(s=>s.trim().split('=')):[]);
 const listeners={}; const loc=new URL(url);
 const document={addEventListener:(e,fn)=>listeners[e]=fn,getElementById:()=>null};
 Object.defineProperty(document,'cookie',{get:()=>[...jar].map(([k,v])=>`${k}=${v}`).join('; '),set:s=>{let [pair,...attrs]=s.split(';');let [k,v]=pair.split('=');if(attrs.some(a=>a.trim()==='Max-Age=0'))jar.delete(k);else jar.set(k,v);}});
 const ctx={URL,window:{},location:loc,document,localStorage:{getItem:k=>{if(blocked)throw Error();return store.get(k)||null;},setItem:(k,v)=>{if(blocked)throw Error();store.set(k,v);},removeItem:k=>{if(blocked)throw Error();store.delete(k);}},history:{replaceState:(_a,_b,value)=>ctx.cleanUrl=value}};
 vm.runInNewContext(source,ctx);
 return {...ctx,saved:store.get('decodex-analytics-excluded'),cookie:document.cookie};
}
assert.equal(run('https://decodex.fyi/ko/').window['ga-disable-G-XVJFGV14XL'],false);
const off=run('https://decodex.fyi/ko/?analytics=off&example=unicode#converter');
assert.equal(off.window['ga-disable-G-XVJFGV14XL'],true);assert.equal(off.saved,'1');assert.equal(off.cleanUrl,'/ko/?example=unicode#converter');assert.match(off.cookie,/decodex-analytics-excluded=1/);
assert.equal(run('https://decodex.fyi/ja/',{saved:off.saved}).window['ga-disable-G-XVJFGV14XL'],true);
assert.equal(run('https://www.decodex.fyi/fr/',{cookie:off.cookie,blocked:true}).window['ga-disable-G-XVJFGV14XL'],true);
const on=run('https://decodex.fyi/?analytics=on',{saved:'1',cookie:off.cookie});assert.equal(on.window['ga-disable-G-XVJFGV14XL'],false);assert.equal(on.saved,undefined);assert.equal(on.cookie,'');
assert.equal(run('https://decodex.fyi/?analytics=off',{blocked:true}).window['ga-disable-G-XVJFGV14XL'],true);
let pages=0;
function check(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(e.name.startsWith('.')||['dist','node_modules','scripts','content'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())check(p);else if(e.name.endsWith('.html')){const h=fs.readFileSync(p,'utf8');if(!h.includes('www.googletagmanager.com/gtag/js'))continue;const pref=h.indexOf('/analytics-preferences.js'),tag=h.indexOf('www.googletagmanager.com/gtag/js');assert(pref>=0&&pref<tag,p);assert.equal((h.match(/src="\/analytics-preferences\.js/g)||[]).length,1,p);pages++;}}}
check(path.join(__dirname,'..'));
console.log(`PASS analytics default, exclusion persistence, cookie fallback, restore, query cleanup, blocked storage; tag ordering on ${pages} pages`);
