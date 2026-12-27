const fs=require('node:fs'),path=require('node:path');process.chdir(__dirname);
fs.mkdirSync('../dist',{recursive:true});
const read=p=>fs.readFileSync(p,'utf8'),url=p=>'data:'+(p.endsWith('svg')?'image/svg+xml':'image/webp')+';base64,'+fs.readFileSync(p).toString('base64');
const imgs=['art/lights.webp','art/paddock.webp','art/yas10.webp','art/bay10.webp'];
let css=read('style.css').replace('@import url("drive.css?v=2023-14a");',()=>read('drive.css'));
css+='\n'+read('season.css')+'\n'+read('bench.css');
for(let [i,f]of imgs.entries()){css=css.split('url("'+f+'")').join('var(--art'+i+')');css+='\n:root{--art'+i+':url('+url(f)+')}'}
css=css.replace('@import url("season.css?v=2023-14a");','');
let scripts=0;let html=read('index.html').replaceAll('?v=2023-14a','').replace(/<link rel="preload".*?>/,'').replace('<link rel="stylesheet" href="season.css">','').replace('mark.svg',()=>url('mark.svg')).replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>').replace(/<script src="(.*?)"><\/script>/g,(_,p)=>{let js=read(p);if(p==='film.js'){const files=JSON.parse(read('art/materials11.json')).flatMap(a=>['-c','-nr'].map(x=>url('art/'+a.id+x+'.webp')));js=js.replace('/*PACK11*/null',()=>JSON.stringify(files))}if(p==='fleet14.js'){
 const pack={};
 for(const dir of ['paint','fleet']){
  for(const key of fs.readdirSync(dir).sort()){
   if(!/^(?:\w+\.webp|\w+\.core|\w+\.s[01]\.L[01]\.a14)$/.test(key))continue;
   const route=dir+'/'+key;pack[route]=fs.readFileSync(route).toString('base64');
  }
 }
 if(Object.keys(pack).length!==60)throw new Error('Incomplete car inventory');
 js=js.replace('/*FLEET14*/null',()=>JSON.stringify(pack));
}
new Function(js);

scripts++;return '<script>'+js+'<\/script>'});
html=html.replace('<link rel="stylesheet" href="bench.css">','');
if(/<(?:script|img) [^>]*src="(?!data:)/i.test(html)||html.includes('url("art/')||html.includes('rel="stylesheet"')||scripts!==44)throw Error('Missing asset');
fs.writeFileSync('../dist/APEX-SHIFT-14.0.html',html);console.log(html.length,scripts,'scripts OK');

if(!html.includes('globalThis.TrackBook=')||!html.includes('globalThis.Pilot=')||!html.includes('APEX SHIFT 2023')||html.includes('src="grid.js'))throw Error("Bundle validation failed");


