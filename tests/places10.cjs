'use strict';
// No canvas or saved profile is required. This exercises the production
// track generator, surface sampler and pit station table.
const assert=require('node:assert/strict');
for(const f of ['venues','grid','road','model','world','engineering','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);
const report=[],profiles=new Set();
let samples=0;
// A canopy that only overlaps in a front view can leave gaps in helicopter
// or mirrored views. Verify both boundary rails meet actual tower vertices.
function hotelAudit(detail){
 const vertices=new Map(),rings=new Set();
 const d=detail.data;
 for(let j=0;j<d.length;j+=12){
  const key=()=>[d[j],d[j+1],d[j+2]].map(x=>x.toFixed(5)).join('/');
  if(d[j+9]===15&&d[j+6]===117/255&&d[j+7]===126/255&&d[j+8]===131/255&&d[j+10]===1&&d[j+11]===1)
   rings.add(key());
  if(d[j+9]!==27)continue;
  const id=key(),u=d[j+10],v=d[j+11];
  // bit 1: north edge, bit 2: south edge, bit 4: matching tower row.
  const bit=u===0?1:u===36?2:v===9&&u>0&&u<120?4:0;
  vertices.set(id,(vertices.get(id)||0)|bit);
 }
 let north=0,south=0;
 for(const mask of vertices.values()){
  if((mask&5)===5)north++;
  if((mask&6)===6)south++;
 }
 assert.deepEqual([north,south],[15,15],'both sides of the hotel canopy');
 assert(rings.size>=40,'Yas canopy peaks');
 return {north,south,standRoofs:rings.size};
}
for(const {i,code} of Grid.circuits){
 const t=Grid.course(i),start=performance.now(),world=World.makeTrack(t,2),ms=performance.now()-start;
 const bins=new Uint32Array(400),cabins=new Set(),phase=new Set(),yards=[];
 const stations=Grid.teams.map((_,team)=>PitLane.stall(t,team));
 assert.equal(new Set(stations).size,10);
 let yellow=0,triangles=0,low=Infinity,high=0;
 for(const mesh of Object.values(world)){
  triangles+=mesh.data.length/36;
  const d=mesh.data;
  for(let j=0;j<d.length;j+=12){
   const m=Math.round(d[j+9]);
   assert(m>=0&&m<400&&Number.isFinite(d[j+10]+d[j+11]));
   bins[m]++;
   if(m>=150&&m<200)cabins.add([d[j+10],d[j+11]].join('/'));
   if(m>=200&&m<300)phase.add(d[j+10]);
   if(m===17&&d[j+6]===244/255&&d[j+7]===187/255&&d[j+8]===59/255)yellow++;
  }
 }
 assert.equal(yellow,10*4*6,code+' bay corner vertices');
 for(const m of [32,33,34,36,38,41,317])assert(bins[m]>0,code+' missing material '+m);
 assert.equal(cabins.size,code==='JPN'?32:0,code);
 assert.equal(phase.size>0,['UAE','MON'].includes(code));
 if(code==='UAE')for(const m of [27,28,35,37])assert(bins[m]>0);
 for(const a of world.detail.sections){
  if(!['fan-village','support-vehicles','broadcast-compound'].includes(a.name))continue;
  for(const p of t.path)assert(Math.hypot(p.x-a.x,p.z-a.z)>p.half+26.3,code+' roadside setback');
  yards.push(a.name);
 }
 assert.equal(new Set(yards).size,3,code);
 let checks=0;
 // Barycentric midpoints of both triangles in the 5 mesh strips. Validate
 // the actual wheel sample as well as the unfiltered geometric height.
 const s={t,wet:0,time:0};
 TrackSurface.build(s);
 for(let j=0;j<t.path.length;j++){
  const a=t.path[j],b=t.path[(j+1)%t.path.length];
  if(!a.kerb)continue;
  for(const side of [-1,1]){
   const A=CircuitSite.profile(t,a,side),B=CircuitSite.profile(t,b,side);
   profiles.add(A.type);
   low=Math.min(low,A.span);high=Math.max(high,A.span);
   for(let n=0;n<5;n++)for(const left of [true,false]){
    const f=left?2/3:1/3;
    const mean=key=>(A[key][n]+B[key][n+1]+(left?B[key][n]:A[key][n+1]))/3;
    const x=mean('edge'),h=mean('heights');
    assert(Math.abs(TrackSurface.joint(A,B,f,x)-h)<1e-8,code+' kerb triangle');
    const w={x:0,z:0,pickup:0},c={d:a.d+t.step*f,x:side*(a.half+(b.half-a.half)*f+x),v:0};
    TrackSurface.read(s,c,w,1/120);
    assert.equal(w.ground,1,code+' kerb contact');
    assert(Math.abs(w.road-(.81*h+a.texture+(b.texture-a.texture)*f))<1e-8,code+' kerb road height');
    checks++;
   }
  }
 }
 assert(checks>0&&high-low>.15,code+' range');
 samples+=checks;
 report.push({code,triangles,ms:Math.round(ms),yards:yards.length,kerbTests:checks,cabins:cabins.size,boats:phase.size,hotel:code==='UAE'?hotelAudit(world.detail):undefined});
}
assert.equal(report.length,22);assert.equal(profiles.size,8);
console.log(JSON.stringify({samples,profiles:profiles.size,courses:report},null,2));
