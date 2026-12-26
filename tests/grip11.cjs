'use strict';
// Node only. Rerun with node tests/grip11.cjs [v6/src v8/src] to rebuild original references.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const dir=path.join(__dirname,'results'),base=path.join(__dirname,'..');
fs.mkdirSync(dir,{recursive:true});
function benchmark(root,name){
 const output=path.join(dir,name+'.json');
 if(root)execFileSync(process.execPath,[path.join(__dirname,'benchmark.cjs'),path.resolve(root),output]);
 return JSON.parse(fs.readFileSync(output,'utf8'))
}
const pre=benchmark(process.argv[2],'grip6'),last=benchmark(process.argv[3],'grip8'),now=benchmark(base,'bench11');
assert.deepEqual([pre.version,last.version,now.version],['6.0','8.0','11.0']);
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);
const v9=benchmark(null,'bench10');
for(const k of ['peaks','steering','brake','wetBrake','straight'])assert.deepEqual(now[k],v9[k],k+' drifted since 10.0');
console.log('PASS 10.0 peak tyre forces, steering, braking, acceleration parity');
const D=DriverInput,dt=1/120,r=x=>+x.toFixed(5),delta=(a,b)=>r((a/b-1)*100),data={};
data.force=[60,160,290,160,110].map((kmh,i)=>{
 const [x,y]=now.peaks[i],[x6,y6]=pre.peaks[i],[x8,y8]=last.peaks[i];
 const row={kmh,waterMM:i===3?1.5:0,exit:i===4,xN:x,yN:y,xVs6:delta(x,x6),yVs6:delta(y,y6),xVs8:delta(x,x8),yVs8:delta(y,y8)};
 if(i<3){
  assert(row.xVs6>=8&&row.xVs6<=12&&row.yVs6>=12&&row.yVs6<=18);
  const steer=now.steering[kmh],limits=[[120,200],[180,280],[250,400]][i];
  assert(steer.full>=limits[0]&&steer.full<=limits[1]&&steer.return>=120&&steer.return<=250)
 }
 if(row.exit)assert(row.xVs6>=12&&row.xVs6<=15);
 return row
});
data.steering=now.steering;data.braking=[pre,last,now].map(b=>[b.version,b.brake.m,b.wetBrake.m]);
assert(now.tracks.every(x=>x.done&&!x.offS&&!x.damage));
function rig(speed=42,mode='time'){
 const g=Career.begin({seed:7214,team:2,laps:3,ai:2});g.round=21;Career.weekend(g,'dry');
 const opts={...Career.options(g,mode),tire:1,sky:'dry'};D.apply(opts,D.profile(1));
 const s=Racing.create(opts),c=s.me;s.lights=0;
 const p={...s.t.at(0),bend:0,bank:0,slope:0,dx:1,dz:0,texture:0,kerb:false,half:90,wall:120,line:0,limit:99,safe:99,cap:99,zone:-1};
 s.t={...s.t,at:()=>p,length:50000};s.windX=s.windZ=0;c.v=speed;c.x=c.d=0;VehicleDynamics.init(s,c);
 c.body.totalLoad=8800;c.wearRate=0;
 return {s,c,p}
}
{
 let n=0,peak=0;
 const {c,s}=rig();
 for(let tire=0;tire<5;tire++){
  c.tire=tire;TirePhysics.mount(c);
  for(let load of [0,100,2200,6900,12000])for(let water of [0,.12,1.5,2.55])for(let v of [6,23,54,88])for(let fx of [-2,-.9,-.6,0,.65,1.4])for(let fy of [-2,0,.4,1.1,1.6]){
   const w={...c.wheels[2],load,water,camber:-2,trackTemp:35,demand:fx*load*2};
   c.body.totalLoad=4*load;c.v=v;
   for(let step=0;step<10;step++)TirePhysics.forces(s,c,w,1/240,fy*load*8,false);
   assert(Number.isFinite(w.fx+w.fy+w.usage+w.omega+w.pressure+w.trail+w.align));
   assert(w.usage<=1+1e-9&&Math.abs(w.fx)<=Math.abs(w.demand)+1e-9);
   if(!load)assert.equal(Math.abs(w.fx)+Math.abs(w.fy)+Math.abs(w.align)+w.wear,0);
   n++;peak=Math.max(peak,w.usage)
  }
 }
 data.contact={cases:n,peakNorm:r(peak)}
}
{
 const {s,c}=rig(72),down=[];
 for(let i=0;i<5;i++){
  const steps=[1,1,85,1,120][i],wake=i===1||i===2?.92:0;
  for(let j=0;j<steps;j++)Aerodynamics.update(s,c,wake,dt);
  down.push([r(c.wake),r(c.load),r(c.drag)])
 }
 assert(down[0][1]>down[1][1]&&down[1][1]>down[2][1]&&down[2][1]<down[3][1]&&down[3][1]<down[4][1]);
 const temps=[0,.92].map(wake=>{
  const {s,c}=rig(72);c.wake=wake;c.powertrain.power=460000;
  const w=c.wheels[0];w.disc=710;w.trackTemp=38;
  for(let i=0;i<720;i++){ThermalSimulation.unit(s,c,dt);ThermalSimulation.wheel(s,c,w,dt,99)}
  return [r(c.powertrain.coolant),r(w.disc)]
 });
 assert(temps[1][0]>temps[0][0]&&temps[1][1]>temps[0][1]);
 data.wake={loadDrag:down,cleanVsWakeCooling:temps}
}
{
 const vehicle=[-1,0,1].map(sign=>{
  const {s,c,p}=rig(63);
  s.t.at=d=>({...p,slope:sign*d*.00055});
  for(let step=0;step<80;step++)VehicleDynamics.tick(s,c,dt,p,0,false,0,true,false);
  return [r(c.body.normalG),r(c.body.totalLoad)]
 });
 for(let i=0;i<2;i++)assert(vehicle[0][i]<vehicle[1][i]&&vehicle[1][i]<vehicle[2][i]);
 data.crestFlatCompression=vehicle
}
{
 const {s,c}=rig(50,'race'),v=s.cars.find(a=>a!==c);s.cars=[c,v];
 Object.assign(c,{prevD:0,d:.42,x:1.01,prevX:1.04,lateral:-2.1,fuel:4});
 Object.assign(v,{prevD:0,d:.39,x:-1.01,prevX:-1.04,v:47,lateral:1.1,fuel:102});
 const m=VehicleDynamics.inertia(c),n=VehicleDynamics.inertia(v);
 const momentum=()=>[m*c.v+n*v.v,m*c.lateral+n*v.lateral,.5*(m*(c.v**2+c.lateral**2)+n*(v.v**2+v.lateral**2))];
 const before=momentum();CollisionSystem.contact(s);const after=momentum();
 for(let i=0;i<2;i++)assert(Math.abs(before[i]-after[i])<1e-7);
 assert(after[2]<before[2]);assert(c.lateral>v.lateral);
 data.sideImpact={before:before.map(r),after:after.map(r)}
}
{
 const wheel=[.86,1,1.16].map(load=>{
  const {c}=rig(54);c.wheels[2].omega*=load;c.wheels[3].omega*=load;
  Transmission.update(c,dt);return r(c.powertrain.rpm)
 });
 assert(wheel[0]<wheel[1]&&wheel[1]<wheel[2]);data.rpm=wheel
}
{
 const pad={id:'synthetic',axes:[.36,.4,-.6],buttons:Array.from({length:8},()=>({pressed:false,value:0}))};
 const p={...D.defaults,mode:1,reverse:1,gas:-2,gasRest:1,gasFull:-1,brake:-3,brakeRest:-1,brakeFull:1,range:540};
 const keys={};D.poll(keys,pad,p);
 assert.equal(keys.axis,-.36);assert.equal(keys.trigger,.3);assert.equal(keys.triggerBrake,.2);assert(keys.wheel&&keys.range===540);
 const {s,c}=rig(32);for(let i=0;i<20;i++)Racing.step(s,dt,keys);
 assert(c.roadAngle<-.1&&c.brake>0);
 const mapped={keys:{KeyW:'KeyD',KeyD:'KeyW'}};
 assert.equal(D.remap(mapped,'KeyD'),'KeyW');assert.equal(D.remap(mapped,'KeyW'),'KeyD');assert.equal(D.remap(mapped,'ArrowUp'),'ArrowUp');
 let pulses=0;
 assert(!D.haptic(pad));
 pad.vibrationActuator={effects:['dual-rumble'],playEffect(name,opt){assert.equal(name,'dual-rumble');assert(opt.strongMagnitude>0&&opt.strongMagnitude<=1);pulses++}};
 c.wheels[1].ground=1;D.feedback(pad,c,65);c.wheels[1].ground=0;c.wheels[2].slip=.45;D.feedback(pad,c,65);c.flash=.21;D.feedback(pad,c,65);D.feedback(pad,c,0);
 assert.equal(pulses,3);
 D.poll(keys,null,p);assert.equal(keys.axis+keys.trigger+keys.triggerBrake,0);
 data.syntheticWheel={rpm:c.powertrain.rpm,roadAngle:r(c.roadAngle),brake:r(c.brake),pulses}
}
console.log('PASS grip, input timings, ellipse, unloaded wheels, wake, crest, transmission, impulse, synthetic controller and haptics');
console.log(JSON.stringify(data));fs.writeFileSync(path.join(dir,'grip11.json'),JSON.stringify(data,null,2));

