"use strict";
const assert=require("node:assert/strict");
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);const R=Racing,C=Career;const yas=(mode='time',o={})=>{let g=C.begin({seed:998,team:2,ai:2});g.round=21;C.weekend(g,'dry');let opts={...C.options(g,mode),...o};const s=R.create(opts);s.lights=0;return s};
const key=v=>JSON.parse(JSON.stringify(v));
const dt=1/120;
const a=yas("race");for(let j=0;j<1143;j++)R.step(a,dt,{auto:true});
const cap=key(R.capture(a));
// Exercise both historical checkpoints and full nested data without touching real browser slots.
let old=key(cap);
delete old.cells;delete old.surfaceTick;delete old.debris;
for(const c of old.cars){
 for(const k of ["cfg","health","body","powertrain","wheels","aero","prevD","prevX","prevV","wearRate","fuelMap"])delete c[k];
}
const legacy=yas("race");
assert(R.restore(legacy,old));assert.equal(legacy.time,a.time);assert.equal(legacy.me.d,a.me.d);
assert.equal(legacy.me.tire,a.me.tire);assert.equal(legacy.me.ers,a.me.ers);
R.step(legacy,dt,{auto:true});assert(legacy.me.d>a.me.d&&Number.isFinite(legacy.me.body.front));
const b=yas("race");assert(R.restore(b,cap));const snap=R.capture(b);
b.me.wheels[0].arm=0;b.me.health.wingL=.09;b.cells[0].water=2;
assert.notEqual(snap.cars.find(c=>c.player).wheels[0].arm,0);assert.notEqual(snap.cells[0].water,2);
assert(R.restore(b,snap));
for(let j=0;j<180;j++){
 R.step(a,dt*2,{auto:true,pace:2});
 R.step(b,dt,{auto:true,pace:2});R.step(b,dt,{auto:true,pace:2});
}
assert.deepEqual(key(R.capture(a)),key(R.capture(b)));
// In each experiment, compare physical results only, never configuration metadata.
function sample(name,value){
 // Standard uses manual braking. Apply power here to isolate ERS from the beginner's T1 braking command.
 const s=yas("time",{assist:1,tune:{[name]:value}}),c=s.me;
 c.d=280;c.v=66;c.x=2.7;c.ers=44;c.wheels[2].omega=163;
 let series=[];
 for(let j=0;j<180;j++){
  R.step(s,dt,{gas:j<60||j>140,brake:j>=60&&j<111,boost:j<60,left:j<26});
  if(j===52&&name==="strategy")assert(c.powertrain.mguk>0,"ERS must deploy during the controlled power run");
  if(j%17===0){
   const p=c.powertrain;
   series.push(c.v,c.x,c.fuel,c.ers,c.drag,c.load,c.body.roll,c.body.pitch,p.oil,p.torque,p.power,c.tread,
    ...c.wheels.flatMap(w=>[w.load,w.pressure,w.camber,w.fx,w.fy,w.disc,w.surface,w.slip]));
  }
 }
 assert(series.every(Number.isFinite));return series;
}
let changed=0;
for(const [k,,,min,max] of Engineering.ranges){
 const lo=sample(k,min),hi=sample(k,max);
 const delta=Math.max(...lo.map((n,i)=>Math.abs(n-hi[i])));
 assert(delta>1e-6,'no effect from '+k);changed++;
}
assert.equal(changed,19);
let wet=yas('time',{sky:'wet',tire:4}),w=wet.me.wheels[0];
const ix=wet.cells.findIndex(q=>q.line>.8);
for(let j=0;j<120;j++){TrackSurface.read(wet,wet.me,w,dt)}
assert(w.water>0);assert(wet.cells.some(q=>q.water<1.65/q.drain-.05));
assert(wet.cells.some(q=>q.rubber>.11*q.line));
const s=yas("race",{tune:{strategy:2}}),c=s.me;
c.v=22;c.throttle=1;c.ers=29;
PowerUnit.update(s,c,dt,true);assert(!c.boost);
c.v=78;
for(let i=0;i<5200;i++){
 if(i>3400){c.brake=1;c.throttle=0}
 PowerUnit.update(s,c,dt,true);
 const p=c.powertrain;
 assert(p.flow*3600<=Math.min(100,.009*p.rpm+5.5)+1e-8);
 assert(p.mguk<=120000.00001&&p.regen<=120000.00001&&p.turbo<=125000);
 assert(c.ers>=0&&c.ers<=100&&c.harvested<=2&&c.dispensed<=4);
}
assert(c.dispensed>.1&&c.harvested>.1);
const r=yas('race');r.cars=r.cars.slice(0,2);
const [lead,back]=r.cars;
lead.prevD=lead.d=400;lead.v=10;back.prevD=393;back.d=406;back.v=61;
lead.prevX=lead.x=back.prevX=back.x=0;
CollisionSystem.contact(r);assert.equal(r.collisions,1);assert(back.d<lead.d);
assert(r.debris.length>0);CollisionSystem.debris(r,dt);
console.log('PASS 19 tuning controls, pre-4.0 schema, rewind isolation, 60/120 Hz determinism, damp surface, ERS and swept impact',JSON.stringify(R.capture(b)).length,'checkpoint chars');
