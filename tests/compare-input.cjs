'use strict';
// No key input except throttle. Run in isolated processes per version.
const root=require('path').resolve(process.argv[2]||'.'),assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','model'])require(root+'/'+f);
const R=Racing,C=Career,D=globalThis.DriverInput,r=n=>+n.toFixed(5);
function run(){
 const g=C.begin({seed:731,team:2,laps:3,ai:2}),o=C.options(g,'time');o.assist=1;if(D)D.apply(o,D.profile(1));
 const s=R.create(o),c=s.me;s.lights=0;
 const p={...s.t.at(0),bend:.01,bank:0,slope:0,dx:1,dz:0,texture:0,kerb:false,half:70,wall:110,line:3,limit:25,safe:25,cap:25,zone:-1};
 s.t={...s.t,at:()=>p,length:50000};s.windX=s.windZ=0;c.v=45;c.x=c.d=0;VehicleDynamics.init(s,c);
 let brake=0,angle=0;
 for(let k=0;k<120;k++){R.step(s,1/120,{gas:true});brake=Math.max(brake,c.brake);angle=Math.max(angle,Math.abs(c.roadAngle??0))}
 return {brake:r(brake),angle:Number.isFinite(c.roadAngle)?r(angle*180/Math.PI):null,x:r(c.x),kmh:r(c.v*3.6)}
}
const data={run:run(),models:[0,1,2].map(i=>Model.formula(2,1,i!==0,0,false,i).data.length/36)};
if(D?.names[0]==='EASY'){
 data.damage=[1.3,39,62].map(normal=>{
  const g=C.begin({seed:8,team:2,ai:2}),s=R.create(C.options(g,'race')),c=s.me;
  s.lights=0;R.step(s,1/120,{auto:true,pace:1});c.v=67;
  DamageSystem.hit(s,c,1,1,normal,1.48,'barrier',.86);const w=c.wheels[1];
  const before=w.pressure;for(let k=0;k<240;k++)ThermalSimulation.wheel(s,c,w,1/240,99);
  return {normal,arm:r(w.arm),tether:!!w.tether,puncture:w.puncture,before:r(before),after:r(w.pressure),damage:r(c.damage),parts:s.debris.length}
 });
 const w=data.damage.at(-1);
 assert(w.puncture&&w.after<w.before&&!data.damage[0].damage);
}
console.log(JSON.stringify(data));
