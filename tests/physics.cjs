// Real engine, deterministic Red Bull / Yas Marina. A flat virtual strip isolates forces.
"use strict";
const assert=require("node:assert/strict");
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);const R=Racing,C=Career;const yas=(mode='time',o={})=>{let g=C.begin({seed:998,team:2,ai:2});g.round=21;C.weekend(g,'dry');let opts={...C.options(g,mode),...o};const s=R.create(opts);s.lights=0;return s};
const h=1/120,table={},rnd=n=>Math.round(n*1000)/1000;
function rig(speed=0,o={}){
 const s=yas('time',{tire:1,...o}),c=s.me;c.v=speed;c.d=0;c.x=0;c.lateral=0;
 const p={...s.t.at(0),bend:0,bank:0,dx:1,dz:0,slope:0,texture:0,kerb:false,half:7,line:0};
 s.t={...s.t,at:()=>p};s.windX=s.windZ=0;
 VehicleDynamics.init(s,c);
 return {s,c,p,tick(gas=0,brake=0){
  c.throttle=gas;c.brake=brake;
  VehicleDynamics.tick(s,c,h,p,0,false,0,true,false);c.d+=c.v*h;s.time+=h;
  assert([c.v,c.body.ax,c.body.ay,c.body.pitch,c.body.roll,c.x].every(Number.isFinite));
 }};
}
function launch(fuel,rw=22){
 const {s,c,tick}=rig(0,{tune:{fuel,rw}});
 let t100,t200;
 for(let j=0;j<120*42;j++){
  tick(1);if(!t100&&c.v>=100/3.6)t100=s.time;if(!t200&&c.v>=200/3.6)t200=s.time;
  assert(c.powertrain.flow<=100/3600+1e-8);
 }
 return [t100,t200,c.v*3.6,c.fuel].map(rnd);
}
table.accel=launch(5);table.fullFuel=launch(105);table.highWing=launch(5,34);
assert(table.accel[0]<table.fullFuel[0]);assert(table.accel[2]>table.highWing[2]);
function stop(sky,tire){
 const {s,c,tick}=rig(300/3.6,{sky,tire});let hydro=0,disc=0,lock=0;
 for(let j=0;j<1200&&c.v>100/3.6;j++){
  tick(0,1);const w=c.wheels[0];hydro=Math.max(hydro,w.hydro);disc=Math.max(disc,w.disc);lock=Math.min(lock,w.slip);
 }
 assert(c.v<=100/3.6);
 return [c.d,s.time,hydro,disc,lock].map(rnd);
}
table.dry=stop('dry',1);table.wet=stop('wet',1);table.wetTyre=stop('wet',4);
assert(table.wet[0]>table.dry[0]&&table.wet[2]>0&&table.wetTyre[0]<table.wet[0]);
for(const [speed,r]of [[24,50],[68,180]]){
 const {p,c,tick}=rig(speed);p.bend=1/r;
 for(let n=0;n<60;n++)tick(.4);
 table['corner'+r]=[c.body.ay/9.81,c.body.roll*57.296,c.wheels[0].angle,c.wheels[0].load,c.wheels[1].load].map(rnd);
 assert(c.body.ay>4&&c.wheels[0].load>c.wheels[1].load);
}
{
 const {c,p,tick}=rig(92,{tune:{spring:150,front:55,rear:65,bump:1500}});p.kerb=true;c.x=-6.9;
 // Right/left offset shared by front and rear. Only FL overlaps a finite kerb segment.
 const single=rig(65);single.c.x=-6.9;single.s.t.at=d=>d>1&&d<5?p:single.p;
 single.tick();assert(single.c.wheels.filter(w=>w.road>.03).length===1);
 table.oneKerb=single.c.wheels.map(w=>rnd(w.load));
 let bottom=0,max=0;
 c.body.h=.029;c.body.dh=1.8;
 for(let i=0;i<25;i++){tick(.9);bottom=Math.max(bottom,c.body.bottom);max=Math.max(max,c.wheels[0].travel)}
 table.bottom=[rnd(bottom),rnd(max*1e3)];assert(bottom>0&&max>.03);
}
{
 const {s,c,tick}=rig(75);tick(1);let values=[];
 for(const flag of [false,true]){
  c.drs=flag;Aerodynamics.update(s,c,0,0);values.push([rnd(c.drag),rnd(c.load),rnd(c.body.balance)]);
 }
 table.drs=values;assert(values[0][0]>values[1][0]&&values[0][1]>values[1][1]);
 c.drs=false;DamageSystem.hit(s,c,-1,1,23);
 for(let j=0;j<15;j++)tick(.9);
 table.wing=[c.health.wingL,c.health.wingR,c.aero[0].load,c.aero[1].load,c.body.yaw,c.body.roll,s.debris.length].map(rnd);
 assert(c.aero[0].load===0&&c.aero[1].load>0&&Math.abs(c.body.yaw)>1e-5&&s.debris.length>0);
}
function lap(temperature,wear){
 const s=yas(),c=s.me;
 for(const w of c.wheels){w.core=w.inner=w.middle=w.outer=w.surface=temperature;w.wear=wear}
 c.tread=1-wear;
 for(let j=0;j<24000&&!s.done;j++)R.step(s,h,{auto:true,pace:1});
 assert(c.finish&&!c.out);return [c.last,c.tread,c.wheels[0].core,...c.sectorTimes].map(rnd);
}
table.hot=lap(102,0);table.cold=lap(25,0);table.worn=lap(102,.7);
assert(table.hot[0]<table.worn[0]&&table.hot[0]!==table.cold[0]);
{
 const s=yas('race');s.cars=s.cars.slice(0,4);
 s.cars.forEach((c,i)=>{c.d=c.prevD=100-4.81*i;c.x=c.prevX=0;c.v=14+20*i});
 CollisionSystem.contact(s);table.chain=[s.collisions,...s.cars.map(c=>rnd(c.damage))];
 assert(s.cars.filter(c=>c.damage>0).length>=3);
}
console.log(JSON.stringify(table,null,1));
