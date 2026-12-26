// Spatial weather, moisture and rubber. All session state lives on the race, never on cached courses.
"use strict";
globalThis.WeatherSystem=(()=>{
 function update(s){
  const m=s.time,wet=s.wet;
  s.windX=2.4*Math.sin(m*.16+s.t.i)+1.05*Math.cos(m*.91);
  s.windZ=1.8*Math.sin(m*.37-.4)+.68*Math.cos(m*1.48);
  s.ambient=(s.t.scene==='night'?23:s.t.scene==='dusk'?30:25)-5*wet;
  s.ambient-=s.t.code==='UAE'?s.night*5||0:0;
  s.asphalt=s.ambient+13-10*wet-2*Math.min(1,m/5400);
 }
 return {update};
})();
globalThis.TrackSurface=(()=>{
 const {clamp,wrap}=Grid,N=256,lanes=7;
 function build(s){
  WeatherSystem.update(s);
  s.cells=Array.from({length:N*lanes},(_,i)=>{
   const d=Math.floor(i/lanes)*s.t.length/N,p=s.t.at(d),x=((i%lanes)-3)*p.half/3;
   const drain=clamp(.83+Math.abs(p.bank)*3+.2*Math.sin(i*34)+.13*Math.cos(d*.081)+p.bank*x*.4,.48,1.43);
   const line=clamp(1-Math.abs(x-p.line)/3,0,1);
   return {drain,line,water:s.wet*1.65/drain,rubber:.11*line,marbles:0,temp:s.asphalt+1.5*Math.sin(d*.09)};
  });s.surfaceTick=0;
 }
 function update(s,dt){
  WeatherSystem.update(s);
  s.surfaceTick+=dt;if(s.surfaceTick<.5)return;
  const h=s.surfaceTick;s.surfaceTick=0;
  let i=0;for(const a of s.cells){
   const d=Math.floor(i++/lanes)*s.t.length/N,rain=s.skyState?.path?s.skyState.rates[Radar.region(s.t,d)]:s.wet;
   a.water=clamp(a.water+h*(rain*.066-a.water*(.04*a.drain+.013*(1-rain)+.00038*Math.abs(s.windX)+.00029*Math.max(0,a.temp-23))),0,4);
   a.temp+=(s.asphalt-2*a.water-a.temp)*h*.024;
   a.rubber*=1-.00066*rain*h;a.marbles*=1-.00037*h;
  }
 }
 function kerb(x,type=2){
  const e=CircuitSite.edge,h=CircuitSite.heights[type];
  if(x<e[0]||x>e[5])return 0;
  let i=0;while(i<4&&x>e[i+1])i++;
  return h[i]+(h[i+1]-h[i])*(x-e[i])/(e[i+1]-e[i]);
 }
 // Triangle interpolation across the A[j] -> B[j+1] diagonal used by World.
 function joint(a,b,f,x){
  if(x<.208||x>a.span+(b.span-a.span)*f)return 0;
  for(let j=0;j<5;j++){
   const e=a.edge[j+1],g=b.edge[j+1];
   if(x>e+(g-e)*f&&j<4)continue;
   const diag=a.edge[j]+(g-a.edge[j])*f;
   const h=a.heights[j],z=b.heights[j+1];
   return h+(z-h)*f+(x-diag)*(x>diag?
    (a.heights[j+1]-h)/(e-a.edge[j]):(z-b.heights[j])/(g-b.edge[j]));
  }
 }
 // Stable numeric IDs also drive audio and particles. Moisture and rubber overlay asphalt.
 const names=['asphalt','kerb','concrete','grass','sand','paint','turf','gravel','line','offline','damp','puddle'];
 const mu=[1,.84,.855,.46,.36,.904,.61,.40],rolling=[.012,.024,.023,.134,.29,.014,.052,.237];
 function runoff(t,a,x){
  if(t.code==='UAE'&&((a.d>3760&&a.d<4960)||a.kerb||x<0&&a.d<537))return 2;
  if(a.wall-a.half<5||x>0&&(a.d<170||a.d>t.length-215))return 2;
  if(t.scene==='dusk'||t.code==='BHR'||t.code==='QAT')return a.kerb?2:4;
  if(a.kerb&&['ITA','JPN','BEL','GBR','AUT','NED'].includes(t.code))return 7;
  return a.kerb?2:3;
 }
 function read(s,c,w,dt){
  const t=s.t,d=wrap(c.d+w.z,t.length),a=t.at(d),x=c.x+w.x;
  // A virtual test strip or a custom sampler need not belong to t.path.
  // Never blend one of those points with unrelated circuit coordinates.
  const index=Math.floor(d/t.step),linked=t.path?.[index]===a;
  const f=linked?(d-a.d)/t.step:0,b=linked?t.path[(index+1)%t.path.length]:a;
  const edge=Math.abs(x)-a.half-(b.half-a.half)*f;
  const bin=Math.min(255,Math.floor(d/t.length*N))*lanes,lane=clamp(Math.round(x/a.half*3)+3,0,6);
  const cell=s.cells[bin+lane],travel=c.v*dt*N/t.length;
  w.water=cell.water;w.trackTemp=cell.temp;
  const height=edge>=.208&&edge<1.5&&a.kerb?
   (linked?joint(CircuitSite.profile(t,a,x),CircuitSite.profile(t,b,x),f,edge):
    kerb(edge,CircuitSite.sites[t.code]?.kerb??2)):0;
  const kind=w.ground=edge<0?0:edge<.208?5:height>0?1:edge<1.5?(a.wall-a.half<5?2:6):runoff(t,a,x);
  const offset=Math.abs(x-a.line),onLine=offset<1.44,offline=offset>3.7;
  w.surfaceId=kind|| (w.water>1.95?11:w.water>.28?10:onLine?8:offline?9:0);
  // Contact length filters isolated steps. The road force uses the same boundary as the drawn kerb.
  w.road=a.texture+(b.texture-a.texture)*f+(height?height*.81:0)+(kind===4||kind===7?.006*Math.sin(4*d):0);
  const dirty=cell.marbles*.185+.042*w.pickup;
  w.grip=kind?mu[kind]*(1-.15*clamp(w.water,0,1)*(kind===1||kind===5?1:.25)):
    1+cell.rubber*.047-dirty-(offline?.031:0);
  w.rr=rolling[kind];
  if(travel<=0)return;
  if(edge>0){
   if(kind===3||kind===4||kind===7)w.pickup=clamp(w.pickup+travel*(kind===3?.024:.064),0,1);
   return;
  }
  const lock=clamp(-(w.slip||0)-.18,0,.82);
  cell.rubber=clamp(cell.rubber+travel*(.00125+lock*.049)*(1-.82*clamp(cell.water*.6,0,1)),0,1);
  cell.water*=Math.max(0,1-travel*.021);
  cell.temp+=travel*.027;
  w.pickup=clamp(w.pickup+travel*(cell.marbles*.012-.002*w.pickup),0,1);
  cell.marbles*=Math.max(0,1-.029*travel);
  const outside=s.cells[bin+(lane<3?0:6)];
  outside.marbles=clamp(outside.marbles+travel*.00051*(1+2*w.wear),0,1);
 }
 return {build,read,update,kerb,joint,N,lanes,runoff,names};
})();


