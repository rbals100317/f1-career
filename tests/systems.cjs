'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','telemetry'])require('../'+f);
const R=Racing,C=Career,D=DamageSystem,O=Operations,F=Officials;
const results=[];
const pass=(test,metrics)=>{results.push({test,metrics});console.log('PASS',test,JSON.stringify(metrics))};
const round=n=>Math.round(n*1000)/1000;
function session(count=1,laps=8){
 const g=C.begin({seed:63,team:2,laps}),o=C.options(g,'race'),roster=o.grid.filter(c=>c.id!=='me');
 const s=R.create({...o,grid:[o.grid.find(c=>c.id==='me'),...roster.slice(0,count-1)],sky:'dry',autoPit:false});
 s.lights=0;s.windX=s.windZ=0;
 const c=s.me;c.v=69.44;c.d=78;c.x=0;
 return {s,c,g};
}
function burn(s,time,hz=120){for(let n=0;n<time*hz&&!s.done;n++)R.step(s,1/hz,{auto:true,pace:1})}
{
 const {s,c}=session();Aerodynamics.update(s,c,0,0);const load=c.load;
 D.hit(s,c,-1,1,23);Aerodynamics.update(s,c,0,0);
 const left=MFD.map(c).list.find(u=>u.id==='wingL');assert(c.load<load&&left.v===0&&c.health.wingR>.8&&left.mark==='×');
 pass('01 wing, load, status diagram',{beforeN:round(load),afterN:round(c.load),left:left.v,right:round(c.health.wingR)});
 const arm=c.wheels[0].arm;c.health.cooling=.52;c.health.gearbox=.81;
 c.pitTire=2;c.pit=1;c.d=s.t.length-31;c.pitEnd=s.t.length+150;c.penalty=5;c.v=18;
 const here=s.t.at(c.d);for(let i=0;i<50;i++)PitLane.tick(s,c,.1,here);
 assert(c.health.wingL===0&&c.stops===0);for(let i=0;i<130&&c.pit===2;i++)PitLane.tick(s,c,.1,here);
 assert(c.served===5&&c.stops===1&&c.tire===2&&c.health.wingL===1);
 assert.equal(MFD.map(c).list.find(u=>u.id==='wingL').v,1);assert.equal(c.wheels[0].arm,arm);assert.equal(c.health.cooling,.52);assert.equal(c.health.gearbox,.81);
 pass('02 hold before service, selective pit repair',{served:c.served,work:round(c.job.time),wing:c.health.wingL,arm:round(c.wheels[0].arm),cooling:c.health.cooling});
}
{
 const {s,c}=session();c.wheels[0].arm=.45;burn(s,4);
 const [l,r]=c.wheels;assert(l.wear>r.wear&&l.edgeIn-l.edgeOut>.1*l.wear);
 pass('03 alignment and shoulder wear',{toe:round(l.toe),insidePercent:round(100*l.edgeIn),outsidePercent:round(100*l.edgeOut),otherPercent:round(100*r.wear)});
}
{
 const a=session(),b=session();D.hit(b.s,b.c,1,0,21,1.52);
 for(const {s,c} of [a,b]){c.powertrain.power=480000;for(let i=0;i<1800;i++)ThermalSimulation.unit(s,c,1/120)}
 assert(b.c.health.radR<b.c.health.radL&&b.c.powertrain.coolant>a.c.powertrain.coolant&&b.c.health.cooling<1);
 pass('04 punctured sidepod and thermal response',{cooling:round(b.c.health.cooling),baselineC:round(a.c.powertrain.coolant),damagedC:round(b.c.powertrain.coolant)});
}
{
 const a=session(),b=session();b.c.wheels[0].puncture=true;
 for(const t of [a,b])burn(t.s,2);
 const w=b.c.wheels[0];assert.equal(w.pressure,0);assert(w.mu<a.c.wheels[0].mu&&b.c.fx.spark>0);assert(MFD.draw(b.s,2).includes('PUN'));
 pass('05 pressure loss, grip and rim contact',{psi:w.pressure,mu:round(w.mu),normalMu:round(a.c.wheels[0].mu),spark:b.c.fx.spark});
}
{
 const {s,c}=session();burn(s,9);const a=F.fuel(s,c);c.fuel=2;const b=F.fuel(s,c);
 assert(a.range>b.range&&b.margin<0&&MFD.draw(s,1).includes('연료 절약 필요'));
 pass('06 live fuel and sample reserve',{rangeBefore:round(a.range),rangeAfter:round(b.range),marginKg:round(b.margin)});
}
{
 const {s,c}=session(2);D.hit(s,c,-1,1,23);
 const a=s.debris.find(a=>a.major),v=s.cars[1];assert(a&&a.mass>0&&s.flag!=='green');
 v.v=85;v.d=a.d;v.prevD=v.d-1;v.x=a.x+.64;a.v=0;a.y=.06;a.vy=0;
 CollisionSystem.debris(s,.01);assert(v.health.floor<1);
 F.incident(s,c,1.99);assert.equal(s.flag,'sc');
 for(let i=0;i<90;i++)CollisionSystem.debris(s,.1);assert(!s.debris.some(a=>a.major));
 pass('07 debris contact, flag and collection',{flag:s.flag,otherFloor:round(v.health.floor),massKg:round(a.mass),left:s.debris.length});
}
{
 const a=session(),b=session();F.incident(b.s,b.c,2);assert.equal(b.s.flag,'sc');
 for(const t of [a,b])burn(t.s,16);
 const green=a.c.startFuel-a.c.fuel,neutral=b.c.startFuel-b.c.fuel;
 assert(neutral<green&&b.c.v<a.c.v);
 pass('08 safety car fuel use over 16 seconds',{greenKg:round(green),scKg:round(neutral),greenV:round(a.c.v),scV:round(b.c.v)});
}
{
 const g=C.begin({seed:20,team:2,laps:5});
 assert.equal(O.limits(g)[0],3);g.round=3;C.weekend(g);assert.equal(O.limits(g)[0],4);
 const p=O.pool(g).ICE;
 for(let i=3;i<=6;i++){g.round=i;C.weekend(g);assert(O.swap(g,'me','ICE',true))}
 assert.equal(p.stock.length,5);const pos=m=>C.options(g,m).grid.findIndex(x=>x.id==='me')+1;
 assert.equal(O.pool(g).pending,10);assert.equal(pos('race')-pos('sprint'),10);
 O.swap(g,'me','ICE',false);assert.equal(p.use,0);
 pass('09 new component, next race grid and reuse',{pool:p.stock.length,gridDrop:O.pool(g).pending,grid:pos('race'),reuse:p.use+1});
}
{
 const {s,c,g}=session(4,10);
 for(const [i,a] of s.cars.entries()){a.finish=800+i;a.completed=i===3?9:10;a.lapStart=a.finish;a.used=6;a.best=80+i;a.fuel=1.15;a.greenLaps=9}
 c.plank=8.94;s.cars[1].fuel=.48;const win=s.cars[2];s.cars[3].finish=0;s.cars[3].out=1;
 s.done=true;R.settle(s);
 assert(c.dsq&&s.cars[1].dsq&&win.rank===1&&s.cars[3].classified);
 assert.equal(F.scale(s)[0],25);
 pass('10 inspection, DSQ, 90 percent classification',{checks:[...c.checks,...s.cars[1].checks],winner:win.id,classified:s.cars[3].classified});
}
{
 const {s,c}=session(2);const mate=s.cars[1];mate.team=c.team;
 for(const a of s.cars){a.pit=1;a.pitEnd=s.t.length+150;a.d=s.t.length-30;a.pitTire=1}
 for(const a of s.cars)PitLane.tick(s,a,.1,s.t.at(c.d));
 assert.equal(c.pit,2);assert(mate.stack>0);
 for(const f of [.2,.4,.65,1]){c.completed=100*f;c.greenLaps=c.completed;s.laps=100;assert.equal(F.scale(s)[0],f<.25?6:f<.5?13:f<.75?19:25)}
 c.greenLaps=1;c.completed=10;assert.deepEqual(F.scale(s),[]);
 c.pit=0;F.incident(s,c,3);const stamp=s.time;R.step(s,1/120,{auto:true});assert(s.time===stamp&&s.flag==='red');
 pass('11 double stack, short points, red flag',{queueSeconds:mate.stack,clock:s.time,flag:s.flag});
}
{
 const {s,c,g}=session();for(let i=0;i<5;i++)assert(!/NaN|undefined|Infinity/.test(MFD.draw(s,i)));
 assert.equal(MFD.map(c).list.length,28);
 assert(C.install(g,0));assert.equal(g.parts[0],0);g.round++;C.weekend(g);assert.equal(g.parts[0],1);
 const w=i=>Engineering.profile(3,Grid.course(i),{rw:22}).a[3];assert(w(0)<w(5));
 const configs=new Set();for(let i=0;i<10;i++)for(const p of [-1,0,1]){
  const o=R.create({...s.opts,grid:[{...c,team:i,id:'me'}],setup:p});configs.add(o.me.design.name+o.me.design.pack);
  assert(o.me.design.wb<=3.6);assert.equal(o.me.cfg.rw,22+6*p);
 }
 assert.equal(configs.size,30);
 pass('12 telemetry, manufacture, season revision, power settings',{pages:5,zones:28,combinations:configs.size,development:g.parts[0]});
}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(results,null,2));

