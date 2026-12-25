'use strict';
// Independent 100% distance stress tests with the 20-car grid and no previous-week wear.
const fs=require('node:fs'),assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'])require('../'+f);
const indices=process.argv.slice(2).map(Number);
for(const i of indices.length?indices:[21]){
 const g=Career.begin({team:2,seed:95,ai:2});g.round=i;Career.weekend(g,'dry');
 const s=Racing.create(Career.options(g,'race'));Racing.simulate(s);
 const m=s.me;
 const data={track:s.t.code,winner:s.sorted[0].completed,laps:s.laps,player:m.completed,finish:m.finish,fuel:+m.fuel.toFixed(3),plank:+m.plank.toFixed(4),pits:m.stops,rank:m.rank,out:m.out,dq:m.dsq,
  field:s.cars.filter(a=>a.finish&&!a.dsq).length,flags:s.control.history.length,state:{damage:m.damage,heat:m.powertrain.coolant,hit:m.lastHit?.part||m.lastHit?.kind,arm:m.wheels.map(w=>w.arm),reason:m.checks,positions:s.control.history.length,contacts:s.collisions},checks:s.cars.filter(a=>a.dsq).map(a=>[a.id,...a.checks])};
 console.log(JSON.stringify(data));
 if(process.env.TEST_REPORT)fs.appendFileSync(process.env.TEST_REPORT,JSON.stringify(data)+'\n');
 assert.equal(data.laps,s.t.laps);
 assert(s.cars.every(a=>Number.isFinite(a.d)&&Number.isFinite(a.fuel)&&Number.isFinite(a.plank)&&a.fuel>=0));
 assert(s.sorted.every(a=>a.out||a.finish));
}



