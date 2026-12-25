"use strict";
const assert=require('node:assert/strict');
for(const x of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','bay-ui'])require('../'+x);
const C=Career,R=Racing,settings={seed:149,team:2,ai:2},g=C.begin(settings);
assert.equal(g.laps,57);assert.equal(g.percent,100);
const solo=(mode='race',extra={})=>{
 const o=C.options(g,mode),s=R.create({...o,grid:o.grid.filter(c=>c.id==='me'),laps:57,...extra});
 s.lights=0;return s;
};
function zone(lap,mode='race',gap=.84,extra={}){
 const s=solo(mode,extra),c=s.me,[mark,activation]=s.t.drs[0],base=(lap-1)*s.t.length;
 s.time=200;c.lap=lap;c.v=61;c.d=base+mark-.08;s.detectors[0]=s.time-gap;
 R.step(s,1/60,{gas:true});
 // The Bahrain detection line overlaps the preceding straight. In qualifying a driver
 // who stays on the throttle may still be using the other zone.
 if(mode==='qual')assert.equal(c.drs,c.canDRS);else assert(!c.drs);
 c.d=base+activation+15;c.v=48;
 // Allow a frame to release the brake carried over from the T1 detection test.
 for(let i=0;i<3;i++)R.step(s,1/60,{gas:true});return s;
}
assert(!zone(2).me.drs);
const opened=zone(3);assert(opened.me.drs);
R.step(opened,1/60,{brake:true});assert(!opened.me.drs);
for(let i=0;i<8;i++)R.step(opened,1/60,{gas:true});
assert(!opened.me.drs);
assert(!zone(3,'race',1.001).me.drs);
assert(!zone(3,'race',.5,{sky:'wet'}).me.drs);
assert(!zone(1,'sprint').me.drs);assert(zone(2,'sprint').me.drs);
assert(zone(1,'qual').me.drs);
assert(zone(3).me.drag<zone(2).me.drag);
assert(zone(2,'race',.7,{setup:1}).me.load>zone(2,'race',.7,{setup:-1}).me.load);
assert(Grid.circuits[2].pitLimit===80&&Grid.circuits[14].pitLimit===60);
const noStop=solo('race',{autoPit:false,laps:5});R.simulate(noStop);assert.equal(noStop.me.dsq,1);
const same=solo('race',{autoPit:false,laps:5});same.me.pitTire=same.me.tire;R.simulate(same);assert.equal(same.me.stops,1);assert.equal(same.me.dsq,1);
const wet=solo('race',{autoPit:false,sky:'wet',tire:4,laps:5});R.simulate(wet);assert(!wet.me.out);
const qatar=solo('race',{autoPit:false,track:16,laps:57});R.simulate(qatar);assert.equal(qatar.me.dsq,2);assert.equal(qatar.me.completed,18);
const limited=solo('race',{autoPit:false,sky:'wet',tire:4});limited.time=7199;
R.simulate(limited);assert.equal(limited.me.completed,2);
const old={...C.begin({...settings,laps:3}),version:1,calendar:[0,1,3,6,7,11]};
C.migrate(old);assert.equal(C.circuit(old).code,'AUS');assert.equal(old.laps,3);assert(C.distance(old,100));assert.equal(old.laps,58);
const o=C.options(g,'race'),s=R.create(o);
R.block(s,113);assert(s.me.lap>1);assert(s.me.fuel<s.me.startFuel);
R.pitOrder(s,2);let checkpoint=JSON.parse(JSON.stringify(R.capture(s))),b=R.create(o);
assert(R.restore(b,checkpoint));assert(!R.restore(R.create({...o,track:1}),checkpoint));
// Wait for the same pit event on each timeline. A safety car can delay pit entry.
for(let j=0;j<36&&!s.me.stops;j++){R.block(s,5);R.block(b,5)}
assert.equal(s.me.tire,2);assert.equal(s.me.stops,b.me.stops);
assert(s.me.stops===1);
assert.deepEqual(JSON.parse(JSON.stringify(R.capture(b))),JSON.parse(JSON.stringify(R.capture(s))));
const q=C.begin(settings);
for(let k=0;k<3;k++)C.timeTrial(q,'qual',60);
assert.equal(q.week.qual[0].id,'me');assert.equal(q.week.qual.length,20);
const out=C.begin(settings);C.timeTrial(out,'qual',999);assert.equal(out.week.qual.at(-1).id,'me');
const sprint=C.begin(settings);sprint.round=3;C.weekend(sprint,'dry');C.timeTrial(sprint,'qual');
assert(C.activeSprint(sprint));C.timeTrial(sprint,'shootout');
for(let mode of ['sprint','race','qual','shootout']){
 const v={mode,g:sprint,pref:{assist:2},page:'brief'};
 for(let html of [Paddock.briefing(v),Paddock.hub({...v,page:'hub'}),Paddock.results({...v,page:'sqResult'})])assert(!/NaN|undefined/.test(html));
}
// No fastest-lap bonus for P11, even when P10 is the fastest top-ten driver.
for(let fastestAt of [9,10]){
 let g=C.begin(settings),sim=R.create(C.options(g,'race'));
 sim.sorted.forEach((c,i)=>{c.completed=57;c.best=i===fastestAt?75:85;c.finish=5250+i});
 let rep=C.raceResult(g,sim);
 assert.equal(rep.grid.reduce((n,x)=>n+x.pts,0),fastestAt===9?102:101);
}
for(const track of Grid.circuits){
 const trial=solo('time',{track:track.i});
 for(let k=0;k<12000&&!trial.done;k++)R.step(trial,1/60,{auto:true,pace:1});
 assert(trial.done&&!trial.me.warnings&&!trial.me.damage,track.code);
}
console.log('PASS: DRS detection, aero, tyres, qualifying, points, race clock, deterministic save/restore and 22 AI laps');
