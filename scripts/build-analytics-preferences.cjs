const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..');
let count = 0;
function visit(dir) {
 for (const entry of fs.readdirSync(dir, { withFileTypes:true })) {
  if (entry.name.startsWith('.') || ['node_modules','dist','scripts','content'].includes(entry.name)) continue;
  const file=path.join(dir,entry.name);
  if(entry.isDirectory()) { visit(file); continue; }
  if(!entry.name.endsWith('.html')) continue;
  let html=fs.readFileSync(file,'utf8');
  if(!html.includes('www.googletagmanager.com/gtag/js')) continue;
  html=html.replace(/function\.js\?v=[^"\s]+/g,'function.js?v=20261031analytics1');
  html=html.replace(/\s*<script src="\/analytics-preferences\.js[^\"]*"><\/script>/g,'');
  html=html.replace(/(<script async src="https:\/\/www\.googletagmanager\.com\/gtag\/js[^\"]*"><\/script>)/,'<script src="/analytics-preferences.js?v=20261031b"></script>\n$1');
  fs.writeFileSync(file,html);count++;
 }
}
visit(root);
console.log(`Analytics preference loaded before Google tag on ${count} pages.`);
