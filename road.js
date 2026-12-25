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
 function kerb(x){
  if(x<=.208||x>=1.26)return 0;
  return x<.439?.005+.051*(x-.208)/.231:x<1.18?.056+.008*(x-.439)/.741:.064*(1.26-x)/.08;
 }
 function read(s,c,w,dt){
  const t=s.t,d=wrap(c.d+w.z,t.length),a=t.at(d),x=c.x+w.x,edge=Math.abs(x)-a.half;
  const bin=Math.min(255,Math.floor(d/t.length*N))*lanes,lane=clamp(Math.round(x/a.half*3)+3,0,6);
  const cell=s.cells[bin+lane],travel=c.v*dt*N/t.length;
  w.water=cell.water;w.trackTemp=cell.temp;
  w.ground=edge<0?0:edge<1.5?(a.kerb?1:2):(a.kerb||a.wall-a.half<5?2:t.scene==='dusk'?4:3);
  w.road=(a.kerb?kerb(edge):0)+a.texture+(w.ground===4?.008*Math.sin(4*d):0);
  w.grip=(1+cell.rubber*.047-cell.marbles*.185-.042*w.pickup)*[1,.80,.87,.46,.39][w.ground];
  w.rr=[.012,.025,.022,.134,.31][w.ground];
  if(edge>0||travel<=0)return;
  cell.rubber=clamp(cell.rubber+travel*.00125*(1-.82*s.wet),0,1);
  cell.water*=Math.max(0,1-travel*.021);
  cell.temp+=travel*.027;
  w.pickup=clamp(w.pickup+travel*(cell.marbles*.012-.002*w.pickup),0,1);
  cell.marbles*=Math.max(0,1-.029*travel);
  const outside=s.cells[bin+(lane<3?0:6)];
  outside.marbles=clamp(outside.marbles+travel*.00051*(1+2*w.wear),0,1);
 }
 return {build,read,update,kerb,N,lanes};
})();


