import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const data=(p,mime)=>'data:'+mime+';base64,'+readFileSync(resolve(root,p)).toString('base64');
const art=Object.fromEntries(readdirSync(resolve(root,'assets')).filter(n=>n.endsWith('.svg')).map(n=>[n.slice(0,-4),data('assets/'+n,'image/svg+xml')]));
let css=read('src/style.css');
for(const f of ['inter-regular.ttf','inter-bold.ttf'])css=css.replaceAll('../fonts/'+f,data('fonts/'+f,'font/ttf'));
const modules=['catalog.js','games.js','icons.js','demo.js','playback.js','live.js','crash-scene.js','app.js'].map(name=>{
 let src=read('src/'+name);
 const exports=[...src.matchAll(/^export (?:const|function|class) (\w+)/gm)].map(m=>m[1]);
 src=src.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]\.\/([^'"]+)['"];?/gm,(_,names,file)=>'const {'+names+'}=modules['+JSON.stringify(file)+'];');
 src=src.replace(/^export (?=(?:const|function|class) )/gm,'');
 return 'modules['+JSON.stringify(name)+']=(()=>{\n'+src+'\nreturn {'+exports.join(',')+'};\n})();';
}).join('\n');
const script='globalThis.NOVA_ART='+JSON.stringify(art)+';\n(()=>{const modules={};\n'+modules+'\n})();';
let html=read('src/shell.html')
 .replace('<!-- NOVA_ICON -->','<link rel="icon" href="'+art.favicon+'">')
 .replace('<!-- NOVA_STYLE -->','<style>\n'+css+'\n</style>')
 .replace('<!-- NOVA_SCRIPT -->','<script>\n'+script.replace(/<\/script/gi,'<\\/script')+'\n</script>');
html=html.replace('</head>','<!-- Inter font license\n'+read('fonts/OFL.txt').replaceAll('--','—')+'\n-->\n</head>');
writeFileSync(resolve(root,'index.html'),html);
console.log('Готово: index.html ('+Buffer.byteLength(html)+' байт)');
