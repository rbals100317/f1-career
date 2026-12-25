// Build private QA pages from two standalone builds. node tests/browser.cjs <5.0 html> <6.0 html> <private test folder>
const fs=require('node:fs'),p=require('node:path'),[old,current,folder]=process.argv.slice(2);
fs.mkdirSync(folder,{recursive:true});
async function bench(version){
 const el=document.getElementById('app');document.body.style.overflow='auto';
 el.innerHTML='<div style="width:min(96vw,960px);margin:5px auto;font:14px monospace"><b>YAS MARINA　·　APEX SHIFT '+version+'.0</b><pre id="stats">Loading WebGL…</pre><canvas id="bench" style="display:block;width:100%;aspect-ratio:16/9"></canvas><button id="day">SUNSET</button> <button id="dark">NIGHT</button> <button id="train">SC</button> <button id="wet">RAIN</button><div id="still"></div></div>';
 let status=document.getElementById('stats'),canvas=document.getElementById('bench'),rows=[];
 try{
 const frame=()=>new Promise(r=>requestAnimationFrame(r));
 const init=()=>{
  const g=Career.begin({team:2,laps:3,seed:804,ai:2});g.round=21;Career.weekend(g,'dry');
  const s=Racing.create({...Career.options(g,'race'),record:true});s.lights=0;return s;
 };
 let s=init(),view;
 const draw=(mode)=>{
  s.night=+(mode!=='sunset');s.me.d=s.t.offset+52;s.me.x=0;s.me.v=46;s.me.moist=s.wet=+(mode==='wet');
  if(mode==='sc'){
   s.flag='sc';s.control.sc={d:s.me.d+21,x:0,phase:'인도'};s.control.rescue={d:s.me.d+48,x:6,clear:false};s.control.at=s.me.d+70;
  }else{s.flag='green';s.control.sc=null;s.control.rescue=null}
  s.time+=.25;WeatherSystem.update(s);view.render(0,true);
  document.getElementById('still').textContent=mode+' · '+s.me.d.toFixed(2)+' m · '+s.asphalt.toFixed(2)+'°C';
 };
 for(let level of [0,2]){
  if(view){view.destroy();const fresh=canvas.cloneNode(false);canvas.replaceWith(fresh);canvas=fresh;s=init()}
  view=RaceView.init(canvas,s,level);
  if(!view)throw Error('renderer');
  for(const part of ['grid','nightRain','sc','replay']){
   const frames=[],count=part==='replay'?128:30;
   if(part==='nightRain'){s.opts.sky='wet';s.opts.compress=false;s.time=5300;for(const a of s.cells)a.water=1.4}
   if(part==='sc'){Officials.incident(s,s.me,2);s.control.at=s.me.d+85}
   const snap=Racing.capture(s);let last=0;
   for(let j=0;j<count;j++){
    await frame();const stamp=performance.now();
    if(j>=6)frames.push(stamp-last);
    last=stamp;
    if(part==='replay'&&j%32===0)Racing.restore(s,snap);
    for(let k=0;k<2;k++)Racing.step(s,1/120,{auto:true});
    view.render(0,true);
   }
   frames.sort((x,y)=>x-y);
   rows.push([level,part,view.kind,canvas.width+'x'+canvas.height,'p50/p95',frames[frames.length>>1].toFixed(1),frames[Math.floor(frames.length*.95)].toFixed(1),
   'heapMB',performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1):'n/a','d',s.me.d.toFixed(3),'T',s.asphalt.toFixed(3)].join(' '));
   status.textContent=rows.join('\n');
  }
 }
 document.getElementById('day').onclick=()=>draw('sunset');document.getElementById('dark').onclick=()=>draw('night');document.getElementById('train').onclick=()=>draw('sc');document.getElementById('wet').onclick=()=>draw('wet');
 draw('sunset');status.textContent+='\nDONE';
 }catch(e){status.textContent+='\nERROR '+e.stack}
}
for(let [i,f]of [[5,old],[6,current]]){
 const h=fs.readFileSync(f,'utf8');
 fs.writeFileSync(p.join(folder,'test'+i+'.html'),h.slice(0,h.lastIndexOf('<script>'))+'<script>('+bench.toString()+')('+i+')</script></body></html>');
}
fs.copyFileSync(current,p.join(folder,'play.html'));

