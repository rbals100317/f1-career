'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);
const R=Racing, D=DriverInput, dt=1/120,fmt=n=>+n.toFixed(5);
function make(track=21,mode='time',preset=1,opts={}){
 const g=Career.begin({seed:7214,team:2,laps:3,ai:2});g.round=track;Career.weekend(g,'dry');
 const o={...Career.options(g,mode),tire:1,record:true,...opts};D.apply(o,typeof preset==='number'?D.profile(preset):preset);
 const s=R.create(o);if(mode==='time')s.lights=0;return s
}
function strip(v=20,preset=1,water=0,tire=1){
 const s=make(21,'time',preset,{tire,sky:water?'wet':'dry'}),c=s.me;
 const p={...s.t.at(0),d:400,bend:0,bank:0,slope:0,dx:1,dz:0,texture:0,kerb:false,half:100,wall:115,line:0,limit:99,safe:99,cap:99,zone:-1};
 s.t={...s.t,at:()=>p,length:50000};s.windX=s.windZ=0;c.v=v;c.x=c.d=0;VehicleDynamics.init(s,c);
 for(const a of s.cells)Object.assign(a,{rubber:0,marbles:0,water});
 return {s,c,p}
}
const result={};
function loss(v,water,preset,braking=false){
 const {s,c}=strip(v,preset,water);let high=0,low=0,rate=0,spin=false,yaw=0,loss=0,first=0;
 for(let i=0;i<480;i++){
  const gas=i<155&&!braking,brake=i<155&&braking;R.step(s,dt,{right:i<155,gas,brake});
  if(!spin&&c.body.spinRate){spin=true;first=i}
  high=Math.max(high,...c.wheels.map(w=>w.slip));low=Math.min(low,...c.wheels.map(w=>w.slip));
  yaw=Math.max(yaw,Math.abs(c.body.yaw));loss=Math.max(loss,c.body.loss);rate=Math.max(rate,Math.abs(c.body.spinRate||0));
 }
 return {v,water,braking,high:fmt(high),low:fmt(low),yaw:fmt(yaw),loss:fmt(loss),spin,first,rate,finalSpin:fmt(c.body.spinRate||0)}
}

// Closed-loop virtual gamepad with all 14 aids off. The controller sees track samples and speed.
// It drives the public input path, never writes a position, grip, heading or target speed into the car.
function rawLap(track){
 const s=make(track,'time',3),c=s.me;
 let key={},off=0,peak=0,gears=0,lo=500,top=0,maxLock=0,spins=0;
 for(let j=0;j<39000&&!s.done;j++){
  if(!(j%3)){
   const a=s.t.at(c.d+.074*c.v),h=s.t.at(c.d+Math.max(3,.21*c.v)),v=c.v;
   const target=Math.min(a.safe,h.safe)*.875;
   const bend=a.bend/(1+6*Math.abs(a.bend));
   const correction=Grid.clamp((a.line*.43-c.x)*3.1-c.lateral*3.64-c.body.yaw*v*.61,-10,10);
   const angle=Math.atan(c.design.wb*(bend+correction/Math.max(110,v*v)));
   const lim=Grid.clamp(.038+.5/(1+(v/20)**2),.053,.515);
   const axis=Math.sign(angle)*(.06+.92*Math.min(1,Math.abs(angle)/lim)**(1/1.03));
   const ratio=c.powertrain.gear,rpm=c.powertrain.rpm;
   const shift=ratio&&rpm>12180&&ratio<8?1:ratio>1&&rpm<8240?-1:0;
   if(shift&&!c.powertrain.shift)gears++;
   key={axis,trigger:Grid.clamp((target-v)*.4+.38,0,1),triggerBrake:Grid.clamp((v-target)*.31,0,.32+.60*Math.min(1,v*v/5400)),shift}
  }
  R.step(s,dt,key);key.shift=0;
  if(c.off>.001)off++;
  peak=Math.max(peak,Math.abs(c.body.ay)/9.81);
  maxLock=Math.max(maxLock,Math.abs(c.roadAngle)*180/Math.PI);
  lo=Math.min(lo,c.v*3.6);top=Math.max(top,c.v*3.6);if(c.body.spinRate)spins++;
 }
 return {code:s.t.code,complete:!!c.finish,seconds:fmt(c.last||0),off:fmt(off/120),gearRequests:gears,kmh:[fmt(lo),fmt(top)],G:fmt(peak),angle:fmt(maxLock),damage:c.damage,spins}
}
result.raw=[5,13,15,11,9,21].map(rawLap);
console.log('manual gear, no assists:',JSON.stringify(result.raw));

assert(result.raw.every(a=>a.complete&&a.off===0&&a.gearRequests));
// Group exactly the same physics tick inputs inside 4 simulated presentation rates.
result.frames=[];
for(const rate of [30,60,120,144]){
 const {s,c}=strip(45);let acc=0,ticks=0,max=0;
 for(let i=0;i<rate*6;i++){
  acc+=1/rate;
  while(acc+1e-10>=dt){
   const t=ticks++;
   R.step(s,dt,{gas:t<250||t>435,brake:t>257&&t<404,right:t>=41&&t<59||t>=335&&t<350,left:t>=59&&t<108});
   max=Math.max(max,Math.abs(c.x));acc-=dt
  }
 }
 const state=[c.d,c.x,c.v,c.lateral,c.body.yaw,c.body.pitch,c.ers,c.fuel,c.powertrain.gear,max];
 assert.equal(ticks,720);assert(state.every(Number.isFinite));
 if(result.frames.length)assert.deepEqual(state,result.frames[0].state);
 result.frames.push({rate,ticks,state})
}
const spin=loss(12,1.78,3),spinTC=loss(12,1.78,D.profile(4,{...D.profile(3),tc:true})),locked=loss(19,0,3,true),abs=loss(19,0,D.profile(4,{...D.profile(3),abs:true}),true);
result.slip={spin,spinTC,locked,abs};
assert(spin.spin&&!spin.finalSpin&&spin.high>spinTC.high&&!spinTC.spin);
assert(locked.low<=-.98&&abs.low>-.25);
{
 const {s,c}=strip(12,3,1.78);let yaw=0,spun=false;
 for(let i=0;i<410;i++){
  R.step(s,dt,{right:i<84,gas:i<80,left:i>=84&&i<102});
  yaw=Math.max(yaw,Math.abs(c.body.yaw));if(c.body.spinRate)spun=true
 }
 result.counter={peakYaw:fmt(yaw),endYaw:fmt(c.body.yaw),spun};assert(!spun&&Math.abs(c.body.yaw)<.1)
}
{
 const {s,c}=strip(40,3),keys={},pad={axes:[.04],buttons:Array.from({length:8},()=>({value:0,pressed:false}))};pad.buttons[7].value=.46;
 for(let i=0;i<58;i++){D.poll(keys,pad);R.step(s,dt,keys)}
 assert.equal(c.steer,0);assert(Math.abs(c.throttle-.46)<.001);
 const gas=c.throttle,initial=c.powertrain.gear;pad.axes[0]=.52;pad.buttons[0].pressed=true;
 for(let i=0;i<48;i++){D.poll(keys,pad);R.step(s,dt,keys);keys.shift=0}
 assert.equal(c.powertrain.gear,initial+1);const turned=c.steer;
 pad.axes[0]=-.52;pad.buttons[7].value=0;pad.buttons[6].value=.3;pad.buttons[4].pressed=true;
 D.poll(keys,pad);R.step(s,dt,keys);const rev=c.steer;
 let cross=0;
 for(let i=0;i<40;i++){R.step(s,dt,keys);if(c.steer<0&&!cross)cross=i+2}
 // v9: preserve rack travel on a direction change instead of snapping through centre.
 assert(turned>rev&&rev>0&&cross>=2&&cross<=12&&c.steer<-.45&&c.brake===.3&&c.powertrain.clutch===0);
 result.pad={gas,turned:fmt(turned),firstReverse:fmt(rev),crossMs:fmt(cross*dt*1000),pressure:c.brake,gears:[initial,c.powertrain.gear],clutch:c.powertrain.clutch};
}
{
 const {s,c,p}=strip(35);p.half=6;p.wall=16;
 const w=c.wheels[0];result.roads={};
 for(let [x,k,water,kerb=false,venue='GBR',scene='park'] of [[2,0,0],[6.53,1,0,true],[7.8,2,0,true,'HUN'],[8,3,0],[8,4,0,false,'BHR'],[6.1,5,0],[7.32,6,0],[8,7,0,true],[.01,8,0],[5,9,0],[.01,10,.8],[.01,11,2.6]]){
  s.t.code=venue;s.t.scene=scene;p.kerb=kerb;c.x=x-w.x;
  for(const a of s.cells)Object.assign(a,{water,rubber:k===8?.9:0,marbles:k===9?.12:0});
  TrackSurface.read(s,c,w,dt);assert.equal(w.surfaceId,k,'surface '+k);
  w.load=c.body.totalLoad/4||2200;w.demand=0;c.body.totalLoad=w.load*4;c.wearRate=0;
  TirePhysics.forces(s,c,w,dt,0,false);
  result.roads[TrackSurface.names[k]]={grip:fmt(w.grip),maxY:fmt(w.maxY),water:w.water,height:fmt(w.road)};
  if(k>=1&&k<=7)assert(Math.abs(w.maxY-w.mu*w.load)<1e-5)
 }
 assert(result.roads.line.maxY>result.roads.offline.maxY&&result.roads.damp.maxY>result.roads.puddle.maxY)
}
{
 const {s,c,p}=strip(31,1);p.half=6;p.wall=22;p.kerb=true;c.x=5.78;
 let ground=new Set(),maxEdge=0,returned=0,travel=0;
 for(let j=0;j<600;j++){
  
  const target=1.44*c.x+1.85*c.lateral;
  R.step(s,dt,{gas:j>134,right:j<35||j>=51&&target<-.7,left:j>=51&&target>.7});
  for(let w of c.wheels){ground.add(w.ground);travel=Math.max(travel,Math.abs(w.travel))}
  maxEdge=Math.max(maxEdge,c.off);
  if(maxEdge>0&&!returned&&Math.abs(c.x)<4.9)returned=j
 }
 result.returnToRoad={material:[...ground],maxEdge:fmt(maxEdge),returnSec:fmt(returned*dt),endX:fmt(c.x),maxTravel:fmt(travel),damage:c.damage};
 console.log(result.returnToRoad);assert(ground.has(1)&&maxEdge>0&&returned&&Math.abs(c.x)<1.2)
}
function compound(tire,water){
 const {s,c}=strip(62,1,water,tire),w=c.wheels[0];
 Object.assign(w,{load:2200,camber:-2.8,grip:1,water,trackTemp:35});
 c.body.totalLoad=8800;c.wearRate=Grid.tires[tire][4]*.015/5500*(tire>=3&&water<.3?2.6:1);
 TirePhysics.forces(s,c,w,dt,0,false);let cap=w.maxY,temp=w.surface;
 for(let i=0;i<1800;i++)TirePhysics.forces(s,c,w,dt,8800,false);
 return {capacity:Math.round(cap),warm:fmt(temp),after:fmt(w.surface),wear:fmt(w.wear*100)}
}
result.compounds=[0,1,2,3,4].map(k=>[0,.93,2.35].map(w=>compound(k,w)));
let best=[0,1,2].map(j=>result.compounds.map(t=>t[j].capacity)).map(g=>g.indexOf(Math.max(...g)));
assert.deepEqual(best,[0,3,4]);assert(result.compounds[0][0].wear>result.compounds[2][0].wear);
{
 const {s,c}=strip(73);c.throttle=1;c.health.cooling=.1;c.fuel=51;
 const readings=[];for(let j=0;j<120*125;j++){
  PowerUnit.update(s,c,dt,false);ThermalSimulation.unit(s,c,dt);
  if(j===120*4||j===120*125-1)readings.push([fmt(c.powertrain.coolant),fmt(c.powertrain.oil),Math.round(c.powertrain.power)])
 }
 result.hot=readings;assert(readings[1][0]>115&&readings[1][2]<readings[0][2]);
}
{
 const s=make(13,'race',1),c=s.me;
 let close=0,peak=0,density=0;
 for(let j=0;j<26*120;j++){
  R.step(s,dt,{auto:true,pace:1});
  if(s.lights>0)continue;
  let active=s.cars.filter(a=>a.v>1).length;peak=Math.max(peak,active);
  let nearby=0;
  for(let a of s.cars){
   if(Math.abs(s.t.at(a.d).bend)<.007||a.d<100)continue;
   if(s.cars.some(b=>b!==a&&Math.abs(a.d-b.d)<12&&Math.abs(a.x-b.x)<5))nearby++;
  }
  if(nearby>=2)close++;density=Math.max(density,nearby)
 }
 const frame=s.book.ring.at(-1).cars.find(a=>a.id==='me');
 assert(frame.pose.length===9&&frame.corners.length===4&&frame.corners.flat().every(Number.isFinite));
 result.start={cars:s.cars.length,peakMoving:peak,distance:fmt(c.d),time:fmt(s.time),peakGroup:density,battleTime:fmt(close*dt),contacts:s.collisions,live:s.cars.filter(a=>!a.out).length,poses:frame.corners.length};
 assert(peak===20&&close>0)
}
const uniq=new Set();result.teams=[];
for(let i=0;i<10;i++){
 const g=Career.begin({team:i,laps:3,seed:7214,ai:2});g.round=21;Career.weekend(g,'dry');const s=R.create({...Career.options(g,'time'),tire:1}),c=s.me;
 s.lights=0;
 for(let j=0;j<300;j++)R.step(s,dt,{auto:true,pace:1});
 const data={name:c.design.name,grip:fmt(c.grip),engine:fmt(c.engine),distance:fmt(c.d),wb:c.design.wb,load:fmt(c.load),update:c.design.update};
 result.teams.push(data);uniq.add(data.distance)
}
assert(uniq.size===10);
console.log('PASS handling, aids, spin, weather, surface, cooling, 20-car start, replay pose, team differences');
fs.writeFileSync(__dirname+'/results/handling.json',JSON.stringify(result,null,2));

