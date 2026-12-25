// Generate a private, instrumented copy for the browser test. No session writes.
const fs=require('node:fs'),path=require('node:path');
async function test(){
 const g=Career.begin({team:2,laps:8,seed:222,ai:2});g.round=21;Career.weekend(g,'dry');
 const s=Racing.create({...Career.options(g,'race'),manualDRS:true,record:true});
 s.lights=0;const c=s.me,f=s.cars.find(a=>a!==c),t=s.t,k=s.book;
 const el=document.getElementById('app');document.body.style.overflow='auto';
 el.innerHTML='<main style="max-width:850px;margin:8px auto;color:white"><pre id="info">Starting</pre><article id="box"></article></main>';
 let info=document.getElementById('info');const box=document.getElementById('box');
 try{
  s.cars.forEach((x,i)=>{x.d=450+i*31;x.x=0;x.v=59;x.powertrain.gear=6;x.powertrain.rpm=11280});
  for(const blocked of [false,true]){
   c.d=1750;c.v=85;f.v=83;f.d=c.d+13;
   let b=45;while(b<240&&Math.abs(t.at(c.d+b).bend)<.004)b+=15;
   f.x=Math.sign(t.at(c.d+b).bend||t.at(c.d).bend||.01)*(Math.min(t.at(c.d).half,t.at(c.d+b).half)-1.6);
   s.time=blocked?36:30;c.duel=Duel.pick(s,c,f,13,t.at(c.d),blocked);
   k.ring=[];Notebook.event(s,blocked?'출구 점유':'안쪽 방어',c,f);
   for(let i=0;i<32;i++){
    s.time+=.1;c.d+=.1*c.v;f.d+=.1*f.v;c.x+=(c.duel.line-c.x)*.1;
    k.clips.at(-1).frames.push(Notebook.frame(s));
   }
  }
  c.duel=null;c.d=t.drs[0][1]+22;c.x=0;c.v=67;c.lap=3;c.eligible=65535;
  f.x=-2;f.v=78;f.d=c.d-14;s.time=47;k.ring=[];
  for(let i=0;i<17;i++){k.ring.push(Notebook.frame(s));s.time+=.1;f.d+=7.8;c.d+=6.7}
  f.d=c.d-1;Notebook.event(s,'미러에서 사각지대로',c,f);
  f.d=c.d-88;c.drsRequest=true;k.ring=[];Racing.step(s,1/120,{gas:true});k.ring=[Notebook.frame(s)];
  Racing.step(s,1/120,{brake:true});Notebook.event(s,'DRS와 브레이크',c,f);
  const wing=k.clips.at(-1).frames.map(q=>{const a=q.cars.find(v=>v.id===c.id);return [+a.drs,Math.round(a.drag)]});
  k.ring=[];s.time=54;c.d=776;f.d=780;c.v=c.prevV=79;f.v=f.prevV=64;c.lastBrake=-1;c.brakeD=undefined;c.target=63;c.throttle=1;c.x=f.x=0;
  Officials.contact(s,c,f,true,15,4);
  const clip=k.clips.length-1;
  const base=JSON.stringify(Racing.capture(s));box.innerHTML=Review.player(s);
  const dispose=Review.replay(s,box,2),frames=[],read=()=>box.querySelector('output').textContent;
  let facts=[];
  for(let cam of [0,1,3]){dispose.seek(clip,k.clips[clip].idx,cam);facts.push(read().slice(0,58))}
  const a=performance.now(),heap=()=>Math.round(performance.memory?.usedJSHeapSize/1048576);
  let h0=heap(),last=a;
  for(let i=0;i<1500;i++){
   await new Promise(r=>requestAnimationFrame(r));const now=performance.now();
   if(i>=6)frames.push(now-last);last=now;
   const n=Math.floor(i/40)%k.clips.length;dispose.seek(n,i%k.clips[n].frames.length,Math.floor(i/120)%4);
   if(i%150===0)info.textContent='frame '+i+' / 1500  '+heap()+' MiB';
  }
  frames.sort((a,b)=>a-b);
  info.textContent=['DONE frames 1500   s '+((performance.now()-a)/1e3).toFixed(1)+'   p50/p95 '+frames[747].toFixed(1)+' / '+frames[1419].toFixed(1)+' ms  heap '+h0+' → '+heap()+' MiB',
   'unchanged '+(base===JSON.stringify(Racing.capture(s)))+'   DRS/drag '+JSON.stringify(wing)+'   choices '+k.clips.slice(0,2).map(q=>q.frames[0].cars.find(v=>v.id===c.id).duel.choice).join(' / '),...facts].join('\n');
  dispose.seek(2,0,0);box.querySelector('select').value='2';box.querySelector('select').onchange();
 }catch(e){info.textContent='ERROR '+e.stack}
}
const w=fs.readFileSync(process.argv[2],'utf8');
fs.writeFileSync(path.join(process.argv[3],'review.html'),w.slice(0,w.lastIndexOf('<script>'))+'<script>('+test.toString()+')()</script></body></html>');

