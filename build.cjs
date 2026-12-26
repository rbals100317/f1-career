const fs=require('node:fs'),path=require('node:path');process.chdir(__dirname);
fs.mkdirSync('../dist',{recursive:true});
const read=p=>fs.readFileSync(p,'utf8'),url=p=>'data:'+(p.endsWith('svg')?'image/svg+xml':'image/webp')+';base64,'+fs.readFileSync(p).toString('base64');
const imgs=['art/lights.webp','art/paddock.webp','art/yas10.webp','art/bay10.webp'];
let css=read('style.css').replace('@import url("drive.css?v=2023-10a");',()=>read('drive.css'));
css+='\n'+read('season.css')+'\n'+read('bench.css');
for(let [i,f]of imgs.entries()){css=css.split('url("'+f+'")').join('var(--art'+i+')');css+='\n:root{--art'+i+':url('+url(f)+')}'}
css=css.replace('@import url("season.css?v=2023-10a");','');
let scripts=0;let html=read('index.html').replaceAll('?v=2023-10a','').replace(/<link rel="preload".*?>/,'').replace('<link rel="stylesheet" href="season.css">','').replace('mark.svg',()=>url('mark.svg')).replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>').replace(/<script src="(.*?)"><\/script>/g,(_,p)=>{const js=read(p);new Function(js);scripts++;return '<script>'+js+'<\/script>'});
html=html.replace('<link rel="stylesheet" href="bench.css">','');
if(html.includes('src="')||html.includes('url("art/')||html.includes('rel="stylesheet"')||scripts!==36)throw Error('Missing asset');
fs.writeFileSync('../dist/APEX-SHIFT-10.0.html',html);console.log(html.length,scripts,'scripts OK');

if(!html.includes('globalThis.TrackBook=')||!html.includes('globalThis.Pilot=')||!html.includes('APEX SHIFT 2023')||html.includes('src="grid.js'))throw Error("Bundle validation failed");


