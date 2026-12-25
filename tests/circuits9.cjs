'use strict';
const assert=require('node:assert/strict');
for(const f of ['venues','grid','road','model','world','engineering','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','telemetry','console'])require('../'+f);
const report={courses:[],pit:[]};
const round=x=>+x.toFixed(3);
const cp=x=>JSON.parse(JSON.stringify(x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const cell=(x,z)=>x*10000+z,bin=x=>Math.floor(x/32);
function audit(t){
 const m=World.makeTrack(t,2),cells=new Map(),detail=m.detail.data;
 const areas=[],d=t.step;
 let width=Infinity,maxSpan=0,minMargin=Infinity;
 assert(CircuitSite.sites[t.code]);
 assert(distance(t.sample(0),t.sample(t.length))<1e-6);
 for(const p of t.path){
  const key=cell(bin(p.x),bin(p.z));
  if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(p);
  const q=t.sample(p.d+d);
  maxSpan=Math.max(maxSpan,distance(p,q));
  width=Math.min(width,2*p.half);
  assert(p.wall>p.half&&Number.isFinite(p.limit)&&p.limit>0);
  assert(Math.abs(p.line)<=p.half-1.08);
  assert(Math.abs(Math.hypot(p.dx,p.dz)-1)<.01);
  for(const k of [-1,1]){
   const side=t.sample(p.d,p.half*k);
   assert(Math.abs(Math.hypot(side.x-p.x,side.z-p.z)-p.half)<.02);
   if(!p.kerb)continue;
   const profile=CircuitSite.type(t,p,k);
   for(const [j,x] of CircuitSite.edge.entries()){
    assert(Math.abs(TrackSurface.kerb(x,profile)-CircuitSite.heights[profile][j])<1e-6);
   }
  }
 }
 assert(maxSpan<3.3&&width>=6);
 if(t.code==='AZE')assert.equal(width,7.6);
 // Check the new named structures against the whole track, including distant
 // segments at hairpins. Sample edges as well as vertices of larger faces.
 const check=(x,y,z,area)=>{
  const key=cell(bin(x),bin(z));
  for(let i=-1;i<=1;i++)for(let b=-1;b<=1;b++)for(const p of cells.get(key+cell(i,b))||[]){
   if(y<p.y-.15||y>p.y+4.2)continue;
   const margin=Math.hypot(x-p.x,z-p.z)-p.half;
   minMargin=Math.min(minMargin,margin);
   assert(margin>-.15,t.code+' '+area+' '+[x,y,z,p.d,margin].map(round));
  }
 };
 const sections=m.detail.sections;
 for(const [j,a] of sections.entries())if(a.name){
  const end=(sections[j+1]?.start*12||detail.length);
  assert(end>a.start*12,t.code+' empty '+a.name);
  for(let k=a.start*12;k<end;k+=12){
   const x=detail[k],y=detail[k+1],z=detail[k+2];
   assert(Math.hypot(x-a.x,z-a.z)<=a.pad,t.code+' pad '+a.name);
   const next=k%36===24?k-24:k+12;
   const u=detail[next]-x,v=detail[next+1]-y,w=detail[next+2]-z;
   const n=Math.ceil(Math.hypot(u,v,w)/2.5)||1;
   for(let r=0;r<n;r++)check(x+r*u/n,y+r*v/n,z+r*w/n,a.name);
  }
  areas.push(a.name);
 }
 report.courses.push({code:t.code,samples:t.path.length,width:round(width),maxSpan:round(maxSpan),areas:[...new Set(areas)],nearestSampleMargin:Number.isFinite(minMargin)?round(minMargin):null,triangles:Object.values(m).reduce((n,m)=>n+m.data.length/36,0)});
}
for(const venue of Grid.circuits)audit(Grid.course(venue.i));
assert.equal(report.courses.length,22);
function stop(hz){
 const g=Career.begin({seed:123,team:2,laps:3,ai:2});g.round=21;Career.weekend(g,'dry');
 const o=Career.options(g,'race');o.grid=o.grid.filter(c=>c.id==='me');const s=Racing.create(o);s.lights=0;
 const c=s.me,t=s.t;c.pit=1;c.pitTire=2;c.d=t.length-120;c.v=18;c.sector=2;c.pitEnd=t.length+150;c.x=10;
 c.penalty=5;
 let restored,previous,enter,exit,below=0,maxShift=0;
 const step=x=>Racing.step(x,1/hz,{auto:true,result:hz===18});
 for(let i=0;i<45*hz;i++){
  if(restored)step(restored);
  step(s);
  const d=c.d-t.length,pt=YasExit.at(t,c,c.d,c.x);
  if(c.out||d>670)break;
  if(d>150&&!enter)enter=s.time;
  if(d>525&&!exit)exit=s.time;
  if(d>128&&d<526&&previous)maxShift=Math.max(maxShift,distance(pt,previous));
  previous=pt;
  if(d>235&&d<350){
   assert.equal(c.pit,3);
   assert(Math.abs(t.sample(d).y-pt.y-6.3)<1e-5);
   below++;
  }
  if(d>293&&!restored){
   const state=cp(Racing.capture(s));restored=Racing.create(cp(s.opts));
   assert(Racing.restore(restored,state));
   assert.equal(restored.me.pit,3);
  }
 }
 assert(enter&&exit&&below&&restored);
 const state=x=>[x.me.d,x.me.v,x.me.x,x.me.pit,x.me.penalty,x.me.served,x.me.stops,x.me.lap,x.me.damage,x.rand.state()];
 assert.deepEqual(state(s),state(restored));
 assert(c.d>t.length+670&&c.pit===0&&!c.out&&c.damage===0&&c.lap===2&&c.stops===1&&c.served===5&&c.penalty===0);
 assert(maxShift<53/hz+.1,'shift '+maxShift);
 report.pit.push({hz,seconds:round(exit-enter),maxFrameTravel:round(maxShift),samplesBelowRoad:below,stops:c.stops,lap:c.lap,served:c.served,sameAfterRestore:true});
}
stop(120);stop(18);
assert(Math.abs(report.pit[0].seconds-report.pit[1].seconds)<.24);
report.group=[];
for(const hz of [120,18])for(const kind of ['DT','SG','REG']){
 const dt=1/hz;
 const g=Career.begin({seed:456,team:2,laps:3,ai:2});g.round=21;Career.weekend(g,'dry');
 const o=Career.options(g,'race');o.grid=o.grid.filter((c,i)=>c.id==='me'||i<3);const s=Racing.create(o);s.lights=0;
 const c=s.me,t=s.t;
 for(const [i,a] of s.cars.entries()){
   a.d=t.length-220-i*33;a.v=24;a.sector=2;a.pitTire=2;a.x=2;
   if(a===c&&kind!=='REG')a.service.push({kind,lap:1});
 }
 let minDist=Infinity,frame=0;
 for(let i=0;i<48*hz;i++){
  Racing.step(s,dt,{auto:true,result:hz===18});
  for(const a of s.cars){
   if(a.d<t.length+150||a.d>t.length+525)continue;
   frame++;
   for(const b of s.cars)if(b!==a)minDist=Math.min(minDist,Math.abs(a.d-b.d));
  }
 }
 assert(s.cars.length===4&&frame>0&&minDist>=6.5);
 assert(s.cars.every(v=>v.pit===0&&!v.out&&!v.damage&&v.d>t.length+525));
 assert.equal(c.service.length,0);assert.equal(c.stops,kind==='REG'?1:0);
 report.group.push({hz,kind,cars:s.cars.length,minimumTimingGapMetres:round(minDist),playerStops:c.stops});
}
console.log(JSON.stringify(report,null,2));
