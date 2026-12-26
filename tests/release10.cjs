'use strict';
// Local-only, allowlisted static production builds & QA paths. POST accepts only our captures.
const fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'../..'),folder=path.join(root,'captures');
fs.mkdirSync(folder,{recursive:true});
const previous=process.argv[2]||path.join(root,'../v9/dist/APEX-SHIFT-9.0.html');
const current=path.join(root,'dist/APEX-SHIFT-10.0.html');
const port=Number(process.argv[3]||9010);
async function fixture(version,mode){
 const host=document.getElementById('app');host.innerHTML='<pre id="qa">WebGL 2</pre><div id="stage"></div>';
 const stage=document.getElementById('stage'),label=document.getElementById('qa');
 const out={},send=async(name,data)=>{if(window.capture10)return window.capture10(version+'-'+name,data);let r=await fetch('/results/'+version+'-'+name,{method:'POST',body:data});if(!r.ok)throw Error(r.status)};
 const log=m=>label.textContent+="\n"+m;
 const frame=()=>new Promise(requestAnimationFrame);
 function state(track=21,team=2,mode='time'){
  let g=Career.begin({seed:715,team,laps:3,ai:2});g.round=track;Career.weekend(g,'dry');
  const s=Racing.create({...Career.options(g,mode),tire:1,sky:'dry'});s.lights=0;return s;
 }
 let view,cv;
 function init(s,q=2,w=1240,h=698){
  view?.destroy();stage.innerHTML='<canvas style="display:block;width:'+w+'px;height:'+h+'px"></canvas>';cv=stage.firstChild;
  view=RaceView.init(cv,s,q);if(view.kind!=='3D')throw Error('WebGL2 required');
 }
 async function capture(name,ratio=1){
  const copy=document.createElement('canvas');copy.width=cv.width*ratio;copy.height=cv.height*ratio;
  const g=copy.getContext('2d'),grad=g.createLinearGradient(0,0,0,copy.height);
  grad.addColorStop(0,'#374254');grad.addColorStop(.63,'#687380');grad.addColorStop(1,'#383f4a');g.fillStyle=grad;g.fillRect(0,0,copy.width,copy.height);
  g.drawImage(cv,0,0,copy.width,copy.height);
  const err=cv.getContext('webgl2').getError();if(err)throw Error(name+' GL error '+err);
  await send(name+'.webp',await new Promise(done=>copy.toBlob(done,'image/webp',.93)));
 }
 try{
 if(mode==='yas'||mode==='album'||mode==='all'){
  for(const t of (mode==='all'?Grid.circuits.map(t=>t.i):[21])){
   const s=state(t),c=s.me;init(s,2);s.time=45;
   const marks=t===21?[176,293,3450,3890,4100,4250,4325,4423]:[({15:5165,20:1420,17:4230})[t]||340];
   for(const d of marks){
    s.night=d===176?.24:.82;c.v=49;c.prevX=c.x=0;c.prevD=c.d=d;c.pit=0;
    if(d===293){c.prevX=c.x=10;c.pit=3;c.pitEnd=150;c.v=20}
    view.render(0,false);view.render(0,false);await capture(s.t.code+d);log(s.t.code+' '+d);
   }
  }
 }
 if(mode==='album'||mode==='models'||mode==='bay'){
  const bay={garage:true,t:{scene:'park'},opts:{paint:0,number:27},time:0,cars:[]}; init(bay,2,1280,720);
  const poses=[[0,.04],[-Math.PI,.04],[-1.571,.04],[1.571,.04],[-.7854,.222],[.7854,.222],[-2.3562,.202],[2.3562,.202],[1.571,1.568],[1.571,-1.568],[.86,.43,1.84],[-.92,.31],
   [-.47,.285,2.62,[0,.26,2.38]],[1.022,.304,2.72,[.58,.43,-.29]],[2.79,.235,3.7,[0,.704,-2.31]],
   [.67,1.02,4.55,[0,.644,.16]],[.54,.39,4.32,[.47,.329,1.624]],[1.32,.16,4.34,[.782,.345,1.752]]];
  if(mode!=='bay')for(let k=0;k<10;k++){
   const c=state(0,k).me;
   for(let [i,p] of poses.entries()){
    c.clay=i===11;c.target10=p[3];
    view.studio(k,0,p[0],p[1],c.design,c.cfg,c,p[2]||1);
    await capture('car'+k+'-'+(i>=12?i+1:i),i>=12||[2,4,6,9,10].includes(i)?.88:.68)
   }
   if(version===10){
    c.target10=[0,.5,0];c.explode=[1,1,1,1,.79,1,1];view.studio(k,0,-.944,.426,c.design,c.cfg,c,.743);await capture('car'+k+'-20');
    c.target10=[0,.39,-.87];view.studio(k,0,-1.13,.663,c.design,c.cfg,c,2.68);await capture('car'+k+'-21');
    c.target10=[.72,.33,1.766];view.studio(k,0,1.18,.29,c.design,c.cfg,c,4.45);await capture('car'+k+'-22');
   }
   log('Car '+k);
  }
  for(let team=0;team<10;team++){
   const d=Works.defaults(team);d.pit.fill(5);Object.assign(d,{team,no:27,driver:'Rookie'});
   view.workshop(d,[-.86,1.42,5.62,0,.1,.72,1.245],.4);await capture('car'+team+'-19');
  }
  for(let i=1;i<=5;i++){
   const d=Works.defaults(2);d.pit.fill(i);Object.assign(d,{team:2,no:27,driver:'Rookie'});
   view.workshop(d,[-.86,1.42,5.62,0,.1,.72,1.245],.4);await capture('bay'+i);
  }
  const s=state();init(s,2,1080,608);
  for(let i=0;i<10;i++){
   const c=state(21,i).me;c.d=c.prevD=78;c.x=c.prevX=0;c.v=55;s.me=c;s.cars=[c];s.time=i*.08;
   view.render(2,false);await capture('car'+i+'-12')
  }
 }
 if(mode==='art'){
   const ph={width:3840,heightPx:2160};
   const bay={garage:true,t:{scene:'park'},opts:{paint:0,number:27},time:0,cars:[],photo9:ph};
   init(bay,3,1920,1080);
   for(const [i,angle,team,height,r,focus,zoom] of [[0,-.81,1,1.07,5.5,.49,1.44],[1,2.28,2,1.56,3.72,.87,1.7],[2,-1.27,0,.85,4.04,.72,1.31]]){
     const d=Works.defaults(team);d.pit.fill(5);Object.assign(d,{team,no:27,driver:'APEX'});
     view.workshop(d,[angle,height,r,0,.1,focus,zoom],.4);await capture('hangar'+i);log('Garage '+i);
   }
   let s=state(21,1),c=s.me;s.time=37;s.night=.62;
   c.v=42;c.prevX=c.x=0;c.prevD=c.d=4325;
   init(s,3,1920,1080);
   for(let [i,d,a,ht,r,lens] of [[0,4325,145,87,720,36],[1,4423,35,88,760,35],[2,176,145,62,695,39]]){
     s.photo9={...ph,radius:r,angle:a,height:ht,target:60,lens,tilt:0};c.prevD=c.d=d;
     view.render(0,false);view.render(0,false);await capture('poster'+i);log('Yas '+i)
   }
 }
 if(['perf','pack','pit','soak'].includes(mode)){
  const long=mode==='soak'; 
  out.rows=[];
  for(let q=long?2:0;q<=(long?2:3);q++){
   let s=state(21,2,'race');
   const field=mode!=='perf';
   if(field){
    const opt={...s.opts,record:true,sky:'wet',tire:4};
    Sport.configure(opt,{position:20,field:20});s=Racing.create(opt);
    s.lights=0;s.night=.95;
    if(mode==='pit'){
     const c=s.me;
     Object.assign(c,{d:s.t.length-208,prevD:s.t.length-208,v:20,x:2,prevX:2,sector:2,pitTire:3});
     for(let tick=0;tick<1800&&c.pit!==2;tick++)Racing.step(s,1/120,{auto:true,pace:1});
     if(c.pit!==2||!PitBay.servicing(s,c)||!(c.pitClock>0))throw Error('No tyre exchange');
     s.night=.95;
    }
   }
   const t=performance.now();
   s.vision={density9:3};init(s,q,1920,1080);
   const gl=cv.getContext('webgl2'),a=gl.getExtension('WEBGL_debug_renderer_info');
   out.gpu=a?gl.getParameter(a.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
   out.platform=navigator.userAgent;out.threads=navigator.hardwareConcurrency;
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),queries=[];
   const delta=[],cpu=[],render=[],gpu=[],draws=[],tri=[],cars=[];
   view.render(0,true);const pixel=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   const initMs=performance.now()-t;
   if(mode==='pit'&&q===2){
    const clock=s.me.pitClock;
    s.me.pitClock=s.me.job.time-1.02;
    if(!PitLane.animation(s.me).removed)throw Error('Tyres expected off');
    s.time+=1/120;view.render(0,false);await capture('wheel-off');
    s.me.pitClock=clock;
   }else if(q===2&&!long){view.render(0,true);await capture(mode+'-grid')}
   let last=performance.now(),actual=0,serviceFrames=0;
   if(window.sample10)await window.sample10(mode,q,true);
   if(long)out.windows=[];
   let tick=0;
   for(let i=0;long?tick<510*120&&!s.me.finish:i<380;i++){
    await frame();const on=performance.now(),dt=on-last;last=on;
    actual+=Math.min(.1,dt/1000);
    while(actual>1/120){Racing.step(s,1/120,{auto:true,pace:1});actual-=1/120;tick++}
    const r=performance.now();let query;
    if(ext&&i>=20&&(!long||i%30===0)){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
    if(field)s.night=.95;
    view.render(0,true,false,actual);if(i>=20&&s.me.pit===2)serviceFrames++;
    if(long&&i>=20&&(i-20)%1500===0){
     const tail=delta.slice(-1500),mean=tail.length?tail.reduce((a,b)=>a+b,0)/tail.length:0;
     const record={frame:delta.length,simulation:+(tick/120).toFixed(3),lap:s.me.lap,distance:Math.round(s.me.d),speed:Math.round(s.me.v*3.6),running:s.cars.filter(c=>!c.out).length,
      fps:mean?+(1000/mean).toFixed(2):null,heapMiB:+(performance.memory?.usedJSHeapSize/1048576).toFixed(1),webglLost:gl.isContextLost()};
     if(record.webglLost||!s.cars.every(c=>Number.isFinite(c.d+c.x+c.v)))throw Error('WebGL or dynamics failed');
     out.windows.push(record);log(JSON.stringify(record));await send('soak-progress.json',JSON.stringify(out.windows));
    }
    if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(query)}
    if(i>=20){delta.push(dt);cpu.push(r-on);render.push(performance.now()-r);draws.push(view.stats.draws);tri.push(view.stats.triangles);cars.push(view.stats.cars)}
   }
   if(ext&&!gl.getParameter(ext.GPU_DISJOINT_EXT))for(let x of queries){
    if(gl.getQueryParameter(x,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(x,gl.QUERY_RESULT)/1e6);
    gl.deleteQuery(x)
   }
   const avg=a=>a.length?+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3):null;
   delta.sort((a,b)=>a-b);const pct=n=>+delta[Math.ceil(delta.length*n)-1].toFixed(3);
   const memory=window.sample10?await window.sample10(mode,q,false):null;
   if(!s.cars.every(c=>Number.isFinite(c.d+c.x+c.v))||gl.getError())throw Error('Nonfinite vehicle or GL error');
   if(mode==='pit'&&(!serviceFrames||!s.me.stops))throw Error('Pit service did not finish');
   const row={q,memory,serviceFrames,grid:s.cars.length,visible:avg(cars),width:cv.width,height:cv.height,frames:delta.length,load:+initMs.toFixed(1),low1:+(1000/avg(delta.slice(-Math.ceil(.01*delta.length)))).toFixed(1),min:+(1000/pct(1)).toFixed(1),fps:+(1000/avg(delta)).toFixed(1),frame:avg(delta),p95:pct(.95),p99:pct(.99),worst:pct(1),physics:avg(cpu),submit:avg(render),gpu:avg(gpu),gpuFrames:gpu.length,trackedTextures:+view.stats.textureMiB.toFixed(1),draws:avg(draws),tri:avg(tri)};
   if(long)Object.assign(row,{simulated:tick/120,lap:s.me.lap,finish:s.me.finish,stops:s.me.stops,damage:s.me.damage,clock:s.time,webglLost:gl.isContextLost()});
   log(JSON.stringify(row));out.rows.push(row);
   await send(mode+'.json',JSON.stringify(out));view.destroy();await frame()
  }
 }
 view?.destroy();log('DONE');await send(mode+'.json',JSON.stringify(out))
 }catch(e){log('ERROR '+e.stack);await send('error.json',JSON.stringify({error:e.message,stack:e.stack}))}
}
module.exports={fixture};
if(require.main===module)http.createServer((req,res)=>{
 const url=req.url.split('?')[0];
 if(url==='/review'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(path.join(root,'dist/APEX-SHIFT-10.0-Review.html')));return
 }
 const m=url.match(/^\/(9|10)\/(play|album|all|yas|perf|pack|models|art|pit|files|bay)$/);
 if(m&&req.method==='GET'){
  let html=fs.readFileSync(m[1]==='9'?previous:current,'utf8');
  if(m[1]==='9'&&m[2]!=='play')html=html.replace('forward=unit(sub([0,.44,0],eye));','let target=vehicle?.target10||[0,.44,0];eye=add(eye,sub(target,[0,.44,0]));forward=unit(sub(target,eye));');
  if(m[2]!=='play')html=html.slice(0,html.lastIndexOf('<script>'))+'<script>('+fixture.toString()+')('+m[1]+',"'+m[2]+'")<\/script></body></html>';
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(html);return
 }
 if(req.method==='POST'&&req.headers.origin==='http://127.0.0.1:'+port&&/^\/results\/(?:9|10)-[a-zA-Z0-9-]+\.(webp|json)$/.test(url)){
  let n=0,data=[];req.on('data',c=>{n+=c.length;if(n>4200000)req.destroy();else data.push(c)});
  req.on('end',()=>{fs.writeFileSync(path.join(folder,path.basename(url)),Buffer.concat(data));res.end('ok')});return
 }
 res.writeHead(404);res.end()
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/10/play · /10/pack · /10/art · /review · /10/yas · /10/all · /10/models · /10/perf · /9/album'));
